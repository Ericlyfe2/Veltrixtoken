import { createNeonAuth } from "@neon/auth/next/server";

let cached: ReturnType<typeof createNeonAuth> | null = null;

/**
 * Server auth from Managed Better Auth (Neon Auth).
 * Reads the session cookie, and writes sessions in Postgres on the Neon branch.
 * Created on first use so missing env vars do not break the build.
 */
export function getAuth() {
  if (cached) return cached;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not set");
  if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set");
  cached = createNeonAuth({
    baseUrl,
    cookies: { secret },
    logLevel: "warn",
  });
  return cached;
}
