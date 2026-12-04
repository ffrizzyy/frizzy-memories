#!/usr/bin/env node
// Ingest a memory from a local JSON manifest without the admin UI (which needs
// a Google session). Mirrors lib/db/memories.ts#createMemory, lib/storage/keys
// and lib/media/limits. Dry-run by default; pass --commit to write.
//
// Quick mode — photo + person name, everything else derived:
//   pnpm memory:add --photo ./baby.jpg --person "Aim Culun" --commit
//   pnpm memory:add --photo a.jpg --photo b.jpg --person aim --date 2014 --tags family,baby
//
// Manifest mode:
//   pnpm memory:add path/to/manifest.json [--commit] [--base https://frizzy.my.id]
//
// Manifest:
// {
//   "type": "photo",                     // photo (default with media) | story
//   "titleEn": "...", "titleId": "...",  // at least one title
//   "bodyEn": "...", "bodyId": "...",
//   "occurredOn": "2015-01-01",          // month -> day 01, year -> Jan 1
//   "datePrecision": "day",              // day (default) | month | year
//   "published": true,
//   "people": [{ "slug": "adik", "name": "...", "relationEn": "Little brother", "relationId": "Adik", "introEn": "...", "introId": "..." }],
//   "tags":   [{ "slug": "family", "labelEn": "Family", "labelId": "Keluarga" }],
//   "media":  [{ "file": "./photo.jpg", "altEn": "...", "altId": "..." }]
// }

import { randomInt, randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const IMAGE_STORED_MAX_BYTES = 1.5 * 1024 * 1024;
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SHARE_ID_ALPHABET =
  "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function newShareId() {
  let id = "";
  for (let i = 0; i < 12; i += 1) {
    id += SHARE_ID_ALPHABET[randomInt(SHARE_ID_ALPHABET.length)];
  }
  return id;
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function text(value, label) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") fail(`${label} must be a string`);
  return value.trim() || null;
}

