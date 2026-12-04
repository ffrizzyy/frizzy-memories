import { resizeImageFile } from "./resize-image";
import { putBlobToSignedUrl } from "./upload";

type SignedUpload = {
  key: string;
  contentType: string;
  url: string;
  publicUrl: string;
};

async function requestUploads(body: unknown): Promise<SignedUpload[]> {
  const response = await fetch("/api/admin/upload-url", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Your session expired. Sign in again and retry.");
    }
    if (response.status === 409) {
      throw new Error("The storage budget is nearly full, so this upload was blocked.");
    }
    if (response.status === 415) {
      throw new Error("That audio format is not supported.");
    }
    throw new Error(`Upload setup failed (${response.status}).`);
  }

  const payload = (await response.json()) as { uploads?: SignedUpload[] };
  if (!payload.uploads || payload.uploads.length === 0) {
    throw new Error("Upload setup failed.");
  }
  return payload.uploads;
}

export type UploadedImage = {
  storageKey: string;
  thumbKey: string;
  width: number;
  height: number;
  bytes: number;
  thumbUrl: string;
};

export async function uploadImageFile(
  file: File,
  memoryId: string,
): Promise<UploadedImage> {
  const resized = await resizeImageFile(file);
  const uploads = await requestUploads({
    kind: "image",
    memoryId,
    imageBytes: resized.image.size,
    thumbBytes: resized.thumb.size,
  });
  const image = uploads[0];
  const thumb = uploads[1];
  if (!image || !thumb) throw new Error("Upload setup failed.");

  await Promise.all([
    putBlobToSignedUrl(image.url, resized.image, image.contentType),
    putBlobToSignedUrl(thumb.url, resized.thumb, thumb.contentType),
  ]);

  return {
    storageKey: image.key,
    thumbKey: thumb.key,
    width: resized.width,
    height: resized.height,
    bytes: resized.image.size + resized.thumb.size,
    thumbUrl: thumb.publicUrl,
  };
}

export type UploadedAudio = {
  storageKey: string;
  bytes: number;
  durationS: number;
  audioUrl: string;
};

export async function uploadAudioBlob(
  blob: Blob,
  durationS: number,
  memoryId: string,
): Promise<UploadedAudio> {
  const uploads = await requestUploads({
    kind: "audio",
    memoryId,
    contentType: blob.type,
    bytes: blob.size,
  });
  const audio = uploads[0];
  if (!audio) throw new Error("Upload setup failed.");

  await putBlobToSignedUrl(audio.url, blob, audio.contentType);

  return {
    storageKey: audio.key,
    bytes: blob.size,
    durationS,
    audioUrl: audio.publicUrl,
  };
}
