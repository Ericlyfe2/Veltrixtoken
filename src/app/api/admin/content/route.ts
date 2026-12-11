import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { SiteContent } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

/** Only these keys can be edited, so the public pages always keep their layout. */
const KEYS = [
  "heroHeadline",
  "heroSubheading",
  "heroDescription",
  "announcement",
  "aboutHeading",
  "aboutBody",
  "supportEmail",
  "footerText",
] as const;

const shape = {
  heroHeadline: z.string().max(120).default(""),
  heroSubheading: z.string().max(200).default(""),
  heroDescription: z.string().max(600).default(""),
  announcement: z.string().max(300).default(""),
  aboutHeading: z.string().max(120).default(""),
  aboutBody: z.string().max(2000).default(""),
  supportEmail: z.string().max(120).default(""),
  footerText: z.string().max(300).default(""),
};

const schema = z.object(shape);

async function read(): Promise<SiteContent> {
  const rows = await query<{ key: string; value: string }>("select key, value from site_content");
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const content = {} as SiteContent;
  for (const key of KEYS) content[key] = map.get(key) ?? "";
  return content;
}

export async function GET() {
  return route(async () => {
    await requireAdmin();
    return Response.json(await read());
  });
}

/** Saves the editable copy. Empty value means "use the built-in text". */
export async function PUT(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The content is not valid.");
    const value = parsed.data;

    const before = await read();
    for (const key of KEYS) {
      await query(
        `insert into site_content (key, value, updated_at) values ($1, $2, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [key, value[key]],
      );
    }
    await query(
      `insert into audit_log (actor_id, action, detail)
       values ($1::uuid, 'site_content_update', $2::jsonb)`,
      [admin.id, JSON.stringify({ keys: KEYS, before, after: value })],
    );
    return Response.json(await read());
  });
}
