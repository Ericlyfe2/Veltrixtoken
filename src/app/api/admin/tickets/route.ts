import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { AdminTicket } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  member_id: string;
  member_name: string;
  member_phone: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  admin_reply: string;
  internal_note: string;
  replied_at: Date | null;
  created_at: Date;
}

const toTicket = (t: Row): AdminTicket => ({
  id: t.id,
  memberId: t.member_id,
  memberName: t.member_name,
  memberPhone: t.member_phone,
  subject: t.subject,
  message: t.message,
  status: t.status as AdminTicket["status"],
  priority: t.priority as AdminTicket["priority"],
  adminReply: t.admin_reply,
  internalNote: t.internal_note,
  repliedAt: t.replied_at ? new Date(t.replied_at).toISOString() : null,
  createdAt: new Date(t.created_at).toISOString(),
});

const SELECT = `
  select t.*, m.username as member_name, m.phone as member_phone
    from tickets t join members m on m.id = t.member_id
`;

/** Ticket queue with a status filter and a search box. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "all";
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
    const like = q ? `%${q}%` : "";
    const rows = await query<Row>(
      `${SELECT}
        where ($1::text = 'all' or t.status = $1)
          and ($2::text = '' or t.subject ilike $2 or t.message ilike $2 or m.username ilike $2 or m.phone ilike $2)
        order by case t.priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end,
                 t.created_at desc
        limit 200`,
      [status, like],
    );
    return Response.json({ rows: rows.map(toTicket) });
  });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "in_progress", "awaiting_response", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  adminReply: z.string().max(1000).optional(),
  internalNote: z.string().max(1000).optional(),
});

/** Answers a ticket or changes its state. The member sees only the reply. */
export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The ticket change is not valid.");
    const v = parsed.data;

    const rows = await query<Row>(
      `update tickets set
         status = coalesce($2, status),
         priority = coalesce($3, priority),
         admin_reply = coalesce($4, admin_reply),
         internal_note = coalesce($5, internal_note),
         replied_at = case when $4::text is not null then now() else replied_at end
       where id = $1
       returning id, member_id, ''::text as member_name, ''::text as member_phone,
                 subject, message, status, priority, admin_reply, internal_note, replied_at, created_at`,
      [v.id, v.status ?? null, v.priority ?? null, v.adminReply ?? null, v.internalNote ?? null],
    );
    const row = rows[0];
    if (!row) throw new ApiError("Ticket not found.", 404);

    const named = await query<Row>(`${SELECT} where t.id = $1`, [v.id]);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'ticket_update', $2::uuid, $3::jsonb)`,
      [admin.id, v.id, JSON.stringify({ status: row.status, priority: row.priority, replied: Boolean(v.adminReply) })],
    );
    return Response.json(toTicket(named[0] ?? row));
  });
}
