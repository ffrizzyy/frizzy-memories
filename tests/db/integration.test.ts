import { afterAll, describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import {
  createGuestbookEntry,
  listApprovedGuestbook,
  setGuestbookStatus,
} from "@/lib/db/guestbook";
import {
  adminGetMemory,
  createMemory,
  deleteMemory,
  getMemoryByShareId,
  listPersonPhotos,
  searchMemories,
  updateMemory,
} from "@/lib/db/memories";
import {
  createPerson,
  deletePerson,
  getPersonBySlug,
  listPeople,
} from "@/lib/db/people";
import { createTag, deleteTag } from "@/lib/db/tags";

// Runs only against the Neon dev branch: INTEGRATION_DB=1 pnpm test:db
const enabled = process.env.INTEGRATION_DB === "1";
const marker = `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

describe.skipIf(!enabled)("content-model integration (dev branch)", () => {
  afterAll(async () => {
    await sql`delete from memories
      where title_en like ${`${marker}%`} or title_id like ${`${marker}%`}`;
    await sql`delete from guestbook where name like ${`${marker}%`}`;
    await sql`delete from tags where slug like ${`${marker}%`}`;
    await sql`delete from people where slug like ${`${marker}%`}`;
  });

  it("hides unlisted people from listPeople but returns them by slug", async () => {
    const listed = await createPerson({
      slug: `${marker}-listed`,
      name: "Listed Person",
      relationEn: "Friend",
    });
    const unlisted = await createPerson({
      slug: `${marker}-unlisted`,
      name: "Unlisted Person",
      relationEn: "Friend",
      unlisted: true,
    });

    try {
      const publicSlugs = (await listPeople()).map((person) => person.slug);
      expect(publicSlugs).toContain(listed.slug);
      expect(publicSlugs).not.toContain(unlisted.slug);

      const allSlugs = (await listPeople(true)).map((person) => person.slug);
      expect(allSlugs).toContain(unlisted.slug);

      expect((await getPersonBySlug(unlisted.slug))?.id).toBe(unlisted.id);
    } finally {
      await deletePerson(listed.id);
      await deletePerson(unlisted.id);
    }
  });

  it("keeps pending guestbook rows private until approved", async () => {
    const person = await createPerson({
      slug: `${marker}-guest`,
      name: "Guestbook Host",
      relationEn: "Friend",
    });
    let entryId = "";

    try {
      const entry = await createGuestbookEntry({
        personId: person.id,
        name: `${marker} Ana`,
        message: "Halo, kenangan yang indah!",
        ipHash: "integration-test-hash",
      });
      entryId = entry.id;

      expect(entry.status).toBe("pending");
      expect(await listApprovedGuestbook(person.id)).toHaveLength(0);

      expect(await setGuestbookStatus(entry.id, "approved")).toBe(true);
      const approved = await listApprovedGuestbook(person.id);
      expect(approved.map((row) => row.id)).toContain(entry.id);

      await setGuestbookStatus(entry.id, "rejected");
      expect(await listApprovedGuestbook(person.id)).toHaveLength(0);
    } finally {
      if (entryId) {
        await sql`delete from guestbook where id = ${entryId}`;
      }
      await deletePerson(person.id);
    }
  });

  it(
    "creates, updates and cascade-deletes a memory",
    async () => {
      const person = await createPerson({
        slug: `${marker}-mem`,
        name: "Memory Person",
        relationEn: "Friend",
      });
      const tag = await createTag({
        slug: `${marker}-tag`,
        labelEn: "Test tag",
      });

      const created = await createMemory({
        type: "photo",
        titleEn: `${marker} two images`,
        occurredOn: "2021-06-12",
        personIds: [person.id],
        tagIds: [tag.id],
        media: [
          { kind: "image", storageKey: "seed/a.jpg", altEn: "First", sort: 1 },
          { kind: "image", storageKey: "seed/b.jpg", altEn: "Second", sort: 0 },
        ],
      });

      try {
        const fetched = await getMemoryByShareId(created.shareId);
        expect(fetched?.media).toHaveLength(2);

        const cards = await listPersonPhotos(person.id);
        expect(cards).toHaveLength(1);
        expect(cards[0].media.storageKey).toBe("seed/b.jpg");

        const updated = await updateMemory(created.id, {
          type: "photo",
          titleId: `${marker} dua gambar`,
          occurredOn: "2021-06-12",
          personIds: [person.id],
          tagIds: [tag.id],
          media: [
            { kind: "image", storageKey: "seed/c.jpg", altId: "Ketiga" },
          ],
        });
        expect(updated?.shareId).toBe(created.shareId);

        const afterUpdate = await adminGetMemory(created.id);
        expect(afterUpdate?.titleId).toBe(`${marker} dua gambar`);
        expect(afterUpdate?.media).toHaveLength(1);

        await updateMemory(created.id, {
          type: "photo",
          titleEn: `${marker} hidden`,
          occurredOn: "2021-06-12",
          published: false,
          media: [
            { kind: "image", storageKey: "seed/d.jpg", altEn: "Hidden" },
          ],
        });
        expect(await getMemoryByShareId(created.shareId)).toBeNull();

        expect(await deleteMemory(created.id)).toBe(true);
        expect(await adminGetMemory(created.id)).toBeNull();

        const mediaLeft =
          await sql`select id from media where memory_id = ${created.id}`;
        const linksLeft =
          await sql`select memory_id from memory_people where memory_id = ${created.id}`;
        expect(mediaLeft).toHaveLength(0);
        expect(linksLeft).toHaveLength(0);
      } finally {
        await deleteMemory(created.id);
        await deleteTag(tag.id);
        await deletePerson(person.id);
      }
    },
    30_000,
  );

  it("searches both languages and filters by person", async () => {
    const person = await createPerson({
      slug: `${marker}-search`,
      name: "Search Person",
      relationEn: "Friend",
    });

    const indo = await createMemory({
      type: "story",
      titleId: `Pantai ${marker}`,
      bodyEn: "Waves and salt",
      occurredOn: "2020-01-02",
      personIds: [person.id],
    });
    const english = await createMemory({
      type: "story",
      titleEn: `Mountains ${marker}`,
      occurredOn: "2020-01-03",
    });

    try {
      const hits = await searchMemories(marker);
      expect(hits.map((memory) => memory.id).sort()).toEqual(
        [indo.id, english.id].sort(),
      );

      const filtered = await searchMemories(marker, {
        personSlug: person.slug,
      });
      expect(filtered.map((memory) => memory.id)).toEqual([indo.id]);

      expect(await searchMemories("   ")).toEqual([]);
    } finally {
      await deleteMemory(indo.id);
      await deleteMemory(english.id);
      await deletePerson(person.id);
    }
  });
});
