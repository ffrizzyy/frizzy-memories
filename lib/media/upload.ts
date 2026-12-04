import { IMMUTABLE_CACHE_CONTROL } from "../storage/cache";

export async function putBlobToSignedUrl(
  url: string,
  blob: Blob,
  contentType: string,
): Promise<void> {
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "content-type": contentType,
      "cache-control": IMMUTABLE_CACHE_CONTROL,
    },
    body: blob,
  });
  if (!response.ok) {
    throw new Error(`upload failed with status ${response.status}`);
  }
}
