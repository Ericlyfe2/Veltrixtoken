import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export interface StageCounts {
  stage: number | null;
  count: number;
  label: string;
}

export async function GET() {
  return route(async () => {
    await requireAdmin();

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
