import { afterEach, describe, expect, it, vi } from "vitest";
import { putBlobToSignedUrl } from "@/lib/media/upload";
import { IMMUTABLE_CACHE_CONTROL } from "@/lib/storage/cache";

const URL = "https://bucket.test/images/m/1.jpg?signature=abc";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("putBlobToSignedUrl", () => {
  it("sends a PUT with the signed content type and immutable caching", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const blob = new Blob(["hello"], { type: "text/plain" });
    await putBlobToSignedUrl(URL, blob, "text/plain");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL);
    expect(init.method).toBe("PUT");
    expect(init.headers).toEqual({
      "content-type": "text/plain",
      "cache-control": IMMUTABLE_CACHE_CONTROL,
    });
    expect(init.body).toBe(blob);
  });

  it("throws with the status when the bucket rejects the upload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 403 })),
    );

    await expect(
      putBlobToSignedUrl(URL, new Blob(["x"]), "image/jpeg"),
    ).rejects.toThrow(/status 403/);
  });
});
