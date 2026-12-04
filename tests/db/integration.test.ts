import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import {
  adminListGuestbook,
  cleanupGuestbookPrivacy,
  createGuestbookEntry,
  deleteGuestbookEntry,
  listApprovedGuestbook,
  setGuestbookStatus,
} from "@/lib/db/guestbook";
import {
  adminGetMemory,
  adminListMemoryCards,
  createMemory,
  deleteMemory,
  getMemoryByShareId,
  listPersonGallery,
  listPersonMemoryCards,
  listPersonPhotos,
  publicShareExists,
  searchMemories,
  updateMemory,
} from "@/lib/db/memories";
import {
  createPerson,
  deletePerson,
  getPersonById,
  getPersonBySlug,
  listCoverCandidates,
  listPeople,
  listPeopleCards,
  updatePerson,
} from "@/lib/db/people";
import { adminSearch } from "@/lib/db/search";
import { createTag, deleteTag, updateTag } from "@/lib/db/tags";
import { getAdminCounts } from "@/lib/db/stats";
import { listMediaStorageKeys } from "@/lib/db/media";
import { FakeStorageAdapter } from "@/lib/storage/fake";
import { listOrphanKeys } from "@/lib/storage/orphans";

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

  it("hides unlisted people from listPeople but returns them by slug", async () => {    const listed = await createPerson({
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
      expect((await getPersonById(listed.id))?.slug).toBe(listed.slug);
      expect(await getPersonById("not-a-uuid")).toBeNull();
    } finally {
      await deletePerson(listed.id);
      await deletePerson(unlisted.id);
    }
  });

  it("renames a tag by id and rejects an invalid id", async () => {
    const tag = await createTag({
      slug: `${marker}-rename`,
      labelEn: "Before",
    });
    try {
      const updated = await updateTag(tag.id, {
        slug: `${marker}-renamed`,
        labelEn: "After",
        labelId: "Sesudah",
      });
      expect(updated?.slug).toBe(`${marker}-renamed`);
      expect(updated?.labelEn).toBe("After");
      expect(updated?.labelId).toBe("Sesudah");
      expect(
        await updateTag("not-a-uuid", { slug: `${marker}-x`, labelEn: "X" }),
      ).toBeNull();
    } finally {
      await deleteTag(tag.id);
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

      expect(await deleteGuestbookEntry(entry.id)).toBe(true);
      entryId = "";
      expect(
        (await adminListGuestbook()).map((row) => row.id),
      ).not.toContain(entry.id);
      expect(await deleteGuestbookEntry("not-a-uuid")).toBe(false);
    } finally {
      if (entryId) {
        await sql`delete from guestbook where id = ${entryId}`;
      }
      await deletePerson(person.id);
    }
  });

  it("clears old rate events and stale guestbook hashes", async () => {
    const person = await createPerson({
      slug: `${marker}-cleanup`,
      name: "Cleanup Host",
      relationEn: "Friend",
    });
    const old = new Date(Date.now() - 40 * 24 * 60 * 60 * 1_000).toISOString();
    const recent = new Date(
      Date.now() - 1 * 24 * 60 * 60 * 1_000,
    ).toISOString();

    const oldRows = (await sql`
      insert into guestbook (person_id, name, message, status, ip_hash, created_at)
      values (${person.id}, ${`${marker} Old`}, 'Old message', 'pending',
        'old-hash', ${old}::timestamptz)
      returning id`) as { id: string }[];
    const rejectedRows = (await sql`
      insert into guestbook (person_id, name, message, status, ip_hash, created_at)
      values (${person.id}, ${`${marker} Rejected`}, 'Rejected message',
        'rejected', 'rejected-hash', ${recent}::timestamptz)
      returning id`) as { id: string }[];
    const keptRows = (await sql`
      insert into guestbook (person_id, name, message, status, ip_hash, created_at)
      values (${person.id}, ${`${marker} Kept`}, 'Kept message',
        'approved', 'kept-hash', ${recent}::timestamptz)
      returning id`) as { id: string }[];

    await sql`
      insert into rate_events (ip_hash, scope, created_at)
      values ('cleanup-test', 'guestbook', ${old}::timestamptz)`;

    const ids = [oldRows[0].id, rejectedRows[0].id, keptRows[0].id];
    try {
      const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1_000);
      const result = await cleanupGuestbookPrivacy(cutoff);
      expect(result.rateEventsDeleted).toBeGreaterThanOrEqual(1);
      expect(result.hashesCleared).toBeGreaterThanOrEqual(2);

      const rows = (await sql`
        select id, ip_hash from guestbook
        where id = any(${ids}::uuid[])`) as { id: string; ip_hash: string }[];
      const hashes = new Map(rows.map((row) => [row.id, row.ip_hash]));
      expect(hashes.get(oldRows[0].id)).toBe("");
      expect(hashes.get(rejectedRows[0].id)).toBe("");
      expect(hashes.get(keptRows[0].id)).toBe("kept-hash");

      const events = (await sql`
        select count(*)::int as count from rate_events
        where ip_hash = 'cleanup-test'`) as { count: number }[];
      expect(events[0].count).toBe(0);
    } finally {
      await sql`delete from guestbook where id = any(${ids}::uuid[])`;
      await deletePerson(person.id);
    }
  });

  it("counts totals and pending guestbook rows", async () => {
    const before = await getAdminCounts();
    const person = await createPerson({
      slug: `${marker}-count`,
      name: "Count Person",
      relationEn: "Friend",
    });
    const tag = await createTag({
      slug: `${marker}-count`,
      labelEn: "Count tag",
    });
    const entry = await createGuestbookEntry({
      personId: person.id,
      name: `${marker} Counter`,
      message: "Counting.",
      ipHash: "integration-test-hash",
    });

    try {
      const after = await getAdminCounts();
      expect(after.people).toBe(before.people + 1);
      expect(after.tags).toBe(before.tags + 1);
      expect(after.pendingGuestbook).toBe(before.pendingGuestbook + 1);
      expect(after.memories).toBe(before.memories);
    } finally {
      await deleteGuestbookEntry(entry.id);
      await deleteTag(tag.id);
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

      const memoryId = randomUUID();
      const created = await createMemory(
        {
          type: "photo",
          titleEn: `${marker} two images`,
          occurredOn: "2021-06-12",
          personIds: [person.id],
          tagIds: [tag.id],
          media: [
            { kind: "image", storageKey: "seed/a.jpg", altEn: "First", sort: 1 },
            { kind: "image", storageKey: "seed/b.jpg", altEn: "Second", sort: 0 },
          ],
        },
        memoryId,
      );
      expect(created.id).toBe(memoryId);

      try {
        const fetched = await getMemoryByShareId(created.shareId);
        expect(fetched?.media).toHaveLength(2);
        expect(fetched?.occurredOn).toBe("2021-06-12");

        expect(await publicShareExists(created.shareId)).toBe(true);
        expect(await publicShareExists("222222222222")).toBe(false);
        expect(await publicShareExists("not-a-share-id")).toBe(false);

        const tagHits = await searchMemories("", { tagSlug: tag.slug });
        expect(tagHits.map((memory) => memory.id)).toContain(created.id);

        const cards = await listPersonPhotos(person.id);
        expect(cards).toHaveLength(1);
        expect(cards[0].media.storageKey).toBe("seed/b.jpg");

        const memoryCards = await listPersonMemoryCards(person.id);
        expect(memoryCards.map((memory) => memory.id)).toContain(created.id);
        expect(
          memoryCards.find((memory) => memory.id === created.id)?.coverKey,
        ).toBe("seed/b.jpg");
        expect(await listPersonMemoryCards("not-a-uuid")).toEqual([]);

        const gallery = await listPersonGallery(person.id);
        expect(gallery.map((photo) => photo.storageKey)).toEqual([
          "seed/b.jpg",
          "seed/a.jpg",
        ]);
        expect(await listPersonGallery("not-a-uuid")).toEqual([]);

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

  it("offers only published photo memories as cover candidates", async () => {
    const person = await createPerson({
      slug: `${marker}-cover`,
      name: "Cover Person",
      relationEn: "Friend",
    });
    const memoryId = randomUUID();
    await createMemory(
      {
        type: "photo",
        titleEn: `${marker} cover memory`,
        occurredOn: "2020-01-02",
        personIds: [person.id],
        media: [
          { kind: "image", storageKey: "seed/cover.jpg", altEn: "Cover" },
        ],
      },
      memoryId,
    );

    try {
      const media = (await adminGetMemory(memoryId))?.media[0];
      expect(media).toBeDefined();
      if (!media) return;

      const published = await listCoverCandidates(person.id, null);
      expect(published.map((candidate) => candidate.mediaId)).toContain(
        media.id,
      );

      // Keep the media row: updateMemory would replace it with a new id.
      await sql`update memories set published = false where id = ${memoryId}`;

      expect(await listCoverCandidates(person.id, null)).toHaveLength(0);
      const withCurrent = await listCoverCandidates(person.id, media.id);
      expect(withCurrent.map((candidate) => candidate.mediaId)).toEqual([
        media.id,
      ]);

      const saved = await updatePerson(person.id, {
        slug: person.slug,
        name: person.name,
        relationEn: "Friend",
        coverMediaId: media.id,
      });
      expect(saved?.coverMediaId).toBe(media.id);
    } finally {
      await sql`update people set cover_media_id = null where id = ${person.id}`;
      await deleteMemory(memoryId);
      await deletePerson(person.id);
    }
  }, 30_000);

  it("differs bucket objects against media rows", async () => {
    const memoryId = randomUUID();
    await createMemory(
      {
        type: "photo",
        titleEn: `${marker} sweep`,
        occurredOn: "2022-02-02",
        media: [
          {
            kind: "image",
            storageKey: `images/${memoryId}/${randomUUID()}.jpg`,
            thumbKey: `thumbs/${memoryId}/${randomUUID()}.jpg`,
            altEn: "Sweep",
          },
        ],
      },
      memoryId,
    );

    try {
      const known = await listMediaStorageKeys();
      expect(known.length).toBeGreaterThan(0);

      const storage = new FakeStorageAdapter();
      for (const key of known) {
        storage.recordUpload(key, 10, "image/jpeg");
      }
      const orphan = `images/${randomUUID()}/${randomUUID()}.jpg`;
      storage.recordUpload(orphan, 10, "image/jpeg");

      expect(await listOrphanKeys(storage, known)).toEqual([orphan]);
    } finally {
      await deleteMemory(memoryId);
    }
  }, 30_000);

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

  it("lists admin memory cards with the first image as cover", async () => {
    const memoryId = randomUUID();
    await createMemory(
      {
        type: "photo",
        titleEn: `${marker} cards`,
        occurredOn: "2023-03-04",
        media: [
          {
            kind: "image",
            storageKey: "seed/late.jpg",
            thumbKey: "thumbs/cards/second.jpg",
            altEn: "Second",
            sort: 1,
          },
          {
            kind: "image",
            storageKey: "seed/early.jpg",
            thumbKey: "thumbs/cards/first.jpg",
            altEn: "First",
            sort: 0,
          },
        ],
      },
      memoryId,
    );

    try {
      const cards = await adminListMemoryCards();
      const card = cards.find((item) => item.id === memoryId);
      expect(card?.coverKey).toBe("thumbs/cards/first.jpg");
      expect(card?.occurredOn).toBe("2023-03-04");
      expect(await adminListMemoryCards(1)).toHaveLength(1);
    } finally {
      await deleteMemory(memoryId);
    }
  });

  it("lists people cards with their chosen cover", async () => {
    const person = await createPerson({
      slug: `${marker}-card`,
      name: "Card Person",
      relationEn: "Friend",
    });
    const memoryId = randomUUID();
    await createMemory(
      {
        type: "photo",
        titleEn: `${marker} card cover`,
        occurredOn: "2020-04-05",
        personIds: [person.id],
        media: [
          {
            kind: "image",
            storageKey: "seed/card.jpg",
            thumbKey: "thumbs/card/cover.jpg",
            altEn: "Cover",
          },
        ],
      },
      memoryId,
    );

    try {
      const mediaId = (await adminGetMemory(memoryId))?.media[0]?.id;
      expect(mediaId).toBeDefined();
      await updatePerson(person.id, {
        slug: person.slug,
        name: person.name,
        relationEn: "Friend",
        unlisted: false,
        sort: 0,
        coverMediaId: mediaId,
      });

      const card = (await listPeopleCards()).find(
        (item) => item.id === person.id,
      );
      expect(card?.coverKey).toBe("thumbs/card/cover.jpg");
    } finally {
      await deleteMemory(memoryId);
      await deletePerson(person.id);
    }
  });

  it("searches memories, people and tags together for the admin", async () => {
    const person = await createPerson({
      slug: `${marker}-search`,
      name: `Searchable ${marker}`,
      relationEn: "Friend",
    });
    const tag = await createTag({
      slug: `${marker}-tag`,
      labelEn: `Theme ${marker}`,
    });
    const memory = await createMemory({
      type: "story",
      titleEn: `Story ${marker}`,
      occurredOn: "2020-01-01",
    });

    try {
      const results = await adminSearch(marker);
      expect(results.memories.map((item) => item.id)).toContain(memory.id);
      expect(results.people.map((item) => item.id)).toContain(person.id);
      expect(results.tags.map((item) => item.id)).toContain(tag.id);
      expect(await adminSearch("   ")).toEqual({
        memories: [],
        people: [],
        tags: [],
      });
    } finally {
      await deleteMemory(memory.id);
      await deleteTag(tag.id);
      await deletePerson(person.id);
    }
  });
});
