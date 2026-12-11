import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import type { Faq } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  active: boolean;
}

const toFaq = (r: Row): Faq => ({ id: r.id, question: r.question, answer: r.answer, sortOrder: r.sort_order, active: r.active });

const question = z.string().trim().min(5, "The question needs at least 5 characters.").max(200);
const answer = z.string().trim().min(5, "The answer needs at least 5 characters.").max(1000);
const sortOrder = z.number().int().min(0).max(999);

const createSchema = z.object({ question, answer, sortOrder: sortOrder.default(0), active: z.boolean().default(true) });
const patchSchema = z.object({
  id: z.string().uuid(),
  question: question.optional(),
  answer: answer.optional(),
  sortOrder: sortOrder.optional(),
  active: z.boolean().optional(),
});

const audit = (adminId: string, action: string, id: string, detail: unknown) =>
  query(`insert into audit_log (actor_id, action, target_id, detail) values ($1::uuid, $2::text, $3::uuid, $4::jsonb)`, [
    adminId,
    action,
    id,
    JSON.stringify(detail),
  ]);

export async function GET() {
  return route(async () => {
    await requireAdmin();
    const rows = await query<Row>("select * from faqs order by sort_order asc, created_at asc");
    return Response.json({ rows: rows.map(toFaq) });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = createSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The question is not valid.");
    const v = parsed.data;
    const [row] = await query<Row>(
      "insert into faqs (question, answer, sort_order, active) values ($1, $2, $3, $4) returning *",
      [v.question, v.answer, v.sortOrder, v.active],
    );
    if (!row) throw new ApiError("Could not save the question.", 500);
    await audit(admin.id, "faq_create", row.id, { question: row.question });
    return Response.json(toFaq(row));
  });
}

export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The change is not valid.");
    const v = parsed.data;
    const [row] = await query<Row>(
      `update faqs set question = coalesce($2, question), answer = coalesce($3, answer),
              sort_order = coalesce($4, sort_order), active = coalesce($5, active), updated_at = now()
        where id = $1 returning *`,
      [v.id, v.question ?? null, v.answer ?? null, v.sortOrder ?? null, v.active ?? null],
    );
    if (!row) throw new ApiError("Question not found.", 404);
    await audit(admin.id, "faq_update", row.id, v);
    return Response.json(toFaq(row));
  });
}

export async function DELETE(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = z.object({ id: z.string().uuid() }).safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Choose a question.");
    const [row] = await query<Row>("delete from faqs where id = $1 returning *", [parsed.data.id]);
    if (!row) throw new ApiError("Question not found.", 404);
    await audit(admin.id, "faq_delete", row.id, { question: row.question, answer: row.answer });
    return Response.json({ ok: true });
  });
}
