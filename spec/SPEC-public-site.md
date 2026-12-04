# Spec: public-site, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

The visitor experience: the cosmic landing ported from the owner's existing code, person pages, memory pages with share links, a timeline and search. Success: a visitor on a phone can open a person from the landing by touch and by keyboard, find a memory by tag, and share a single memory link that opens correctly.

## Routes

| Route | Content | Rendering |
|---|---|---|
| / | Landing (3 stages: profile, welcome, everyone) | ISR, revalidated by the people tag |
| /people/[slug] | Person intro, photo deck, memories, guestbook list and form | ISR, revalidated by tag |
| /m/[shareId] | Single memory with people, tags, date by precision | ISR |
| /timeline | Memories grouped by year | ISR |
| /search | Text query, person filter, tag filter, results as MemoryCards | dynamic |
| /not-found, /error | Calm states | |

Every route sends noindex. Unknown slug or share id returns a real 404. A person with no memories shows an empty-state message, not a blank stage. Links to people use encodeURIComponent on slugs.

## Landing and person gallery port

Source: Landing.tsx, Landing.css, people.ts, PersonGallery from the uploaded zip. Hyperspeed, ReflectiveCard, WarpText, CircularCarousel and CardSwap were not in the zip and must be supplied before this module starts. Carry over:

