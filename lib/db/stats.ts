import { sql } from "./index";

export type AdminCounts = {
  people: number;
  memories: number;
  tags: number;
  pendingGuestbook: number;
};

function countOf(rows: { count?: unknown }[]): number {
  const value = rows[0]?.count;
  return typeof value === "number" ? value : Number(value ?? 0);
}

export async function getAdminCounts(): Promise<AdminCounts> {
  const [people, memories, tags, pending] = await Promise.all([
    sql`select count(*)::int as count from people`,
    sql`select count(*)::int as count from memories`,
    sql`select count(*)::int as count from tags`,
    sql`select count(*)::int as count from guestbook where status = 'pending'`,
  ]);
  return {
    people: countOf(people),
    memories: countOf(memories),
    tags: countOf(tags),
    pendingGuestbook: countOf(pending),
  };
}
