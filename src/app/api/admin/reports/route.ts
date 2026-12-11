import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Figures for a date range. Pending money is never counted as completed. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const from = url.searchParams.get("from") ?? "";
    const to = url.searchParams.get("to") ?? "";
    const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
    const start = valid(from) ? from : new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
    const end = valid(to) ? to : new Date().toISOString().slice(0, 10);

    const [summary, daily, topMembers] = await Promise.all([
      query<{
        kind: string;
        status: string | null;
        count: string;
        amount: string;
        credit: string;
        bonus: string;
      }>(
        `with deposit_rows as (
           select 'deposit'::text as kind, status, amount, credit, bonus from requests
            where type = 'deposit' and created_at::date between $1::date and $2::date
         ), withdrawal_rows as (
           select 'withdrawal'::text as kind, status, amount, 0 as credit, 0 as bonus from requests
            where type = 'withdrawal' and created_at::date between $1::date and $2::date
         ), adjustment_rows as (
           select 'adjustment_' || kind as kind, 'approved'::text as status, amount, 0 as credit, 0 as bonus
             from wallet_adjustments where created_at::date between $1::date and $2::date
         ), all_rows as (
           select * from deposit_rows union all select * from withdrawal_rows union all select * from adjustment_rows
         )
         select kind, status, count(*)::text as count,
                coalesce(sum(amount), 0)::text as amount,
                coalesce(sum(credit), 0)::text as credit,
                coalesce(sum(bonus), 0)::text as bonus
           from all_rows group by kind, status order by kind asc, status asc`,
        [start, end],
      ),
      query<{ day: string; members: number; deposits: number; withdrawals: number; adjustments: number }>(
        `select to_char(d.day, 'YYYY-MM-DD') as day,
                (select count(*) from members m where m.created_at::date = d.day)::int as members,
                (select coalesce(sum(amount), 0) from requests r where r.type = 'deposit' and r.status = 'approved' and r.created_at::date = d.day)::int as deposits,
                (select coalesce(sum(amount), 0) from requests r where r.type = 'withdrawal' and r.status = 'approved' and r.created_at::date = d.day)::int as withdrawals,
                (select count(*) from wallet_adjustments w where w.created_at::date = d.day)::int as adjustments
           from generate_series($1::date, $2::date, interval '1 day') as d(day)
          order by d.day asc`,
        [start, end],
      ),
      query<{ username: string; wallet_id: string; balance: number; deposits: number }>(
        `select m.username, m.wallet_id, m.balance,
                coalesce((select sum(amount) from requests r
                           where r.member_id = m.id and r.type = 'deposit' and r.status = 'approved'
                             and r.created_at::date between $1::date and $2::date), 0)::int as deposits
           from members m order by deposits desc, m.balance desc limit 10`,
        [start, end],
      ),
    ]);

    const rows = summary.map((s) => ({
      kind: s.kind,
      status: s.status,
      count: Number(s.count),
      amount: Number(s.amount),
      credit: Number(s.credit),
      bonus: Number(s.bonus),
    }));

    return Response.json({ from: start, to: end, rows, daily, topMembers });
  });
}
