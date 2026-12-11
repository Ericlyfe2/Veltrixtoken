import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { toPackage, type PackageRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  cedis: z.number().int().min(1).max(1_000_000),
  name: z.string().trim().max(40).optional(),
  sortOrder: z.number().int().min(0).max(1_000_000).optional(),
});

const patchSchema = z.object({
  id: z.string().uuid(),
  cedis: z.number().int().min(1).max(1_000_000).optional(),
  name: z.string().trim().max(40).optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1_000_000).optional(),
});

/** Adds a package. The amount arrives in whole cedis and is stored in pesewas. */
export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = createSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Enter a whole number of cedis between 1 and 1,000,000.");
    const { cedis, name, sortOrder } = parsed.data;
    try {
      const row = await queryOne<PackageRow>(
        "insert into packages (amount, name, sort_order) values ($1, $2, $3) returning id, amount, active, name, sort_order",
        [cedis * 100, name ?? "", sortOrder ?? cedis],
      );
      if (!row) throw new ApiError("Could not add the package.", 500);
      await query(
        `insert into audit_log (actor_id, action, target_id, detail)
         values ($1::uuid, 'package_create', $2::uuid, $3::jsonb)`,
        [admin.id, row.id, JSON.stringify({ amount: row.amount, name: row.name })],
      );
      return Response.json(toPackage(row));
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw new ApiError("A package with that amount already exists.");
      throw error;
    }
  });
}

/** Edits or hides a package. Past requests keep their own amount, so history stays true. */
export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The package change is not valid.");
    const { id, cedis, name, active, sortOrder } = parsed.data;

    const before = await queryOne<PackageRow>("select id, amount, active, name, sort_order from packages where id = $1", [id]);
    if (!before) throw new ApiError("Package not found.", 404);

    const rows = await query<PackageRow>(
      `update packages set
         amount = coalesce($2, amount),
         name = coalesce($3, name),
         active = coalesce($4, active),
         sort_order = coalesce($5, sort_order)
       where id = $1 returning id, amount, active, name, sort_order`,
      [id, cedis === undefined ? null : cedis * 100, name ?? null, active ?? null, sortOrder ?? null],
    ).catch((error: { code?: string }) => {
      if (error.code === "23505") throw new ApiError("A package with that amount already exists.");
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

/** Removes a package. Older requests keep their own amount, so nothing breaks. */
export async function DELETE(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const body = await readJson(request);
    const id = typeof body.id === "string" ? body.id : "";
    if (!/[0-9a-f-]{36}/i.test(id)) throw new ApiError("Choose a package.");
    const rows = await query<PackageRow>("delete from packages where id = $1 returning id, amount, active", [id]);
    if (!rows[0]) throw new ApiError("Package not found.", 404);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'package_delete', $2::uuid, $3::jsonb)`,
      [admin.id, id, JSON.stringify({ amount: rows[0].amount })],
    );
    return Response.json({ ok: true });
  });
}