function checkDate(occurredOn, precision) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredOn ?? "")) {
    fail("occurredOn must be YYYY-MM-DD");
  }
  const parsed = new Date(`${occurredOn}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) fail("occurredOn is not a valid date");
  if (precision === "month" && occurredOn.slice(8, 10) !== "01") {
    fail("month precision needs the 1st of the month (e.g. 2015-01-01)");
  }
  if (precision === "year" && (occurredOn.slice(5, 7) !== "01" || occurredOn.slice(8, 10) !== "01")) {
    fail("year precision needs January 1st (e.g. 2015-01-01)");
  }
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseQuickDate(value) {
  if (/^\d{4}$/.test(value)) return { occurredOn: `${value}-01-01`, datePrecision: "year" };
  if (/^\d{4}-\d{2}$/.test(value)) return { occurredOn: `${value}-01`, datePrecision: "month" };
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return { occurredOn: value, datePrecision: "day" };
  fail("--date must be YYYY, YYYY-MM or YYYY-MM-DD");
}

async function quickManifest(flags) {
  const name = (flags.person ?? "").trim();
  if (!name) fail("quick mode needs --person <name>");
  const slug = slugify(name);
  if (!slug) fail("could not derive a slug from --person; use letters/numbers");

  const sql = neon(process.env.DATABASE_URL);
  const existing = await sql`
    select id, slug, name from people
    where lower(name) = lower(${name}) or slug = ${slug}
    limit 1`;
  const person = existing[0] ?? null;

  let occurredOn;
  let datePrecision;
  if (flags.date) {
    ({ occurredOn, datePrecision } = parseQuickDate(flags.date));
  } else {
    const firstPath = path.resolve(flags.photo[0]);
    const meta = readJpegMeta(await readFile(firstPath));
    if (!meta.date) {
      fail(
        `no EXIF date in ${path.basename(firstPath)}; pass --date YYYY (or YYYY-MM / YYYY-MM-DD)`,
      );
    }
    occurredOn = meta.date;
    datePrecision = "day";
  }

  const tagSlugs = (flags.tags ?? "family")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const altEn = flags.alt ?? `Photo of ${name}`;

  return {
    type: "photo",
    titleEn: flags.title ?? `${name} · ${occurredOn.slice(0, 4)}`,
    bodyEn: flags.body ?? null,
    occurredOn,
    datePrecision,
    published: true,
    people: [
      {
        slug: person?.slug ?? slug,
        name: person?.name ?? name,
        relationEn: flags["relation-en"] ?? "Family",
        relationId: flags["relation-id"] ?? "Keluarga",
      },
    ],
    tags: tagSlugs.map((tagSlug) => ({ slug: tagSlug })),
    media: flags.photo.map((file) => ({
      file,
      altEn,
      altId: `Foto ${name}`,
    })),
  };
}

// --- JPEG metadata (dimensions + EXIF orientation) -------------------------

const SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function exifDateToIso(value) {
  const match = /^(\d{4}):(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function exifData(buf, tiff) {
  const result = { orientation: 1, date: null };
  try {
    const little = buf.toString("latin1", tiff, tiff + 2) === "II";
    const u16 = (o) => (little ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
    const u32 = (o) => (little ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
    if (u16(tiff + 2) !== 42) return result;
    const readAscii = (entry) => {
      const count = u32(entry + 4);
      if (count < 5) return "";
      const start = tiff + u32(entry + 8);
      return buf.toString("latin1", start, Math.min(start + count, buf.length));
    };
    const walk = (offset) => {
      if (!Number.isFinite(offset) || offset + 2 > buf.length) return null;
      const entries = u16(offset);
      let sub = null;
      for (let i = 0; i < entries; i += 1) {
        const entry = offset + 2 + i * 12;
        if (entry + 12 > buf.length) break;
        const tag = u16(entry);
        if (tag === 0x0112) {
          const orientation = u16(entry + 8);
          if (orientation >= 1 && orientation <= 8) result.orientation = orientation;
        } else if (tag === 0x0132 || tag === 0x9003 || tag === 0x9004) {
          const date = exifDateToIso(readAscii(entry).trim());
          if (date && !result.date) result.date = date;
        } else if (tag === 0x8769) {
          sub = tiff + u32(entry + 8);
        }
      }
      return sub;
    };
    const sub = walk(tiff + u32(tiff + 4));
    if (sub) walk(sub);
  } catch {
    // Malformed EXIF: fall back to unrotated dimensions and no date.
  }
  return result;
}

function readJpegMeta(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    fail("only JPEG files are supported by this CLI (the admin re-encodes others)");
  }
  let offset = 2;
  let width = null;
  let height = null;
  let exif = { orientation: 1, date: null };
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9) break;
    if (offset + 2 > buf.length) break;
    const length = buf.readUInt16BE(offset);
    if (length < 2) break;
    const data = offset + 2;
    if (marker === 0xe1 && buf.toString("latin1", data, data + 6) === "Exif\0\0") {
      exif = exifData(buf, data + 6);
    } else if (SOF_MARKERS.has(marker) && data + 5 <= buf.length) {
      height = buf.readUInt16BE(data + 1);
      width = buf.readUInt16BE(data + 3);
    }
    offset += length;
  }
  if (exif.orientation >= 5) {
    [width, height] = [height, width];
  }
  return { width, height, date: exif.date };
}

// --- storage ----------------------------------------------------------------

function storageFromEnv() {
  const endpoint = process.env.STORAGE_ENDPOINT;
  const bucket = process.env.STORAGE_BUCKET;
  const accessKeyId = process.env.STORAGE_KEY;
  const secretAccessKey = process.env.STORAGE_SECRET;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    fail("missing STORAGE_ENDPOINT / STORAGE_BUCKET / STORAGE_KEY / STORAGE_SECRET");
  }
  const region = /\.([a-z]{2}-[a-z0-9-]+-\d)\.aws\.neon\.tech$/i.exec(new URL(endpoint).hostname)?.[1];
  if (!region) fail("STORAGE_ENDPOINT is not a Neon Object Storage endpoint");
  const client = new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return { client, bucket };
}

async function putObject(storage, key, body) {
  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: key,
      Body: body,
      ContentType: "image/jpeg",
      CacheControl: IMMUTABLE_CACHE_CONTROL,
    }),
  );
}

async function deleteObject(storage, key) {
  await storage.client.send(new DeleteObjectCommand({ Bucket: storage.bucket, Key: key }));
}

// --- main -------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);
  const valuedFlags = new Set([
    "photo",
    "person",
    "date",
    "title",
    "body",
    "tags",
    "alt",
    "relation-en",
    "relation-id",
    "base",
  ]);
  const flags = { photo: [] };
  let manifestPath = null;
  let commit = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--commit") {
      commit = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      if (!valuedFlags.has(key)) fail(`unknown flag ${arg}`);
      const value = args[i + 1];
      if (value === undefined) fail(`${arg} needs a value`);
      i += 1;
      if (key === "photo") flags.photo.push(value);
      else flags[key] = value;
      continue;
    }
    if (manifestPath) fail("pass a single manifest path");
    manifestPath = arg;
  }
  if (manifestPath && flags.photo.length > 0) {
    fail("pass either a manifest path or --photo flags, not both");
  }
  const base = flags.base ?? "https://frizzy.my.id";

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl?.startsWith("postgres")) fail("DATABASE_URL must be a postgres URL");

  let manifest;
  let rootDir;
  if (manifestPath) {
    const manifestFile = path.resolve(manifestPath);
    manifest = JSON.parse(await readFile(manifestFile, "utf8"));
    rootDir = path.dirname(manifestFile);
  } else if (flags.photo.length > 0) {
    manifest = await quickManifest(flags);
    rootDir = process.cwd();
  } else {
    fail("pass a manifest path, or --photo <file> --person <name> for quick mode");
  }

  const titleEn = text(manifest.titleEn, "titleEn");
  const titleId = text(manifest.titleId, "titleId");
  if (!hasText(titleEn) && !hasText(titleId)) fail("at least one of titleEn/titleId is required");

  const datePrecision = manifest.datePrecision ?? "day";
  if (!["day", "month", "year"].includes(datePrecision)) fail("datePrecision must be day, month or year");
  checkDate(manifest.occurredOn, datePrecision);

  const mediaIn = Array.isArray(manifest.media) ? manifest.media : [];
  const type = manifest.type ?? (mediaIn.length > 0 ? "photo" : "story");
  if (!["photo", "story"].includes(type)) {
    fail("this tool supports photo and story memories (video/voice need different media rows)");
  }
  if (type === "photo" && mediaIn.length === 0) fail("a photo memory needs at least one image");
  if (type === "story" && mediaIn.length > 0) fail("a story memory has no media; use type photo");

  const media = [];
  for (const [index, item] of mediaIn.entries()) {
    if (!hasText(item?.file)) fail(`media[${index}].file is required`);
    const file = path.resolve(rootDir, item.file);
    const bytes = (await stat(file)).size;
    if (bytes > IMAGE_STORED_MAX_BYTES) {
      fail(
        `${path.basename(file)} is ${(bytes / 1024 / 1024).toFixed(2)} MB; ` +
          `the site stores images up to ${IMAGE_STORED_MAX_BYTES / 1024 / 1024} MB ` +
          "(the admin UI downscales, this CLI cannot). Resize it first.",
      );
    }
    const buffer = await readFile(file);
    const altEn = text(item.altEn, `media[${index}].altEn`);
    const altId = text(item.altId, `media[${index}].altId`);
    if (!hasText(altEn) && !hasText(altId)) {
      fail(`media[${index}] needs altEn or altId (required for images)`);
    }
    media.push({ file, buffer, bytes, altEn, altId, ...readJpegMeta(buffer) });
  }

  const people = (manifest.people ?? []).map((person, index) => {
    if (!SLUG_REGEX.test(person?.slug ?? "")) fail(`people[${index}].slug is invalid`);
    if (!hasText(person?.name)) fail(`people[${index}].name is required`);
    const relationEn = text(person.relationEn, `people[${index}].relationEn`);
    const relationId = text(person.relationId, `people[${index}].relationId`);
    if (!hasText(relationEn) && !hasText(relationId)) {
      fail(`people[${index}] needs relationEn or relationId`);
    }
    return {
      slug: person.slug,
      name: person.name.trim(),
      relationEn,
      relationId,
      introEn: text(person.introEn, `people[${index}].introEn`),
      introId: text(person.introId, `people[${index}].introId`),
    };
  });

  const tags = (manifest.tags ?? []).map((tag, index) => {
    if (!SLUG_REGEX.test(tag?.slug ?? "")) fail(`tags[${index}].slug is invalid`);
    let labelEn = text(tag.labelEn, `tags[${index}].labelEn`);
    let labelId = text(tag.labelId, `tags[${index}].labelId`);
    if (!hasText(labelEn) && !hasText(labelId)) {
      labelEn = tag.slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
    }
    return { slug: tag.slug, labelEn, labelId };
  });

  const memoryId = randomUUID();
  const shareId = newShareId();
  const fileIds = media.map(() => randomUUID());
  const keys = fileIds.map((fileId) => `images/${memoryId}/${fileId}.jpg`);

  const summary = {
    memoryId,
    shareId,
    type,
    titleEn,
    titleId,
    occurredOn: manifest.occurredOn,
    datePrecision,
    people: people.map((person) => ({ slug: person.slug, name: person.name })),
    tags: tags.map((tag) => tag.slug),
    images: media.map((item, index) => ({
      file: path.basename(item.file),
      key: keys[index],
      width: item.width,
      height: item.height,
      bytes: item.bytes,
    })),
    url: `${base.replace(/\/+$/, "")}/m/${shareId}`,
  };
  console.log(JSON.stringify({ mode: commit ? "commit" : "dry-run", ...summary }, null, 2));

  if (!commit) {
    console.log("\ndry run: nothing was written. Re-run with --commit to apply.");
    return;
  }

  const sql = neon(databaseUrl);
  const storage = storageFromEnv();
  const uploaded = [];

  try {
    for (const [index, key] of keys.entries()) {
      await putObject(storage, key, media[index].buffer);
      uploaded.push(key);
    }

    const personIds = [];
    for (const person of people) {
      const inserted = await sql`
        insert into people (slug, name, relation_en, relation_id, intro_en, intro_id)
        values (${person.slug}, ${person.name}, ${person.relationEn}, ${person.relationId},
          ${person.introEn}, ${person.introId})
        on conflict (slug) do nothing
        returning id`;
      if (inserted.length > 0) {
        personIds.push(inserted[0].id);
      } else {
        const existing = await sql`select id from people where slug = ${person.slug}`;
        personIds.push(existing[0].id);
      }
    }

    const tagIds = [];
    for (const tag of tags) {
      const inserted = await sql`
        insert into tags (slug, label_en, label_id)
        values (${tag.slug}, ${tag.labelEn}, ${tag.labelId})
        on conflict (slug) do nothing
        returning id`;
      if (inserted.length > 0) {
        tagIds.push(inserted[0].id);
      } else {
        const existing = await sql`select id from tags where slug = ${tag.slug}`;
        tagIds.push(existing[0].id);
      }
    }

    const queries = [
      sql`insert into memories
        (id, share_id, type, title_en, title_id, body_en, body_id,
         occurred_on, date_precision, published)
        values (${memoryId}, ${shareId}, ${type},
          ${titleEn}, ${titleId},
          ${text(manifest.bodyEn, "bodyEn")}, ${text(manifest.bodyId, "bodyId")},
          ${manifest.occurredOn}, ${datePrecision}, ${manifest.published !== false})`,
      ...media.map(
        (item, index) => sql`insert into media
          (id, memory_id, kind, storage_key, thumb_key, youtube_id,
           width, height, bytes, alt_en, alt_id, sort)
          values (${fileIds[index]}, ${memoryId}, 'image', ${keys[index]}, null, null,
            ${item.width}, ${item.height}, ${item.bytes}, ${item.altEn}, ${item.altId}, ${index})`,
      ),
      ...personIds.map(
        (personId) => sql`insert into memory_people (memory_id, person_id) values (${memoryId}, ${personId})`,
      ),
      ...tagIds.map(
        (tagId) => sql`insert into memory_tags (memory_id, tag_id) values (${memoryId}, ${tagId})`,
      ),
    ];
    await sql.transaction(queries);
  } catch (error) {
    console.error("ingest failed, cleaning up uploaded objects");
    await Promise.all(uploaded.map((key) => deleteObject(storage, key).catch(() => {})));
    throw error;
  }

  console.log(`\ncreated memory ${memoryId}`);
  console.log(`share url: ${summary.url}`);
  console.log(`admin edit: ${base.replace(/\/+$/, "")}/admin/memories/${memoryId}`);
  console.log(
    "note: no thumbnail was generated (the admin UI does that in the browser); " +
      "covers fall back to the full image.",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
