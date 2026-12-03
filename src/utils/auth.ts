import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken, type Role, type SessionPayload } from "./session";

export type { Role, SessionPayload } from "./session";

/** Reads the current user's session from the cookie. Server-side only. */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

type AuthResult =
  | { session: SessionPayload; error?: undefined }
  | { session?: undefined; error: NextResponse };

/**
 * Checks that the user is signed in and, if roles are given, that they have one of them.
 *
 * Usage in a route handler:
 *
 *   const { session, error } = await requireRole("ADMIN");
 *   if (error) return error;
 *   // ...the user is an ADMIN from here on
 *
 * Call it with no roles to require only a signed-in user: await requireRole()
 */
export async function requireRole(...roles: Role[]): Promise<AuthResult> {
  const session = await getSession();

  if (!session) {
    return {
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (roles.length > 0 && !roles.includes(session.role)) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to perform this action" },
        { status: 403 },
      ),
    };
  }

  return { session };
}
