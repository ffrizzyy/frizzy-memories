import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

function refuse(reason) {
  console.error(`Refusing to seed: ${reason}`);
  console.error("The seed script only runs against the dev branch.");
  process.exit(1);
}

if (!databaseUrl?.startsWith("postgres")) {
  refuse("DATABASE_URL is missing or not a postgres:// URL");
}
if (process.env.VERCEL_ENV === "production") {
  refuse("VERCEL_ENV is production");
}
if (
  process.env.PRODUCTION_DATABASE_URL &&
  databaseUrl === process.env.PRODUCTION_DATABASE_URL
) {
  refuse("DATABASE_URL matches PRODUCTION_DATABASE_URL");
}

const sql = neon(databaseUrl);

const SHARE_IDS = [
  "seedmemoryaa",
  "seedmemorybb",
  "seedmemorycc",
  "seedmemorydd",
  "seedmemoryee",
  "seedmemoryff",
];

const people = [
  {
    slug: "seed-eka",
    name: "Eka",
    relationEn: "Grandmother",
    relationId: "Nenek",
    introEn: "Always had something cooking for everyone.",
    introId: "Selalu punya masakan untuk semua orang.",
  },
  {
    slug: "seed-rangga",
    name: "Rangga",
    relationEn: "Best friend",
    relationId: "Sahabat",
    introEn: "Met at school and never stopped laughing.",
    introId: "Bertemu di sekolah dan tidak pernah berhenti tertawa.",
  },
  {
    slug: "seed-mama",
    name: "Mama",
    relationEn: "Mother",
    relationId: "Ibu",
    introEn: "The reason this site exists.",
    introId: "Alasan situs ini ada.",
  },
];

const tags = [
  { slug: "seed-keluarga", labelEn: "family", labelId: "keluarga" },
  { slug: "seed-pantai", labelEn: "beach", labelId: "pantai" },
  { slug: "seed-rumah", labelEn: "home", labelId: "rumah" },
];

const memories = [
  {
    shareId: SHARE_IDS[0],
    type: "photo",
    titleEn: "Last summer at the beach",
    titleId: "Musim panas terakhir di pantai",
    bodyEn: "Salt in the hair and sand everywhere.",
    bodyId: "Garam di rambut dan pasir di mana-mana.",
    occurredOn: "2021-06-12",
    datePrecision: "day",
    personSlugs: ["seed-eka", "seed-mama"],
    tagSlugs: ["seed-keluarga", "seed-pantai"],
    media: [
      {
        kind: "image",
        storageKey: "/seed/beach-1.jpg",
        thumbKey: "/seed/beach-1-thumb.jpg",
        altEn: "Waves washing over bare feet",
        altId: "Ombak menyapu kaki telanjang",
        width: 1600,
        height: 1067,
        bytes: 266790,
        sort: 0,
      },
      {
        kind: "image",
        storageKey: "/seed/beach-2.jpg",
        thumbKey: "/seed/beach-2-thumb.jpg",
        altEn: "Sunset behind two silhouettes",
        altId: "Matahari terbenam di belakang dua siluet",
        width: 1600,
        height: 1067,
        bytes: 134148,
        sort: 1,
      },
    ],
  },
  {
    shareId: SHARE_IDS[1],
    type: "photo",
    titleEn: "The old house",
    titleId: "Rumah lama",
    bodyEn: null,
    bodyId: null,
    occurredOn: "1998-03-01",
    datePrecision: "month",
    personSlugs: ["seed-eka"],
    tagSlugs: ["seed-rumah", "seed-keluarga"],
    media: [
      {
        kind: "image",
        storageKey: "/seed/house.jpg",
        thumbKey: "/seed/house-thumb.jpg",
        altEn: "White house with a mango tree",
        altId: "Rumah putih dengan pohon mangga",
        width: 1600,
        height: 1067,
        bytes: 357069,
        sort: 0,
      },
    ],
  },
  {
    shareId: SHARE_IDS[5],
    type: "photo",
    titleEn: "Night market snacks",
    titleId: "Jajanan pasar malam",
    bodyEn: "We ate too much and stayed until the lights went out.",
    bodyId: "Kami makan terlalu banyak dan tinggal sampai lampunya padam.",
    occurredOn: "2022-02-11",
    datePrecision: "day",
    personSlugs: ["seed-rangga"],
    tagSlugs: [],
    media: [
      {
        kind: "image",
        storageKey: "/seed/night-market.jpg",
        thumbKey: "/seed/night-market-thumb.jpg",
        altEn: "Night market food stalls glowing under string lights",
        altId: "Kedai makanan pasar malam bersinar di bawah lampu",
        width: 1600,
        height: 1067,
        bytes: 283284,
        sort: 0,
      },
    ],
  },
  {
    shareId: SHARE_IDS[2],
    type: "video",
    titleEn: "New year fireworks",
    titleId: "Kembang api tahun baru",
    bodyEn: "Rangga nearly dropped the phone.",
    bodyId: "Rangga hampir menjatuhkan ponselnya.",
    occurredOn: "2020-12-25",
    datePrecision: "day",
    personSlugs: ["seed-rangga"],
    tagSlugs: [],
    media: [
      {
        kind: "youtube",
        youtubeId: "aqz-KE-bpKQ",
        altEn: "Fireworks over the neighbourhood",
        altId: "Kembang api di atas lingkungan",
        sort: 0,
      },
    ],
  },
  {
    shareId: SHARE_IDS[3],
    type: "voice",
    titleEn: "Eka humming",
    titleId: "Eka bersenandung",
    bodyEn: "A voice note I will never delete.",
    bodyId: "Catatan suara yang tidak akan pernah kuhapus.",
    occurredOn: "2021-01-09",
    datePrecision: "day",
    personSlugs: ["seed-eka"],
    tagSlugs: ["seed-keluarga"],
    media: [
      {
        kind: "audio",
        storageKey: "/seed/hum.m4a",
        durationS: 34.5,
        bytes: 12792,
        altEn: "Humming recording",
        altId: "Rekaman bersenandung",
        sort: 0,
      },
    ],
  },
  {
    shareId: SHARE_IDS[4],
    type: "story",
    titleEn: "The motorbike ride",
    titleId: "Perjalanan motor",
    bodyEn: "We drove until the road turned to dust and kept going.",
    bodyId: "Kami berkendara sampai jalan berubah menjadi debu dan terus melaju.",
    occurredOn: "2019-01-01",
    datePrecision: "year",
    personSlugs: ["seed-rangga"],
    tagSlugs: ["seed-pantai"],
    media: [],
  },
];

