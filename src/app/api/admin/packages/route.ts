import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { toPackage, type PackageRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

const PACKAGE_COLUMNS = "id, pay_amount, credit_amount, label, description, order_index, is_shown, created_at, updated_at";

const MAX_PAY = 100_000_000; // GH₵ 1,000,000 in pesewas
const MAX_CREDIT = 1_000_000_000; // GH₵ 10,000,000 in pesewas

const amountInput = {
  payPesewas: z.number().int().min(1).max(MAX_PAY).optional(),
  creditPesewas: z.number().int().min(1).max(MAX_CREDIT).optional(),
  payCedis: z.number().finite().min(0.01).max(MAX_PAY / 100).optional(),
  creditCedis: z.number().finite().min(0.01).max(MAX_CREDIT / 100).optional(),
  // Older callers send the pay amount as `cedis`.
  cedis: z.number().finite().min(0.01).max(MAX_PAY / 100).optional(),
  // Older callers send pesewas as `creditAmount`.
  creditAmount: z.number().int().min(1).max(MAX_CREDIT).optional(),
};

const createSchema = z
  .object({
    ...amountInput,
    label: z.string().trim().max(40).optional(),
    description: z.string().trim().max(500).optional(),
    orderIndex: z.number().int().min(0).max(1_000_000).optional(),
    // Older names.
    name: z.string().trim().max(40).optional(),
    sortOrder: z.number().int().min(0).max(1_000_000).optional(),
    isShown: z.boolean().optional(),
    active: z.boolean().optional(),
  })
  .strict();

const patchSchema = z
  .object({
    id: z.string().uuid(),
    ...amountInput,
    label: z.string().trim().max(40).optional(),
    description: z.string().trim().max(500).optional(),
    orderIndex: z.number().int().min(0).max(1_000_000).optional(),
    isShown: z.boolean().optional(),
    name: z.string().trim().max(40).optional(),
    sortOrder: z.number().int().min(0).max(1_000_000).optional(),
    active: z.boolean().optional(),
  })
  .strict();

/** Converts a cedis value to whole pesewas and refuses sub-pesewa precision. */
function cedisToPesewas(value: number, field: string): number {
  const scaled = value * 100;
  const rounded = Math.round(scaled);
  if (Math.abs(scaled - rounded) > 1e-6) {
    throw new ApiError(`${field} can have at most two decimal places.`);
  }
  return rounded;
}

function resolvePay(input: z.infer<typeof createSchema> | z.infer<typeof patchSchema>): number | undefined {
  if (input.payPesewas !== undefined) return input.payPesewas;
  if (input.payCedis !== undefined) return cedisToPesewas(input.payCedis, "The payment amount");
  if (input.cedis !== undefined) return cedisToPesewas(input.cedis, "The payment amount");
  return undefined;
}

function resolveCredit(input: z.infer<typeof createSchema> | z.infer<typeof patchSchema>): number | undefined {
  if (input.creditPesewas !== undefined) return input.creditPesewas;
  if (input.creditCedis !== undefined) return cedisToPesewas(input.creditCedis, "The credit amount");
  if (input.creditAmount !== undefined) return input.creditAmount;
  return undefined;
}

function validateSplit(pay: number, credit: number) {
  if (!Number.isSafeInteger(pay) || pay < 1 || pay > MAX_PAY) {
    throw new ApiError("The payment amount must be between GH₵ 0.01 and GH₵ 1,000,000.");
  }
  if (!Number.isSafeInteger(credit) || credit < 1 || credit > MAX_CREDIT) {
    throw new ApiError("The credit amount must be between GH₵ 0.01 and GH₵ 10,000,000.");
  }
  if (credit < pay) {
    throw new ApiError("The credit amount must be at least the payment amount.");
  }
}

/** Adds a package. Pay and credit are independent; the difference is promo credit. */
export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = createSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "Enter valid package amounts.");
    const data = parsed.data;
    const pay = resolvePay(data);
    if (pay === undefined) throw new ApiError("Enter the amount the member pays.");
    const credit = resolveCredit(data) ?? pay;
    validateSplit(pay, credit);

    const label = data.label ?? data.name ?? "";
    const description = data.description ?? "";
    const orderIndex = data.orderIndex ?? data.sortOrder ?? 0;
    const isShown = data.isShown ?? data.active ?? true;

    try {
      const row = await queryOne<PackageRow>(
        `insert into packages (amount, credit_amount, name, description, sort_order, active)
         values ($1, $2, $3, $4, $5, $6)
         returning ${PACKAGE_COLUMNS}`,
        [pay, credit, label, description, orderIndex, isShown],
      );
      if (!row) throw new ApiError("Could not add the package.", 500);
      await query(
        `insert into audit_log (actor_id, action, target_id, detail)
         values ($1::uuid, 'package_create', $2::uuid, $3::jsonb)`,
        [admin.id, row.id, JSON.stringify({ payAmount: row.pay_amount, creditAmount: row.credit_amount, label: row.label })],
      );
      return Response.json(toPackage(row));
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw new ApiError("A package with that payment and credit amount already exists.");
      throw error;
    }
  });
}

/** Edits a package. Past requests keep their own snapshot, so history stays true. */
export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The package change is not valid.");
    const data = parsed.data;
    const { id } = data;

    const before = await queryOne<PackageRow>(`select ${PACKAGE_COLUMNS} from packages where id = $1`, [id]);
    if (!before) throw new ApiError("Package not found.", 404);

    const pay = resolvePay(data);
    const credit = resolveCredit(data);
    validateSplit(pay ?? before.pay_amount, credit ?? before.credit_amount);

    const label = data.label ?? data.name;
    const orderIndex = data.orderIndex ?? data.sortOrder;
    const isShown = data.isShown ?? data.active;

    const rows = await query<PackageRow>(
      `update packages set
         amount = coalesce($2, amount),
         credit_amount = coalesce($3, credit_amount),
         name = coalesce($4, name),
         description = coalesce($5, description),
         active = coalesce($6, active),
         sort_order = coalesce($7, sort_order),
         updated_at = now()
       where id = $1 returning ${PACKAGE_COLUMNS}`,
      [
        id,
        pay ?? null,
        credit ?? null,
        label ?? null,
        data.description ?? null,
        isShown ?? null,
        orderIndex ?? null,
      ],
    ).catch((error: { code?: string }) => {
      if (error.code === "23505") throw new ApiError("A package with that payment and credit amount already exists.");
      throw error;
    });
    const row = rows[0];
    if (!row) throw new ApiError("Package not found.", 404);

    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'package_update', $2::uuid, $3::jsonb)`,
      [admin.id, id, JSON.stringify({ before, after: row })],
    );
    return Response.json(toPackage(row));
  });
}

/** Removes a package. Older requests keep their own snapshot, so nothing breaks. */
export async function DELETE(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const body = await readJson(request);
    const id = typeof body.id === "string" ? body.id : "";
    if (!/[0-9a-f-]{36}/i.test(id)) throw new ApiError("Choose a package.");
    const rows = await query<PackageRow>(
      `delete from packages where id = $1 returning ${PACKAGE_COLUMNS}`,
      [id],
    );
    if (!rows[0]) throw new ApiError("Package not found.", 404);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'package_delete', $2::uuid, $3::jsonb)`,
      [admin.id, id, JSON.stringify({ payAmount: rows[0].pay_amount, creditAmount: rows[0].credit_amount, label: rows[0].label })],
    );
    return Response.json({ ok: true });
  });
}
