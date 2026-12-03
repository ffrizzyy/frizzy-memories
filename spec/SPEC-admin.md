# Spec: admin, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

A private area at /admin where only the owner signs in with Google and manages people, memories, tags and guestbook messages. Success: nobody else can sign in or call any write endpoint, the owner can add a memory with photos from a phone in under two minutes, and every action is also possible on a 360 px screen.

## Authentication

- Neon Managed Better Auth with the Google provider.
- Only the account whose verified email equals ADMIN_EMAIL may hold a session. A user-create hook rejects every other email, so public signup is effectively closed even though Google can authenticate anyone.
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
lib/auth.ts                  Better Auth config and allowlist hook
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

Google OAuth client creation and whether the consent screen needs verification for a single test user. Neon Managed Better Auth hook support. Both are checked in task A1.

## Tasks

- [ ] A1 Spike: Google sign-in through Neon Better Auth with the allowlist hook. Acceptance: owner signs in, a second Google account is rejected. Verify: manual with two accounts.
- [ ] A2 requireOwner and route protection. Verify: Vitest and Playwright 401 tests.
- [ ] A3 People CRUD. Verify: Playwright flow.
- [ ] A4 Tags CRUD. Verify: Playwright flow.
- [ ] A5 Memory CRUD with media uploader. Verify: Playwright flow on mobile viewport.
- [ ] A6 Guestbook moderation queue. Verify: pending message appears, approve makes it public.
- [ ] A7 Dashboard with storage usage and 4.5 GB block. Verify: Vitest with fake adapter.
