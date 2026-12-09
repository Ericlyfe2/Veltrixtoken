import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { toPackage, type PackageRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

/** Adds a package. The amount arrives in whole cedis and is stored in pesewas. */
export async function POST(request: Request) {
  return route(async () => {
    await requireAdmin();
    const body = await readJson(request);
    const cedis = body.cedis;
    if (typeof cedis !== "number" || !Number.isInteger(cedis) || cedis < 1 || cedis > 1_000_000) {
      throw new ApiError("Enter a whole number of cedis between 1 and 1,000,000.");
    }
    try {
      const row = await queryOne<PackageRow>(
        "insert into packages (amount) values ($1) returning id, amount, active",
        [cedis * 100],
      );
      if (!row) throw new ApiError("Could not add the package.", 500);
      return Response.json(toPackage(row));
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw new ApiError("A package with that amount already exists.");
      throw error;
    }
  });
}

/** Shows or hides a package. */
export async function PATCH(request: Request) {
  return route(async () => {
    await requireAdmin();
    const body = await readJson(request);
    const id = str(body.id);
    const active = body.active;
    if (!id || typeof active !== "boolean") throw new ApiError("Choose a package and a state.");
    const rows = await query("update packages set active = $2 where id = $1 returning id", [id, active]);
    if (rows.length === 0) throw new ApiError("Package not found.", 404);
    return Response.json({ ok: true });
  });
}

/** Removes a package. Older requests keep their own amount, so nothing breaks. */
export async function DELETE(request: Request) {
  return route(async () => {
    await requireAdmin();
    const body = await readJson(request);
    const id = str(body.id);
    if (!id) throw new ApiError("Choose a package.");
    await query("delete from packages where id = $1", [id]);
    return Response.json({ ok: true });
  });
}
