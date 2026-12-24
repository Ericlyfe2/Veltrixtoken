import { ApiError, readJson, requireMember, route, str } from "@/lib/server/api";
import { requestRef } from "@/lib/server/ids";
import { toRequest, type RequestRow } from "@/lib/server/mappers";
import { verifyPin } from "@/lib/server/pin";
import { countRecent, recordEvent } from "@/lib/server/limits";
import { normalizePhone, validatePin } from "@/lib/wallet/validate";
import { readSettings } from "@/lib/server/data";
import { query } from "@/lib/server/db";
import { normalizeStage, STAGE_MIN_WITHDRAW, WITHDRAW_DEPOSIT_RATIO } from "@/lib/wallet/stages";

export const dynamic = "force-dynamic";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

/** Requests a withdrawal. The SQL function holds the amount and refuses more than the balance. */
export async function POST(request: Request) {
  return route(async () => {
    const member = await requireMember();
    if ((await readSettings()).maintenanceMode) throw new ApiError("Withdrawals are paused for maintenance. Try again later.", 503);

    if (member.status === "suspended") throw new ApiError("This account is suspended. Contact support.", 403);
    if (member.can_withdraw === false) throw new ApiError("Withdrawals are turned off for this account. Contact support.", 403);

    if ((await countRecent(`pin:${member.id}`, 15)) >= 5) {
      throw new ApiError("Too many wrong secret codes. Wait 15 minutes and try again.", 429);
    }

    const body = await readJson(request);
    const amount = body.amount;
    const phone = normalizePhone(str(body.phone));
    const network = str(body.network);
    const pin = str(body.pin);

    if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new ApiError("Enter an amount greater than zero.");
    }
    if (!phone) throw new ApiError("Enter the 10-digit phone number for the payout.");
    if (!NETWORKS.includes(network)) throw new ApiError("Choose a payout network.");

    const settings = await readSettings();

    // ── Stage-based withdrawal gates (ordered as in stage.md §4.3) ──

    const stage = normalizeStage(member.stage);

    // 1. Blocked gate (first) — except stage 3 where it comes after deposit ratio
    if (member.blocked && stage !== 3) {
      throw new ApiError(
        "Your account is blocked from withdrawals. Make a deposit and contact support to have it reviewed.",
        403,
      );
    }

    // 2. Stage gate — neutral, 0 or 1 cannot withdraw
    if (stage === null || stage === 0 || stage === 1) {
      throw new ApiError(
        "Your account needs a qualifying deposit verified by an administrator before you can withdraw.",
        403,
      );
    }

    // 3. Stage-specific minimum
    const stageMin = STAGE_MIN_WITHDRAW[stage] ?? settings.withdrawMin;
    if (amount < stageMin) {
      throw new ApiError(`The minimum withdrawal at your current stage is GH₵ ${(stageMin / 100).toFixed(2)}.`);
    }

    // 4. Global max per transaction
    if (amount > settings.withdrawMax) throw new ApiError(`The largest withdrawal is GH₵ ${(settings.withdrawMax / 100).toFixed(2)}.`);

    // 5. Deposit-ratio gate (10%)
    const depositRows = await query<{ total: string }>(
      "select coalesce(sum(amount), 0)::text as total from requests where member_id = $1 and type = 'deposit' and status = 'approved'",
      [member.id],
    );
    const totalDeposited = Number(depositRows[0]?.total ?? 0);
    const requiredDeposit = Math.round(amount * WITHDRAW_DEPOSIT_RATIO);
    if (totalDeposited < requiredDeposit) {
      const shortfall = requiredDeposit - totalDeposited;
      throw new ApiError(
        `You need at least GH₵ ${(requiredDeposit / 100).toFixed(2)} in approved deposits to withdraw this amount. ` +
        `You have GH₵ ${(totalDeposited / 100).toFixed(2)} — deposit GH₵ ${(shortfall / 100).toFixed(2)} more.`,
      );
    }

    // 6. Stage 3 blocked lock (comes after deposit ratio passes)
    if (member.blocked) {
      throw new ApiError(
        "Your account is blocked from withdrawals. Contact support to have your account reviewed.",
        403,
      );
    }

    // ── Standard validation ──

    const pinError = validatePin(pin);
    if (pinError) throw new ApiError(pinError);

    if (!verifyPin(pin, member.pin_hash)) {
      await recordEvent(`pin:${member.id}`);
      throw new ApiError("That secret code is not correct.");
    }

    try {
      const rows = await queryWithdrawal(member.id, amount, phone, network);
      return Response.json(toRequest(rows));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("insufficient_balance")) throw new ApiError("That is more than your available balance.");
      throw error;
    }
  });
}

async function queryWithdrawal(memberId: string, amount: number, phone: string, network: string): Promise<RequestRow> {
  const { queryOne } = await import("@/lib/server/db");
  const row = await queryOne<RequestRow>("select * from create_withdrawal($1, $2, $3, $4, $5)", [
    memberId,
    amount,
    phone,
    network,
    requestRef("WDR"),
  ]);
  if (!row) throw new Error("withdrawal_not_created");
  return row;
}
