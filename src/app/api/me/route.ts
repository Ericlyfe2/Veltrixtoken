import { ApiError, route } from "@/lib/server/api";
import { memberData } from "@/lib/server/data";
import { memberRow, sessionUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** The signed-in member and everything the member screens show. */
export async function GET() {
  return route(async () => {
    const user = await sessionUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    const member = await memberRow();
    // Signed in, but no wallet row yet: the browser finishes setup at /api/profile.
    if (!member) return Response.json({ needsProfile: true }, { status: 409 });
    return Response.json(await memberData(member));
  });
}
