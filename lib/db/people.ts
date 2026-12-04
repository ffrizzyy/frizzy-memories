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

export async function listPeopleWithCover(): Promise<PersonCoverRow[]> {
  const rows = await sql.query(
    `select p.slug, p.name, p.relation_en, p.relation_id,
            coalesce(md.thumb_key, md.storage_key) as cover_key
     from people p
     left join media md on md.id = p.cover_media_id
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
