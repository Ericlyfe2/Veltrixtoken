import { requireAdmin, route } from "@/lib/server/api";

export const dynamic = "force-dynamic";

/** Who is signed in, and whether the first password must still be changed. */
export async function GET() {
  return route(async () => {
    const admin = await requireAdmin({ allowPasswordPending: true });
    return Response.json({
      id: admin.id,
      username: admin.username,
      phone: admin.phone,
      email: admin.email,
      mustChangePassword: admin.must_change_password ?? false,
    });
  });
}
