# Spec: guestbook, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

Visitors can leave a short message on a person's page. Messages stay hidden until the owner approves them. Success: a normal visitor can post in under 30 seconds, a bot posting in bulk is stopped without any third-party service, and no unapproved text ever appears publicly.

## Behavior

- Form on /people/[slug]: name (1 to 60 characters), message (1 to 500 characters), a hidden honeypot field, and a plain note "Messages appear after the owner approves them."
- Submit is a server action. It validates with zod, rejects the request silently with a normal success message if the honeypot is filled, enforces rate limits, and inserts a row with status pending.
- Rate limit: at most 3 messages per hour and 10 per day per hashed IP, and 30 per day across the whole site. Hash is sha256(ip + GUEST_HASH_SALT). Raw IPs are never stored. Rows in rate_events older than 30 days are deleted by a daily cron (Vercel Hobby allows daily cron, verify), and ip_hash on rejected or old rows is cleared after 30 days.
- A minimum fill time of 3 seconds (timestamp HMAC-signed into the form with FORM_SIGN_SECRET) rejects instant submissions.
- Messages render as plain text only, with line breaks preserved. No HTML, no links made clickable.
- Approved messages show on the person page, newest first, 20 per page. Name is shown as typed.
- After submit the visitor sees "Thank you, it will show after approval."
- Owner moderation lives in the admin guestbook screen.

## Language

Form labels and notes come from the i18n files. Visitor messages are shown as written and are not translated.

## Project structure

```
components/guestbook/{GuestbookForm,GuestbookList}.tsx
lib/guestbook/{submit.ts,rate-limit.ts,hash.ts}
app/api/cron/cleanup/route.ts    protected by a CRON_SECRET header
```

## Testing strategy

Vitest: validation limits, hash function, rate-limit window logic, signed fill-time check. Playwright: submit, see pending message in admin, approve, see it publicly; honeypot submission creates no row; fourth message in an hour is refused politely; a message containing script tags renders as text. Axe on the form.

## Boundaries

- Always: store messages as pending, escape output, hash IPs.
- Ask first: adding email notifications, adding any external anti-spam service, raising limits.
- Never: render unapproved messages, store raw IPs, allow links or HTML, auto-approve.

## Tasks

- [x] G1 Submit action with validation, honeypot and fill-time check. Verify: Vitest and Playwright. (2026-12-04: `lib/guestbook/submit.ts` validates with zod via `lib/guestbook/form.ts`, answers the honeypot with the normal thank-you and no row, and rejects tokens older than 3 s or 24 h. The form carries `ts` and an HMAC signature from `lib/guestbook/hash.ts`; captions are `createFormToken(FORM_SIGN_SECRET)` rendered per request on the person page. Vitest covers hashing, signing and validation; Playwright covers the thank-you, the silent honeypot and the approved-only list.)
- [x] G2 Rate limiter and IP hashing. Verify: Vitest with fake clock. (2026-12-04: `lib/guestbook/rate-limit.ts` holds the 3/hour and 10/day per-hash limits plus the 30/day site limit and the hour/day window maths, tested with `vi.setSystemTime`. `submit.ts` hashes `x-forwarded-for`/`x-real-ip` with sha256(ip + GUEST_HASH_SALT), counts `rate_events` through the new DB helpers, refuses politely, then records the event after a successful insert. No raw IP is stored.)
- [x] G3 Public list and form, verified on the dev-only component gallery route and mounted on person pages by public-site P3. Verify: Playwright on the gallery route, then on the person page after P3. (2026-12-04: `components/guestbook/guestbook-form.tsx` and `guestbook-list.tsx` are mounted in the person page guestbook section; the list is approved-only, newest first, 20 per page with Previous/Next links, and renders messages as plain text with `whitespace-pre-wrap`. Copy lives in the new `guestbook` i18n block.)
- [x] G4 Cleanup cron. Verify: integration test deletes rate_events rows older than 30 days and clears ip_hash on old or rejected guestbook rows. (2026-12-04: `app/api/cron/cleanup/route.ts` checks the `Authorization: Bearer CRON_SECRET` header with a timing-safe compare, then calls `cleanupGuestbookPrivacy`; `vercel.json` schedules it daily at 03:00. The dev-branch integration test covers the deletes and hash clears; a live call returned 401 for no/wrong tokens and 200 with the secret.)
- [x] G5 End-to-end moderation flow (runs after public-site P3). Verify: Playwright across public and admin. (2026-12-04: public half automated in `e2e/guestbook.spec.ts` — approved messages visible, a pending seed message hidden, submit reaches the thank-you, honeypot looks successful. Admin half verified manually: owner signed in with Google at `/admin/guestbook` and approved Dewi; the message then rendered at `/people/seed-mama` (curl match), and the DB shows zero pending rows with both entries approved and linked to their people.)
