import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { queryOne } from "@/lib/server/db";
import { toRequest, type RequestRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

/**
 * Approves or rejects one request. The SQL functions take a row lock, so a second
 * click cannot pay the same request twice.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await readJson(request);
    const decision = str(body.decision);
    const note = str(body.note).slice(0, 200);

    if (decision !== "approved" && decision !== "rejected") throw new ApiError("Choose approve or reject.");
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Not found.", 404);

    try {
      const fn = decision === "approved" ? "approve_request" : "reject_request";
      const row = await queryOne<RequestRow>(`select * from ${fn}($1, $2, $3)`, [id, admin.id, note || null]);
      if (!row) throw new ApiError("Not found.", 404);
      return Response.json(toRequest(row));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("already_decided")) throw new ApiError("This request has already been decided.");
      if (message.includes("request_not_found")) throw new ApiError("That request no longer exists.");
      throw error;
    }
  });
}
