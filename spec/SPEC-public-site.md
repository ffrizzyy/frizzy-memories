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
- Language toggle is reachable on the landing: a small fixed corner control, since the landing has no header. Interior pages use the header toggle.
- While a stage is leaving, set inert (or visibility hidden) on the exiting layer so focus cannot land inside aria-hidden content.
- CardSwap autoplay gets a pause and play button and stops once Previous or Next is used. The deck is styled with the calm tokens; the zip's light theme is not ported. Under prefers-reduced-motion the deck does not autoplay.
- Test the carousel with 1, 2 and 3 people.

## Person and memory pages

Person page has a back link to /, the intro in the visitor's language, a CardSwap photo deck with one card per published photo memory, shown by that memory's first image (omitted when there are none; tapping the front card opens that memory), a MemoryGrid listing all four memory types, and the guestbook section from the guestbook module. Memory page shows the right viewer for its type (lightbox gallery, YouTube embed with click to load, audio player, or story text), date text by precision, people chips linking to person pages, tag chips linking to filtered search, a copy-link button and the footer mailto. Photos use loading="lazy", width and height to prevent layout shift, and alt text with fallback to person name and title.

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

- [ ] P1 Receive and review the five missing components. Acceptance: all five build in the repo.
- [ ] P2 Port landing with the review fixes. Verify: Playwright stage tests, memory leak check.
- [ ] P3 Person page with photo deck, grid, empty state, back link and the guestbook section. Verify: Playwright (one card per photo memory, deck pause/play and stop-after-manual-nav included).
- [ ] P4 Memory page for all four types with share link. Verify: Playwright per type.
- [ ] P5 Timeline. Verify: Vitest for grouping by precision, Playwright render.
- [ ] P6 Search and filters. Verify: Playwright with person and tag filters.
- [ ] P7 Accessibility pass. Verify: axe zero serious or critical issues, keyboard-only run through.
- [ ] P8 Performance pass. Verify: Lighthouse thresholds above.
