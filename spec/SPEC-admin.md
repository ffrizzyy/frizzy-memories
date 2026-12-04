# Spec: admin, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

A private area at /admin where only the owner signs in with Google and manages people, memories, tags and guestbook messages. Success: nobody else can sign in or call any write endpoint, the owner can add a memory with photos from a phone in under two minutes, and every action is also possible on a 360 px screen.

## Authentication

- Neon Managed Better Auth with the Google provider. Credentials live in the Neon console, not in env vars; the app needs NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET only.
- Only the account whose verified email equals ADMIN_EMAIL may use the admin area. Managed Better Auth has no user-create hook, so anyone with a Google account can authenticate but requireOwner rejects every other session. Public signup is effectively closed at the authorization layer.
- Sessions are httpOnly, secure, SameSite=Lax cookies. Session lifetime 7 days.
- Fallback if Google setup is blocked: email one-time code with the same allowlist.

## Authorization

A single function requireOwner() reads the session on the server and throws unless the email is verified and equals ADMIN_EMAIL. It is called at the top of every admin page, server action and API route. Middleware may redirect unauthenticated visitors to /admin/login for convenience but is never the only check. State-changing actions require a CSRF-safe pattern (server actions or same-site cookie plus Origin check).

## Screens

| Route | Purpose |
|---|---|
| /admin/login | Google button, nothing else |
| /admin | Dashboard: counts, storage used of 5 GB, pending guestbook count |
| /admin/people, /admin/people/[id] | Create and edit people, set unlisted, choose cover |
| /admin/memories, /admin/memories/new, /admin/memories/[id] | List, create, edit, delete. Type picker, date with precision, both language fields, people and tags pickers, media uploader |
| /admin/tags | Create, rename, delete |
| /admin/guestbook | Pending queue with approve, reject, delete |

Memory form rules: at least one language filled for title, shown error if both empty. Alt text required for each photo. Delete asks for confirmation and removes storage objects. After any write, call revalidateTag so public pages refresh.

## Project structure

```
app/admin/...                pages
lib/auth/{server.ts,client.ts}   Neon Auth singleton and browser client
lib/require-owner.ts
components/admin/            forms and tables
```

## Testing strategy

Vitest: requireOwner with wrong email, unverified email, no session. Playwright: unauthenticated visit to /admin redirects, direct call to every admin API without a session returns 401, a full create-memory flow using a stubbed session. Accessibility: axe on each admin screen. Manual: real Google sign-in once on production.

## Boundaries

- Always: call requireOwner first in every admin entry point. Validate with zod. Log admin writes with timestamps.
- Ask first: adding a second admin, changing session lifetime, adding another login provider.
- Never: trust middleware alone, expose admin routes in sitemaps or links on public pages, show the allowlisted email in client code, skip the confirm on delete.

## Open questions

Resolved 2026-12-04: Managed Better Auth has no hook, so the allowlist lives in requireOwner. Dev sign-in uses Neon's shared Google credentials; production needs an own Google OAuth client with redirect URI `{NEON_AUTH_BASE_URL}/callback/google`, the trusted domain `https://frizzy.my.id`, and possibly consent-screen verification. Both are checked in task A1.

## Tasks

- [ ] A1 Spike: Google sign-in through Neon Better Auth with requireOwner. Acceptance: owner signs in, a second Google account is rejected. Verify: manual with two accounts. (Code ready 2026-12-04: `lib/auth/{server,client}.ts`, `app/api/auth/[...path]/route.ts`, `proxy.ts`, `/admin/login`; Auth enabled on the dev branch with NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET and ADMIN_EMAIL in `.env.local`. Verified live: `/admin` 307s to `/admin/login`, the login page renders, `/api/auth/get-session` answers, `/api/admin/upload-url` returns 401. Owner still has to click through Google with two accounts.)
- [x] A2 requireOwner and route protection. Verify: Vitest and Playwright 401 tests. (Done 2026-12-04: `lib/require-owner.ts` with pure `checkOwner` and throwing `requireOwner`; Vitest covers no session, unverified email, wrong account, missing ADMIN_EMAIL and upstream failure. Playwright `e2e/admin-auth.spec.ts` covers the unauthenticated redirect, the public login page and the 401 from upload signing. `/admin` is a partial-prerender shell with a dynamic `connection()` hole.)
- [ ] A3 People CRUD. Verify: Playwright flow. (Implemented 2026-12-04: protected route group `app/admin/(protected)` with nav, owner email and sign-out; `/admin/people` lists all people including unlisted; create and edit forms cover name, slug, both relations, both intros, sort and unlisted, with the bilingual relation rule, slug auto-derivation, a clear non-Latin-name error and a unique-slug field error. The save action calls requireOwner. `lib/people/form.ts` is unit-tested; `getPersonById` is covered by the dev-branch integration suite. Cover picker added 2026-12-04: the edit form lists image thumbnails from the person's published photo memories (the current cover stays selectable if its memory was later unpublished) and saves `cover_media_id`; candidates come from `listCoverCandidates`, covered by the dev-branch integration suite. No revalidateTag wiring is needed: the public pages read at request time behind `connection()`. The Playwright flow still needs an owner session.)
- [ ] A4 Tags CRUD. Verify: Playwright flow. (Implemented 2026-12-04: `/admin/tags` has an add-tag card plus rows that expand into an inline rename form or delete with a confirm; labels are bilingual with a fallback display, slug is derived when left empty, unique slugs return a field error. `lib/tags/form.ts` unit-tested; `updateTag` covered by the dev-branch integration suite. The Playwright flow needs an owner session.)
- [ ] A5 Memory CRUD with media uploader. Verify: Playwright flow on mobile viewport. (Implemented 2026-12-04: `/admin/memories` lists every memory newest first with type, date, publication and share id; `/admin/memories/new` and `/admin/memories/[id]` share one form with a type picker, bilingual title and story, date with precision, published toggle, and people and tag checkboxes. Photos are resized on the device, uploaded through the signed upload endpoint and previewed with alt-text fields; video takes a YouTube link with a live embed; voice records in the browser with the existing ten-minute limit. A new memory gets its server-generated id before save so media can upload first. Delete confirms, removes the row and deletes its storage objects, with the weekly sweep as fallback. `lib/memories/form.ts` is covered by 13 unit tests, the integration suite covers `createMemory` with an explicit id, and Playwright verifies every admin subroute still redirects unauthenticated visitors. The authenticated mobile flow still needs an owner session.)
- [ ] A6 Guestbook moderation queue. Verify: pending message appears, approve makes it public. (Implemented 2026-12-04: `/admin/guestbook` lists pending messages first, then approved and rejected, with status badges, person attribution, timestamp and the message text. Approve and reject update the row; delete asks for confirmation and removes it. Server actions call requireOwner and revalidate the queue, and `deleteGuestbookEntry` is covered by the dev-branch integration suite. No public guestbook exists yet, so the approve-makes-it-public check moves to the person-page task; the authenticated admin flow still needs an owner session.)
- [ ] A7 Dashboard with storage usage and 4.5 GB block. Verify: Vitest with fake adapter. (Implemented 2026-12-04: `/admin` shows memory, people, tag and pending-guestbook counts that link to their screens, plus storage used against the 5 GB budget with a progress bar, file count and the headroom left before the 4.5 GB upload block; at or above the block it shows an alert and the upload endpoint refuses new files. `getAdminCounts` is covered by the dev-branch integration suite and `summarizeStorage`/`formatStorageSize` are tested with the fake adapter, including the exact block boundary. The signed-in visual check still needs an owner session.)
