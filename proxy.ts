import { auth } from "@/lib/server/auth";

/**
 * Sends signed-out visitors to sign in before the member and admin pages render.
 * API routes check the session themselves and answer with 401 or 404.
 */
export default auth.middleware({
  loginUrl: "/auth/login",
  publicRoutes: ["/"],
});

export const config = {
  matcher: ["/user/:path*", "/admin"],
};
