import { getAuth } from "./auth";
import { queryOne } from "./db";
import type { MemberRow } from "./mappers";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** The Neon Auth user in the request cookie, or null when signed out. */
export async function sessionUser(): Promise<SessionUser | null> {
  const { data } = await getAuth().getSession();
  const user = data?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email, name: user.name ?? "" };
}

/** The members row for the signed-in user, or null when the profile is not created yet. */
export async function memberRow(): Promise<MemberRow | null> {
  const user = await sessionUser();
  if (!user) return null;
  return queryOne<MemberRow>("select * from members where auth_user_id = $1", [user.id]);
}
