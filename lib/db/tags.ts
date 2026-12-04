import { sql } from "./index";
import { mapRows } from "./map";
import { tagInputSchema, uuidSchema, type TagInput } from "./schemas";

export type Tag = {
  id: string;
  slug: string;
  labelEn: string | null;
  labelId: string | null;
};

const TAG_COLUMNS = "id, slug, label_en, label_id";

export async function listTags(): Promise<Tag[]> {
  const rows = await sql.query(
    `select ${TAG_COLUMNS} from tags order by slug asc`,
  );
  return mapRows(rows) as Tag[];
}

export async function adminSearchTags(
  term: string,
  limit = 10,
): Promise<Tag[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await sql.query(
    `select ${TAG_COLUMNS} from tags
     where slug ilike $1 or label_en ilike $1 or label_id ilike $1
     order by slug asc
     limit $2`,
    [pattern, limit],
  );
  return mapRows(rows) as Tag[];
}

export async function createTag(input: TagInput): Promise<Tag> {
  const value = tagInputSchema.parse(input);
  const rows = await sql.query(
    `insert into tags (slug, label_en, label_id)
     values ($1, $2, $3)
     returning ${TAG_COLUMNS}`,
    [value.slug, value.labelEn ?? null, value.labelId ?? null],
  );
  return mapRows(rows)[0] as Tag;
}

export async function updateTag(id: string, input: TagInput): Promise<Tag | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const value = tagInputSchema.parse(input);
  const rows = await sql.query(
    `update tags set slug = $2, label_en = $3, label_id = $4
     where id = $1
     returning ${TAG_COLUMNS}`,
    [id, value.slug, value.labelEn ?? null, value.labelId ?? null],
  );
  return (mapRows(rows)[0] as Tag | undefined) ?? null;
}

export async function deleteTag(id: string): Promise<boolean> {
  if (!uuidSchema.safeParse(id).success) return false;
  const rows = await sql`delete from tags where id = ${id} returning id`;
  return rows.length > 0;
}
