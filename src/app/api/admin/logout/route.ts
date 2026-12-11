import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { signOut, withCookies } from "@/lib/server/sign-in";

export const dynamic = "force-dynamic";

/** Ends the administrator session and records it. */
export async function POST(request: Request) {
  return route(async () => {
    const admin = await requireAdmin({ allowPasswordPending: true });
    await query(
      `insert into audit_log (actor_id, action, target_id)
       values ($1::uuid, 'admin_logout', $1::uuid)`,
      [admin.id],
    );
    const result = await signOut(request);
    return withCookies({ ok: true }, result.setCookies);
  });
}
