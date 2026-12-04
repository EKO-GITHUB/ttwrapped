# Typography and readability

Type sizes and scales, measure, leading, alignment, wrapping and truncation, case and tracking, weights, numerals and
font loading. Review findings cite the rule IDs (T1, T2, ...). Hierarchy through weight and color is L5 in
[layout.md](layout.md); text contrast is C8-C9 in [color.md](color.md); input font size is I6 in
[interaction.md](interaction.md); numbers in tables are D6 in [data-and-story.md](data-and-story.md).

Priority: **must** = missing it is a defect; **should** = follow unless there is a stated reason; **consider** = apply
when it fits.

## Size and scale

### T1 Set reading text at 16px or larger · must

Paragraphs and long descriptions use at least 16px (1rem) at every viewport; 16-20px is the normal reading range.

- Why: screens sit farther from the eye than paper, and readers with low vision or low literacy gain the most from larger text.
- Disagreement: Butterick accepts 15px and Material uses 14px body text for dense UI. Default: 14px is fine for compact interface text such as table cells, never for paragraphs.
- Check: classes on `<p>`, article and description text resolve to `text-base` or larger; at 375px the body x-height looks like default 16px text.
- Tailwind: `text-base` (16px/1.5) or `text-lg` for prose; `text-sm` is not a paragraph default.
- Sources: [HHS Health Literacy Online](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels), [Butterick: point size](https://practicaltypography.com/point-size.html), [Material 3 (Android)](https://developer.android.com/develop/ui/compose/designsystems/material3), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography)

### T2 Never go below 12px · must

Keep 12-14px for short labels, captions, badges and metadata, and never use it for multi-line reading text.

- Why: platform minimums sit at 11-12px and are meant for labels only; smaller text fails on dense phone screens.
- Check: grep `text-[10px]`, `text-[11px]`, `text-[0.6rem]` and similar; the smallest text on screen is no smaller than `text-xs`.
- Tailwind: `text-xs` (12px) is the floor; shorten or wrap a label rather than shrink it.
- Sources: [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Flutter TextTheme (M3)](https://api.flutter.dev/flutter/material/TextTheme-class.html), [Lighthouse legible font sizes](https://developer.chrome.com/docs/lighthouse/seo/font-size)

### T3 Size text in rem and em · must

Leave the root font size at the browser default (100%) and size everything in rem or em, never px roots or viewport units alone.

- Why: px ignores the reader's preferred text size, and viewport-only sizes defeat zoom (WCAG failure F94).
- Check: `globals.css` has no `html { font-size: 62.5% }` or px root; no `font-size` in px or vw without a rem term.
- Tailwind: `text-*` tokens are rem-based; define custom sizes in `@theme` in rem, not `text-[13px]`.
- Sources: [Adrian Roselli](https://adrianroselli.com/2019/12/responsive-type-and-zoom.html), [web.dev fluid type](https://web.dev/articles/baseline-in-action-fluid-type), [OddBird](https://oddbird.net/2025/02/12/fluid-type), [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)

### T4 Keep fluid type zoomable · must

Write fluid sizes as `clamp(min, rem + small vw, max)` with rem or em bounds, a maximum no more than 2.5× the minimum, and a small viewport coefficient.

- Why: viewport units do not grow with zoom, so a large vw term stops text from reaching 200%.
- Disagreement: Roselli doubts any formula is safe and advises testing every edge case. Default: follow the 2.5× rule and test at 200% zoom at several widths.
- Check: in every `clamp()`, both bounds are rem/em, max/min ≤ 2.5 and the middle term includes rem/em; at 200% zoom between 1100 and 2000px the text really doubles.
- Tailwind: `--text-display: clamp(2rem, 1.5rem + 2vw, 3.5rem)` in `@theme`, used as `text-display`; never `text-[5vw]`.
- Sources: [Smashing: fluid type accessibility](https://smashingmagazine.com/2023/11/addressing-accessibility-concerns-fluid-type), [web.dev fluid type](https://web.dev/articles/baseline-in-action-fluid-type), [Adrian Roselli](https://adrianroselli.com/2019/12/responsive-type-and-zoom.html), [web.dev typography](https://web.dev/learn/design/typography)

### T5 Generate scaling headings from two endpoints · consider

When headings must scale with the viewport, derive a fluid scale from a small-screen base and ratio and a large-screen base and ratio, and expose it as numbered step tokens instead of per-breakpoint overrides.

- Why: big headings then grow more than body text, with no breakpoints.
- Disagreement: OddBird warns such output assumes 1rem = 16px and can inflate a reader's larger default; Butterick prefers sizes judged by eye over ratios. Default: a fixed token scale for app UI, fluid steps only for marketing and hero headings.
- Check: one set of `--text-step-*` tokens used across headings, not many `md:`/`lg:` font-size overrides.
- Tailwind: paste Utopia output into `@theme` as `--text-step-0` to `--text-step-5`; body stays at step 0.
- Sources: [Utopia blog](https://utopia.fyi/blog/designing-with-fluid-type-scales), [Utopia calculator](https://utopia.fyi/type/calculator/), [OddBird](https://oddbird.net/2025/02/12/fluid-type), [Butterick: headings](https://practicaltypography.com/headings.html), [Tim Brown (A List Apart)](https://alistapart.com/article/more-meaningful-typography/)

### T6 Use a small, named set of sizes · should

Use about 5-7 sizes per product, all from one scale, and no one-off values.

- Why: Material ships 15 styles but expects products to use a subset; fewer sizes make hierarchy legible.
- Check: count distinct font sizes on a page; flag more than about 7 or any `text-[Npx]`.
- Tailwind: theme tokens only (`text-xs` to `text-4xl` or custom `--text-*`); add semantic tokens like `--text-label` instead of arbitrary values.
- Sources: [Material 3 (Android)](https://developer.android.com/develop/ui/compose/designsystems/material3), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Tim Brown (A List Apart)](https://alistapart.com/article/more-meaningful-typography/)

## Measure and spacing

### T7 Keep lines at about 65 characters · must

Limit running text to roughly 45-75 characters per line, defaulting to 65ch, and never exceed 80.

- Why: long lines make the next line hard to find and tire the reader; very short ones break rhythm.
- Disagreement: web.dev (after Bringhurst) gives 45-75, Baymard 50-75, Every Layout 60ch, Butterick 45-90, WCAG AAA caps at 80 (40 for CJK); one study found 100-character lines read faster but liked least. Default: 65ch, hard cap 80.
- Check: at 1440px count characters on a typical line of body text; prose wrappers have a ch, em or rem max width.
- Tailwind: `max-w-prose` (65ch) or `max-w-[65ch]`; `max-w-2xl` lands near 70-80 characters at 16px.
- Sources: [web.dev typography](https://web.dev/learn/design/typography), [Baymard](https://baymard.com/blog/line-length-readability), [Butterick: line length](https://practicaltypography.com/line-length.html), [Every Layout: axioms](https://every-layout.dev/rudiments/axioms/), [GOV.UK layout](https://design-system.service.gov.uk/styles/layout/), [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), [Dyson & Kipping](https://journals.uc.edu/index.php/vl/article/view/5671)

### T8 Give body text unitless line height of 1.4-1.65 · must

Set paragraph and description text with a unitless line height between 1.4 and 1.65, defaulting to 1.5.

- Why: unitless values scale with each element's own font size, and this range keeps lines easy to track.
- Disagreement: Butterick says 1.2-1.45, HHS 1.3-1.5, web.dev up to 1.65, WCAG AAA 1.5; fonts with a large x-height need more. Default: 1.5.
- Check: no px `line-height` or `leading-[24px]` on body text; computed line height ÷ font size lands in range.
- Tailwind: `text-base` already pairs 1.5; use `text-sm/6` or `text-base/7`; no `leading-none`/`leading-tight` on paragraphs.
- Sources: [Butterick: line spacing](https://practicaltypography.com/line-spacing.html), [HHS](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels), [web.dev typography](https://web.dev/learn/design/typography), [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)

### T9 Tighten leading as size grows · should

Headings about 1.1-1.3, display text about 1.0-1.15; keep tight leading off blocks of three or more lines of small text.

- Why: body leading on large type looks gappy once a heading wraps.
- Check: large headings that inherit body leading; `leading-none`/`leading-tight` only on single-line or display text.
- Tailwind: rely on the built-in line heights of `text-4xl` and up, or `text-3xl/tight`; `leading-snug` for multi-line card titles.
- Sources: [Tailwind font-size](https://tailwindcss.com/docs/font-size), [Flutter TextTheme (M3)](https://api.flutter.dev/flutter/material/TextTheme-class.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography)

### T10 Let text containers grow · must

No fixed heights or clipping on elements that hold text, so content survives user spacing overrides (line height 1.5, paragraph spacing 2em, letter spacing 0.12em, word spacing 0.16em).

- Why: WCAG 1.4.12 (AA) fails clipped or overlapping text under those overrides, and 1.4.4 failure F69 covers clipping at 200%.
- Check: grep `h-*`/`max-h-*` with `overflow-hidden` on buttons, badges, cards and headers; apply a text-spacing bookmarklet and look for clipping.
- Tailwind: `min-h-*` and padding (`py-2`) instead of fixed `h-*` on text-bearing elements.
- Sources: [WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)

### T11 Verify at 200% zoom and a larger default font · must

Nothing clips, overlaps or disappears, and multi-column layouts stack.

- Why: WCAG 1.4.4 requires 200% text resize without loss; real zoom behaves differently from device emulation.
- Check: zoom to 200% at desktop width in Chrome and Firefox and set the browser default to 20-24px; inspect headers, nav, tables, badges and overlays.
- Tailwind: `flex-col md:flex-row`, `grid-cols-1 md:grid-cols-3`; no `whitespace-nowrap` on long labels.
- Sources: [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Adrian Roselli](https://adrianroselli.com/2019/12/responsive-type-and-zoom.html)

## Alignment and wrapping

### T12 Start-align multi-line text and never justify · should

Body copy and anything over two or three lines is left (start) aligned and ragged. Centre only short standalone lines such as a hero headline or an empty-state message.

- Why: justification opens uneven word gaps, and centred blocks have a ragged start edge that slows scanning.
- Check: grep `text-justify` and `text-center` on containers holding paragraphs or lists; flag centred paragraphs over three lines.
- Tailwind: `text-start` by default; `text-center` with `text-balance` and a narrow `max-w-*` for short blocks.
- Sources: [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), [Rutter (A List Apart)](https://alistapart.com/article/web-typography-tables/), [Butterick: headings](https://practicaltypography.com/headings.html), [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

### T13 Balance headings, not paragraphs · should

Apply `text-wrap: balance` to headings, short titles, captions and pull quotes, never globally.

- Why: it evens out heading lines but only works on short blocks (6 lines in Chromium), costs layout time and does not shrink the box.
- Check: wrapping headings have `text-balance`; no universal selector applies it.
- Tailwind: `text-balance` on h1-h3 and card titles, optionally in `@layer base`.
- Sources: [MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap), [Chrome: balance](https://developer.chrome.com/blog/css-text-wrap-balance), [Tailwind text-wrap](https://tailwindcss.com/docs/text-wrap)

### T14 Use pretty wrapping on paragraphs · consider

Apply `text-wrap: pretty` to paragraphs and descriptions so they do not end on a single short word.

- Why: `text-wrap: pretty` avoids one-word last lines and falls back to normal wrapping where unsupported.
- Check: description and paragraph elements carry `text-pretty`; no paragraph ends in a lone short word.
- Tailwind: `text-pretty` on `<p>`; skip it on huge or rapidly re-rendered text.
- Sources: [MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap), [Chrome: pretty](https://developer.chrome.com/blog/css-text-wrap-pretty), [Tailwind text-wrap](https://tailwindcss.com/docs/text-wrap)

### T15 Prefer wrapping; make truncated text reachable · must

When you must truncate, offer the full text through a tooltip, expand control, `title` or detail view, and never truncate essential data such as names, amounts or errors without one.

- Why: WCAG 1.4.12 accepts an ellipsis only if the hidden content can be revealed.
- Check: every `truncate`, `line-clamp-*` or `text-ellipsis` has a way to read the rest.
- Tailwind: `truncate` with a Tooltip or `title`; `line-clamp-2` with a "Show more" toggle to `line-clamp-none`.
- Sources: [WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography)

### T16 Implement truncation correctly · should

Single-line ellipsis needs overflow hidden, no wrapping and a constrained width, plus `min-width: 0` on the flex or grid child; multi-line uses line-clamp.

- Why: flex items default to `min-width: auto` and refuse to shrink, so the ellipsis never appears.
- Check: `truncate` inside a flex row without `min-w-0` on the item and any wrapper between.
- Tailwind: `truncate` + `min-w-0` (and `flex-1`) on the flex child; `line-clamp-2`/`line-clamp-3` for several lines.
- Sources: [MDN text-overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/text-overflow), [CSS-Tricks](https://css-tricks.com/flexbox-truncated-text/), [MDN line-clamp](https://developer.mozilla.org/en-US/docs/Web/CSS/line-clamp), [Tailwind line-clamp](https://tailwindcss.com/docs/line-clamp)

## Case, tracking and weight

### T17 Keep all caps short, CSS-applied and tracked · should

Use caps only for labels well under one line, apply them with `text-transform` on sentence-case source text, and add 0.05-0.12em letter spacing. Eyebrows over every heading are a template tell (L2).

- Why: caps paragraphs read slowly, hard-typed caps cannot be restyled, and capitals crowd without extra spacing.
- Check: no hard-typed uppercase strings longer than a few words; every `uppercase` element also has positive tracking.
- Tailwind: `uppercase text-xs font-medium tracking-wider` (0.05em) or `tracking-widest` (0.1em); never `uppercase` on `<p>`.
- Sources: [Butterick: all caps](https://practicaltypography.com/all-caps.html), [Butterick: letterspacing](https://practicaltypography.com/letterspacing.html), [Flutter TextTheme (M3)](https://api.flutter.dev/flutter/material/TextTheme-class.html), [Tailwind letter-spacing](https://tailwindcss.com/docs/letter-spacing)

### T18 Do not letter-space lowercase body text · consider

Leave body tracking at normal and tighten large display text slightly (about -0.01 to -0.025em from 24px up), following the typeface's own guidance.

- Why: body faces are already spaced for reading sizes; extra tracking breaks word shapes.
- Disagreement: Material adds slight positive tracking to Roboto body styles and Apple's system font tracks per size. Default: follow the font's published guidance; otherwise none on body and slightly negative on display.
- Check: no `tracking-wide`/`tracking-wider` on paragraphs; headings 30px and up have zero or slightly negative tracking.
- Tailwind: `tracking-tight` on `text-3xl` and up for neutral sans faces; body `tracking-normal`.
- Sources: [Butterick: letterspacing](https://practicaltypography.com/letterspacing.html), [Inter dynamic metrics](https://d.rsms.me/inter-website/v3/dynmetrics/), [Flutter TextTheme (M3)](https://api.flutter.dev/flutter/material/TextTheme-class.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography)

### T19 Use readable weights, and few of them · must

Regular (400) for body, medium to bold (500-700) for emphasis and headings, no thin, extra-light or light weights below display sizes, and two or three weights in total.

- Why: thin strokes lose contrast at small sizes, and few weights keep the system coherent and downloads small.
- Check: grep `font-thin`, `font-extralight`, `font-light` on text under about 24px; count distinct weights (3 or fewer).
- Tailwind: `font-normal` body, `font-medium` labels, `font-semibold`/`font-bold` headings.
- Sources: [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Flutter TextTheme (M3)](https://api.flutter.dev/flutter/material/TextTheme-class.html)

### T20 Emphasize with bold or italic, not both · consider

Use emphasis sparingly; in sans-serif faces prefer semibold or bold, because most sans italics barely stand out.

- Check: no `font-bold italic` pairs or long emphasized passages.
- Sources: [Butterick: bold or italic](https://practicaltypography.com/bold-or-italic.html)

## Numerals

### T21 Use tabular figures for compared or changing numbers · must

Table cells, stat tiles, timers, counters and count-up animations get tabular lining figures; running prose keeps proportional ones.

- Why: equal-width digits line up by place value and stop animated values from jittering.
- Check: numeric cells, stat values and counters carry `tabular-nums`; a count-up does not wobble sideways; the font supports `tnum`.
- Tailwind: `tabular-nums` (optionally `lining-nums slashed-zero`). Table alignment and precision: D6.
- Sources: [MDN font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), [Rutter (A List Apart)](https://alistapart.com/article/web-typography-tables/), [Tailwind font-variant-numeric](https://tailwindcss.com/docs/font-variant-numeric)

## Fonts and loading

### T22 Use one or two families with fixed roles · should

One family, or two at most, plus a monospace for code or data; each has one job, such as display headings versus body.

- Why: a second face usually works, a third rarely does, and each family is another download.
- Check: count `next/font` loaders and `font-family` declarations; each maps to one role.
- Tailwind: `--font-sans`, `--font-display`, `--font-mono` in `@theme inline`, used consistently.
- Sources: [Butterick: mixing fonts](https://practicaltypography.com/mixing-fonts.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [HHS](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels), [Next.js font API](https://nextjs.org/docs/app/api-reference/components/font)

### T23 Load fonts through next/font · must

Load every web font with `next/font` in one shared module or the root layout, with `subsets` set and a variable font where one exists, and map it to Tailwind through a CSS variable. Never link to fonts.googleapis.com.

- Why: `next/font` self-hosts at build time (no requests to Google), preloads, and generates a metric-matched fallback.
- Check: grep `fonts.googleapis.com`, `@import url(` for fonts and `<link rel="stylesheet">` to font CDNs; loaders set `subsets` and are not duplicated.
- Tailwind: `const sans = Inter({ subsets: ["latin"], variable: "--font-inter" })`, `<html className={sans.variable}>`, `@theme inline { --font-sans: var(--font-inter); }`.
- Sources: [Next.js fonts](https://nextjs.org/docs/app/getting-started/fonts), [Next.js font API](https://nextjs.org/docs/app/api-reference/components/font), [web.dev font best practices](https://web.dev/articles/font-best-practices)

### T24 Choose font-display on purpose · should

Use `swap` (the `next/font` default) or `optional` for text, never `block`, and keep fallback metric matching on.

- Why: `block` hides text for up to about 3 seconds; matched fallbacks make the swap nearly shift-free.
- Disagreement: web.dev suggests `optional` for body text; Next.js defaults to `swap` with `adjustFontFallback`. Default: keep `swap` with `adjustFontFallback` on.
- Check: no `display: "block"` and no `adjustFontFallback: false`; on a throttled first load text is never invisible.
- Tailwind: add `font-size-adjust: from-font` only when mixing families with different x-heights.
- Sources: [web.dev font best practices](https://web.dev/articles/font-best-practices), [MDN font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display), [Next.js font API](https://nextjs.org/docs/app/api-reference/components/font), [web.dev size-adjust](https://web.dev/articles/css-size-adjust), [MDN font-size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/font-size-adjust)

### T25 Only use weights and styles that are loaded · should

Ship WOFF2 only, and use SVG icons rather than icon fonts.

- Why: a missing weight or italic gets synthesized as faux bold or slant; WOFF2 is about 30% smaller than WOFF.
- Check: compare `font-medium`/`font-semibold`/`font-bold` usage with the weights the loader lists (static faces must list each); no icon-font CSS.
- Tailwind: prefer the variable version of a font so every `font-*` weight is real; use lucide-react SVG icons.
- Sources: [MDN font-synthesis](https://developer.mozilla.org/en-US/docs/Web/CSS/font-synthesis), [Next.js font API](https://nextjs.org/docs/app/api-reference/components/font), [web.dev font best practices](https://web.dev/articles/font-best-practices)

## Anti-patterns

| Anti-pattern                                                        | Why it hurts                                           | Fix                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------- |
| Labels at `text-[10px]` or `text-[11px]`                            | Below the 12px practical floor; hard to read on phones | `text-xs` minimum; shorten or wrap the label (T2)       |
| Headings sized only in viewport units (`text-[6vw]`)                | Ignores zoom (WCAG F94)                                | `clamp()` with rem bounds and max ≤ 2.5× min (T4)       |
| `html { font-size: 62.5% }` or a px root                            | Overrides the reader's chosen default                  | Root at 100%, sizes in rem (T3)                         |
| Paragraphs spanning a full desktop container                        | 120+ character lines lose the reader                   | `max-w-prose` or `max-w-2xl` (T7)                       |
| Many one-off sizes (`text-[15px]`, `text-[17px]`, `text-[22px]`)    | Hierarchy turns muddy                                  | A few `--text-*` tokens only (T6)                       |
| Px line height (`leading-[24px]`) on text whose size changes        | Large text collides, small text floats                 | Unitless leading (`text-base/7`) (T8)                   |
| Fixed heights plus `overflow-hidden` on buttons, badges or headers  | Text clips under zoom or spacing overrides             | Padding and `min-h-*` (T10)                             |
| Global `text-wrap: balance` or balance on paragraphs                | Fails past 6 lines and costs layout time               | Balance headings, pretty for paragraphs (T13, T14)      |
| `truncate` on a flex child without `min-w-0`                        | Ellipsis never shows; text overflows the card          | `min-w-0` (and `flex-1`) on the child (T16)             |
| Truncated names, amounts or errors with no way to see the rest      | Hidden essential content                               | Wrap, or add a tooltip, `title` or expand control (T15) |
| Uppercase with no tracking, or caps typed into strings              | Crowded capitals; cannot be restyled                   | `uppercase tracking-wider` on sentence-case text (T17)  |
| `tracking-wide` on lowercase paragraphs                             | Breaks word shapes                                     | `tracking-normal` on body (T18)                         |
| `font-light` or `font-thin` on small text, especially light on dark | Strokes lose contrast                                  | `font-normal` for body (T19)                            |
| Count-ups and timers in proportional figures                        | Digits jitter as values change                         | `tabular-nums` and reserved width (T21)                 |
| `<link>` or `@import` to fonts.googleapis.com                       | Third-party requests, slower text, no metric fallback  | `next/font/google` or `next/font/local` (T23)           |
| `font-semibold` with a static font that ships only 400 and 700      | Faux bold or snapped weight                            | Load the weight or use the variable font (T25)          |

## Numbers

| Item                                       | Value                                                                                                                                     | Source                                                                                                                                                                                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web body size range                        | 15-25px                                                                                                                                   | [Butterick](https://practicaltypography.com/point-size.html)                                                                                                                                                                                                |
| Minimum body size (health literacy)        | 16px; about 19px for older readers                                                                                                        | [HHS](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels)                                                                                                                                           |
| Apple default / minimum size               | iOS 17/11pt, macOS 13/10pt, visionOS 17/12pt, watchOS 16/12pt, tvOS 29/23pt                                                               | [Apple](https://developer.apple.com/design/human-interface-guidelines/typography)                                                                                                                                                                           |
| Material 3 scale (size/line height px)     | display 57/64, 45/52, 36/44; headline 32/40, 28/36, 24/32; title 22/28, 16/24, 14/20; body 16/24, 14/20, 12/16; label 14/20, 12/16, 11/16 | [Android](https://developer.android.com/develop/ui/compose/designsystems/material3)                                                                                                                                                                         |
| Material 3 tracking and weights            | displayLarge -0.25, bodyLarge 0.5, bodyMedium 0.25, labels 0.5; weights 400 and 500 only                                                  | [Flutter](https://api.flutter.dev/flutter/material/TextTheme-class.html)                                                                                                                                                                                    |
| Lighthouse legibility threshold            | flagged when 40% or more of text is under 12px                                                                                            | [Chrome](https://developer.chrome.com/docs/lighthouse/seo/font-size)                                                                                                                                                                                        |
| Line length                                | 45-75 (66 ideal) web.dev; 50-75 (about 70ch) Baymard; 45-90 Butterick; ≤ 80 (40 CJK) WCAG AAA                                             | [web.dev](https://web.dev/learn/design/typography), [Baymard](https://baymard.com/blog/line-length-readability), [Butterick](https://practicaltypography.com/line-length.html), [W3C](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) |
| Screen line length study                   | 100-character lines read faster than 25; 55 rated easiest, 100 hardest                                                                    | [Dyson & Kipping](https://journals.uc.edu/index.php/vl/article/view/5671)                                                                                                                                                                                   |
| Line height                                | 1.2-1.45 Butterick; 1.3-1.5 HHS; ≥ 1.5 WCAG AAA                                                                                           | [Butterick](https://practicaltypography.com/line-spacing.html), [HHS](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels)                                                                           |
| Text spacing overrides to survive (1.4.12) | line height 1.5, paragraph spacing 2×, letter spacing 0.12×, word spacing 0.16× font size                                                 | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)                                                                                                                                                                                        |
| Text resize (1.4.4)                        | 200% without loss                                                                                                                         | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)                                                                                                                                                                                         |
| Fluid type zoom limit                      | max ≤ 2.5× min (16px min allows 40px max)                                                                                                 | [Smashing](https://smashingmagazine.com/2023/11/addressing-accessibility-concerns-fluid-type)                                                                                                                                                               |
| Viewport term breaking zoom                | 16px + 1vw at 1000px = 26px reaches only about 42px (160%) at 200% zoom                                                                   | [web.dev](https://web.dev/articles/baseline-in-action-fluid-type)                                                                                                                                                                                           |
| Utopia defaults                            | 360px at 18px base, ratio 1.2; 1240px at 20px base, ratio 1.25                                                                            | [Utopia](https://utopia.fyi/type/calculator/)                                                                                                                                                                                                               |
| Caps tracking                              | +0.05 to +0.12em                                                                                                                          | [Butterick](https://practicaltypography.com/letterspacing.html)                                                                                                                                                                                             |
| Tailwind tracking scale                    | tighter -0.05em, tight -0.025em, normal 0, wide 0.025em, wider 0.05em, widest 0.1em                                                       | [Tailwind](https://tailwindcss.com/docs/letter-spacing)                                                                                                                                                                                                     |
| Inter tracking curve                       | about -0.012em at 16px, -0.022em at 32px and up                                                                                           | [Inter](https://d.rsms.me/inter-website/v3/dynmetrics/)                                                                                                                                                                                                     |
| Tailwind sizes / line heights              | xs 12/1.33, sm 14/1.43, base 16/1.5, lg 18/1.56, xl 20/1.4, 2xl 24/1.33, 3xl 30/1.2, 4xl 36/1.11, 5xl+ 1                                  | [Tailwind](https://tailwindcss.com/docs/font-size)                                                                                                                                                                                                          |
| `text-wrap: balance` limit                 | Chromium ≤ 6 lines, Firefox ≤ 10                                                                                                          | [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap)                                                                                                                                                                                           |
| font-display periods                       | block 2-3s block; swap 0ms block; fallback 100ms block + 3s swap; optional 100ms block, no swap                                           | [web.dev](https://web.dev/articles/font-best-practices)                                                                                                                                                                                                     |
| next/font defaults                         | display `swap`, preload true, adjustFontFallback on                                                                                       | [Next.js](https://nextjs.org/docs/app/api-reference/components/font)                                                                                                                                                                                        |
| Heading levels                             | no more than 3, ideally 2                                                                                                                 | [Butterick](https://practicaltypography.com/headings.html)                                                                                                                                                                                                  |
| Font families                              | 2 usually fine, 3 rarely, 4+ almost never; HHS: no more than 3 per page                                                                   | [Butterick](https://practicaltypography.com/mixing-fonts.html), [HHS](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels)                                                                           |
