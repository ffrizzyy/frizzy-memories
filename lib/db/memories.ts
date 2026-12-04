import { randomUUID } from "node:crypto";
import { groupByYear } from "@/lib/memories/timeline";
import { sql } from "./index";
import { mapRows } from "./map";
import { listMediaForMemory, type Media } from "./media";
import {
  memoryInputSchema,
  newShareId,
  shareIdSchema,
  uuidSchema,
  type DatePrecisionValue,
  type MemoryInput,
  type MemoryType,
} from "./schemas";

export type Memory = {
  id: string;
  shareId: string;
  type: MemoryType;
  titleEn: string | null;
  titleId: string | null;
  bodyEn: string | null;
  bodyId: string | null;
  occurredOn: string;
  datePrecision: DatePrecisionValue;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MemoryWithMedia = Memory & { media: Media[] };

// The Neon driver returns `date` columns as JS Date objects parsed in the
// server's local zone, so read the calendar date back with local getters.
function dateOnly(value: unknown): string {
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value);
}

function mapMemoryRows(rows: Record<string, unknown>[]): Memory[] {
  return (mapRows(rows) as unknown as Memory[]).map((memory) => ({
    ...memory,
    occurredOn: dateOnly(memory.occurredOn),
  }));
}

export type AdminMemory = MemoryWithMedia & {
  personIds: string[];
  tagIds: string[];
};

export type PhotoCard = {
  memoryId: string;
  shareId: string;
  titleEn: string | null;
  titleId: string | null;
  occurredOn: string;
  datePrecision: DatePrecisionValue;
  media: {
    id: string;
    storageKey: string | null;
    thumbKey: string | null;
    altEn: string | null;
    altId: string | null;
    width: number | null;
    height: number | null;
  };
};

export type MemoryWithCover = Memory & { coverKey: string | null };

export type TimelineGroup = { year: number; memories: MemoryWithCover[] };

export type AlbumPhoto = {
  storageKey: string | null;
  thumbKey: string | null;
  altEn: string | null;
  altId: string | null;
  width: number | null;
  height: number | null;
};

export type AlbumMemory = Memory & { photos: AlbumPhoto[] };

async function attachCovers(memories: Memory[]): Promise<MemoryWithCover[]> {
  if (memories.length === 0) return [];
  const rows = await sql.query(
    `select distinct on (memory_id) memory_id,
            coalesce(thumb_key, storage_key) as cover_key
     from media
     where kind = 'image' and memory_id = any($1::uuid[])
       and coalesce(thumb_key, storage_key) is not null
     order by memory_id, sort asc, id asc`,
    [memories.map((memory) => memory.id)],
  );
  const covers = new Map(
    rows.map((row) => [row.memory_id as string, row.cover_key as string]),
  );
  return memories.map((memory) => ({
    ...memory,
    coverKey: covers.get(memory.id) ?? null,
  }));
}

export async function listPersonPhotos(
  personId: string,
): Promise<PhotoCard[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select * from (
       select distinct on (m.id)
         m.id as memory_id, m.share_id, m.title_en, m.title_id,
         m.occurred_on, m.date_precision,
         md.id as media_id, md.storage_key, md.thumb_key,
         md.alt_en, md.alt_id, md.width, md.height
       from memories m
       join memory_people mp on mp.memory_id = m.id and mp.person_id = $1
       join media md on md.memory_id = m.id and md.kind = 'image'
       where m.type = 'photo' and m.published = true
       order by m.id, md.sort asc, md.id asc
     ) firsts
     order by occurred_on desc, memory_id`,
    [personId],
  );
  return rows.map((row) => ({
    memoryId: row.memory_id,
    shareId: row.share_id,
    titleEn: row.title_en,
    titleId: row.title_id,
    occurredOn: dateOnly(row.occurred_on),
    datePrecision: row.date_precision,
    media: {
      id: row.media_id,
      storageKey: row.storage_key,
      thumbKey: row.thumb_key,
      altEn: row.alt_en,
      altId: row.alt_id,
      width: row.width,
      height: row.height,
    },
  })) as PhotoCard[];
}

export type PersonMemoryCard = Memory & { coverKey: string | null };

export async function listPersonMemoryCards(
  personId: string,
): Promise<PersonMemoryCard[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select m.*, md.cover_key
     from memories m
     join memory_people mp on mp.memory_id = m.id and mp.person_id = $1
     left join lateral (
       select coalesce(thumb_key, storage_key) as cover_key
       from media
       where memory_id = m.id and kind = 'image'
       order by sort asc, id asc
       limit 1
     ) md on true
     where m.published = true
     order by m.occurred_on desc, m.created_at desc`,
    [personId],
  );
  return mapMemoryRows(rows) as unknown as PersonMemoryCard[];
}

