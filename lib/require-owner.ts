import { getAuth } from "./auth/server";

export type OwnerIdentity = { id: string; email: string };

type SessionLike =
  | {
      user: {
        id: string;
        email?: string | null;
        emailVerified?: boolean | null;
      } | null;
    }
  | null
  | undefined;

export type OwnerCheckFailure =
  | "no_session"
  | "email_not_verified"
  | "not_owner";

export type OwnerCheck =
  | { ok: true; user: OwnerIdentity }
  | { ok: false; reason: OwnerCheckFailure };

export function checkOwner(
  session: SessionLike,
  adminEmail: string,
): OwnerCheck {
  const user = session?.user;
  const email = user?.email?.trim().toLowerCase();
  if (!user || !email) return { ok: false, reason: "no_session" };
  if (!user.emailVerified) return { ok: false, reason: "email_not_verified" };
  if (email !== adminEmail.trim().toLowerCase()) {
    return { ok: false, reason: "not_owner" };
  }
  return { ok: true, user: { id: user.id, email } };
}

export class UnauthorizedError extends Error {
  readonly reason: OwnerCheckFailure;

  constructor(reason: OwnerCheckFailure) {
    super(`not authorized: ${reason}`);
    this.name = "UnauthorizedError";
    this.reason = reason;
  }
}

// Anyone with a Google account can authenticate against Neon Auth, so every
// admin page and endpoint re-checks the session against ADMIN_EMAIL here.
export async function requireOwner(): Promise<OwnerIdentity> {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) throw new Error("ADMIN_EMAIL is not configured");

  const { data, error } = await getAuth().getSession();
  if (error) throw new Error(`session lookup failed: ${error.message}`);

  const check = checkOwner(data, adminEmail);
  if (!check.ok) throw new UnauthorizedError(check.reason);
  return check.user;
}
