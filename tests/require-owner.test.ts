import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkOwner, requireOwner, UnauthorizedError } from "@/lib/require-owner";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ getSession }),
}));

const ADMIN_EMAIL = "owner@example.com";

function session(user: {
  id?: string;
  email?: string | null;
  emailVerified?: boolean | null;
} | null) {
  return {
    session: user ? { id: "session-1", userId: user.id ?? "user-1" } : null,
    user: user
      ? {
          id: user.id ?? "user-1",
          email: user.email,
          emailVerified: user.emailVerified,
        }
      : null,
  };
}

beforeEach(() => {
  getSession.mockReset();
  vi.stubEnv("ADMIN_EMAIL", ADMIN_EMAIL);
});

describe("checkOwner", () => {
  it("rejects a missing session", () => {
    expect(checkOwner(null, ADMIN_EMAIL)).toEqual({
      ok: false,
      reason: "no_session",
    });
  });

  it("rejects a user without an email", () => {
    expect(checkOwner(session({ email: null }), ADMIN_EMAIL)).toEqual({
      ok: false,
      reason: "no_session",
    });
  });

  it("rejects an unverified email", () => {
    expect(
      checkOwner(
        session({ email: ADMIN_EMAIL, emailVerified: false }),
        ADMIN_EMAIL,
      ),
    ).toEqual({ ok: false, reason: "email_not_verified" });
  });

  it("rejects a verified non-owner account", () => {
    expect(
      checkOwner(
        session({ email: "someone@example.com", emailVerified: true }),
        ADMIN_EMAIL,
      ),
    ).toEqual({ ok: false, reason: "not_owner" });
  });

  it("accepts the verified owner, ignoring case and spacing", () => {
    expect(
      checkOwner(
        session({ id: "owner-1", email: " Owner@Example.com ", emailVerified: true }),
        ADMIN_EMAIL,
      ),
    ).toEqual({ ok: true, user: { id: "owner-1", email: ADMIN_EMAIL } });
  });
});

describe("requireOwner", () => {
  it("returns the owner identity for a verified owner session", async () => {
    getSession.mockResolvedValue({
      data: session({ id: "owner-1", email: ADMIN_EMAIL, emailVerified: true }),
      error: null,
    });
    await expect(requireOwner()).resolves.toEqual({
      id: "owner-1",
      email: ADMIN_EMAIL,
    });
  });

  it("rejects when there is no session", async () => {
    getSession.mockResolvedValue({ data: null, error: null });
    await expect(requireOwner()).rejects.toMatchObject({
      name: "UnauthorizedError",
      reason: "no_session",
    });
  });

  it("rejects a second Google account", async () => {
    getSession.mockResolvedValue({
      data: session({ email: "someone@example.com", emailVerified: true }),
      error: null,
    });
    const error = await requireOwner().catch((cause) => cause);
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect(error.reason).toBe("not_owner");
  });

  it("rejects an unverified owner email", async () => {
    getSession.mockResolvedValue({
      data: session({ email: ADMIN_EMAIL, emailVerified: false }),
      error: null,
    });
    await expect(requireOwner()).rejects.toMatchObject({
      reason: "email_not_verified",
    });
  });

  it("throws when ADMIN_EMAIL is not configured", async () => {
    vi.stubEnv("ADMIN_EMAIL", "");
    await expect(requireOwner()).rejects.toThrow("ADMIN_EMAIL is not configured");
  });

  it("throws when the session lookup fails", async () => {
    getSession.mockResolvedValue({
      data: null,
      error: { message: "upstream down" },
    });
    await expect(requireOwner()).rejects.toThrow(
      "session lookup failed: upstream down",
    );
  });
});
