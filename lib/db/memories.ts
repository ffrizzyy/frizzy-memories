import { randomUUID } from "node:crypto";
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

export type TimelineGroup = { year: number; memories: Memory[] };

export async function listMemoriesForPerson(
  personId: string,
): Promise<Memory[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select m.* from memories m
     join memory_people mp on mp.memory_id = m.id
     where mp.person_id = $1 and m.published = true
     order by m.occurred_on desc, m.created_at desc`,
    [personId],
  );
  return mapRows(rows) as Memory[];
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
    occurredOn: row.occurred_on,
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

export async function getMemoryByShareId(
  shareId: string,
): Promise<MemoryWithMedia | null> {
  if (!shareIdSchema.safeParse(shareId).success) return null;
  const rows = await sql`
    select * from memories where share_id = ${shareId} and published = true
  `;
  const memory = mapRows(rows)[0] as Memory | undefined;
  if (!memory) return null;
  const media = await listMediaForMemory(memory.id);
  return { ...memory, media };
}

export async function listTimeline(): Promise<TimelineGroup[]> {
  const rows = await sql.query(
    `select * from memories where published = true
     order by occurred_on desc, created_at desc`,
  );
  const memories = mapRows(rows) as Memory[];
  const groups: TimelineGroup[] = [];
  for (const memory of memories) {
    const year = Number(memory.occurredOn.slice(0, 4));
    const current = groups[groups.length - 1];
    if (current && current.year === year) {
      current.memories.push(memory);
    } else {
      groups.push({ year, memories: [memory] });
    }
  }
  return groups;
}

export async function searchMemories(
  query: string,
  filters: { personSlug?: string; tagSlug?: string } = {},
): Promise<Memory[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed.replace(/[\\%_]/g, "\\$&")}%`;
  const personSlug = filters.personSlug ?? null;
  const tagSlug = filters.tagSlug ?? null;

  const rows = await sql`
    select distinct m.* from memories m
    left join memory_people mp on mp.memory_id = m.id
    left join people p on p.id = mp.person_id
    left join memory_tags mt on mt.memory_id = m.id
    left join tags t on t.id = mt.tag_id
    where m.published = true
      and (
        m.title_en ilike ${pattern} or m.title_id ilike ${pattern}
        or m.body_en ilike ${pattern} or m.body_id ilike ${pattern}
      )
      and (${personSlug}::text is null or p.slug = ${personSlug})
      and (${tagSlug}::text is null or t.slug = ${tagSlug})
    order by m.occurred_on desc, m.created_at desc
  `;
  return mapRows(rows) as Memory[];
}

export async function adminListMemories(): Promise<Memory[]> {
  const rows = await sql.query(
    `select * from memories order by occurred_on desc, created_at desc`,
  );
  return mapRows(rows) as Memory[];
}

export async function adminGetMemory(id: string): Promise<AdminMemory | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const rows = await sql`select * from memories where id = ${id}`;
  const memory = mapRows(rows)[0] as Memory | undefined;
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
): Promise<{ id: string; shareId: string }> {
  const value = memoryInputSchema.parse(input);
  const memoryId = randomUUID();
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
