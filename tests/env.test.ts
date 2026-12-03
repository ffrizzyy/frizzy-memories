import { describe, expect, it } from "vitest";
import { loadEnv } from "@/lib/env";

const baseEnv = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  BETTER_AUTH_SECRET: "a".repeat(64),
  GUEST_HASH_SALT: "b".repeat(64),
  CRON_SECRET: "c".repeat(64),
  FORM_SIGN_SECRET: "d".repeat(64),
  NEXT_PUBLIC_SITE_URL: "https://frizzy.my.id",
};

describe("loadEnv", () => {
  it("parses a complete environment", () => {
    const env = loadEnv(baseEnv);
    expect(env.DATABASE_URL).toBe(baseEnv.DATABASE_URL);
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://frizzy.my.id");
    expect(env.ADMIN_EMAIL).toBeUndefined();
  });

  it("keeps optional values when present", () => {
    const env = loadEnv({ ...baseEnv, ADMIN_EMAIL: "owner@example.com" });
    expect(env.ADMIN_EMAIL).toBe("owner@example.com");
  });

  it("fails when DATABASE_URL is missing", () => {
    expect(() => loadEnv({ ...baseEnv, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it("fails when DATABASE_URL is not a postgres connection string", () => {
    expect(() => loadEnv({ ...baseEnv, DATABASE_URL: "mysql://user:pass@localhost/db" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("fails when a secret is too short", () => {
    expect(() => loadEnv({ ...baseEnv, CRON_SECRET: "short" })).toThrow(/CRON_SECRET/);
  });

  it("fails when NEXT_PUBLIC_SITE_URL is not a URL", () => {
    expect(() => loadEnv({ ...baseEnv, NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("fails when an optional email is malformed", () => {
    expect(() => loadEnv({ ...baseEnv, ADMIN_EMAIL: "nope" })).toThrow(/ADMIN_EMAIL/);
  });
});
