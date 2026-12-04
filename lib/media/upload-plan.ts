import { audioKey, imageKey, thumbKey } from "../storage/keys";
import {
  AUDIO_MAX_BYTES,
  IMAGE_STORED_MAX_BYTES,
  audioExtension,
  normalizeContentType,
} from "./limits";

export type PlannedUpload = {
  key: string;
  contentType: string;
  maxBytes: number;
};

export type UploadRequest =
  | { kind: "image"; memoryId: string; imageBytes: number; thumbBytes: number }
  | { kind: "audio"; memoryId: string; contentType: string; bytes: number };

export type UploadPlan =
  | { ok: true; uploads: PlannedUpload[]; incomingBytes: number }
  | { ok: false; error: "unsupported_content_type" };

// The stored image is always the browser re-encode (JPEG), so image uploads
// never accept a different type even though the input could be PNG or HEIC.
export function planUploads(request: UploadRequest, fileId: string): UploadPlan {
  if (request.kind === "image") {
    return {
      ok: true,
      incomingBytes: request.imageBytes + request.thumbBytes,
      uploads: [
        {
          key: imageKey(request.memoryId, fileId),
          contentType: "image/jpeg",
          maxBytes: IMAGE_STORED_MAX_BYTES,
        },
        {
          key: thumbKey(request.memoryId, fileId),
          contentType: "image/jpeg",
          maxBytes: IMAGE_STORED_MAX_BYTES,
        },
      ],
    };
  }

  const extension = audioExtension(request.contentType);
  if (!extension) return { ok: false, error: "unsupported_content_type" };
  return {
    ok: true,
    incomingBytes: request.bytes,
    uploads: [
      {
        key: audioKey(request.memoryId, fileId, extension),
        contentType: normalizeContentType(request.contentType),
        maxBytes: AUDIO_MAX_BYTES,
      },
    ],
  };
}
