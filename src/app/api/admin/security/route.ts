import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { SecurityOverview } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

/** Who has administrator access, recent sign-ins and refused attempts. */
export async function GET() {
  return route(async () => {
    const me = await requireAdmin();
    const [admins, events, failed] = await Promise.all([
      query<{ id: string; username: string; phone: string; last_login_at: Date | null; must_change_password: boolean }>(
        "select id, username, phone, last_login_at, must_change_password from members where role = 'admin' order by created_at asc",
      ),
      query<{ id: string; action: string; created_at: Date; actor_name: string | null }>(
        `select a.id::text, a.action, a.created_at, m.username as actor_name
           from audit_log a left join members m on m.id = a.actor_id
          where a.action in ('admin_login', 'admin_logout', 'admin_password_change')
          order by a.created_at desc limit 30`,
      ),
      // Bucket names hold a phone number or id; only the kind and the count leave the server.
      query<{ kind: string; count: number; latest: Date }>(
        `select split_part(bucket, ':', 1) as kind, count(*)::int as count, max(created_at) as latest
           from rate_events where created_at > now() - interval '24 hours'
          group by 1 order by 2 desc`,
      ),
    ]);

    const body: SecurityOverview = {
      admins: admins.map((a) => ({
        id: a.id,
        username: a.username,
        phone: a.phone,
        lastLoginAt: a.last_login_at ? new Date(a.last_login_at).toISOString() : null,
        mustChangePassword: a.must_change_password,
        you: a.id === me.id,
      })),
      events: events.map((e) => ({
        id: e.id,
        action: e.action,
        actorName: e.actor_name,
        createdAt: new Date(e.created_at).toISOString(),
      })),
      attempts: failed.map((f) => ({ kind: f.kind, count: f.count, latest: new Date(f.latest).toISOString() })),
    };
    return Response.json(body);
  });
}