const guestbook = [
  {
    personSlug: "seed-eka",
    name: "Aunty Wati",
    message: "Nenek selalu membuatku tersenyum. Terima kasih sudah menyimpan ini.",
    status: "approved",
  },
  {
    personSlug: "seed-mama",
    name: "Dewi",
    message: "I remember that beach day too!",
    status: "pending",
  },
];

// Cleanup previous seed data so the script is idempotent.
await sql`delete from guestbook where name in ('Aunty Wati', 'Dewi')`;
await sql`delete from memories where share_id = any(${SHARE_IDS}::text[])`;
await sql`delete from people where slug like 'seed-%'`;
await sql`delete from tags where slug like 'seed-%'`;

const personIds = new Map();
for (const person of people) {
  const rows = await sql`
    insert into people (id, slug, name, relation_en, relation_id, intro_en, intro_id)
    values (${randomUUID()}, ${person.slug}, ${person.name},
      ${person.relationEn}, ${person.relationId},
      ${person.introEn}, ${person.introId})
    returning id`;
  personIds.set(person.slug, rows[0].id);
}

const tagIds = new Map();
for (const tag of tags) {
  const rows = await sql`
    insert into tags (id, slug, label_en, label_id)
    values (${randomUUID()}, ${tag.slug}, ${tag.labelEn}, ${tag.labelId})
    returning id`;
  tagIds.set(tag.slug, rows[0].id);
}

const coverByPerson = new Map();

for (const memory of memories) {
  const memoryId = randomUUID();
  await sql`
    insert into memories
      (id, share_id, type, title_en, title_id, body_en, body_id,
       occurred_on, date_precision)
    values (${memoryId}, ${memory.shareId}, ${memory.type},
      ${memory.titleEn}, ${memory.titleId}, ${memory.bodyEn}, ${memory.bodyId},
      ${memory.occurredOn}, ${memory.datePrecision})`;

  for (const personSlug of memory.personSlugs) {
    await sql`insert into memory_people (memory_id, person_id)
      values (${memoryId}, ${personIds.get(personSlug)})`;
  }
  for (const tagSlug of memory.tagSlugs) {
    await sql`insert into memory_tags (memory_id, tag_id)
      values (${memoryId}, ${tagIds.get(tagSlug)})`;
  }
  for (const row of memory.media) {
    const mediaId = randomUUID();
    await sql`
      insert into media
        (id, memory_id, kind, storage_key, thumb_key, youtube_id,
         width, height, bytes, duration_s, alt_en, alt_id, sort)
      values (${mediaId}, ${memoryId}, ${row.kind},
        ${row.storageKey ?? null}, ${row.thumbKey ?? null},
        ${row.youtubeId ?? null}, ${row.width ?? null}, ${row.height ?? null},
        ${row.bytes ?? null}, ${row.durationS ?? null},
        ${row.altEn ?? null}, ${row.altId ?? null}, ${row.sort ?? 0})`;
    if (row.kind === "image" && memory.type === "photo") {
      for (const personSlug of memory.personSlugs) {
        coverByPerson.set(personSlug, mediaId);
      }
    }
  }
}

for (const [personSlug, mediaId] of coverByPerson) {
  await sql`update people set cover_media_id = ${mediaId}
    where id = ${personIds.get(personSlug)}`;
}

for (const entry of guestbook) {
  await sql`
    insert into guestbook (id, person_id, name, message, status, ip_hash)
    values (${randomUUID()}, ${personIds.get(entry.personSlug)},
      ${entry.name}, ${entry.message}, ${entry.status}, 'seed-ip-hash')`;
}

console.log(
  `Seeded ${people.length} people, ${tags.length} tags, ${memories.length} memories, ${guestbook.length} guestbook rows.`,
);
