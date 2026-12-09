import { ApiError, requireAdmin, route } from "@/lib/server/api";
import { queryOne } from "@/lib/server/db";
import { signedScreenshotUrl } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

/** Returns a short-lived signed URL for a private screenshot. Admins only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    await requireAdmin();
    const { id } = await params;
    const row = await queryOne<{ screenshot_key: string | null }>(
      "select screenshot_key from requests where id = $1",
      [id],
    );
    if (!row?.screenshot_key) throw new ApiError("No screenshot for this request.", 404);
    return Response.json({ url: await signedScreenshotUrl(row.screenshot_key, 60) });
  });
}
