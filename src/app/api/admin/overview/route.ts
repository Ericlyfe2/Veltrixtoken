import { requireAdmin, route } from "@/lib/server/api";
import { adminData } from "@/lib/server/data";

export const dynamic = "force-dynamic";

/** Queue, packages, members, tickets and settings in one response (admins only). */
export async function GET() {
  return route(async () => {
    await requireAdmin();
    return Response.json(await adminData());
  });
}