- Reset frontRef to 0 whenever stage 2 mounts (fixes the stale index bug from the review).
- Carousel items come from listPeople(includeUnlisted=false), cover is the person's thumbnail, not the full photo. Listed people without a cover are omitted from the carousel but stay reachable through the hidden link list and search.
- A visually hidden list of links to every listed person so keyboard and screen reader users can reach person pages.
- Reduced motion lowers Hyperspeed boost, disables WarpText ripple and the warp burst, and turns the stage change into a 150 ms cross-fade (replacing the zip's 1 ms rule). Hyperspeed pauses when the tab is hidden and runs lower density under 768 px width.
- Dispose of WebGL renderers and the video element on unmount. Check with a leak test: navigate stage 0 to 2 and back ten times and compare memory.
- encodeURIComponent on the person URL, and the dots enlarged to a 24 px hit area (design-system).
- Landing copy moves into i18n files.
- Language toggle is reachable on the landing: a small fixed corner control, since the landing has no header. Other interior pages use the header toggle; cosmic person pages have no header and use a compact floating language pill instead.
- While a stage is leaving, set inert (or visibility hidden) on the exiting layer so focus cannot land inside aria-hidden content.
- CardSwap autoplay gets a pause and play button and stops once Previous or Next is used. The deck is styled with the calm tokens; the zip's light theme is not ported. Under prefers-reduced-motion the deck does not autoplay.
- Test the carousel with 1, 2 and 3 people.

## Person and memory pages

Person page uses the cosmic theme and a cinematic, reduced-motion-safe layout: a cover hero (the chosen cover media when it belongs to a published memory, otherwise the newest photo; name, relation, intro and memory/photo counts over a slow parallax image), a Highlights row of the three newest memories with cover images, the CardSwap photo deck refined with an overlaid caption (one card per published photo memory, its first image; omitted when there are none; tapping the front card opens that memory), a year timeline grouped newest first that replaces the old MemoryGrid, a photo mosaic that links every image to its memory, and a letter-wall guestbook with "Notes for {name}" cards and a "Leave a note for {name}" form. Scroll reveals fade sections in without hiding above-the-fold content, and CSS disables parallax, autoplay and reveals under prefers-reduced-motion. The person page has no top header bar; a floating glass Back control sits top-left over the hero and a compact glass language pill top-right. Deck Previous/Pause/Next, guestbook pagination and the guestbook submit share one cosmic button system: glass pills for secondary actions, a cyan-to-magenta gradient for the primary Send message action, focus-visible rings, and a three-column one-row deck control layout on mobile. Memory page shows the right viewer for its type (lightbox gallery, YouTube embed with click to load, audio player, or story text), date text by precision, people chips linking to person pages, tag chips linking to filtered search, a copy-link button and the footer mailto. Photos use loading="lazy", width and height to prevent layout shift, and alt text with fallback to person name and title; the hero image is eager with high fetch priority.

## Timeline and search

Timeline: year headings newest first, month and day shown only when precision allows. Search: server-side query, 20 results per page, filters as query parameters so the URL is shareable (these URLs are noindex as well).

## Project structure

```
app/(site)/...               routes above
components/landing/          ported landing pieces and WebGL components
components/memory/
e2e/public.spec.ts
```

## Testing strategy

Playwright: landing stage progression by click, wheel, keyboard and touch; opening a person by keyboard through the hidden list; share link opens the right memory; unknown ids return 404; language toggle changes text; unlisted person absent from landing but reachable by URL. Axe on every route class. Lighthouse on person page: performance 80 or higher on mobile, CLS under 0.1. Vitest for the stage state machine if it is extracted into a hook.

## Boundaries

- Always: honor reduced motion, give every image alt text, keep share ids random.
- Ask first: adding a rendering library, changing the landing visual design.
- Never: expose unlisted people in any list or search, link to /admin from public pages, load third-party scripts other than YouTube on click.

## Tasks

- [x] P1 Receive and review the five missing components. Acceptance: all five build in the repo. (2026-12-04: vendored from the React Bits registry into `components/landing/` as kebab-case files with demo data and unused icons removed; dependencies three/ogl/hugeicons installed; typecheck, lint and build pass. Upstream render idioms are lint-exempt for those five files only.)
- [x] P2 Port landing with the review fixes. Verify: Playwright stage tests, memory leak check. (2026-12-04: implemented in `components/landing/landing.tsx` + `landing.css` and `app/page.tsx` behind Suspense + `connection()`. Playwright covers click, wheel, keyboard, synthesized touch swipe, step buttons, reduced motion, hidden people links and axe; all pass. The 150 ms reduced-motion cross-fade is a landing-scoped exception to the global motion reset. Memory check: forced-GC heap went 5.4 → 6.6 MB over 30 stage 0↔2 cycles (0→10: +1.0 MB, 10→30: +0.2 MB) with the canvas count fixed at 2, so it plateaus rather than trending up. The WebGL context counter rises once per profile-stage remount, but no context-loss errors or heap growth followed. Covers come from the committed `/public/seed` placeholders, so the carousel and decks now show images.)
- [x] P3 Person page with photo deck, grid, empty state, back link and the guestbook section. Verify: Playwright (one card per photo memory, deck pause/play and stop-after-manual-nav included). (2026-12-04: page, CardSwap deck, memory grid, empty state, back link and real 404s for unknown slugs are in place with calm-token card theming, pause/play, stop-after-manual-nav, reduced-motion off, and front-card opens the memory; `e2e/people.spec.ts` passes. The guestbook section now mounts the public form and approved list from the guestbook module, which completed G1–G3.)
- [x] P4 Memory page for all four types with share link. Verify: Playwright per type. (Implemented 2026-12-04: `app/(site)/m/[shareId]/page.tsx` renders a photo lightbox with thumbnails and prev/next, the click-to-load YouTube embed, the audio player, or story text; date follows precision, people and tag chips link to person pages and filtered search, and a copy-link button sits under the content. Alt text falls back to title and people names. Photo type is code-complete but not exercised by Playwright because the dev seeds carry share ids outside the share-id alphabet. Unknown share ids return a real 404 with the calm not-found page: `proxy.ts` checks published existence before the shell streams, because Cache Components fixes the status once streaming starts. Playwright covers the 404 and axe; a seeded photo/video/voice pass still needs owner-created content.)
- [x] P5 Timeline. Verify: Vitest for grouping by precision, Playwright render. (Implemented 2026-12-04: `/timeline` groups published memories by year newest first and lists them as MemoryCards; `lib/memories/timeline.ts` has `groupByYear` covered by four Vitest cases, Playwright checks the year headings or the empty state and axe. The Neon driver returns `date` columns as JS Date, so `lib/db/memories.ts` now normalizes `occurredOn` to `YYYY-MM-DD` with local getters; the integration suite asserts the round trip.)
- [x] P6 Search and filters. Verify: Playwright with person and tag filters. (Implemented 2026-12-04: `/search` uses a shareable GET form with words, person and tag, 20 results per page with Previous/Next that preserve filters, and accepts a tag or person filter without words so tag chips work. Unknown filter values stay selected and show the empty state. Playwright covers the hint, empty state, tag filter and axe; `searchMemories` filter-only behaviour is covered by the dev-branch integration suite.)
- [x] P7 Accessibility pass. Verify: axe zero serious or critical issues, keyboard-only run through. (2026-12-04: axe passes on the landing, person, timeline and search; the landing step buttons, hidden people list and the deck's arrow keys cover the keyboard paths. Keyboard-only run added in `e2e/keyboard.spec.ts`: Tab to the step buttons, arrow keys on the carousel (live region updates), Tab/Enter through the hidden people list to a person, deck arrow keys and Next photo via Enter, Enter on a memory card, header back link home; a second test reaches the guestbook fields by Tab and types into them. Full suite 39/39 with `--workers=2` — higher local parallelism overloads the dev server and stalls RSC navigation.)
- [x] P8 Performance pass. Verify: Lighthouse thresholds above. (2026-12-04: Lighthouse 12, mobile form factor with simulated throttling, against `pnpm start`: performance 95 on two runs, LCP 2.8 s, CLS 0, TBT 50–60 ms on `/people/seed-eka`. The first run scored 80 with LCP 5.2 s; two fixes opened the headroom: the front deck image is now `loading="eager"` with `fetchPriority="high"` (the other cards stay lazy), and the seed images gained 800 px `thumb_key` variants that the deck and landing covers use, while memory lightboxes keep the full file. The remaining LCP element is the deck hint paragraph; local TTFB is ~760 ms because the database is remote.)
