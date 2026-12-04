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

- [ ] A1 Spike: Google sign-in through Neon Better Auth with requireOwner. Acceptance: owner signs in, a second Google account is rejected. Verify: manual with two accounts. (Code ready 2026-12-04: `lib/auth/{server,client}.ts`, `app/api/auth/[...path]/route.ts`, `proxy.ts`, `/admin/login`; blocked on enabling Auth in the Neon console and setting NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET and ADMIN_EMAIL in `.env.local`.)
- [ ] A2 requireOwner and route protection. Verify: Vitest and Playwright 401 tests. (Partial 2026-12-04: `lib/require-owner.ts` with pure `checkOwner` and throwing `requireOwner`, Vitest covers no session, unverified email, wrong account, missing ADMIN_EMAIL and upstream failure; proxy redirects unauthenticated `/admin/*` to `/admin/login`. Playwright redirect and 401 tests still pending.)
- [ ] A3 People CRUD. Verify: Playwright flow.
- [ ] A4 Tags CRUD. Verify: Playwright flow.
- [ ] A5 Memory CRUD with media uploader. Verify: Playwright flow on mobile viewport.
- [ ] A6 Guestbook moderation queue. Verify: pending message appears, approve makes it public.
- [ ] A7 Dashboard with storage usage and 4.5 GB block. Verify: Vitest with fake adapter.
