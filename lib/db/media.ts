import { sql } from "./index";
import { mapRows } from "./map";
import { uuidSchema } from "./schemas";

export type MediaKind = "image" | "audio" | "youtube";

export type Media = {
  id: string;
  memoryId: string;
  kind: MediaKind;
  storageKey: string | null;
  thumbKey: string | null;
  youtubeId: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  durationS: number | null;
  altEn: string | null;
  altId: string | null;
  sort: number;
};

// bigint and numeric arrive as strings over the HTTP driver; cast for the UI.
export const MEDIA_COLUMNS = `id, memory_id, kind, storage_key, thumb_key, youtube_id,
  width, height, bytes::float8 as bytes, duration_s::float8 as duration_s,
  alt_en, alt_id, sort`;

export async function listMediaForMemory(memoryId: string): Promise<Media[]> {
  if (!uuidSchema.safeParse(memoryId).success) return [];
  const rows = await sql.query(
    `select ${MEDIA_COLUMNS} from media where memory_id = $1 order by sort asc, id asc`,
    [memoryId],
  );
  return mapRows(rows) as Media[];
}

// Every bucket key that a media row still references, used by the orphan scan.
export async function listMediaStorageKeys(): Promise<string[]> {
  const rows = await sql.query(
    "select storage_key, thumb_key from media where storage_key is not null",
  );
  const keys: string[] = [];
  for (const row of rows) {
    for (const key of [row.storage_key, row.thumb_key]) {
      if (typeof key === "string" && key.length > 0) keys.push(key);
    }
  }
  return keys;
}
