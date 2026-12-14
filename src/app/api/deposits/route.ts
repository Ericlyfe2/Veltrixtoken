import { ApiError, requireMember, route, str } from "@/lib/server/api";
import { countRecent, recordEvent } from "@/lib/server/limits";
import { query, queryOne } from "@/lib/server/db";
import { readSettings } from "@/lib/server/data";
import { requestRef, screenshotKey } from "@/lib/server/ids";
import { toRequest, type PackageRow, type RequestRow } from "@/lib/server/mappers";
import { verifyPin } from "@/lib/server/pin";
import { putScreenshot } from "@/lib/server/storage";
import { MAX_SCREENSHOT_BYTES, SCREENSHOT_TYPES, normalizePhone, normalizeToken, validatePin } from "@/lib/wallet/validate";

export const dynamic = "force-dynamic";

const MAX_DEPOSITS_PER_HOUR = 10;

/** Submits a deposit: package, token number, secret code, phone, screenshot. */
export async function POST(request: Request) {
  return route(async () => {
    const member = await requireMember();
    if ((await readSettings()).maintenanceMode) throw new ApiError("Deposits are paused for maintenance. Try again later.", 503);

    // An administrator can stop one account from paying in, without deleting anything.
    if (member.status === "suspended") throw new ApiError("This account is suspended. Contact support.", 403);
    if (member.can_deposit === false) throw new ApiError("Deposits are turned off for this account. Contact support.", 403);

    if ((await countRecent(`pin:${member.id}`, 15)) >= 5) {
      throw new ApiError("Too many wrong secret codes. Wait 15 minutes and try again.", 429);
    }
    if ((await countRecent(`deposit:${member.id}`, 60)) >= MAX_DEPOSITS_PER_HOUR) {
      throw new ApiError("You have sent many deposits this hour. Try again later.", 429);
    }

    const form = await request.formData();
    const packageId = str(form.get("packageId"));
    const token = normalizeToken(str(form.get("tokenNumber")));
    const pin = str(form.get("pin"));
    const phone = normalizePhone(str(form.get("phone")));
    const file = form.get("screenshot");

    // A missing or malformed id is a bad choice, not a server fault.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(packageId)) {
      throw new ApiError("Choose one of the deposit packages.");
    }
    const pkg = await queryOne<PackageRow>(
      "select id, pay_amount, credit_amount, label, description, order_index, is_shown from packages where id = $1 and is_shown = true",
      [packageId],
    );
    if (!pkg) throw new ApiError("Choose one of the deposit packages.");
    if (pkg.credit_amount < pkg.pay_amount) throw new ApiError("That package is not configured correctly.", 500);
    const payAmount = pkg.pay_amount;
    const creditAmount = pkg.credit_amount;
    const promoCredit = creditAmount - payAmount;
    if (!token) throw new ApiError("The token number must be exactly 12 letters or digits.");
    const pinError = validatePin(pin);
    if (pinError) throw new ApiError(pinError);
    if (!phone) throw new ApiError("Enter the 10-digit phone number you paid with.");
    if (!(file instanceof File) || file.size === 0) throw new ApiError("Attach a screenshot of your payment.");
    if (!SCREENSHOT_TYPES.includes(file.type)) throw new ApiError("Choose a JPG, PNG or WEBP picture.");
    if (file.size > MAX_SCREENSHOT_BYTES) throw new ApiError("That picture is larger than 5MB. Choose a smaller one.");

    if (!verifyPin(pin, member.pin_hash)) {
      await recordEvent(`pin:${member.id}`);
      throw new ApiError("That secret code is not correct.");
    }

    let row: RequestRow | null = null;
    try {
      row = await queryOne<RequestRow>(
        // The package values are snapshotted here. A later package edit never
        // changes a request that is already pending.
        `insert into requests (ref, member_id, type, status, amount, credit, bonus, promo_credit, multiplier, phone, token_number)
         values ($1, $2, 'deposit', 'pending', $3, $4, $5, $5, 1, $6, $7)
         returning *`,
        [requestRef("DEP"), member.id, payAmount, creditAmount, promoCredit, phone, token],
      );
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        throw new ApiError("This token number has already been submitted.");
      }
      throw error;
    }
    if (!row) throw new ApiError("Could not save the deposit. Try again.", 500);

    // The picture leaves the browser now. Only the key is kept in the database.
    const key = screenshotKey(member.id);
    try {
      await putScreenshot(key, Buffer.from(await file.arrayBuffer()), "image/jpeg");
      const updated = await queryOne<RequestRow>("update requests set screenshot_key = $1 where id = $2 returning *", [key, row.id]);
      if (updated) row = updated;
    } catch (error) {
      await query("delete from requests where id = $1", [row.id]);
      console.error("[deposit upload]", error instanceof Error ? error.message : error);
      throw new ApiError("The screenshot could not be uploaded. Try again.", 500);
    }

    await recordEvent(`deposit:${member.id}`);
    await query("insert into audit_log (actor_id, action, target_id, detail) values ($1, 'create_deposit', $2, $3)", [
      member.id,
      row.id,
      JSON.stringify({ amount: row.amount, credit: row.credit, promo_credit: row.promo_credit }),
    ]);

    return Response.json(toRequest(row));
  });
}
