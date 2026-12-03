# Spec: foundation, V1

## Objective

Create the deployable empty shell and the rules every other module inherits. When done, a placeholder page loads at https://frizzy.my.id, is not indexable, deploys from main, and a CI check blocks broken code. Users: the owner (developer) only. Success: all acceptance criteria below pass with a $0 bill and no card on file.

Out of scope: schema, auth, uploads, real UI.

## Tech stack

| Decision | Pick | Switch trigger |
|---|---|---|
| Framework | Next.js App Router, TypeScript strict, latest stable at build time, pinned by pnpm-lock.yaml | none |
| Host | Vercel Hobby (free, no card, non-commercial only) | ads or selling anything |
| Database | Neon Free Postgres (1 GB per project, 100 CU-hours per month) | writes fail above 1 GB |
| Files | Neon Object Storage (beta, 5 GB stored, 5 GB egress per project) behind a storage adapter | beta terms change |
| Auth | Neon Managed Better Auth with Google provider | see capability map open questions |
| Validation | zod | none |
| Styling | Tailwind CSS 4, with the design-system tokens as CSS custom properties (owner decision, 2026-12-03) | token system becomes unusable with it |
| Package manager | pnpm | none |
| Unit tests | Vitest | none |
| End to end | Playwright with @axe-core/playwright | none |

Limits checked 2026-12-03 from neon.com pricing and limits pages. Re-check before launch.

## Commands

```
Install:   pnpm install
Dev:       pnpm dev
Build:     pnpm build
Typecheck: pnpm typecheck        # tsc --noEmit
Lint:      pnpm lint             # eslint . (next lint was removed in Next.js 16)
Unit:      pnpm test             # vitest run
Unit cov:  pnpm test -- --coverage
E2E:       pnpm e2e              # playwright test
Migrate:   pnpm db:migrate       # applies SQL files in db/migrations in order
Seed:      pnpm db:seed          # dev branch only, refuses to run if DATABASE_URL is production
Export:    pnpm db:export        # pg_dump to ./backups/<date>.sql
```

## Project structure

```
app/                     routes (see public-site and admin specs)
  api/health/route.ts    200 + database ping
  robots.ts
components/              UI components, no data access
lib/
  env.ts                 zod-validated environment, fails the build if invalid
  db/                    index.ts: Neon serverless driver, one client; query modules per content-model
  storage/               storage adapter interface + Neon implementation
  i18n/                  UI strings, language resolver, toggle helpers
db/migrations/           numbered .sql files, never edited after merge
e2e/                     Playwright tests
tests/                   Vitest tests, mirror lib/ paths
spec/                    these specs
.github/workflows/ci.yml
.env.example             names only
```

## Environments

| Environment | Where | Database branch |
|---|---|---|
| local | pnpm dev | Neon branch dev |
| preview | Vercel preview per PR | Neon branch preview |
| production | frizzy.my.id, from main only | Neon main |

## Environment variables

| Name | Secret | Notes |
|---|---|---|
| DATABASE_URL | yes | pooled Neon connection string |
| BETTER_AUTH_SECRET | yes | 32 random bytes |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | secret | OAuth client for admin sign-in |
| ADMIN_EMAIL | no | the one allowed Google account |
| STORAGE_ENDPOINT, STORAGE_BUCKET, STORAGE_KEY, STORAGE_SECRET | secret | set when media is built |
| GUEST_HASH_SALT | yes | salt for guestbook IP hashes |
| CRON_SECRET | yes | bearer token for the cleanup cron route (guestbook) |
| FORM_SIGN_SECRET | yes | signs the guestbook fill-time timestamp |
| NEXT_PUBLIC_SITE_URL | no | https://frizzy.my.id |
| NEXT_PUBLIC_CONTACT_EMAIL | no | footer removal-request address |

Secrets live only in Vercel settings and .env.local (gitignored). Nothing prefixed NEXT_PUBLIC_ may hold a secret.

## Domain and DNS

Add frizzy.my.id and www to the Vercel project, enter the exact records Vercel shows at the registrar, redirect www to the apex, confirm HTTPS and HSTS. Record values are not hardcoded here because Vercel shows the current ones.

## Noindex

| Layer | Setting |
|---|---|
| Response header on every route | X-Robots-Tag: noindex, nofollow, noarchive, noimageindex |
| Root layout meta | robots noindex, nofollow |
| robots.txt | Allow crawling. Never Disallow: /, because a blocked crawler cannot read the noindex header. /admin and /api may be disallowed |

