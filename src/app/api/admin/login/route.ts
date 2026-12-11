import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { countRecent, recordEvent } from "@/lib/server/limits";
import type { MemberRow } from "@/lib/server/mappers";
import { signIn, withCookies } from "@/lib/server/sign-in";

export const dynamic = "force-dynamic";

const RATE_BUCKET = "admin-login-fail";
const MAX_FAILS = 5;
const WINDOW_MINUTES = 15;

const schema = z.object({
  phone: z.string().trim().min(4).max(24),
  password: z.string().min(1).max(200),
});

/** Phone numbers can be stored with a leading 0 or with 233. Try both. */
function phoneVariants(raw: string): string[] {
  const digits = raw.replace(/\D/g, "");
  const set = new Set<string>([digits]);
  if (digits.startsWith("0")) set.add(`233${digits.slice(1)}`);
  if (digits.startsWith("233")) set.add(`0${digits.slice(3)}`);
  return [...set];
}

/**
 * Administrator sign-in with a phone number and a password.
 * The password is checked by Neon Auth (Managed Better Auth), never here, and the
 * session cookie is written by the same provider as the member sign-in.
 */
export async function POST(request: Request) {
  return route(async () => {
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Enter your phone number and password.");

    const { phone, password } = parsed.data;
    const variants = phoneVariants(phone);
    // One bucket per number whichever way it is typed (0596… or 233596…).
    const bucket = `${RATE_BUCKET}:${variants.find((v) => v.startsWith("233")) ?? variants[0]}`;

    if ((await countRecent(bucket, WINDOW_MINUTES)) >= MAX_FAILS) {
      throw new ApiError("Too many attempts. Wait 15 minutes and try again.", 429);
    }

    const member = await queryOne<MemberRow>("select * from members where phone = any($1::text[])", [variants]);
    const generic = "Phone number or password is not correct.";

    if (!member || member.role !== "admin") {
      await recordEvent(bucket);
      throw new ApiError(generic, 401);
    }

    const result = await signIn(member.email, password, request);
    if (!result.ok || result.setCookies.length === 0) {
      console.warn("[admin login]", result.message);
      await recordEvent(bucket);
      throw new ApiError(generic, 401);
    }

    await query("update members set last_login_at = now() where id = $1", [member.id]);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'admin_login', $1::uuid, jsonb_build_object('phone', $2::text))`,
      [member.id, member.phone],
    );

    return withCookies(
      {
        ok: true,
        member: { id: member.id, username: member.username, phone: member.phone },
        mustChangePassword: member.must_change_password,
      },
      result.setCookies,
    );
  });
}
