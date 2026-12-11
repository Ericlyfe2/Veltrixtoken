import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import type { AdminNotification } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string;
  read_at: Date | null;
  created_at: Date;
}

/** The administrator bell menu. Rows live in Postgres, so a reload keeps them. */
export async function GET() {
  return route(async () => {
    await requireAdmin();
    const [rows, unread] = await Promise.all([
      query<Row>("select * from admin_notifications order by created_at desc limit 60"),
      queryOne<{ count: string }>("select count(*)::text as count from admin_notifications where read_at is null"),
    ]);
    return Response.json({
      rows: rows.map<AdminNotification>((n) => ({
        id: n.id,
        kind: n.kind,
        title: n.title,
        body: n.body,
        link: n.link,
        readAt: n.read_at ? new Date(n.read_at).toISOString() : null,
        createdAt: new Date(n.created_at).toISOString(),
      })),
      unread: Number(unread?.count ?? 0),
    });
  });
}

/** Marks one notification or all of them as read. */
export async function POST(request: Request) {
  return route(async () => {
    await requireAdmin();
    const body = await readJson(request);
    if (body.all === true) {
      await query("update admin_notifications set read_at = now() where read_at is null");
      return Response.json({ ok: true });
    }
    const id = typeof body.id === "string" ? body.id : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Choose a notification.");
    await query("update admin_notifications set read_at = now() where id = $1 and read_at is null", [id]);
    return Response.json({ ok: true });
  });
}
