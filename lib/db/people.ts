import { sql } from "./index";
import { mapRows } from "./map";
import { personInputSchema, slugSchema, uuidSchema, type PersonInput } from "./schemas";

export type Person = {
  id: string;
  slug: string;
  name: string;
  relationEn: string | null;
  relationId: string | null;
  introEn: string | null;
  introId: string | null;
  coverMediaId: string | null;
  unlisted: boolean;
  sort: number;
  createdAt: string;
};

const PERSON_COLUMNS =
  "id, slug, name, relation_en, relation_id, intro_en, intro_id, cover_media_id, unlisted, sort, created_at";

export async function listPeople(includeUnlisted = false): Promise<Person[]> {
  const text = includeUnlisted
    ? `select ${PERSON_COLUMNS} from people order by sort asc, name asc`
    : `select ${PERSON_COLUMNS} from people where unlisted = false order by sort asc, name asc`;
  const rows = await sql.query(text);
  return mapRows(rows) as Person[];
}

export type PersonCoverRow = {
  slug: string;
  name: string;
  relationEn: string | null;
  relationId: string | null;
  coverKey: string | null;
};

export type CoverCandidate = {
  mediaId: string;
  memoryId: string;
  thumbKey: string;
  altEn: string | null;
  altId: string | null;
  titleEn: string | null;
  titleId: string | null;
  published: boolean;
};

// Only published photo memories qualify as a public cover; the current cover is
// kept selectable even if its memory was later unpublished, so saving the form
// does not silently clear it.
export async function listCoverCandidates(
  personId: string,
  currentCoverId: string | null,
): Promise<CoverCandidate[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select md.id as media_id, md.memory_id,
            coalesce(md.thumb_key, md.storage_key) as thumb_key,
            md.alt_en, md.alt_id, m.title_en, m.title_id, m.published
     from media md
     join memories m on m.id = md.memory_id
     join memory_people mp on mp.memory_id = m.id
     where mp.person_id = $1 and md.kind = 'image'
       and (m.published = true or md.id = $2)
     order by (md.id = $2) desc, m.occurred_on desc, md.sort asc, md.id asc`,
    [personId, currentCoverId],
  );
  return mapRows(rows) as CoverCandidate[];
}

export async function adminSearchPeople(
  term: string,
  limit = 10,
): Promise<Person[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await sql.query(
    `select ${PERSON_COLUMNS} from people
     where name ilike $1 or slug ilike $1
        or relation_en ilike $1 or relation_id ilike $1
     order by sort asc, name asc
     limit $2`,
    [pattern, limit],
  );
  return mapRows(rows) as Person[];
}

export type PersonCard = Person & { coverKey: string | null };

export async function listPeopleCards(): Promise<PersonCard[]> {
  const rows = await sql.query(
    `select p.id, p.slug, p.name, p.relation_en, p.relation_id, p.intro_en,
            p.intro_id, p.cover_media_id, p.unlisted, p.sort, p.created_at,
            md.cover_key
     from people p
     left join lateral (
       select coalesce(md.thumb_key, md.storage_key) as cover_key
       from media md where md.id = p.cover_media_id
     ) md on true
     order by p.sort asc, p.name asc`,
  );
  return mapRows(rows) as unknown as PersonCard[];
}

// Falls back to the newest published photo when a person has no explicit
// cover, so the landing carousel has something to show for every person.
export async function listPeopleWithCover(): Promise<PersonCoverRow[]> {
  const rows = await sql.query(
    `select p.slug, p.name, p.relation_en, p.relation_id, c.cover_key
     from people p
     left join lateral (
       select coalesce(md.thumb_key, md.storage_key) as cover_key
       from media md
       join memories m on m.id = md.memory_id
       join memory_people mp on mp.memory_id = m.id
       where mp.person_id = p.id
         and md.kind = 'image'
         and (m.published = true or md.id = p.cover_media_id)
         and coalesce(md.thumb_key, md.storage_key) is not null
       order by (md.id = p.cover_media_id) desc, m.occurred_on desc,
                md.sort asc, md.id asc
       limit 1
     ) c on true
     where p.unlisted = false
     order by p.sort asc, p.name asc`,
  );
  return mapRows(rows) as PersonCoverRow[];
}

export async function getPersonBySlug(slug: string): Promise<Person | null> {
  if (!slugSchema.safeParse(slug).success) return null;
  const rows = await sql.query(
    `select ${PERSON_COLUMNS} from people where slug = $1`,
    [slug],
  );
  return (mapRows(rows)[0] as Person | undefined) ?? null;
}

export async function getPersonById(id: string): Promise<Person | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const rows = await sql.query(
    `select ${PERSON_COLUMNS} from people where id = $1`,
    [id],
  );
  return (mapRows(rows)[0] as Person | undefined) ?? null;
}

export async function createPerson(input: PersonInput): Promise<Person> {
  const value = personInputSchema.parse(input);
  const rows = await sql.query(
    `insert into people
       (slug, name, relation_en, relation_id, intro_en, intro_id, cover_media_id, unlisted, sort)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     returning ${PERSON_COLUMNS}`,
    [
      value.slug,
      value.name,
      value.relationEn ?? null,
      value.relationId ?? null,
      value.introEn ?? null,
      value.introId ?? null,
      value.coverMediaId ?? null,
      value.unlisted,
      value.sort,
    ],
  );
  return mapRows(rows)[0] as Person;
}

export async function updatePerson(
  id: string,
  input: PersonInput,
): Promise<Person | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const value = personInputSchema.parse(input);
  const rows = await sql.query(
    `update people set
       slug = $2, name = $3, relation_en = $4, relation_id = $5,
       intro_en = $6, intro_id = $7, cover_media_id = $8,
       unlisted = $9, sort = $10
     where id = $1
     returning ${PERSON_COLUMNS}`,
    [
      id,
      value.slug,
      value.name,
      value.relationEn ?? null,
      value.relationId ?? null,
      value.introEn ?? null,
      value.introId ?? null,
      value.coverMediaId ?? null,
      value.unlisted,
      value.sort,
    ],
  );
  return (mapRows(rows)[0] as Person | undefined) ?? null;
}

export async function deletePerson(id: string): Promise<boolean> {
  if (!uuidSchema.safeParse(id).success) return false;
  const rows = await sql`delete from people where id = ${id} returning id`;
  return rows.length > 0;
}
