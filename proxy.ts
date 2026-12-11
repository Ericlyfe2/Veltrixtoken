import { createNeonAuth } from "@neon/auth/next/server";
import type { NextRequest } from "next/server";

type Middleware = (request: NextRequest) => Promise<Response>;

let middleware: Middleware | null = null;

function getMiddleware(): Middleware {
  if (middleware) return middleware;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not set");
  if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set");
  middleware = createNeonAuth({
    baseUrl,
    cookies: { secret },
    logLevel: "warn",
  }).middleware({
    loginUrl: "/auth/login",
    publicRoutes: ["/"],
  }) as Middleware;
  return middleware;
}

/**
 * Sends signed-out visitors to sign in before the member pages render.
 * The admin console is not listed: it sends visitors to its own /admin/login, and
 * every admin API route checks the session on the server.
 */
export default function proxy(request: NextRequest) {
  return getMiddleware()(request);
}

export const config = {
  matcher: ["/user/:path*"],
};
