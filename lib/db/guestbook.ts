import { sql } from "./index";
import { mapRows } from "./map";
import {
  guestbookInputSchema,
  guestbookStatusSchema,
  uuidSchema,
  type GuestbookInput,
} from "./schemas";

export type GuestbookStatus = "pending" | "approved" | "rejected";

export type GuestbookEntry = {
  id: string;
  personId: string | null;
  name: string;
  message: string;
  status: GuestbookStatus;
  createdAt: string;
};

const GUESTBOOK_COLUMNS = "id, person_id, name, message, status, created_at";

export async function listApprovedGuestbook(
  personId: string,
): Promise<GuestbookEntry[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const rows = await sql.query(
    `select ${GUESTBOOK_COLUMNS} from guestbook
     where person_id = $1 and status = 'approved'
     order by created_at asc`,
    [personId],
  );
  return mapRows(rows) as GuestbookEntry[];
}

export async function adminListGuestbook(
  status?: GuestbookStatus,
): Promise<GuestbookEntry[]> {
  const parsed = status ? guestbookStatusSchema.parse(status) : null;
  const rows = parsed
    ? await sql.query(
        `select ${GUESTBOOK_COLUMNS} from guestbook where status = $1 order by created_at desc`,
        [parsed],
      )
    : await sql.query(
        `select ${GUESTBOOK_COLUMNS} from guestbook order by created_at desc`,
      );
  return mapRows(rows) as GuestbookEntry[];
}

export async function createGuestbookEntry(
  input: GuestbookInput & { status?: GuestbookStatus },
): Promise<GuestbookEntry> {
  const value = guestbookInputSchema.parse(input);
  const status = input.status
    ? guestbookStatusSchema.parse(input.status)
    : "pending";
  const rows = await sql.query(
    `insert into guestbook (person_id, name, message, status, ip_hash)
     values ($1, $2, $3, $4, $5)
     returning ${GUESTBOOK_COLUMNS}`,
    [value.personId ?? null, value.name, value.message, status, value.ipHash],
  );
  return mapRows(rows)[0] as GuestbookEntry;
}

export async function setGuestbookStatus(
  id: string,
  status: GuestbookStatus,
): Promise<boolean> {
  if (!uuidSchema.safeParse(id).success) return false;
  const parsed = guestbookStatusSchema.parse(status);
  const rows = await sql`
    update guestbook set status = ${parsed} where id = ${id} returning id
  `;
  return rows.length > 0;
}
