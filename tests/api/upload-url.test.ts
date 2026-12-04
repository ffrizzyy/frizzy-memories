import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  IMAGE_STORED_MAX_BYTES,
  STORAGE_BLOCK_BYTES,
} from "@/lib/media/limits";
import { FakeStorageAdapter } from "@/lib/storage/fake";

const state = vi.hoisted(() => ({
  storage: null as unknown as FakeStorageAdapter,
}));

vi.mock("@/lib/storage/neon", () => ({
  neonStorageFromEnv: () => state.storage,
}));

vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ getSession: vi.fn() }),
}));

vi.mock("@/lib/require-owner", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/require-owner")>();
  return { ...actual, requireOwner: vi.fn() };
});

import { POST } from "@/app/api/admin/upload-url/route";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";

const uuidPattern =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/admin/upload-url", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  state.storage = new FakeStorageAdapter();
  vi.mocked(requireOwner)
    .mockReset()
    .mockResolvedValue({ id: "owner-1", email: "owner@example.com" });
});

describe("POST /api/admin/upload-url", () => {
  it("signs one image and one thumbnail for an image upload", async () => {
    const memoryId = randomUUID();
    const response = await post({
      kind: "image",
      memoryId,
      imageBytes: 500_000,
      thumbBytes: 20_000,
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.uploads).toHaveLength(2);
    expect(body.uploads[0].key).toMatch(
      new RegExp(`^images/${memoryId}/${uuidPattern}\\.jpg$`),
    );
    expect(body.uploads[1].key).toMatch(
      new RegExp(`^thumbs/${memoryId}/${uuidPattern}\\.jpg$`),
    );
    for (const upload of body.uploads) {
      expect(upload.contentType).toBe("image/jpeg");
      expect(upload.url).toContain("https://fake-storage.test/");
    }
  });

  it("signs an audio upload and normalizes the content type", async () => {
    const memoryId = randomUUID();
    const response = await post({
      kind: "audio",
      memoryId,
      contentType: "audio/webm;codecs=opus",
      bytes: 1_000_000,
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.uploads).toHaveLength(1);
    expect(body.uploads[0].key).toMatch(
      new RegExp(`^audio/${memoryId}/${uuidPattern}\\.webm$`),
    );
    expect(body.uploads[0].contentType).toBe("audio/webm");
  });

  it("maps m4a uploads to the m4a extension", async () => {
    const response = await post({
      kind: "audio",
      memoryId: randomUUID(),
      contentType: "audio/mp4",
      bytes: 1_000_000,
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.uploads[0].key).toMatch(new RegExp(`\\.m4a$`));
  });

  it("rejects an audio type outside the whitelist", async () => {
    const spy = vi.spyOn(state.storage, "putSignedUrl");
    const response = await post({
      kind: "audio",
      memoryId: randomUUID(),
      contentType: "audio/aac",
      bytes: 1_000_000,
    });

    expect(response.status).toBe(415);
    expect(spy).not.toHaveBeenCalled();
  });

  it("rejects a stored image above the per-file limit", async () => {
    const response = await post({
      kind: "image",
      memoryId: randomUUID(),
      imageBytes: IMAGE_STORED_MAX_BYTES + 1,
      thumbBytes: 20_000,
    });

    expect(response.status).toBe(400);
  });

  it("rejects an unauthenticated caller before signing anything", async () => {
    vi.mocked(requireOwner).mockRejectedValue(new UnauthorizedError("not_owner"));
    const spy = vi.spyOn(state.storage, "putSignedUrl");

    const response = await post({
      kind: "audio",
      memoryId: randomUUID(),
      contentType: "audio/mpeg",
      bytes: 1_000_000,
    });

    expect(response.status).toBe(401);
    expect(spy).not.toHaveBeenCalled();
  });

  it("refuses uploads once the bucket is at the block threshold", async () => {
    state.storage.recordUpload(
      "existing.bin",
      STORAGE_BLOCK_BYTES,
      "application/octet-stream",
    );
    const spy = vi.spyOn(state.storage, "putSignedUrl");

    const response = await post({
      kind: "audio",
      memoryId: randomUUID(),
      contentType: "audio/mpeg",
      bytes: 1_000_000,
    });

    expect(response.status).toBe(409);
    expect(spy).not.toHaveBeenCalled();
  });
});
