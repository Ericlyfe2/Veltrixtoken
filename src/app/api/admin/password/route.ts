import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { countRecent, recordEvent } from "@/lib/server/limits";
import { changePassword, withCookies } from "@/lib/server/sign-in";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: z.string().min(10, "Use at least 10 characters.").max(200),
});

/**
 * Changes the administrator password through Neon Auth and, only when the provider
 * accepts it, clears the first-login flag. The flag cannot be cleared any other way.
 */
export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin({ allowPasswordPending: true });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The new password is not valid.");
    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) throw new ApiError("The new password must be different from the current one.");

    const bucket = `admin-password-fail:${admin.id}`;
    if ((await countRecent(bucket, 15)) >= 5) throw new ApiError("Too many attempts. Wait 15 minutes and try again.", 429);

    const result = await changePassword(currentPassword, newPassword, request);
    if (!result.ok) {
      await recordEvent(bucket);
      throw new ApiError(result.message || "The password could not be changed.");
    }

    await query("update members set must_change_password = false where id = $1", [admin.id]);
    await query(
      `insert into audit_log (actor_id, action, target_id)
       values ($1::uuid, 'admin_password_change', $1::uuid)`,
      [admin.id],
    );
    return withCookies({ ok: true }, result.setCookies);
  });
}
