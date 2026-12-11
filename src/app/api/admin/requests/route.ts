import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { toRequest, type RequestRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

interface JoinedRow extends RequestRow {
  member_name: string;
  member_phone: string;
  member_wallet: string;
}

/** Deposit and withdrawal queue with server-side search, filter and paging. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const type = url.searchParams.get("type") === "withdrawal" ? "withdrawal" : url.searchParams.get("type") === "deposit" ? "deposit" : "all";
    const status = ["pending", "approved", "rejected"].includes(url.searchParams.get("status") ?? "")
      ? (url.searchParams.get("status") as string)
      : "all";
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
    const like = q ? `%${q}%` : "";
    const page = Math.max(1, Math.min(2000, Number(url.searchParams.get("page") ?? 1) || 1));

    const where = `
      where ($1::text = 'all' or r.type = $1)
        and ($2::text = 'all' or r.status = $2)
        and ($3::text = '' or r.ref ilike $3 or coalesce(r.token_number, '') ilike $3
             or r.phone ilike $3 or m.username ilike $3 or m.wallet_id ilike $3)
    `;

    const rows = await query<JoinedRow>(
      `select r.*, m.username as member_name, m.phone as member_phone, m.wallet_id as member_wallet
         from requests r join members m on m.id = r.member_id
         ${where}
        order by r.created_at desc
        limit $4 offset $5`,
      [type, status, like, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    );

    const counted = await query<{ count: string }>(
      `select count(*)::text as count from requests r join members m on m.id = r.member_id ${where}`,
      [type, status, like],
    );

    return Response.json({
      rows: rows.map((r) => ({
        ...toRequest(r),
        memberName: r.member_name,
        memberPhone: r.member_phone,
        memberWallet: r.member_wallet,
      })),
      total: Number(counted[0]?.count ?? 0),
      page,
      pageSize: PAGE_SIZE,
    });
  });
}
