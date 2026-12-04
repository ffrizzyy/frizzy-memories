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

export const GUESTBOOK_PAGE_SIZE = 20;

export async function listApprovedGuestbook(
  personId: string,
  page = 1,
): Promise<GuestbookEntry[]> {
  if (!uuidSchema.safeParse(personId).success) return [];
  const pageNumber = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
  const rows = await sql.query(
    `select ${GUESTBOOK_COLUMNS} from guestbook
     where person_id = $1 and status = 'approved'
     order by created_at desc
     limit $2 offset $3`,
    [personId, GUESTBOOK_PAGE_SIZE, (pageNumber - 1) * GUESTBOOK_PAGE_SIZE],
  );
  return mapRows(rows) as GuestbookEntry[];
}

export async function countApprovedGuestbook(personId: string): Promise<number> {
  if (!uuidSchema.safeParse(personId).success) return 0;
  const rows = await sql.query(
    `select count(*)::int as count from guestbook
     where person_id = $1 and status = 'approved'`,
    [personId],
  );
  return Number((rows[0] as { count: number }).count);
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

export async function deleteGuestbookEntry(id: string): Promise<boolean> {
  if (!uuidSchema.safeParse(id).success) return false;
  const rows = await sql`delete from guestbook where id = ${id} returning id`;
  return rows.length > 0;
}

export async function countRateEvents(
  ipHash: string,
  scope: string,
  since: Date,
): Promise<number> {
  const rows = await sql.query(
    `select count(*)::int as count from rate_events
     where ip_hash = $1 and scope = $2 and created_at > $3::timestamptz`,
    [ipHash, scope, since.toISOString()],
  );
  return Number((rows[0] as { count: number }).count);
}

export async function countSiteRateEvents(
  scope: string,
  since: Date,
): Promise<number> {
  const rows = await sql.query(
    `select count(*)::int as count from rate_events
     where scope = $1 and created_at > $2::timestamptz`,
    [scope, since.toISOString()],
  );
  return Number((rows[0] as { count: number }).count);
}

export async function recordRateEvent(
  ipHash: string,
  scope: string,
): Promise<void> {
  await sql`insert into rate_events (ip_hash, scope) values (${ipHash}, ${scope})`;
}

export async function cleanupGuestbookPrivacy(cutoff: Date): Promise<{
  rateEventsDeleted: number;
  hashesCleared: number;
}> {
  const deleted = await sql`
    delete from rate_events where created_at < ${cutoff.toISOString()}::timestamptz
    returning 1`;
  const cleared = await sql`
    update guestbook set ip_hash = ''
    where ip_hash <> ''
      and (
        status = 'rejected'
        or created_at < ${cutoff.toISOString()}::timestamptz
      )
    returning 1`;
  return { rateEventsDeleted: deleted.length, hashesCleared: cleared.length };
}
