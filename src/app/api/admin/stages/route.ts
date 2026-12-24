import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export interface StageCounts {
  stage: number | null;
  count: number;
  label: string;
}

const PAGE_SIZE = 25;

const STAGE_LABELS: Record<string, string> = {
  null: "Neutral",
  "0": "In review",
  "1": "Verified",
  "2": "Trusted",
  "3": "Approved",
  "4": "VIP",
};

interface MemberRow {
  id: string;
  username: string;
  phone: string;
  wallet_id: string;
  email: string;
  status: "active" | "suspended";
  balance: number;
  created_at: Date;
  last_login_at: Date | null;
  stage: number | null;
  blocked: boolean;
  deposits_total: number;
  withdrawals_total: number;
}

export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const stageParam = url.searchParams.get("stage");

    if (stageParam !== null) {
      const stageVal = stageParam === "null" ? null : Number(stageParam);
      const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
      const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
      const like = q ? `%${q}%` : "";

      const search = "($1::text = '' or m.username ilike $1 or m.phone ilike $1 or m.wallet_id ilike $1)";

      const stageWhere = stageVal === null ? "m.stage is null" : "m.stage = $2";
      const limitIdx = stageVal === null ? 2 : 3;
      const offsetIdx = stageVal === null ? 3 : 4;

      const selectSql = `
        select m.id, m.username, m.phone, m.wallet_id, m.email, m.status, m.balance,
               m.created_at, m.last_login_at, m.stage, m.blocked,
               coalesce((select sum(amount) from requests r where r.member_id = m.id and r.type = 'deposit' and r.status = 'approved'), 0)::int as deposits_total,
               coalesce((select sum(amount) from requests r where r.member_id = m.id and r.type = 'withdrawal' and r.status = 'approved'), 0)::int as withdrawals_total
          from members m
         where ${search} and ${stageWhere}
         order by m.created_at desc
         limit $${limitIdx} offset $${offsetIdx}
      `;
      const selectParams = stageVal === null
        ? [like, PAGE_SIZE, (page - 1) * PAGE_SIZE]
        : [like, stageVal, PAGE_SIZE, (page - 1) * PAGE_SIZE];

      const countSql = `select count(*)::text as count from members m where ${search} and ${stageWhere}`;
      const countParams = stageVal === null ? [like] : [like, stageVal];

      const [rows, counted] = await Promise.all([
        query<MemberRow>(selectSql, selectParams),
        query<{ count: string }>(countSql, countParams),
      ]);

      const label = STAGE_LABELS[String(stageVal)] ?? "Unknown";

      return Response.json({
        label,
        stage: stageVal,
        rows: rows.map((r) => ({
          id: r.id,
          username: r.username,
          phone: r.phone,
          walletId: r.wallet_id,
          email: r.email,
          status: r.status,
          balance: Number(r.balance),
          country: "GH",
          createdAt: new Date(r.created_at).toISOString(),
          lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
          stage: r.stage ?? null,
          blocked: r.blocked ?? false,
          depositsTotal: Number(r.deposits_total),
          withdrawalsTotal: Number(r.withdrawals_total),
        })),
        total: Number(counted[0]?.count ?? 0),
        page,
        pageSize: PAGE_SIZE,
      });
    }

    const total = await query<{ count: string }>("select count(*)::text as count from members");
    const base = Number(total[0]?.count ?? 0);

    const rows = await query<{ stage: number | null; count: string }>(`
      select stage, count(*)::text as count
        from members
       group by stage
       order by stage nulls first
    `);

    const stages = [
      { stage: null, label: "Neutral", count: 0 },
      { stage: 0, label: "In review", count: 0 },
      { stage: 1, label: "Verified", count: 0 },
      { stage: 2, label: "Trusted", count: 0 },
      { stage: 3, label: "Approved", count: 0 },
      { stage: 4, label: "VIP", count: 0 },
    ];

    for (const row of rows) {
      const entry = stages.find((s) => s.stage === row.stage);
      if (entry) entry.count = Number(row.count);
    }

    return Response.json({ stages, base });
  });
}
