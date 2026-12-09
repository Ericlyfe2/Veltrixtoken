import { ApiError, readJson, requireMember, route, str } from "@/lib/server/api";
import { queryOne } from "@/lib/server/db";
import { toTicket, type TicketRow } from "@/lib/server/mappers";

export const dynamic = "force-dynamic";

const MAX_TICKETS_PER_HOUR = 5;

/** Creates a support ticket. */
export async function POST(request: Request) {
  return route(async () => {
    const member = await requireMember();
    const body = await readJson(request);
    const subject = str(body.subject).trim();
    const message = str(body.message).trim();

    if (subject.length < 3 || subject.length > 100) throw new ApiError("Write a subject of 3 to 100 characters.");
    if (message.length < 10 || message.length > 1000) throw new ApiError("Write a message of 10 to 1,000 characters.");

    const recent = await queryOne<{ count: string }>(
      "select count(*)::text as count from tickets where member_id = $1 and created_at > now() - interval '1 hour'",
      [member.id],
    );
    if (Number(recent?.count ?? 0) >= MAX_TICKETS_PER_HOUR) {
      throw new ApiError("You have sent many tickets this hour. Try again later.", 429);
    }

    const row = await queryOne<TicketRow>(
      "insert into tickets (member_id, subject, message) values ($1, $2, $3) returning *",
      [member.id, subject, message],
    );
    if (!row) throw new ApiError("Could not save the ticket. Try again.", 500);
    return Response.json(toTicket(row));
  });
}
