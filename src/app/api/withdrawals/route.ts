import { ApiError, readJson, requireMember, route, str } from "@/lib/server/api";
import { requestRef } from "@/lib/server/ids";
import { toRequest, type RequestRow } from "@/lib/server/mappers";
import { verifyPin } from "@/lib/server/pin";
import { countRecent, recordEvent } from "@/lib/server/limits";
import { normalizePhone, validatePin } from "@/lib/wallet/validate";
import { readSettings } from "@/lib/server/data";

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

    // The administrator sets the smallest and largest withdrawal in Settings.
    const settings = await readSettings();
    if (amount < settings.withdrawMin) throw new ApiError(`The smallest withdrawal is ${(settings.withdrawMin / 100).toFixed(2)} cedis.`);
    if (amount > settings.withdrawMax) throw new ApiError(`The largest withdrawal is ${(settings.withdrawMax / 100).toFixed(2)} cedis.`);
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
