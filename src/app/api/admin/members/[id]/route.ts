import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { toRequest, type RequestRow } from "@/lib/server/mappers";
import type { AdminMemberRow, AdminTicket, AuditEntry, WalletAdjustment } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface DetailRow {
  id: string;
  email: string;
  username: string;
  phone: string;
  wallet_id: string;
  balance: number;
  promo_balance: number;
  role: "member" | "admin";
  status: "active" | "suspended";
  can_deposit: boolean;
  can_withdraw: boolean;
  admin_note: string;
  must_change_password: boolean;
  created_at: Date;
  last_login_at: Date | null;
  deposits_total: number;
  withdrawals_total: number;
  pending_count: number;
  stage: number | null;
  blocked: boolean;
}

/** One member, with their money history, tickets and admin actions. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    await requireAdmin();
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Member not found.", 404);

    const members = await query<DetailRow>(
      `select m.id, m.email, m.username, m.phone, m.wallet_id, m.balance, m.promo_balance, m.role, m.status,
              m.can_deposit, m.can_withdraw, m.admin_note, m.must_change_password,
              m.created_at, m.last_login_at, m.stage, m.blocked,
              coalesce((select sum(amount) from requests r where r.member_id = m.id and r.type = 'deposit' and r.status = 'approved'), 0)::int as deposits_total,
              coalesce((select sum(amount) from requests r where r.member_id = m.id and r.type = 'withdrawal' and r.status = 'approved'), 0)::int as withdrawals_total,
              coalesce((select count(*) from requests r where r.member_id = m.id and r.status = 'pending'), 0)::int as pending_count
         from members m where m.id = $1`,
      [id],
    );
    const row = members[0];
    if (!row) throw new ApiError("Member not found.", 404);

    const [requests, adjustments, tickets, audit, totals] = await Promise.all([
      query<RequestRow>("select * from requests where member_id = $1 order by created_at desc limit 50", [id]),
      query<{
        id: string;
        ref: string;
        member_id: string;
        admin_id: string;
        kind: "credit" | "debit";
        amount: number;
        balance_before: number;
        balance_after: number;
        reason: string;
        created_at: Date;
        admin_name: string | null;
      }>(
        `select w.*, a.username as admin_name from wallet_adjustments w
           left join members a on a.id = w.admin_id
          where w.member_id = $1 order by w.created_at desc limit 50`,
        [id],
      ),
      query<{
        id: string;
        member_id: string;
        subject: string;
        message: string;
        status: string;
        priority: string;
        admin_reply: string;
        internal_note: string;
        replied_at: Date | null;
        created_at: Date;
        member_name: string;
        member_phone: string;
      }>("select t.*, $2::text as member_name, $3::text as member_phone from tickets t where member_id = $1 order by created_at desc", [
        id,
        row.username,
        row.phone,
      ]),
      query<{ id: string; action: string; target_id: string | null; detail: Record<string, unknown> | null; created_at: Date; actor_name: string | null }>(
        `select a.id::text, a.action, a.target_id, a.detail, a.created_at, m.username as actor_name
           from audit_log a left join members m on m.id = a.actor_id
          where a.target_id = $1 order by a.created_at desc limit 50`,
        [id],
      ),
      query<{ deposits_pending: string; withdrawals_pending: string; bonus: string }>(
        `select coalesce(sum(amount) filter (where type = 'deposit' and status = 'pending'), 0)::text as deposits_pending,
                coalesce(sum(amount) filter (where type = 'withdrawal' and status = 'pending'), 0)::text as withdrawals_pending,
                coalesce(sum(bonus) filter (where type = 'deposit' and status = 'approved'), 0)::text as bonus
           from requests where member_id = $1`,
        [id],
      ),
    ]);

    const member: AdminMemberRow = {
      id: row.id,
      email: row.email,
      username: row.username,
      phone: row.phone,
      walletId: row.wallet_id,
      balance: row.balance,
      promoBalance: row.promo_balance ?? 0,
      role: row.role,
      status: row.status,
      canDeposit: row.can_deposit,
      canWithdraw: row.can_withdraw,
      adminNote: row.admin_note,
      mustChangePassword: row.must_change_password,
      createdAt: new Date(row.created_at).toISOString(),
      lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
      depositsTotal: row.deposits_total,
      withdrawalsTotal: row.withdrawals_total,
      pendingCount: row.pending_count,
      stage: row.stage ?? null,
      blocked: row.blocked ?? false,
    };

    return Response.json({
      member,
      requests: requests.map(toRequest),
      adjustments: adjustments.map<WalletAdjustment>((a) => ({
        id: a.id,
        ref: a.ref,
        memberId: a.member_id,
        memberName: row.username,
        adminId: a.admin_id,
        kind: a.kind,
        amount: a.amount,
        balanceBefore: a.balance_before,
        balanceAfter: a.balance_after,
        reason: a.reason,
        createdAt: new Date(a.created_at).toISOString(),
      })),
      tickets: tickets.map<AdminTicket>((t) => ({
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
      })),
      audit: audit.map<AuditEntry>((a) => ({
        id: a.id,
        actorName: a.actor_name,
        action: a.action,
        targetId: a.target_id,
        detail: a.detail,
        createdAt: new Date(a.created_at).toISOString(),
      })),
      totals: {
        depositsPending: Number(totals[0]?.deposits_pending ?? 0),
        withdrawalsPending: Number(totals[0]?.withdrawals_pending ?? 0),
        bonusCredited: Number(totals[0]?.bonus ?? 0),
      },
    });
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Member not found.", 404);

    const member = await query<{ id: string; username: string; role: string }>(
      "select id, username, role from members where id = $1",
      [id],
    );
    if (!member[0]) throw new ApiError("Member not found.", 404);
    if (member[0].role === "admin") throw new ApiError("Cannot delete an administrator account.");

    await query("delete from audit_log where target_id = $1 or actor_id = $1", [id]);
    await query("delete from tickets where member_id = $1", [id]);
    await query("delete from wallet_adjustments where member_id = $1", [id]);
    await query("delete from requests where member_id = $1", [id]);
    await query("delete from members where id = $1", [id]);

    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'member_delete', $2::uuid, $3::jsonb)`,
      [admin.id, id, JSON.stringify({ username: member[0].username })],
    );

    return Response.json({ ok: true });
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Member not found.", 404);
    const body = await readJson(request) as { action?: string };

    if (body.action === "clear_history") {
      const member = await query<{ id: string; username: string }>(
        "select id, username from members where id = $1",
        [id],
      );
      if (!member[0]) throw new ApiError("Member not found.", 404);

      const deleted = await query<{ count: string }>(
        "with d as (delete from requests where member_id = $1 returning 1) select count(*)::text as count from d",
        [id],
      );

      await query(
        `insert into audit_log (actor_id, action, target_id, detail)
         values ($1::uuid, 'member_clear_history', $2::uuid, $3::jsonb)`,
        [admin.id, id, JSON.stringify({ username: member[0].username, deleted: Number(deleted[0]?.count ?? 0) })],
      );

      return Response.json({ ok: true, deleted: Number(deleted[0]?.count ?? 0) });
    }

    throw new ApiError("Unknown action.");
  });
}
