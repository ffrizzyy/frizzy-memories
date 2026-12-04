# Spec: content-model, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

Define the Postgres schema and the typed query layer for people, memories, tags, media and guestbook messages, with optional bilingual text. Success: every public page can be rendered from these queries, text falls back correctly, and the schema fits well under 1 GB for 200 memories.

## Schema

Migration 001. Ids are uuid, timestamps are timestamptz.

| Table | Columns | Notes |
|---|---|---|
| people | id, slug unique, name, relation_en, relation_id, intro_en, intro_id, cover_media_id null, unlisted bool default false, sort int, created_at | name is not translated. Slug is lowercase a to z, digits, hyphen |
| memories | id, share_id unique, type, title_en, title_id, body_en, body_id, occurred_on date, date_precision, published bool default true, created_at, updated_at | type is photo, video, story or voice. share_id is 12 random characters (nanoid alphabet without lookalikes) |
| memory_people | memory_id, person_id | primary key on both |
| tags | id, slug unique, label_en, label_id | |
| memory_tags | memory_id, tag_id | |
| media | id, memory_id, kind (image, audio, youtube), storage_key null, thumb_key null, youtube_id null, width, height, bytes, duration_s null, alt_en, alt_id, sort | image rows need alt text in at least one language |
| guestbook | id, person_id, name, message, status (pending, approved, rejected), ip_hash, created_at | message max 500 characters, name max 60 |
| rate_events | ip_hash, scope, created_at | used by guestbook limiter, rows older than 30 days deleted |

Rules enforced by check constraints:

- Each bilingual pair needs at least one non-empty value, except optional fields.
- date_precision is day, month or year. For month precision the stored date is the first of the month, for year the first of January. Display code uses precision, never the stored day.
- A video memory has exactly one youtube media row. A voice memory has one audio row. A photo memory has one or more image rows. A story has none.
- youtube_id matches ^[A-Za-z0-9_-]{11}$.

## Language fallback

One function, pick(en, id, lang), returns the requested language if non-empty, otherwise the other one, and flags fallback so the UI can show a small "shown in English" or "ditampilkan dalam Bahasa Indonesia" note.

## Key queries

listPeople(lang, includeUnlisted=false), getPersonBySlug, listMemoriesForPerson, listPersonPhotos(personId) for the person-page deck (the first image of each published photo memory, one card per memory), getMemoryByShareId, listTimeline (grouped by year, newest first), search(q, personSlug, tagSlug), listApprovedGuestbook(personId), plus admin versions that include unpublished and pending rows (adminGetPerson / getPersonById, adminGetMemory). Search uses ILIKE on titles and bodies in both languages. With under 200 items no index is needed.

## Authorization

Public queries only return published memories and approved guestbook rows. Unlisted people are excluded from listPeople but returned by getPersonBySlug. Admin queries are only reachable from code that has called requireOwner (admin spec).

## Project structure

```
db/migrations/001_init.sql
lib/db/{people,memories,tags,media,guestbook}.ts
lib/db/map.ts            snake_case to camelCase mapper
lib/db/schemas.ts        zod input validators, share-id generation and media rules
lib/lang.ts              pick() and content fallback flag (UI language resolution lives in lib/i18n/)
scripts/{migrate,seed}.mjs
tests/db/                runs against the Neon dev branch
```

## Testing strategy

Vitest for pick(), date display by precision, slug and share_id validation. Integration tests run against the dev branch (INTEGRATION_DB=1 pnpm test:db). The Neon HTTP driver has no interactive transactions, so fixtures use unique markers and are deleted afterwards instead of rolling back a transaction. Test that unlisted people never appear in listPeople and that pending guestbook rows never appear publicly.

## Boundaries

- Always: add a migration for every schema change. Use parameterized queries. Keep media rows free of binary data.
- Ask first: new tables, dropping columns, changing a check constraint.
- Never: store IP addresses in plain text, put secrets in the database, edit a merged migration, expose share_id order or sequence.

## Tasks

- [x] C1 Migration 001 with all tables and constraints. Verify: pnpm db:migrate on dev, then rerun is a no-op. (Verified 2026-12-04: 14 statements applied atomically on the dev branch, rerun skipped; constraint probes rejected bad rows.)
- [x] C2 Mapper and zod types. Verify: Vitest. (Verified 2026-12-04: mapper, slug, share_id, media-rule and input tests pass.)
- [x] C3 pick() and date display. Verify: Vitest covering all three precisions and both fallbacks. (Verified 2026-12-04: pick() fallbacks both ways, day/month/year display in en and id.)
- [x] C4 Public queries. Verify: integration tests for unlisted and pending rules. (Verified 2026-12-04: unlisted hidden from listPeople, pending guestbook private, person photo deck and bilingual search covered.)
- [x] C5 Admin queries. Verify: integration tests for create, update, delete cascade. (Verified 2026-12-04: create/update/delete with media and link cascade against the dev branch.)
- [x] C6 Seed script with sample people and memories. Verify: refuses on production URL. (Verified 2026-12-04: refuses when VERCEL_ENV=production or DATABASE_URL matches PRODUCTION_DATABASE_URL; idempotent rerun.)