export type GalleryPhoto = {
  id: string;
  memoryId: string;
  shareId: string;
  storageKey: string | null;
  thumbKey: string | null;
  altEn: string | null;
  altId: string | null;
  width: number | null;
  height: number | null;
  occurredOn: string;
  datePrecision: DatePrecisionValue;
  titleEn: string | null;
  titleId: string | null;
};

export async function listPersonGallery(
  personId: string,
): Promise<GalleryPhoto[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select md.id, md.memory_id, m.share_id, md.storage_key, md.thumb_key,
            md.alt_en, md.alt_id, md.width, md.height,
            m.occurred_on, m.date_precision, m.title_en, m.title_id
     from media md
     join memories m on m.id = md.memory_id
     join memory_people mp on mp.memory_id = m.id and mp.person_id = $1
     where m.published = true and md.kind = 'image'
       and md.storage_key is not null
     order by m.occurred_on desc, m.created_at desc, md.sort asc, md.id asc`,
    [personId],
  );
  return (mapRows(rows) as unknown as GalleryPhoto[]).map((photo) => ({
    ...photo,
    occurredOn: dateOnly(photo.occurredOn),
  }));
}

export async function getMemoryByShareId(
  shareId: string,
): Promise<MemoryWithMedia | null> {
  if (!shareIdSchema.safeParse(shareId).success) return null;
  const rows = await sql`
    select * from memories where share_id = ${shareId} and published = true
  `;
  const memory = mapMemoryRows(rows)[0];
  if (!memory) return null;
  const media = await listMediaForMemory(memory.id);
  return { ...memory, media };
}

export type MemoryPersonLink = {
  id: string;
  slug: string;
  name: string;
};

export type MemoryTagLink = {
  id: string;
  slug: string;
  labelEn: string | null;
  labelId: string | null;
};

export type PublicMemory = MemoryWithMedia & {
  people: MemoryPersonLink[];
  tags: MemoryTagLink[];
};

export async function getPublicMemory(
  shareId: string,
): Promise<PublicMemory | null> {
  if (!shareIdSchema.safeParse(shareId).success) return null;
  const rows = await sql`
    select * from memories where share_id = ${shareId} and published = true
  `;
  const memory = mapMemoryRows(rows)[0];
  if (!memory) return null;

  const [media, peopleRows, tagRows] = await Promise.all([
    listMediaForMemory(memory.id),
    sql`select p.id, p.slug, p.name from people p
        join memory_people mp on mp.person_id = p.id
        where mp.memory_id = ${memory.id}
        order by p.name asc`,
    sql`select t.id, t.slug, t.label_en, t.label_id from tags t
        join memory_tags mt on mt.tag_id = t.id
        where mt.memory_id = ${memory.id}
        order by t.slug asc`,
  ]);

  return {
    ...memory,
    media,
    people: mapRows(peopleRows) as MemoryPersonLink[],
    tags: mapRows(tagRows) as MemoryTagLink[],
  };
}

export async function listTimeline(): Promise<TimelineGroup[]> {
  const rows = await sql.query(
    `select * from memories where published = true
     order by occurred_on desc, created_at desc`,
  );
  return groupByYear(await attachCovers(mapMemoryRows(rows)));
}

export async function listAlbumMemories(): Promise<AlbumMemory[]> {
  const rows = await sql.query(
    `select * from memories
     where published = true and type = 'photo'
       and exists (
         select 1 from media md
         where md.memory_id = memories.id and md.kind = 'image'
           and coalesce(md.thumb_key, md.storage_key) is not null
       )
     order by occurred_on asc, created_at asc`,
  );
  const memories = mapMemoryRows(rows);
  if (memories.length === 0) return [];

  const mediaRows = await sql.query(
    `select memory_id, storage_key, thumb_key, alt_en, alt_id, width, height
     from media
     where kind = 'image' and memory_id = any($1::uuid[])
       and coalesce(thumb_key, storage_key) is not null
     order by memory_id, sort asc, id asc`,
    [memories.map((memory) => memory.id)],
  );
  const photos = new Map<string, AlbumPhoto[]>();
  for (const row of mediaRows) {
    const memoryId = row.memory_id as string;
    const list = photos.get(memoryId) ?? [];
    list.push({
      storageKey: row.storage_key as string | null,
      thumbKey: row.thumb_key as string | null,
      altEn: row.alt_en as string | null,
      altId: row.alt_id as string | null,
      width: row.width as number | null,
      height: row.height as number | null,
    });
    photos.set(memoryId, list);
  }

  return memories.map((memory) => ({
    ...memory,
    photos: photos.get(memory.id) ?? [],
  }));
}

export async function publicShareExists(shareId: string): Promise<boolean> {
  if (!shareIdSchema.safeParse(shareId).success) return false;
  const rows = await sql`
    select 1 from memories where share_id = ${shareId} and published = true limit 1
  `;
  return rows.length > 0;
}

export async function searchMemories(
  query: string,
  filters: {
    personSlug?: string;
    tagSlug?: string;
    limit?: number;
    offset?: number;
  } = {},
): Promise<MemoryWithCover[]> {
  const trimmed = query.trim();
  const personSlug = filters.personSlug ?? null;
  const tagSlug = filters.tagSlug ?? null;
  if (!trimmed && !personSlug && !tagSlug) return [];
  const pattern = trimmed
    ? `%${trimmed.replace(/[\\%_]/g, "\\$&")}%`
    : null;
  const limit =
    filters.limit !== undefined && Number.isInteger(filters.limit)
      ? Math.min(100, Math.max(1, filters.limit))
      : 20;
  const offset =
    filters.offset !== undefined && Number.isInteger(filters.offset)
      ? Math.max(0, filters.offset)
      : 0;

  const rows = await sql`
    select distinct m.* from memories m
    left join memory_people mp on mp.memory_id = m.id
    left join people p on p.id = mp.person_id
    left join memory_tags mt on mt.memory_id = m.id
    left join tags t on t.id = mt.tag_id
    where m.published = true
      and (
        ${pattern}::text is null
        or m.title_en ilike ${pattern} or m.title_id ilike ${pattern}
        or m.body_en ilike ${pattern} or m.body_id ilike ${pattern}
      )
      and (${personSlug}::text is null or p.slug = ${personSlug})
      and (${tagSlug}::text is null or t.slug = ${tagSlug})
    order by m.occurred_on desc, m.created_at desc
    limit ${limit} offset ${offset}
  `;
  return attachCovers(mapMemoryRows(rows));
}

export async function adminSearchMemories(
  term: string,
  limit = 10,
): Promise<Memory[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await sql.query(
    `select * from memories
     where title_en ilike $1 or title_id ilike $1
        or body_en ilike $1 or body_id ilike $1
     order by occurred_on desc, created_at desc
     limit $2`,
    [pattern, limit],
  );
  return mapMemoryRows(rows);
}

export async function adminListMemories(): Promise<Memory[]> {
  const rows = await sql.query(
    `select * from memories order by occurred_on desc, created_at desc`,
  );
  return mapMemoryRows(rows);
}

export type AdminMemoryCard = Memory & { coverKey: string | null };

export async function adminListMemoryCards(
  limit?: number,
): Promise<AdminMemoryCard[]> {
  const rows = await sql.query(
    `select m.*, md.cover_key
     from memories m
     left join lateral (
       select coalesce(thumb_key, storage_key) as cover_key
       from media
       where memory_id = m.id and kind = 'image'
       order by sort asc, id asc
       limit 1
     ) md on true
     order by m.occurred_on desc, m.created_at desc
     limit $1::int`,
    [limit ?? null],
  );
  return mapMemoryRows(rows) as unknown as AdminMemoryCard[];
}

export async function adminGetMemory(id: string): Promise<AdminMemory | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const rows = await sql`select * from memories where id = ${id}`;
  const memory = mapMemoryRows(rows)[0];
  if (!memory) return null;

  const [media, peopleRows, tagRows] = await Promise.all([
    listMediaForMemory(id),
    sql`select person_id from memory_people where memory_id = ${id}`,
    sql`select tag_id from memory_tags where memory_id = ${id}`,
  ]);

  return {
    ...memory,
    media,
    personIds: peopleRows.map((row) => row.person_id as string),
    tagIds: tagRows.map((row) => row.tag_id as string),
  };
}

export async function createMemory(
  input: MemoryInput,
  id?: string,
): Promise<{ id: string; shareId: string }> {
  const value = memoryInputSchema.parse(input);
  if (id !== undefined && !uuidSchema.safeParse(id).success) {
    throw new Error("invalid memory id");
  }
  const memoryId = id ?? randomUUID();
  const shareId = newShareId();
  const mediaRows = value.media.map((row) => ({ id: randomUUID(), ...row }));

  const queries = [
    sql`insert into memories
      (id, share_id, type, title_en, title_id, body_en, body_id,
       occurred_on, date_precision, published)
      values (${memoryId}, ${shareId}, ${value.type},
        ${value.titleEn ?? null}, ${value.titleId ?? null},
        ${value.bodyEn ?? null}, ${value.bodyId ?? null},
        ${value.occurredOn}, ${value.datePrecision}, ${value.published})`,
    ...mediaRows.map(
      (row) => sql`insert into media
        (id, memory_id, kind, storage_key, thumb_key, youtube_id,
         width, height, bytes, duration_s, alt_en, alt_id, sort)
        values (${row.id}, ${memoryId}, ${row.kind},
          ${row.storageKey ?? null}, ${row.thumbKey ?? null},
          ${row.youtubeId ?? null}, ${row.width ?? null}, ${row.height ?? null},
          ${row.bytes ?? null}, ${row.durationS ?? null},
          ${row.altEn ?? null}, ${row.altId ?? null}, ${row.sort})`,
    ),
    ...value.personIds.map(
      (personId) =>
        sql`insert into memory_people (memory_id, person_id)
            values (${memoryId}, ${personId})`,
    ),
    ...value.tagIds.map(
      (tagId) =>
        sql`insert into memory_tags (memory_id, tag_id)
            values (${memoryId}, ${tagId})`,
    ),
  ];

  await sql.transaction(queries);
  return { id: memoryId, shareId };
}

export async function updateMemory(
  id: string,
  input: MemoryInput,
): Promise<{ id: string; shareId: string } | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const existing = await sql`select id, share_id from memories where id = ${id}`;
  if (existing.length === 0) return null;

  const value = memoryInputSchema.parse(input);
  const mediaRows = value.media.map((row) => ({ id: randomUUID(), ...row }));

  const queries = [
    sql`update memories set
        type = ${value.type},
        title_en = ${value.titleEn ?? null}, title_id = ${value.titleId ?? null},
        body_en = ${value.bodyEn ?? null}, body_id = ${value.bodyId ?? null},
        occurred_on = ${value.occurredOn}, date_precision = ${value.datePrecision},
        published = ${value.published}, updated_at = now()
      where id = ${id}`,
    sql`delete from media where memory_id = ${id}`,
    sql`delete from memory_people where memory_id = ${id}`,
    sql`delete from memory_tags where memory_id = ${id}`,
    ...mediaRows.map(
      (row) => sql`insert into media
        (id, memory_id, kind, storage_key, thumb_key, youtube_id,
         width, height, bytes, duration_s, alt_en, alt_id, sort)
        values (${row.id}, ${id}, ${row.kind},
          ${row.storageKey ?? null}, ${row.thumbKey ?? null},
          ${row.youtubeId ?? null}, ${row.width ?? null}, ${row.height ?? null},
          ${row.bytes ?? null}, ${row.durationS ?? null},
          ${row.altEn ?? null}, ${row.altId ?? null}, ${row.sort})`,
    ),
    ...value.personIds.map(
      (personId) =>
        sql`insert into memory_people (memory_id, person_id)
            values (${id}, ${personId})`,
    ),
    ...value.tagIds.map(
      (tagId) =>
        sql`insert into memory_tags (memory_id, tag_id)
            values (${id}, ${tagId})`,
    ),
  ];

  await sql.transaction(queries);
  return { id, shareId: existing[0].share_id as string };
}

export async function deleteMemory(id: string): Promise<boolean> {
  if (!uuidSchema.safeParse(id).success) return false;
  const rows = await sql`delete from memories where id = ${id} returning id`;
  return rows.length > 0;
}
