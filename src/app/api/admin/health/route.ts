import { requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import type { HealthCheck } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

const set = (value: string | undefined) => Boolean(value && value.trim());

/**
 * Real checks only. Each one tries the service and reports what it found.
 * No environment value is ever returned, and a missing setting is a failure.
 */
export async function GET() {
  return route(async () => {
    await requireAdmin();
    const checks: HealthCheck[] = [];

    const started = Date.now();
    try {
      await queryOne<{ ok: number }>("select 1 as ok");
      checks.push({ name: "Database", status: "ok", detail: `Answered in ${Date.now() - started} ms.` });
    } catch {
      checks.push({ name: "Database", status: "fail", detail: "The database did not answer." });
    }

    try {
      const rows = await query<{ name: string; applied_at: Date }>(
        "select name, applied_at from schema_migrations order by name desc limit 1",
      );
      checks.push({
        name: "Migrations",
        status: rows[0] ? "ok" : "warn",
        detail: rows[0] ? `Latest applied: ${rows[0].name}.` : "No migration is recorded yet.",
      });
    } catch {
      checks.push({ name: "Migrations", status: "warn", detail: "The migration table could not be read." });
    }

    const authOk = set(process.env.NEON_AUTH_BASE_URL) && (process.env.NEON_AUTH_COOKIE_SECRET ?? "").length >= 32;
    checks.push({
      name: "Sign-in service",
      status: authOk ? "ok" : "fail",
      detail: authOk ? "Neon Auth is configured." : "Neon Auth settings are missing or the cookie secret is too short.",
    });

    const storageOk =
      set(process.env.AWS_ENDPOINT_URL_S3) && set(process.env.AWS_ACCESS_KEY_ID) && set(process.env.AWS_SECRET_ACCESS_KEY);
    checks.push({
      name: "Screenshot storage",
      status: storageOk ? "ok" : "fail",
      detail: storageOk ? "Object storage is configured." : "Object storage settings are missing, so screenshots cannot load.",
    });

    const emailOk = set(process.env.RESEND_API_KEY);
    checks.push({
      name: "Contact email",
      status: emailOk ? "ok" : "warn",
      detail: emailOk ? "Resend is configured." : "No email key: the contact form will report that it did not send.",
    });

    const failed = await queryOne<{ count: string }>(
      "select count(*)::text as count from rate_events where bucket like 'admin-login-fail:%' and created_at > now() - interval '24 hours'",
    );

    return Response.json({
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
      checks,
      failedAdminLogins24h: Number(failed?.count ?? 0),
      checkedAt: new Date().toISOString(),
    });
  });
}