Noindex asks well-behaved search engines to skip the site. It does not stop anyone holding a link. Share links therefore use long random ids.

## Security headers

HSTS (max-age 63072000, includeSubDomains), X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy (camera and geolocation off, microphone allowed only on /admin for voice recording), X-Frame-Options DENY, and a Content-Security-Policy with default-src 'self', img-src and media-src allowing the storage host, frame-src https://www.youtube-nocookie.com only, connect-src allowing the storage host for uploads. Tighten script-src with nonces when public-site lands.

## Free-tier guard rails

| Risk | Limit | Guard |
|---|---|---|
| Object egress | 5 GB per month | Long Cache-Control on media, thumbnails for lists, video on YouTube |
| Object storage | 5 GB | Admin shows usage, blocks uploads at 4.5 GB |
| Postgres | 1 GB | Text and URLs only |
| Compute | 100 CU-hours | Scale-to-zero stays on, public pages cached with ISR |
| Limit reached | provider-specific | Calm "temporarily unavailable" page, no stack traces |

## Backups

Neon Free restore window is not verified. Until checked: monthly pnpm db:export saved to the owner's disk, and the owner keeps original photos locally. Recovery point is the last export, recovery time a few hours of manual restore.

## Code style

TypeScript strict, no any. Server code never trusts input: every route handler parses with zod. Files kebab-case, components PascalCase, DB columns snake_case, TypeScript fields camelCase through one mapper.

```ts
// lib/db/people.ts
import { z } from 'zod';
import { sql } from '../db';

const Slug = z.string().regex(/^[a-z0-9-]{1,40}$/);

export async function findPerson(rawSlug: string) {
  const slug = Slug.safeParse(rawSlug);
  if (!slug.success) return null;
  const rows = await sql`select id, slug, name_en, name_id from people where slug = ${slug.data}`;
  return rows[0] ?? null;
}
```

Queries use the tagged template so values are always parameters. Never build SQL by string concatenation.

## Testing strategy

Vitest for lib code (validators, date formatting, language fallback, rate limiter). Playwright for flows: placeholder loads, noindex header present, health endpoint. Playwright with axe runs on every public route class. Coverage target: 80 percent lines on lib/, no target on UI. CI runs typecheck, lint, test, build on every PR.

## Boundaries

- Always: run typecheck, lint and tests before a commit. Validate input with zod. Set noindex on every response. Keep migrations append-only.
- Ask first: new dependencies, schema changes, CSP loosening, CI changes, anything that could cost money.
- Never: commit secrets or .env files, add a payment method, use Disallow: / in robots.txt, rely on middleware alone for admin protection, edit a merged migration, run seed against production.

## Tasks

- [x] F1 Scaffold Next.js app with TypeScript strict, pnpm, ESLint, Vitest, Playwright
  - Acceptance: pnpm typecheck, lint, test, build all pass on an empty app. Verify: run each command.
- [x] F2 Create Neon project with branches dev, preview, main
  - Acceptance: no card asked. Verify: console shows Free plan.
- [x] F3 Connect Vercel to the repo and set variables
  - Acceptance: push to main deploys, PR makes a preview. Verify: open both URLs.
- [x] F4 lib/env.ts, .env.example, owner email values
  - Acceptance: missing variable fails the build. Verify: unset one and build.
- [x] F5 Noindex header, meta, robots.ts
  - Acceptance: curl -I shows X-Robots-Tag. Verify: Playwright test.
- [x] F6 Security headers and CSP
  - Acceptance: headers present on every route. Verify: Playwright test.
- [ ] F7 Domain, DNS records, www redirect
  - Acceptance: https://frizzy.my.id returns 200, www redirects. Verify: curl -I. (Apex verified 2026-12-04; www pending: add www domain in Vercel and CNAME at the registrar.)
- [x] F8 /api/health with database ping
  - Acceptance: 200 on production and preview. Verify: curl.
- [x] F9 CI workflow
  - Acceptance: a type error fails the PR check. Verify: open a test PR.

## Success criteria

Domain loads over HTTPS, noindex header on all routes, health returns 200 with a Neon round trip, no secrets in repo or client bundle, CI blocks broken PRs, Vercel and Neon show $0 and no card.
