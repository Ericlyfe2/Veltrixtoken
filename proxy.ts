import { auth } from "@/lib/server/auth";

/**
 * Sends signed-out visitors to sign in before the member pages render.
 * The admin console is not listed: it sends visitors to its own /admin/login, and
 * every admin API route checks the session on the server.
 */
export default auth.middleware({
  loginUrl: "/auth/login",
  publicRoutes: ["/"],
});

export const config = {
  matcher: ["/user/:path*"],
};
