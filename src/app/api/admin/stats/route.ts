import { ApiError, requireAdmin, route } from "@/lib/server/api";
import { dateParam } from "@/lib/server/csv";
import { query, queryOne } from "@/lib/server/db";
import type { AdminStats } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Totals {
  members_total: string;
  members_active: string;
  members_suspended: string;
  members_today: string;
  balances: string;
  deposits_pending: string;
  deposits_approved: string;
  deposits_rejected: string;
  deposit_amount: string;
  withdrawals_pending: string;
  withdrawals_approved: string;
  withdrawals_rejected: string;
  withdrawal_amount: string;
  tickets_open: string;
  tickets_total: string;
  bonus_paid: string;
  bonus_pending: string;
  bonus_month: string;
  adjustments_count: string;
  adjustment_credits: string;
  adjustment_debits: string;
}

/** Every number on the overview page, from the database, in one round trip. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const p = new URL(request.url).searchParams;
    const days = Math.max(1, Math.min(366, Math.floor(Number(p.get("days") ?? 30)) || 30));
    const today = new Date().toISOString().slice(0, 10);
    const end = dateParam(p.get("to")) || today;
    const fallback = new Date(Date.parse(`${end}T00:00:00Z`) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
    const start = dateParam(p.get("from")) || fallback;
    const span = (Date.parse(end) - Date.parse(start)) / 86_400_000;
    if (span < 0) throw new ApiError("The start date is after the end date.");
    if (span > 731) throw new ApiError("Choose a range of two years or less.");

    const [totals, series, members, requests, tickets, distribution, actions, adjustments] = await Promise.all([
      queryOne<Totals>(
        `select (select count(*) from members)::text as members_total,
                (select count(*) from members where status = 'active')::text as members_active,
                (select count(*) from members where status = 'suspended')::text as members_suspended,
                (select count(*) from members where created_at >= current_date)::text as members_today,
                (select coalesce(sum(balance), 0) from members)::text as balances,
                (select count(*) from requests where type = 'deposit' and status = 'pending')::text as deposits_pending,
                (select count(*) from requests where type = 'deposit' and status = 'approved')::text as deposits_approved,
                (select count(*) from requests where type = 'deposit' and status = 'rejected')::text as deposits_rejected,
                (select coalesce(sum(amount), 0) from requests where type = 'deposit' and status = 'approved')::text as deposit_amount,
                (select count(*) from requests where type = 'withdrawal' and status = 'pending')::text as withdrawals_pending,
                (select count(*) from requests where type = 'withdrawal' and status = 'approved')::text as withdrawals_approved,
                (select count(*) from requests where type = 'withdrawal' and status = 'rejected')::text as withdrawals_rejected,
                (select coalesce(sum(amount), 0) from requests where type = 'withdrawal' and status = 'approved')::text as withdrawal_amount,
                (select count(*) from tickets where status in ('open', 'in_progress', 'awaiting_response'))::text as tickets_open,
                (select count(*) from tickets)::text as tickets_total,
                (select coalesce(sum(bonus), 0) from requests where type = 'deposit' and status = 'approved')::text as bonus_paid,
                (select coalesce(sum(bonus), 0) from requests where type = 'deposit' and status = 'pending')::text as bonus_pending,
                (select coalesce(sum(bonus), 0) from requests
                  where type = 'deposit' and status = 'approved' and decided_at > now() - interval '30 days')::text as bonus_month,
                (select count(*) from wallet_adjustments)::text as adjustments_count,
                (select coalesce(sum(amount), 0) from wallet_adjustments where kind = 'credit')::text as adjustment_credits,
                (select coalesce(sum(amount), 0) from wallet_adjustments where kind = 'debit')::text as adjustment_debits`,
      ),
      // Each table is grouped once, then joined to the calendar.
      query<AdminStats["series"][number]>(
        `with span as (
           select generate_series($1::date, $2::date, interval '1 day')::date as day
         ), m as (
           select created_at::date as day, count(*)::int as members from members
            where created_at >= $1::date and created_at < $2::date + 1 group by 1
         ), r as (
           select created_at::date as day,
                  coalesce(sum(amount) filter (where type = 'deposit' and status = 'approved'), 0)::float8 as deposits,
                  coalesce(sum(amount) filter (where type = 'withdrawal' and status = 'approved'), 0)::float8 as withdrawals,
                  coalesce(sum(bonus) filter (where type = 'deposit' and status = 'approved'), 0)::float8 as bonus,
                  count(*)::int as requests
             from requests where created_at >= $1::date and created_at < $2::date + 1 group by 1
         ), w as (
           select created_at::date as day, count(*)::int as adjustments from wallet_adjustments
            where created_at >= $1::date and created_at < $2::date + 1 group by 1
         )
         select to_char(s.day, 'YYYY-MM-DD') as day,
                coalesce(m.members, 0) as members,
                coalesce(r.deposits, 0) as deposits,
                coalesce(r.withdrawals, 0) as withdrawals,
                coalesce(r.bonus, 0) as bonus,
                coalesce(r.requests, 0) + coalesce(w.adjustments, 0) as transactions
           from span s
           left join m on m.day = s.day
           left join r on r.day = s.day
           left join w on w.day = s.day
          order by s.day asc`,
        [start, end],
      ),
      query<{ id: string; username: string; phone: string; created_at: Date }>(
        "select id, username, phone, created_at from members order by created_at desc limit 6",
      ),
      query<{ id: string; ref: string; type: string; status: string; amount: number; username: string; created_at: Date }>(
        `select r.id, r.ref, r.type, r.status, r.amount, m.username, r.created_at
           from requests r join members m on m.id = r.member_id
          order by r.created_at desc limit 8`,
      ),
      query<{ id: string; subject: string; username: string; created_at: Date; status: string }>(
        `select t.id, t.subject, m.username, t.created_at, t.status
           from tickets t join members m on m.id = t.member_id
          order by t.created_at desc limit 5`,
      ),
      query<{ label: string; count: number }>(
        `select b.label, count(m.id)::int as count
           from (values (1, 'Empty', 0, 0), (2, 'Under 100', 1, 9999), (3, '100 to 999', 10000, 99999),
                        (4, '1,000 to 9,999', 100000, 999999), (5, '10,000 and up', 1000000, 2147483647))
                as b(ord, label, low, high)
           left join members m on m.balance between b.low and b.high
          group by b.ord, b.label order by b.ord`,
      ),
      query<{ id: string; action: string; created_at: Date; actor_name: string }>(
        `select a.id::text, a.action, a.created_at, m.username as actor_name
           from audit_log a join members m on m.id = a.actor_id
          where m.role = 'admin' order by a.created_at desc limit 6`,
      ),
      query<{ id: string; ref: string; kind: "credit" | "debit"; amount: number; member_id: string; username: string; created_at: Date }>(
        `select w.id, w.ref, w.kind, w.amount, w.member_id, m.username, w.created_at
           from wallet_adjustments w join members m on m.id = w.member_id
          order by w.created_at desc limit 5`,
      ),
    ]);

    const n = (value: string | undefined) => Number(value ?? 0);
    const t = totals;

    const data: AdminStats = {
      members: {
        total: n(t?.members_total),
        active: n(t?.members_active),
        suspended: n(t?.members_suspended),
        newToday: n(t?.members_today),
      },
      balances: n(t?.balances),
      deposits: {
        pending: n(t?.deposits_pending),
        approved: n(t?.deposits_approved),
        rejected: n(t?.deposits_rejected),
        amount: n(t?.deposit_amount),
      },
      withdrawals: {
        pending: n(t?.withdrawals_pending),
        approved: n(t?.withdrawals_approved),
        rejected: n(t?.withdrawals_rejected),
        amount: n(t?.withdrawal_amount),
      },
      tickets: { open: n(t?.tickets_open), total: n(t?.tickets_total) },
      promotion: {
        bonusPaid: n(t?.bonus_paid),
        bonusPending: n(t?.bonus_pending),
        bonusPaidMonth: n(t?.bonus_month),
      },
      adjustments: {
        count: n(t?.adjustments_count),
        credits: n(t?.adjustment_credits),
        debits: n(t?.adjustment_debits),
      },
      from: start,
      to: end,
      series,
      distribution,
      recent: {
        actions: actions.map((x) => ({ id: x.id, action: x.action, actorName: x.actor_name, createdAt: new Date(x.created_at).toISOString() })),
        adjustments: adjustments.map((x) => ({
          id: x.id,
          ref: x.ref,
          kind: x.kind,
          amount: x.amount,
          memberId: x.member_id,
          username: x.username,
          createdAt: new Date(x.created_at).toISOString(),
        })),
        members: members.map((m) => ({ id: m.id, username: m.username, phone: m.phone, createdAt: new Date(m.created_at).toISOString() })),
        requests: requests.map((r) => ({
          id: r.id,
          ref: r.ref,
          type: r.type,
          status: r.status,
          amount: r.amount,
          username: r.username,
          createdAt: new Date(r.created_at).toISOString(),
        })),
        tickets: tickets.map((x) => ({
          id: x.id,
          subject: x.subject,
          username: x.username,
          status: x.status,
          createdAt: new Date(x.created_at).toISOString(),
        })),
      },
    };

    return Response.json(data);
  });
}
