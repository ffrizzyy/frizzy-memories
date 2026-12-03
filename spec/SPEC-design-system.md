# Spec: design-system, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

Give every page one visual language with two moods: a cosmic landing and calm memory pages, plus the English and Indonesian UI strings and the language toggle. Success: tokens are the only source of colors and sizes, both themes pass contrast checks, and the whole site works with reduced motion and at 360px width.

## Tech stack

CSS custom properties in app/globals.css, Tailwind CSS 4 utilities that reference the tokens (owner decision, 2026-12-03), next/font for type (Bricolage Grotesque for display, a system sans for body so body text never waits on a font), lucide-react for icons. No other CSS framework.

## Tokens

Contrast ratios computed 2026-12-03.

| Token | Cosmic (landing) | Calm (memory pages) | Contrast on its background |
|---|---|---|---|
| --bg | #05040a | #14131c | |
| --surface | #0d0b16 | #1d1c28 | |
| --text | #f4f1ff | #ece9f5 | 18.36 and 15.39 |
| --text-muted | #b8b2cf | #a9a4bd | 10.02 and 7.66 (6.99 on surface) |
| --accent | #03b3c3 | #8fd9e0 | 8.01 and 11.56 |
| --accent-2 | #d856bf | #ffb4a8 | 5.84 and 10.83 |

All text pairs exceed 4.5:1. Dark only in V1. Spacing scale 4, 8, 12, 16, 24, 32, 48, 64 px. Radius 8 and 16 px. Min touch target 44 px; in tight layouts the WCAG 2.5.8 floor of 24 px applies (the landing dots use the 24 px hit area).

```css
:root { --bg:#14131c; --surface:#1d1c28; --text:#ece9f5; --text-muted:#a9a4bd; --accent:#8fd9e0; --accent-2:#ffb4a8; }
.theme-cosmic { --bg:#05040a; --surface:#0d0b16; --text:#f4f1ff; --text-muted:#b8b2cf; --accent:#03b3c3; --accent-2:#d856bf; }
```

## Motion

| Use | Normal | prefers-reduced-motion |
|---|---|---|
| Landing stage change | 1.1 s warp burst | instant cross-fade 150 ms, no boost |
| Hyperspeed background | animated | static first frame or plain gradient |
| WarpText ripple | on | off |
| Page transitions | 200 ms fade | none |
| Card hover | 150 ms lift | none |
| Carousel auto rotation | slow | stopped |

Carried review fixes: nav dots keep the 8 px look with a 24 px hit area, touch-action becomes pan-x pinch-zoom, Hyperspeed pauses when document.hidden.

## Language

Two files, lib/i18n/en.ts and lib/i18n/id.ts, with identical keys enforced by a type. Language is chosen in this order: cookie lang, then Accept-Language, then English. The toggle is a button in the header that sets the cookie and refreshes. The html lang attribute follows the choice through a pre-paint inline script, because the root layout stays static (cacheComponents cannot suspend the html element). Content text falls back as defined in content-model.

## Components

Header (logo, language toggle, back link), Footer (remove-on-request mailto), Button, Chip (tag), PersonCard, MemoryCard, MemoryGrid, Timeline, AudioPlayer, VideoEmbed, Lightbox, EmptyState, ErrorState, VisuallyHidden.

## Project structure

```
components/ui/            primitives
components/memory/        memory-specific
app/globals.css           tokens and base
lib/i18n/                 en.ts, id.ts, index.ts (resolution), server.ts (cookie/header read)
```

## Testing strategy

Vitest: i18n key parity, language resolution order. Playwright with axe: no serious violations on a component gallery route (dev only). Manual: 360 px and 1280 px screenshots, reduced-motion setting on.

## Boundaries

- Always: use tokens, never raw hex in components. Provide visible focus styles. Keep both languages in sync.
- Ask first: adding a font, adding an icon library, changing a token value.
- Never: animate without a reduced-motion rule, convey meaning by color alone, use text under 14 px for content.

## Tasks

- [x] D1 Tokens and two themes. Acceptance: tokens in globals.css, contrast table verified. Verify: python contrast check script or axe. (Verified 2026-12-04: tokens in globals.css, axe clean on / and /dev/gallery.)
- [x] D2 Fonts with next/font. Acceptance: no layout shift, Bricolage loads. Verify: Lighthouse CLS under 0.1. (Verified 2026-12-04: Bricolage self-hosted via next/font, measured load-phase layout shift 0 in Chromium.)
- [x] D3 i18n files, resolver and toggle. Acceptance: toggle persists across reload. Verify: Vitest and Playwright. (Verified 2026-12-04: 6 unit tests for parity and resolution order, Playwright toggle persists across reload.)
- [x] D4 Core components (Button, Chip, Header, Footer, VisuallyHidden). Verify: axe on gallery route. (Verified 2026-12-04: /dev/gallery axe clean.)
- [x] D5 Motion rules and reduced-motion utility hook. Verify: Playwright with reducedMotion emulation. (Verified 2026-12-04: Playwright reducedMotion collapses transition durations.)
