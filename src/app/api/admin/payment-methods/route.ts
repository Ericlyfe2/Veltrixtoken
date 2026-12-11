import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { PaymentMethod } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  name: string;
  network: string;
  recipient_name: string;
  recipient_phone: string;
  account_ref: string;
  instructions: string;
  support_contact: string;
  confirmation_message: string;
  warning_message: string;
  sort_order: number;
  active: boolean;
}

const toMethod = (r: Row): PaymentMethod => ({
  id: r.id,
  name: r.name,
  network: r.network,
  recipientName: r.recipient_name,
  recipientPhone: r.recipient_phone,
  accountRef: r.account_ref,
  instructions: r.instructions,
  supportContact: r.support_contact,
  confirmationMessage: r.confirmation_message,
  warningMessage: r.warning_message,
  sortOrder: r.sort_order,
  active: r.active,
});

const fields = {
  name: z.string().trim().min(2).max(60),
  network: z.string().trim().max(40).default(""),
  recipientName: z.string().trim().max(80).default(""),
  recipientPhone: z.string().trim().max(20).default(""),
  accountRef: z.string().trim().max(60).default(""),
  instructions: z.string().trim().max(600).default(""),
  supportContact: z.string().trim().max(80).default(""),
  confirmationMessage: z.string().trim().max(300).default(""),
  warningMessage: z.string().trim().max(300).default(""),
  sortOrder: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
};

const createSchema = z.object(fields);
// No defaults on edit: a field that was not sent must stay as it is.
const patchSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(60).optional(),
  network: z.string().trim().max(40).optional(),
  recipientName: z.string().trim().max(80).optional(),
  recipientPhone: z.string().trim().max(20).optional(),
  accountRef: z.string().trim().max(60).optional(),
  instructions: z.string().trim().max(600).optional(),
  supportContact: z.string().trim().max(80).optional(),
  confirmationMessage: z.string().trim().max(300).optional(),
  warningMessage: z.string().trim().max(300).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  active: z.boolean().optional(),
});

/** Every payment account, shown or hidden. Admin only. */
export async function GET() {
  return route(async () => {
    await requireAdmin();
    const rows = await query<Row>("select * from payment_methods order by sort_order asc, name asc");
    return Response.json({ rows: rows.map(toMethod) });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = createSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The payment details are not valid.");
    const v = parsed.data;
    const rows = await query<Row>(
      `insert into payment_methods (name, network, recipient_name, recipient_phone, account_ref, instructions, sort_order, active,
                                    support_contact, confirmation_message, warning_message)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *`,
      [v.name, v.network, v.recipientName, v.recipientPhone, v.accountRef, v.instructions, v.sortOrder, v.active,
       v.supportContact, v.confirmationMessage, v.warningMessage],
    );
    if (!rows[0]) throw new ApiError("Could not save the payment method.", 500);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'payment_method_create', $2::uuid, $3::jsonb)`,
      [admin.id, rows[0].id, JSON.stringify({ name: v.name, phone: v.recipientPhone, active: v.active })],
    );
    return Response.json(toMethod(rows[0]));
  });
}

/** Changes a payment account. A change of the destination is always audited. */
export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The payment details are not valid.");
    const v = parsed.data;

    const before = await query<Row>("select * from payment_methods where id = $1", [v.id]);
    if (!before[0]) throw new ApiError("Payment method not found.", 404);

    const rows = await query<Row>(
      `update payment_methods set
         name = coalesce($2, name),
         network = coalesce($3, network),
         recipient_name = coalesce($4, recipient_name),
         recipient_phone = coalesce($5, recipient_phone),
         account_ref = coalesce($6, account_ref),
         instructions = coalesce($7, instructions),
         sort_order = coalesce($8, sort_order),
         active = coalesce($9, active),
         support_contact = coalesce($10, support_contact),
         confirmation_message = coalesce($11, confirmation_message),
         warning_message = coalesce($12, warning_message),
         updated_at = now()
       where id = $1 returning *`,
      [
        v.id,
        v.name ?? null,
        v.network ?? null,
        v.recipientName ?? null,
        v.recipientPhone ?? null,
        v.accountRef ?? null,
        v.instructions ?? null,
        v.sortOrder ?? null,
        v.active ?? null,
        v.supportContact ?? null,
        v.confirmationMessage ?? null,
        v.warningMessage ?? null,
      ],
    );
    if (!rows[0]) throw new ApiError("Payment method not found.", 404);

    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'payment_method_update', $2::uuid, $3::jsonb)`,
      [
        admin.id,
        v.id,
        JSON.stringify({
          before: { phone: before[0].recipient_phone, name: before[0].recipient_name, active: before[0].active },
          after: { phone: rows[0].recipient_phone, name: rows[0].recipient_name, active: rows[0].active },
        }),
      ],
    );
    return Response.json(toMethod(rows[0]));
  });
}

/** Removes a payment account. Past requests keep their own values. */
export async function DELETE(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const body = await readJson(request);
    const id = typeof body.id === "string" ? body.id : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Choose a payment method.");
    const rows = await query<{ name: string }>("delete from payment_methods where id = $1 returning name", [id]);
    if (!rows[0]) throw new ApiError("Payment method not found.", 404);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'payment_method_delete', $2::uuid, $3::jsonb)`,
      [admin.id, id, JSON.stringify({ name: rows[0].name })],
    );
    return Response.json({ ok: true });
  });
}
