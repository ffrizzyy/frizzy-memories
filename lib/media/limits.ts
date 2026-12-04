export const IMAGE_INPUT_MAX_BYTES = 15 * 1024 * 1024;
export const IMAGE_STORED_MAX_BYTES = 1.5 * 1024 * 1024;
export const IMAGE_MAX_EDGE = 2000;
export const THUMB_MAX_EDGE = 480;
export const IMAGE_QUALITY = 0.82;

export const AUDIO_MAX_BYTES = 8 * 1024 * 1024;
export const AUDIO_MAX_SECONDS = 10 * 60;

// Decimal GB, matching how storage providers bill.
export const STORAGE_BUDGET_BYTES = 5_000_000_000;
export const STORAGE_BLOCK_BYTES = 4_500_000_000;

export const IMAGE_INPUT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

export const AUDIO_EXTENSIONS = ["mp3", "m4a", "ogg", "webm", "wav"] as const;
export type AudioExtension = (typeof AUDIO_EXTENSIONS)[number];

const AUDIO_TYPES: Record<string, AudioExtension> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
};

export function normalizeContentType(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function isAllowedImageInput(contentType: string): boolean {
  return (IMAGE_INPUT_TYPES as readonly string[]).includes(
    normalizeContentType(contentType),
  );
}

export function audioExtension(contentType: string): AudioExtension | null {
  return AUDIO_TYPES[normalizeContentType(contentType)] ?? null;
}

export function canAcceptUpload(
  usedBytes: number,
  incomingBytes: number,
): boolean {
  return usedBytes + incomingBytes <= STORAGE_BLOCK_BYTES;
}
