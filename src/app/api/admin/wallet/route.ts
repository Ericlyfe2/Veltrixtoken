import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  memberId: z.string().uuid(),
  kind: z.enum(["credit", "debit"]),
  /** Cedis as typed by the administrator, e.g. 100 or 12.5. */
  amount: z.number().positive().max(1_000_000),
  reason: z.string().trim().min(3, "Give a reason of at least 3 characters.").max(300),
  key: z.string().min(8).max(80),
});

interface AdjustmentRow {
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
  member_name?: string | null;
  admin_name?: string | null;
}

const toAdjustment = (a: AdjustmentRow) => ({
  id: a.id,
  ref: a.ref,
  memberId: a.member_id,
  memberName: a.member_name ?? undefined,
  adminId: a.admin_id,
  kind: a.kind,
  amount: a.amount,
  balanceBefore: a.balance_before,
  balanceAfter: a.balance_after,
  reason: a.reason,
  createdAt: new Date(a.created_at).toISOString(),
});

/** The adjustment ledger, newest first. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
    const like = q ? `%${q}%` : "";
    const rows = await query<AdjustmentRow>(
      `select w.*, m.username as member_name, a.username as admin_name
         from wallet_adjustments w
         join members m on m.id = w.member_id
         left join members a on a.id = w.admin_id
        where ($1::text = '' or m.username ilike $1 or w.ref ilike $1 or w.reason ilike $1)
        order by w.created_at desc
        limit 100`,
      [like],
    );
    return Response.json({ rows: rows.map(toAdjustment) });
  });
}

/**
 * Credits or debits one wallet. The SQL function locks the member row, keeps the
 * before/after balances and refuses a repeated idempotency key.
 */
export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The adjustment is not valid.");
    const { memberId, kind, amount, reason, key } = parsed.data;

    const pesewas = Math.round(amount * 100);
    if (!Number.isInteger(pesewas) || pesewas <= 0) throw new ApiError("Enter an amount in cedis, like 100 or 12.50.");
    if (pesewas > 100_000_000) throw new ApiError("That amount is too large.");

    try {
      const row = await queryOne<AdjustmentRow>("select * from adjust_wallet($1::uuid, $2::uuid, $3::text, $4::integer, $5::text, $6::text)", [
        memberId,
        admin.id,
        kind,
        pesewas,
        reason,
        key,
      ]);
      if (!row) throw new ApiError("Could not save the adjustment.", 500);
      return Response.json(toAdjustment(row));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("insufficient_balance")) throw new ApiError("The member does not have that much money.");
      if (message.includes("member_not_found")) throw new ApiError("Member not found.", 404);
      if (message.includes("reason_required")) throw new ApiError("Give a reason for the adjustment.");
      if (message.includes("bad_amount")) throw new ApiError("Enter an amount greater than zero.");
      throw error;
    }
  });
}
