# frizzy-memories

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](package.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](package.json)
[![Neon Postgres](https://img.shields.io/badge/database-Neon%20Postgres-00E599?logo=postgresql&logoColor=black)](https://neon.tech)
[![CI](https://github.com/ffrizzyy/frizzy-memories/actions/workflows/ci.yml/badge.svg)](https://github.com/ffrizzyy/frizzy-memories/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/live-frizzy.my.id-36BCF7)](https://frizzy.my.id/)

My personal memory archive at **[frizzy.my.id](https://frizzy.my.id/)**: photos, videos and stories from my people, kept on a timeline, a page-turning album and a page per person, in English and Indonesian. Visitors can browse and sign the guestbook; only I can add or edit, through an authenticated admin panel.

![Timeline page — memories grouped by year, each with a cover photo and story](docs/screenshots/timeline.jpg)

## What is inside

- **Timeline** — every memory by year, newest first, with cover photo and a short story. Decades of photos, not just recent uploads.
- **Album** — a book you turn page by page; each spread is a year or a trip, with the photos and the story beside them.
- **People** — a carousel of the people in the archive, each with their own page and every memory they appear in.
- **Search** — across memories, people and tags, in both languages.
- **Media** — photo, video and audio uploads to an S3-compatible bucket, with a lightbox, an audio player and video embeds. Storage cleanup lives in the admin panel.
- **Guestbook** — visitors leave a message; submissions are rate-limited and hashed, and I approve them before they appear.
- **Two languages** — English and Indonesian, written separately rather than translated line by line, with a per-visitor switch.
- **Admin panel** — memories, people, tags, guestbook moderation, storage cleanup and system stats, behind Google sign-in through Neon Auth.

```mermaid
flowchart LR
  V["Visitor"] --> W["Next.js 16 App Router<br/>timeline · album · people · search"]
  A["Admin<br/>Google sign-in"] --> P["/admin<br/>memories · people · tags<br/>guestbook · storage"]
  W --> D["lib/db<br/>Neon Postgres"]
  P --> D
  D --> J[("memories · people · tags<br/>media · guestbook")]
  W --> M["lib/media<br/>upload + presign"]
  P --> M
  M --> S[("S3-compatible<br/>storage bucket")]
  W --> I["lib/i18n<br/>en · id"]
```

## Stack

- **App:** Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript, Zod
- **Data:** Neon Postgres (`@neondatabase/serverless`), SQL migrations in `db/migrations`
- **Auth:** Neon Auth with Google sign-in for the admin area only
- **Storage:** any S3-compatible bucket via `@aws-sdk/client-s3` presigned uploads
- **Testing:** Vitest (unit), Playwright with axe-core (e2e + accessibility)

## Run it locally

```bash
pnpm install

cp .env.example .env.local
# fill in DATABASE_URL, the Neon Auth values, and STORAGE_* from your own
# database, auth project and bucket

pnpm db:migrate
pnpm db:seed       # optional sample data
pnpm dev           # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `pnpm typecheck` / `pnpm lint` | TypeScript and ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm e2e` | Playwright end-to-end tests |
| `pnpm db:migrate` | Apply SQL migrations |
| `pnpm memory:add` | Ingest a memory from the terminal |

Deployment is on Vercel; set the variables from `.env.example` in the project environment. The archive's real content is personal, so the sample seed is for local development only.
