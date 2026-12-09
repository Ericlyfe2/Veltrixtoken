import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { readSettings } from "@/lib/server/data";

export const dynamic = "force-dynamic";

/** Saves the payment instructions and the WhatsApp number shown to members. */
export async function PUT(request: Request) {
  return route(async () => {
    await requireAdmin();
    const body = await readJson(request);
    const instructions = str(body.paymentInstructions).trim().slice(0, 600);
    const raw = str(body.whatsappNumber);
    const digits = raw.replace(/[^\d]/g, "");
    if (raw.trim() && (digits.length < 10 || digits.length > 15)) {
      throw new ApiError("Enter the WhatsApp number with its country code, like 233241234567.");
    }
    await query("update settings set payment_instructions = $1, whatsapp_number = $2 where id = true", [
      instructions,
      digits,
    ]);
    return Response.json(await readSettings());
  });
}
