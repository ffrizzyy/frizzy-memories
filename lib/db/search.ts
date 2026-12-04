import { adminSearchMemories, type Memory } from "./memories";
import { adminSearchPeople, type Person } from "./people";
import { adminSearchTags, type Tag } from "./tags";

export type AdminSearchResults = {
  memories: Memory[];
  people: Person[];
  tags: Tag[];
};

export async function adminSearch(term: string): Promise<AdminSearchResults> {
  const trimmed = term.trim();
  if (!trimmed) return { memories: [], people: [], tags: [] };
  const [memories, people, tags] = await Promise.all([
    adminSearchMemories(trimmed),
    adminSearchPeople(trimmed),
    adminSearchTags(trimmed),
  ]);
  return { memories, people, tags };
}
