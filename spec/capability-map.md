# Capability Map: frizzy-memories

Status: approved by the owner. Decisions below were confirmed in conversation on 2026-12-03.

| Module id | Responsibility | Depends on |
|---|---|---|
| foundation | Repo, Vercel, Neon, DNS, noindex, security headers, secrets, CI, shared commands and conventions | none |
| design-system | Tokens, cosmic and calm themes, type, motion, reduced motion, EN/ID UI strings, language toggle | foundation |
| content-model | Postgres schema and queries for people, memories, tags, media, guestbook. Bilingual fields | foundation |
| media | Browser-side resize, direct upload to Neon Object Storage, YouTube embeds, voice recording, caps | content-model |
| admin | Google sign-in for one account, create/edit/delete, moderation queue | content-model, media |
| public-site | Landing port, person pages, memory pages, share links, timeline, search and filter | design-system, content-model, media, guestbook |
| guestbook | Public form on person pages, spam protection, approved display | content-model, admin |

Build order: foundation, then design-system and content-model, then media, admin, guestbook, public-site.

Dependency note: public-site depends on guestbook in code because the person page embeds the guestbook form and list; guestbook is therefore built first, with its public components verified on the dev-only component gallery route and mounted on person pages by public-site P3 (the end-to-end moderation flow, G5, runs after P3). public-site still does not depend on admin in code; admin is built before it so the owner can add real content before the public pages exist.

## Decisions log

| Topic | Decision |
|---|---|
| Visibility | Public, noindex. Anyone with a link can view |
| Editor | Only the owner, through a private admin page |
| Hosting | Vercel Hobby, Neon Free (Postgres, Object Storage, Managed Better Auth). No card anywhere |
| Domain | frizzy.my.id, DNS stays at the current registrar |
| Admin login | Google sign-in, only the owner's account allowed |
| Content types | photo, video, story, voice note |
| Video | Unlisted YouTube embeds, nothing stored by us |
| Languages | English and Indonesian toggle. Each text field has two columns, only one is required, the other falls back |
| Dates | Memory date can be day, month or year precision |
| Photos | Resized to 2000px in the browser, 480px thumbnail, originals discarded. Owner keeps own originals |
| Voice notes | Upload a file or record in the browser |
| Guestbook | On each person's page, moderated, no third-party bot service |
| Unlisted people | A person can be hidden from the landing and reached only by direct link |
| Removal requests | mailto link in the footer |
| Consent | No special handling. A one-line remove-on-request rule is still stated in the footer |
| Features | Timeline by year, search and filter by person or tag, share link per memory |
| Visual | Cosmic landing, calm memory pages |
| Testing | Vitest, Playwright, axe accessibility checks |

## Out of Scope (Deferred), V2 ideas

- Comments or reactions on single memories
- Private people or password-protected albums
- Email notification when a guestbook message arrives
- Auto-generated slideshow or "on this day" feature
- Hosting video ourselves
- A public API
- Importing from social media
- Moving storage to R2 or S3 (kept possible through a storage adapter)

## Open questions

| Question | Owner | Needed before |
|---|---|---|
| What happens at the 5 GB Neon egress limit on the current Free plan? | Claude | media spec build |
| Can Neon Managed Better Auth add Google sign-in with signup limited to one email? Does creating a Google OAuth client need a card? | Claude, owner | admin build |
| Does Neon Object Storage allow browser PUT with presigned URLs and CORS? | Claude | media build |
| Vercel Hobby image optimization quota for next/image | Claude | public-site build |
| Neon Free restore window | Claude | launch |
| Source for Hyperspeed, ReflectiveCard, WarpText, CircularCarousel, CardSwap (not in the zip) | Owner | public-site build |
| Owner email for the footer and for the admin allowlist | Owner | foundation F4 |

Fallback if Google sign-in is blocked by the open question: email one-time code through Better Auth, same one-email allowlist.
