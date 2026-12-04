import { describe, expect, it } from "vitest";
import {
  MAX_TOKEN_AGE_MS,
  MIN_FILL_MS,
  createFormToken,
  hashIp,
  verifyFormToken,
} from "@/lib/guestbook/hash";

const SECRET = "test-form-secret-0123456789abcdef";
const NOW = 1_800_000_000_000;

describe("hashIp", () => {
  it("hashes deterministically with the salt", () => {
    const a = hashIp("203.0.113.9", "salt-one");
    const b = hashIp("203.0.113.9", "salt-one");
    expect(a).toBe(b);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(a).not.toContain("203.0.113.9");
  });

  it("changes when the salt changes", () => {
    expect(hashIp("203.0.113.9", "salt-one")).not.toBe(
      hashIp("203.0.113.9", "salt-two"),
    );
  });
});

describe("form token", () => {
  it("accepts a submission after the minimum fill time", () => {
    const token = createFormToken(SECRET, NOW);
    expect(verifyFormToken(token, SECRET, NOW + MIN_FILL_MS)).toBe("ok");
    expect(verifyFormToken(token, SECRET, NOW + 60_000)).toBe("ok");
  });

  it("rejects instant submissions", () => {
    const token = createFormToken(SECRET, NOW);
    expect(verifyFormToken(token, SECRET, NOW)).toBe("too_fast");
    expect(verifyFormToken(token, SECRET, NOW + MIN_FILL_MS - 1)).toBe(
      "too_fast",
    );
  });

  it("rejects tokens older than a day", () => {
    const token = createFormToken(SECRET, NOW);
    expect(verifyFormToken(token, SECRET, NOW + MAX_TOKEN_AGE_MS + 1)).toBe(
      "expired",
    );
  });

  it("rejects a tampered timestamp or signature", () => {
    const token = createFormToken(SECRET, NOW);
    expect(
      verifyFormToken({ ...token, sig: `${token.sig}x` }, SECRET, NOW + 5_000),
    ).toBe("invalid");
    expect(
      verifyFormToken(
        { ts: String(NOW + 1), sig: token.sig },
        SECRET,
        NOW + 5_000,
      ),
    ).toBe("invalid");
    expect(verifyFormToken({}, SECRET, NOW + 5_000)).toBe("invalid");
  });

  it("rejects a token signed with another secret", () => {
    const token = createFormToken("a-different-secret-0123456789abc", NOW);
    expect(verifyFormToken(token, SECRET, NOW + 5_000)).toBe("invalid");
  });
});
