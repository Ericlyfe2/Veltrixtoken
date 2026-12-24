import { ApiError, readJson, requireAdmin, route, str } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { toRequest, type RequestRow } from "@/lib/server/mappers";
import { STAGE_PROMOTE_THRESHOLD } from "@/lib/wallet/stages";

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

      // Auto-promote: when a deposit approval pushes total deposits past the
      // threshold and the member has no stage yet, promote to stage 0.
      if (decision === "approved" && row.type === "deposit") {
        await autoPromoteStage(row.member_id);
      }

      return Response.json(toRequest(row));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("already_decided")) throw new ApiError("This request has already been decided.");
      if (message.includes("request_not_found")) throw new ApiError("That request no longer exists.");
      throw error;
    }
  });
}

async function autoPromoteStage(memberId: string) {
  const rows = await query<{ stage: number | null; total: string }>(
    `select m.stage,
            coalesce((select sum(amount) from requests where member_id = m.id and type = 'deposit' and status = 'approved'), 0)::text as total
       from members m where m.id = $1`,
    [memberId],
  );
  const row = rows[0];
  if (!row) return;
  if (row.stage !== null) return;
  if (Number(row.total) >= STAGE_PROMOTE_THRESHOLD) {
    await query("update members set stage = 0 where id = $1 and stage is null", [memberId]);
  }
}
