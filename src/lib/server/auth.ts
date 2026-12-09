import { createNeonAuth } from "@neon/auth/next/server";

/**
 * Server auth from Managed Better Auth (Neon Auth).
 * Reads the session cookie, and writes sessions in Postgres on the Neon branch.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  logLevel: "warn",
});
