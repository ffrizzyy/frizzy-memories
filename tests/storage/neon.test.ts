import { describe, expect, it } from "vitest";
import {
  createNeonStorage,
  neonStorageFromEnv,
  regionFromStorageEndpoint,
} from "@/lib/storage/neon";

const ENDPOINT = "https://br-test-1234.storage.c-1.us-east-2.aws.neon.tech";
const CONFIG = {
  endpoint: ENDPOINT,
  bucket: "frizzy-media",
  accessKeyId: "nak_live_test",
  secretAccessKey: "nsk_live_test",
};

describe("regionFromStorageEndpoint", () => {
  it("reads the region from the Neon storage hostname", () => {
    expect(regionFromStorageEndpoint(ENDPOINT)).toBe("us-east-2");
    expect(
      regionFromStorageEndpoint(
        "https://br-x.storage.c-2.ap-southeast-1.aws.neon.tech",
      ),
    ).toBe("ap-southeast-1");
    expect(
      regionFromStorageEndpoint(
        "https://br-x.storage.c-3.eu-central-1.aws.neon.tech/",
      ),
    ).toBe("eu-central-1");
  });

  it("rejects other hosts", () => {
    expect(() => regionFromStorageEndpoint("https://s3.amazonaws.com")).toThrow(
      /not a Neon Object Storage endpoint/,
    );
    expect(() =>
      regionFromStorageEndpoint("https://br-x.storage.c-1.us-east-2.neon.tech"),
    ).toThrow();
  });
});

describe("createNeonStorage", () => {
  const storage = createNeonStorage(CONFIG);

  it("builds path-style public urls", () => {
    expect(storage.publicUrl("images/m/1.jpg")).toBe(
      `${ENDPOINT}/frizzy-media/images/m/1.jpg`,
    );
  });

  it("signs a short-lived path-style PUT url with immutable caching", async () => {
    const url = new URL(
      await storage.putSignedUrl("images/m/1.jpg", "image/jpeg", 1_500_000),
    );

    expect(url.hostname).toBe("br-test-1234.storage.c-1.us-east-2.aws.neon.tech");
    expect(url.pathname).toBe("/frizzy-media/images/m/1.jpg");
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Credential")).toContain(
      "/us-east-2/s3/aws4_request",
    );
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.searchParams.get("X-Amz-Security-Token")).toBeNull();
  });

  it("refuses to sign without a positive size cap", async () => {
    await expect(
      storage.putSignedUrl("images/m/1.jpg", "image/jpeg", 0),
    ).rejects.toThrow(/maxBytes/);
  });
});

describe("neonStorageFromEnv", () => {
  it("throws a clear error when configuration is missing", () => {
    expect(() => neonStorageFromEnv({})).toThrow(/storage is not configured/);
  });

  it("reads the four variables", () => {
    const storage = neonStorageFromEnv({
      STORAGE_ENDPOINT: ENDPOINT,
      STORAGE_BUCKET: "frizzy-media",
      STORAGE_KEY: "nak_live_test",
      STORAGE_SECRET: "nsk_live_test",
    });
    expect(storage.publicUrl("x/y.jpg")).toBe(`${ENDPOINT}/frizzy-media/x/y.jpg`);
  });
});
