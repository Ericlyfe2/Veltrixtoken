import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { AuditEntry } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  action: string;
  target_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: Date;
  actor_name: string | null;
}

/** Read-only administrator activity log. Nothing here can be edited or deleted. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
    const like = q ? `%${q}%` : "";
    const rows = await query<Row>(
      `select a.id::text, a.action, a.target_id, a.detail, a.created_at, m.username as actor_name
         from audit_log a left join members m on m.id = a.actor_id
        where ($1::text = '' or a.action ilike $1 or coalesce(m.username, '') ilike $1)
        order by a.created_at desc
        limit 300`,
      [like],
    );
    const actions = await query<{ action: string }>("select distinct action from audit_log order by action asc limit 100");
    return Response.json({
      rows: rows.map<AuditEntry>((a) => ({
        id: a.id,
        actorName: a.actor_name,
        action: a.action,
        targetId: a.target_id,
        detail: a.detail,
        createdAt: new Date(a.created_at).toISOString(),
      })),
      actions: actions.map((a) => a.action),
    });
  });
}
