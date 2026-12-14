import { requireAdmin, route } from "@/lib/server/api";
import { cedis, csvResponse, dateParam } from "@/lib/server/csv";
import { query } from "@/lib/server/db";
import type { Transaction } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const EXPORT_LIMIT = 10_000;
const TYPES = ["deposit", "withdrawal", "credit", "debit", "bonus"];
const STATUSES = ["pending", "approved", "rejected"];

interface Row {
  id: string;
  ref: string;
  member_id: string;
  username: string;
  type: Transaction["type"];
  amount: number;
  credit: number;
  bonus: number;
  balance_before: number | null;
  balance_after: number | null;
  status: Transaction["status"];
  admin_name: string | null;
  created_at: Date;
}

// Requests and manual adjustments in one list. Adjustments are never shown as deposits.
const BASE = `
  with ledger as (
    select r.id, r.ref, r.member_id, r.type, r.amount, r.credit, r.bonus,
           null::int as balance_before, null::int as balance_after, r.status, r.decided_by as admin_id, r.created_at
      from requests r
    union all
    select w.id, w.ref, w.member_id, w.kind, w.amount, 0,
           0, w.balance_before, w.balance_after, 'approved', w.admin_id, w.created_at
      from wallet_adjustments w
  )
  select l.id, l.ref, l.member_id, m.username, l.type, l.amount, l.credit, l.bonus,
         l.balance_before, l.balance_after,
         l.status, a.username as admin_name, l.created_at
    from ledger l
    join members m on m.id = l.member_id
    left join members a on a.id = l.admin_id
   where ($1::text = 'all' or l.type = $1 or ($1 = 'bonus' and l.bonus > 0))
     and ($2::text = 'all' or l.status = $2)
     and ($3::text = '' or l.ref ilike $3 or m.username ilike $3 or m.phone ilike $3 or m.wallet_id ilike $3)
     and ($4::text = '' or l.created_at >= $4::date)
     and ($5::text = '' or l.created_at < $5::date + 1)
`;

/** Every money movement, filtered and paged on the server. `format=csv` downloads it. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const p = new URL(request.url).searchParams;
    const type = TYPES.includes(p.get("type") ?? "") ? (p.get("type") as string) : "all";
    const status = STATUSES.includes(p.get("status") ?? "") ? (p.get("status") as string) : "all";
    const q = (p.get("q") ?? "").trim().slice(0, 60);
    const filters = [type, status, q ? `%${q}%` : "", dateParam(p.get("from")), dateParam(p.get("to"))];

    if (p.get("format") === "csv") {
      const rows = await query<Row>(`${BASE} order by l.created_at desc limit ${EXPORT_LIMIT}`, filters);
      return csvResponse(
        "veltrixtoken-transactions.csv",
        ["Reference", "Member", "Type", "Amount GHS", "Credit GHS", "Promo GHS", "Balance before", "Balance after", "Status", "Administrator", "Date (UTC)"],
        rows.map((r) => [
          r.ref, r.username, r.type, cedis(r.amount), cedis(r.credit), cedis(r.bonus), cedis(r.balance_before), cedis(r.balance_after),
          r.status, r.admin_name, new Date(r.created_at).toISOString(),
        ]),
      );
    }

    const page = Math.max(1, Math.min(2000, Math.floor(Number(p.get("page") ?? 1)) || 1));
    const [rows, counted] = await Promise.all([
      query<Row>(`${BASE} order by l.created_at desc limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`, filters),
      query<{ count: string }>(`select count(*)::text as count from (${BASE}) t`, filters),
    ]);

    return Response.json({
      rows: rows.map<Transaction>((r) => ({
        id: r.id,
        ref: r.ref,
        memberId: r.member_id,
        memberName: r.username,
        type: r.type,
        amount: r.amount,
        credit: r.credit,
        bonus: r.bonus,
        balanceBefore: r.balance_before,
        balanceAfter: r.balance_after,
        status: r.status,
        adminName: r.admin_name,
        createdAt: new Date(r.created_at).toISOString(),
      })),
      total: Number(counted[0]?.count ?? 0),
      page,
      pageSize: PAGE_SIZE,
    });
  });
}
