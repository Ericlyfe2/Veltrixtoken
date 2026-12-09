import { sessionUser, memberRow } from "./session";
import type { MemberRow } from "./mappers";

/** An error whose message is safe to show to the member. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/** Runs a route body and turns known errors into JSON responses. */
export async function route(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) return jsonError(error.message, error.status);
    console.error("[api]", error instanceof Error ? error.message : error);
    return jsonError("Something went wrong. Try again.", 500);
  }
}

export async function requireMember(): Promise<MemberRow> {
  const user = await sessionUser();
  if (!user) throw new ApiError("Please sign in again.", 401);
  const member = await memberRow();
  if (!member) throw new ApiError("Finish your account setup.", 409);
  return member;
}

/** Non-admins get 404, so the admin area does not advertise itself. */
export async function requireAdmin(): Promise<MemberRow> {
  const member = await requireMember();
  if (member.role !== "admin") throw new ApiError("Not found.", 404);
  return member;
}

/** Reads a JSON body and rejects anything that is not an object. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("bad body");
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError("The request body is not valid.", 400);
  }
}

export const str = (value: unknown): string => (typeof value === "string" ? value : "");
