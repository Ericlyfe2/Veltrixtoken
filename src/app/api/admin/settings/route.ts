import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { readSettings } from "@/lib/server/data";
import { MAX_DEPOSIT_MULTIPLIER, MIN_DEPOSIT_MULTIPLIER } from "@/lib/wallet/promotion";
import type { Settings } from "@/lib/wallet/types";

export const dynamic = "force-dynamic";

const int = (value: unknown): number | null => (typeof value === "number" && Number.isInteger(value) ? value : null);
const bool = (value: unknown): boolean | null => (typeof value === "boolean" ? value : null);

/**
 * Saves the platform settings. Every change is written to the audit log in the same
 * transaction as the settings row, and only an administrator can reach this route.
 */
export async function PUT(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const body = await readJson(request);
    const current = await readSettings();

    const instructions = body.paymentInstructions === undefined ? current.paymentInstructions : str(body.paymentInstructions).trim().slice(0, 600);
    const rawWhatsapp = body.whatsappNumber === undefined ? current.whatsappNumber : str(body.whatsappNumber);
    const digits = rawWhatsapp.replace(/[^\d]/g, "");
    if (rawWhatsapp.trim() && (digits.length < 10 || digits.length > 15)) {
      throw new ApiError("Enter the WhatsApp number with its country code, like 233241234567.");
    }

    const supportEmail = body.supportEmail === undefined ? current.supportEmail : str(body.supportEmail).trim().slice(0, 120);
    if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) throw new ApiError("Enter a valid support email address.");

    const withdrawMin = body.withdrawMin === undefined ? current.withdrawMin : int(body.withdrawMin);
    const withdrawMax = body.withdrawMax === undefined ? current.withdrawMax : int(body.withdrawMax);
    if (withdrawMin === null || withdrawMax === null) throw new ApiError("Enter whole pesewas for the withdrawal limits.");
    if (withdrawMin < 100) throw new ApiError("The smallest withdrawal must be at least GH₵ 1.");
    if (withdrawMax > 100_000_000) throw new ApiError("The largest withdrawal is too high.");
    if (withdrawMin > withdrawMax) throw new ApiError("The smallest withdrawal cannot be more than the largest.");

    const maintenanceMode = body.maintenanceMode === undefined ? current.maintenanceMode : bool(body.maintenanceMode);
    const promotionEnabled = body.promotionEnabled === undefined ? current.promotionEnabled : bool(body.promotionEnabled);
    if (maintenanceMode === null || promotionEnabled === null) throw new ApiError("Choose a valid on or off value.");

    const maintenanceMessage = body.maintenanceMessage === undefined ? current.maintenanceMessage : str(body.maintenanceMessage).trim().slice(0, 300);
    const announcement = body.announcement === undefined ? current.announcement : str(body.announcement).trim().slice(0, 300);

    let multiplier = current.depositMultiplier;
    if (body.depositMultiplier !== undefined) {
      const value = body.depositMultiplier;
      if (typeof value !== "number" || !Number.isInteger(value) || value < MIN_DEPOSIT_MULTIPLIER || value > MAX_DEPOSIT_MULTIPLIER) {
        throw new ApiError(`Enter a whole number from ${MIN_DEPOSIT_MULTIPLIER} to ${MAX_DEPOSIT_MULTIPLIER} for the deposit rate.`);
      }
      multiplier = value;
    }

    const after: Settings = {
      paymentInstructions: instructions,
      whatsappNumber: digits,
      depositMultiplier: multiplier,
      promotionEnabled,
      supportEmail,
      withdrawMin,
      withdrawMax,
      maintenanceMode,
      maintenanceMessage,
      announcement,
    };

    const promotionChanged = multiplier !== current.depositMultiplier || promotionEnabled !== current.promotionEnabled;

    // One statement, so the settings row and the audit entry cannot disagree.
    await query(
      `with saved as (
         update settings
            set payment_instructions = $1, whatsapp_number = $2, deposit_multiplier = $3,
                promotion_enabled = $4, support_email = $5, withdraw_min = $6, withdraw_max = $7,
                maintenance_mode = $8, maintenance_message = $9, announcement = $10
          where id = true
          returning id
       ), logged as (
         insert into audit_log (actor_id, action, detail)
         values ($11::uuid, $12::text, $13::jsonb)
       )
       select id from saved`,
      [
        after.paymentInstructions,
        after.whatsappNumber,
        after.depositMultiplier,
        after.promotionEnabled,
        after.supportEmail,
        after.withdrawMin,
        after.withdrawMax,
        after.maintenanceMode,
        after.maintenanceMessage,
        after.announcement,
        admin.id,
        promotionChanged ? "update_promotion" : "update_settings",
        JSON.stringify({ before: current, after }),
      ],
    );

    return Response.json(await readSettings());
  });
}
