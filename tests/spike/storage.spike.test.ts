import { randomUUID } from "node:crypto";
import { chromium } from "@playwright/test";
import { afterAll, describe, expect, it } from "vitest";
import type { StorageAdapter } from "@/lib/storage/adapter";
import { IMMUTABLE_CACHE_CONTROL } from "@/lib/storage/cache";
import { neonStorageFromEnv } from "@/lib/storage/neon";

// M1 spike: real bucket, presigned PUT, public read and browser CORS.
// Run with: STORAGE_SPIKE=1 pnpm test:storage
const enabled = process.env.STORAGE_SPIKE === "1";
const configured = Boolean(
  process.env.STORAGE_ENDPOINT &&
    process.env.STORAGE_BUCKET &&
    process.env.STORAGE_KEY &&
    process.env.STORAGE_SECRET,
);

const HEADERS = {
  "content-type": "text/plain",
  "cache-control": IMMUTABLE_CACHE_CONTROL,
};

describe.skipIf(!enabled || !configured)("M1 storage spike", () => {
  let storage: StorageAdapter | undefined;
  const created: string[] = [];

  const store = (): StorageAdapter => (storage ??= neonStorageFromEnv());

  afterAll(async () => {
    for (const key of created) {
      await store()
        .delete(key)
        .catch(() => {});
    }
  });

  it("uploads with a presigned PUT and reads it back publicly", async () => {
    const key = `spike/${randomUUID()}.txt`;
    created.push(key);
    const body = `node-upload ${Date.now()}`;

    const url = await store().putSignedUrl(key, "text/plain", 4096);
    const put = await fetch(url, { method: "PUT", headers: HEADERS, body });
    expect(put.status).toBe(200);

    const get = await fetch(store().publicUrl(key));
    expect(get.status).toBe(200);
    expect(get.headers.get("cache-control")).toContain("immutable");
    expect(await get.text()).toBe(body);
  }, 30_000);

  it("uploads from a real browser origin through CORS", async () => {
    const key = `spike/${randomUUID()}.txt`;
    created.push(key);
    const body = `browser-upload ${Date.now()}`;
    const url = await store().putSignedUrl(key, "text/plain", 4096);

    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.goto("https://example.com", { waitUntil: "domcontentloaded" });
      const result = await page.evaluate(
        async ({ url, body, headers }) => {
          const response = await fetch(url, {
            method: "PUT",
            headers,
            body,
          });
          return { ok: response.ok, status: response.status };
        },
        { url, body, headers: HEADERS },
      );
      expect(result).toEqual({ ok: true, status: 200 });
    } finally {
      await browser.close();
    }

    expect(await (await fetch(store().publicUrl(key))).text()).toBe(body);
  }, 60_000);

  it("deletes objects and stops serving them", async () => {
    const key = `spike/${randomUUID()}.txt`;

    const url = await store().putSignedUrl(key, "text/plain", 4096);
    expect(
      (await fetch(url, { method: "PUT", headers: HEADERS, body: "bye" })).status,
    ).toBe(200);

    await store().delete(key);

    const get = await fetch(store().publicUrl(key));
    expect(get.status).toBe(404);
  }, 30_000);
});
