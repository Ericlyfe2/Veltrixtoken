import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { readSettings } from "@/lib/server/data";
import { MAX_DEPOSIT_MULTIPLIER, MIN_DEPOSIT_MULTIPLIER } from "@/lib/wallet/promotion";

export const dynamic = "force-dynamic";

/**
 * Saves the payment instructions, the WhatsApp number and the deposit promotion.
 * Only an administrator can reach this route, and a change of the promotion is
 * written to the audit log.
 */
export async function PUT(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const body = await readJson(request);
    const instructions = str(body.paymentInstructions).trim().slice(0, 600);
    const raw = str(body.whatsappNumber);
    const digits = raw.replace(/[^\d]/g, "");
    if (raw.trim() && (digits.length < 10 || digits.length > 15)) {
      throw new ApiError("Enter the WhatsApp number with its country code, like 233241234567.");
    }

    const current = await readSettings();

    let multiplier = current.depositMultiplier;
    if (body.depositMultiplier !== undefined) {
      const value = body.depositMultiplier;
      if (
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < MIN_DEPOSIT_MULTIPLIER ||
        value > MAX_DEPOSIT_MULTIPLIER
      ) {
        throw new ApiError(
          `Enter a whole number from ${MIN_DEPOSIT_MULTIPLIER} to ${MAX_DEPOSIT_MULTIPLIER} for the deposit rate.`,
        );
      }
      multiplier = value;
    }

    let enabled = current.promotionEnabled;
    if (body.promotionEnabled !== undefined) {
      if (typeof body.promotionEnabled !== "boolean") throw new ApiError("Choose whether the promotion is on.");
      enabled = body.promotionEnabled;
    }

    const promotionChanged = multiplier !== current.depositMultiplier || enabled !== current.promotionEnabled;

    if (promotionChanged) {
      // One statement, so the settings row and the audit entry cannot disagree.
      await query(
        `with saved as (
           update settings
              set payment_instructions = $1, whatsapp_number = $2,
                  deposit_multiplier = $3, promotion_enabled = $4
            where id = true
            returning id
         ), logged as (
           insert into audit_log (actor_id, action, detail)
           values ($5::uuid, 'update_promotion',
                   jsonb_build_object('from_multiplier', $6::integer, 'to_multiplier', $3::integer,
                                      'from_enabled', $7::boolean, 'to_enabled', $4::boolean))
         )
         select id from saved`,
        [instructions, digits, multiplier, enabled, admin.id, current.depositMultiplier, current.promotionEnabled],
      );
    } else {
      await query("update settings set payment_instructions = $1, whatsapp_number = $2 where id = true", [
        instructions,
        digits,
      ]);
    }

    return Response.json(await readSettings());
  });
}
