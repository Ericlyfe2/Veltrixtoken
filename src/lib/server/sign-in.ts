/**
 * Server-side email and password sign-in for the administrator screen.
 *
 * It calls this app's own auth proxy with the browser origin, so Neon Auth checks the
 * password exactly as it does for a member. The proxy answers with the session cookie,
 * and the route that called this helper returns those cookie headers to the browser.
 */
export interface SignInResult {
  ok: boolean;
  message: string;
  setCookies: string[];
}

export async function signIn(email: string, password: string, request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  let response: Response;
  try {
    response = await fetch(`${origin}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" },
      body: JSON.stringify({ email, password }),
      redirect: "manual",
    });
  } catch {
    return { ok: false, message: "The sign-in service did not answer.", setCookies: [] };
  }

  const setCookies = response.headers.getSetCookie?.() ?? [];
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, message: body?.message ?? "Wrong password.", setCookies: [] };
  }
  return { ok: true, message: "", setCookies };
}

/** Ends the session through the same proxy, so the cleared cookie reaches the browser. */
export async function signOut(request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  try {
    const response = await fetch(`${origin}/api/auth/sign-out`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" },
      body: "{}",
    });
    return { ok: response.ok, message: "", setCookies: response.headers.getSetCookie?.() ?? [] };
  } catch {
    return { ok: false, message: "The sign-out service did not answer.", setCookies: [] };
  }
}

/** Changes the signed-in user's password and signs out their other sessions. */
export async function changePassword(currentPassword: string, newPassword: string, request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  try {
    const response = await fetch(`${origin}/api/auth/change-password`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" },
      body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: true }),
      redirect: "manual",
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return { ok: false, message: body?.message ?? "The current password is not correct.", setCookies: [] };
    }
    return { ok: true, message: "", setCookies: response.headers.getSetCookie?.() ?? [] };
  } catch {
    return { ok: false, message: "The sign-in service did not answer.", setCookies: [] };
  }
}

/** Builds a JSON response that also carries the provider's session cookies. */
export function withCookies(body: unknown, setCookies: string[]): Response {
  const headers = new Headers({ "content-type": "application/json" });
  for (const cookie of setCookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status: 200, headers });
}
