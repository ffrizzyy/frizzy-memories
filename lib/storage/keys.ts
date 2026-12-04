import { z } from "zod";
import { AUDIO_EXTENSIONS, type AudioExtension } from "../media/limits";

const uuidSchema = z.uuid();

function assertUuid(value: string, label: string): string {
  if (!uuidSchema.safeParse(value).success) {
    throw new Error(`invalid ${label}: expected a uuid`);
  }
  return value;
}

export function imageKey(memoryId: string, fileId: string): string {
  return `images/${assertUuid(memoryId, "memoryId")}/${assertUuid(fileId, "fileId")}.jpg`;
}

export function thumbKey(memoryId: string, fileId: string): string {
  return `thumbs/${assertUuid(memoryId, "memoryId")}/${assertUuid(fileId, "fileId")}.jpg`;
}

const UUID_PATTERN =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MEDIA_KEY_PATTERN = new RegExp(
  `^(?:(?:images|thumbs)/${UUID_PATTERN}/${UUID_PATTERN}\\.jpg` +
    `|audio/${UUID_PATTERN}/${UUID_PATTERN}\\.(?:${AUDIO_EXTENSIONS.join("|")}))$`,
  "i",
);

// Guards owner-triggered orphan deletion: only keys this app could have
// written may be removed from the bucket.
export function isMediaKey(key: string): boolean {
  return MEDIA_KEY_PATTERN.test(key);
}

export function audioKey(
  memoryId: string,
  fileId: string,
  extension: AudioExtension,
): string {
  if (!(AUDIO_EXTENSIONS as readonly string[]).includes(extension)) {
    throw new Error(`invalid audio extension: ${extension}`);
  }
  return `audio/${assertUuid(memoryId, "memoryId")}/${assertUuid(fileId, "fileId")}.${extension}`;
}
