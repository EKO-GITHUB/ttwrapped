# Dashboards, tables, charts and story-style recaps

Dashboard structure, data tables, chart choice and encoding, and tap-through story or recap slideshows. Review findings
cite the rule IDs (D1, D2, ...). Tabular figures are T21 in [typography.md](typography.md); color-only meaning and text
over images are C11-C12 in [color.md](color.md); pause controls and reduced motion are I22-I23 in
[interaction.md](interaction.md); card versus table choice is L21 in [layout.md](layout.md).

Priority: **must** = missing it is a defect; **should** = follow unless there is a stated reason; **consider** = apply
when it fits.

## Dashboards

### D1 Show the overview first, details on demand · must

The first screen holds a compact row of headline metrics; breakdowns, tables and per-item detail sit behind tabs, accordions, drill-down or a details panel, never more than two disclosure levels deep.

- Why: people scan the summary, look closer at what needs attention, then open detail; three or more levels confuse them.
- Disagreement: Few holds that a monitoring dashboard must fit one screen. Default: recap and analysis dashboards may use tabs, as long as the summary sits on the first screen.
- Check: at 1280×800 and 390×844 the summary is visible without scrolling; no tab inside an accordion inside a tab.
- Tailwind: tiles in `grid grid-cols-2 gap-4 md:grid-cols-4` above shadcn `Tabs`.
- Sources: [Shneiderman 1996](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf), [Few: why dashboards fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf), [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [Carbon dashboards](https://carbondesignsystem.com/data-visualization/dashboards/)

### D2 Rank dashboard content by importance · should

The most important metric or chart goes first (top-left in grids) with the most space and contrast; related items are grouped with spacing rather than extra boxes (L9, L11).

- Why: reading starts top-left, and proximity makes items read as related.
- Check: DOM and visual order match importance; the hero tile is visibly the largest; gaps between groups exceed gaps inside them.
- Tailwind: `md:col-span-2` on the hero tile; `gap-3` within a group, `gap-8` or `space-y-10` between sections.
- Sources: [Carbon dashboards](https://carbondesignsystem.com/data-visualization/dashboards/), [NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/)

### D3 Never show a bare number · must

Each KPI or stat tile carries a label, the value with its unit, the time window and a comparison (previous period, average, target or a relatable equivalent). Trends get a sparkline or bullet graph, never a gauge.

- Why: without context nobody can tell whether a number is good, bad or normal; radial gauges waste space and read poorly.
- Check: every tile has all four parts; no speedometer or radial gauges; the delta also has a sign or arrow (C11).
- Layout: a row of tiles is a group of compared items, so it is one flat grid, not a set of cards (L11, L21): a `<dl>` grid on one quiet surface, or tiles separated by space or dividers. Only a standalone tile on a page with no enclosing container may be a card.
- Tailwind: `<dl className="grid grid-cols-2 gap-4 rounded-lg bg-muted/40 p-4 sm:grid-cols-4">`; label `<dt className="text-xs text-muted-foreground">` with the period, value `<dd className="text-3xl font-semibold tabular-nums">`, delta `text-sm text-muted-foreground`; each tile `min-w-0`.
- Sources: [Few: why dashboards fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf), [NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/)

### D4 Keep encodings consistent across the dashboard · should

One color per category everywhere, legends in the same position relative to their plots, and one set of units, number formats and date formats.

- Why: reusing a color for a different variable misleads readers.
- Check: the category-to-color map is defined once and imported by every chart; numbers and dates go through shared formatters.
- Tailwind: `--chart-1` to `--chart-5` defined once in `@theme`; one shadcn `ChartConfig`; shared `Intl.NumberFormat`/`Intl.DateTimeFormat` helpers.
- Sources: [Carbon dashboards](https://carbondesignsystem.com/data-visualization/dashboards/), [Datawrapper: choosing colors](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization)

### D5 Make filtering fast and visible · should

Filter changes update the view in about 100ms; active filters show as chips with a one-click reset; linked charts update together.

- Why: dynamic queries feel direct only with near-instant feedback, and hidden filters cause wrong readings.
- Check: profile a filter change; with any filter on, a chip and a working reset are visible.
- Tailwind: shadcn `Badge` or `ToggleGroup` for active filters; memoize derived data; `useDeferredValue` for heavy recomputation.
- Sources: [Shneiderman 1996](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf), [NN/g data tables](https://www.nngroup.com/articles/data-tables/), [Carbon dashboards](https://carbondesignsystem.com/data-visualization/dashboards/)

## Tables

### D6 Right-align numbers, with fixed precision · must

Numeric columns and their headers are right-aligned, text columns left-aligned, and no data column is centred. One decimal precision per column, the fewest digits the task needs, and the unit stated once in the header. Use tabular figures (T21).

- Why: right alignment lines digits up by place value so magnitudes compare at a glance.
- Check: numeric `th` and `td` share `text-right`; values in a column have the same decimals; no `text-center` in data cells.
- Tailwind: `text-right tabular-nums` on numeric `TableHead` and `TableCell`; `Intl.NumberFormat` with equal min and max fraction digits.
- Sources: [GOV.UK table](https://design-system.service.gov.uk/components/table/), [Matthew Ström-Awn](https://mattstromawn.com/writing/tables/), [Rutter (A List Apart)](https://alistapart.com/article/web-typography-tables/)

### D7 Design columns for scanning · should

The first column is a readable identifier (name or date, never an internal ID); other columns follow importance with related ones adjacent; headers are one to three words in sentence case, wrapping to two lines before truncating with a tooltip.

- Check: the first column alone identifies each row; no header longer than about three words.
- Tailwind: `TableHead` with `whitespace-normal line-clamp-2`; shadcn `Tooltip` for truncated headers.
- Sources: [NN/g data tables](https://www.nngroup.com/articles/data-tables/), [Carbon table usage](https://carbondesignsystem.com/components/data-table/usage/), [Matthew Ström-Awn](https://mattstromawn.com/writing/tables/)

### D8 Use one row-density scale · should

Default to about 40px rows; 32 or 24px only for dense expert views, 48px for touch-first lists, 64px only for two-line rows; headers match row height; about 16px between columns.

- Why: one density per page keeps tables, toolbars and pagination aligned.
- Check: measured row and header heights match across tables on a page.
- Tailwind: shadcn `TableHead` is `h-10`; `px-4` for 16px gutters; `h-12` rows for touch-heavy lists.
- Sources: [Carbon table style](https://carbondesignsystem.com/components/data-table/style/), [Carbon table usage](https://carbondesignsystem.com/components/data-table/usage/)

### D9 Help the eye follow rows · consider

Use very light horizontal dividers plus a hover highlight; add faint zebra stripes only for wide tables.

- Why: people lose their place in long rows, and heavy rules add noise.
- Disagreement: Ström-Awn rejects zebra stripes; a 244-person study found no accuracy difference but a mild preference and some speed gain, mainly in wide tables; Carbon makes stripes optional. Default: dividers and hover; stripes only past about 6 columns or with horizontal scroll.
- Check: 1px dividers or faint stripes, not both heavy; hover changes the row background.
- Tailwind: shadcn `TableRow` already has `border-b hover:bg-muted/50`; optional `even:bg-muted/30`.
- Sources: [Matthew Ström-Awn](https://mattstromawn.com/writing/tables/), [A List Apart: zebra study](https://alistapart.com/article/zebrastripingdoesithelp/), [Carbon table usage](https://carbondesignsystem.com/components/data-table/usage/), [NN/g data tables](https://www.nngroup.com/articles/data-tables/)

### D10 Freeze headers and identifiers, and signal hidden columns · should

Freeze the header row when the table is taller than its viewport; when it scrolls sideways, freeze the identifier column and show a cue that more columns exist (cut-off column, fade or arrow). On phones, let users pick columns or split the table rather than shrinking text.

- Why: people lose track of which row and column they are reading, and dot indicators for sideways scroll go unnoticed.
- Check: at 390px, scroll both ways; header and first column stay visible and a cue shows hidden columns.
- Tailwind: wrapper `max-h-[70vh] overflow-auto`; `thead` `sticky top-0 z-10 bg-background`; first cell `sticky left-0 bg-background`; edge fade `pointer-events-none bg-linear-to-l from-background`.
- Sources: [NN/g data tables](https://www.nngroup.com/articles/data-tables/), [NN/g mobile tables](https://www.nngroup.com/articles/mobile-tables/), [GOV.UK table](https://design-system.service.gov.uk/components/table/)

### D11 Make sortable headers real buttons with one sorted state · must

Only the sorted column has `aria-sort` and an up or down arrow; other sortable columns show a neutral icon of a different shape; the caption explains sorting once.

- Why: users and screen readers must know which column is sorted and in which direction.
- Disagreement: Carbon reveals unsorted arrows only on hover; the W3C example keeps a neutral icon visible. Default: always visible, since touch has no hover.
- Check: exactly one `th` has `aria-sort`; icons are `aria-hidden`; Tab and Enter sort.
- Tailwind: `<TableHead aria-sort={dir}><Button variant="ghost" size="sm">` with `ArrowUp`/`ArrowDown` for the sorted column and `ChevronsUpDown` elsewhere.
- Sources: [APG sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/), [Carbon table usage](https://carbondesignsystem.com/components/data-table/usage/), [NN/g data tables](https://www.nngroup.com/articles/data-tables/)

### D12 Mark up data as a real table · must

Use `table` with a caption (visually hidden if redundant) and `th` cells scoped as `col` or `row`; never use tables for layout.

- Why: scope lets assistive tech tell row headers from column headers, and the caption works as the table's heading.
- Check: DOM shows `table > caption`; every `th` has `scope`; no layout grids built from `table`.
- Tailwind: shadcn `TableCaption` (with `sr-only` if needed); CSS grid for layout.
- Sources: [GOV.UK table](https://design-system.service.gov.uk/components/table/), [APG sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)

### D13 Paginate long tables instead of scrolling forever · should

Use bottom pagination with a visible range and total ("1-25 of 340") or a Load more button with counts; keep the total and header visible if you virtualize.

- Why: infinite scroll removes landmarks, loses position after Back and hides the footer, which hurts finding and comparing.
- Check: a total count and the current range show; leaving and returning keeps the page.
- Tailwind: shadcn `Pagination` under the table; TanStack `getPaginationRowModel()`; page index in state or URL (I16).
- Sources: [NN/g infinite scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/), [Carbon table usage](https://carbondesignsystem.com/components/data-table/usage/)

## Charts

### D14 Choose the chart from the relationship in the data · must

Ranking or magnitude: sorted bars. Change over time: lines (columns for a few periods). Daily patterns over a year: a calendar heatmap. Distribution: a histogram. Part-to-whole: a stacked or 100% bar. Keep treemaps, radar charts and gauges off glanceable views.

- Why: a chart answers one question well only when its form fits the relationship.
- Check: write the single question each chart answers and map it to a relationship type; flag mismatches.
- Tailwind: Recharts `BarChart layout="vertical"` for ranked categories; `LineChart`/`AreaChart` for time series.
- Sources: [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md), [NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/), [Shneiderman 1996](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf)

### D15 Encode quantity with position and length · must

Use bars, lines and dots rather than area, angle or hue; pies or donuts only for two or three very unequal parts; sort bars by value unless the categories have a natural order (time, weekday, hour).

- Why: position and length are judged accurately, angle and area poorly, and hue is not seen as ordered.
- Check: no pie with more than 3 slices; unordered bars are sorted.
- Tailwind: sort data before passing it to Recharts; replace `PieChart` with a horizontal `BarChart` or one 100% stacked bar.
- Sources: [NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/), [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md)

### D16 Start bar and column axes at zero · must

Line charts may start above zero; for small differences between categories use a dot plot instead of cropping bars.

- Why: truncated bars exaggerate differences.
- Check: bar and column charts have a domain minimum of 0 or below, never `dataMin`.
- Tailwind: Recharts `<YAxis domain={[0, "auto"]} />`.
- Sources: [Datawrapper: zero baselines](https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero)

### D17 Keep analytical charts free of decoration · must

No 3D, bevels, shadows, glossy or gradient fills on marks, and no images or gradients behind plots; axes, gridlines and borders are thin, light and no more visible than their job needs.

- Why: effects distort perceived values and pull attention off the data.
- Disagreement: studies by Bateman et al. and Borkin et al. found embellished charts more memorable without hurting the main message. Default: minimal in dashboards and analysis; story slides may be expressive, but nothing may hide or distort values.
- Check: chart SVGs have no gradient or filter defs on marks; gridlines are 1px in a border or muted token; the plot background is flat.
- Tailwind: Recharts `<CartesianGrid vertical={false} stroke="var(--border)" />`; no `shadow-*` or gradients inside chart containers.
- Sources: [Few: color rules](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf), [EU guide: data ink](https://data.europa.eu/apps/data-visualisation-guide/chart-junk-and-data-ink-origins), [EU guide: minimal vs rich](https://data.europa.eu/apps/data-visualisation-guide/chart-junk-and-data-ink-minimalistic-vs-rich-design), [NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/), [Borkin et al.](https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable)

### D18 Use color in charts only when it means something · must

Draw marks in one soft or neutral hue, save one saturated or dark accent for what needs attention, and gray out context, "other" and unselected data.

- Why: color differences imply meaning, so arbitrary colors mislead and dilute the highlight.
- Check: count hues per chart; any hue without a legend entry or annotation fails.
- Tailwind: base marks `fill-muted-foreground/40`, highlight `fill-primary`; the chart config maps only meaningful series to colors.
- Sources: [Few: color rules](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf), [Few: why dashboards fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf), [Datawrapper: choosing colors](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization), [Datawrapper: colorblindness](https://www.datawrapper.de/blog/colorblindness-part2)

### D19 Pick the palette type from the data · must

Unordered groups: a categorical palette of distinct hues that also differ in lightness, at most 7 and ideally 3-4 emphasized. Ordered values: a sequential palette in one hue or close hues, light for low and dark for high on light backgrounds (reversed on dark). A diverging palette (two hues, light gray middle) only around a meaningful midpoint. Never a rainbow.

- Why: the palette type tells readers whether values are ordered.
- Check: in grayscale, sequential steps stay ordered and categorical colors stay distinct.
- Tailwind: OKLCH ramps in `@theme` (`--color-heat-1` to `--color-heat-5`, one hue, stepping L) with a `.dark` override that reverses lightness.
- Sources: [Datawrapper: which scale](https://www.datawrapper.de/blog/which-color-scale-to-use-in-data-vis), [Datawrapper: choosing colors](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization), [Few: color rules](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf), [Carbon palettes](https://carbondesignsystem.com/data-visualization/color-palettes/)

### D20 Make charts colorblind-safe and high-contrast · must

Never pair red with green (or green with blue) at similar lightness; prefer blue with orange or red; vary lightness; back every good/bad or category color with a label, icon, shape or dash pattern (C11). Label text needs 4.5:1; marks needed to read values need 3:1 against the background and neighbouring marks, so separate slices and stacked segments; thin lines and small dots need stronger colors.

- Why: lightness differences survive color-vision deficiency, and WCAG 1.4.11 applies to chart marks.
- Disagreement: Datawrapper suggests looser text contrast (4 and 2.5). Default: WCAG's 4.5 and 3.
- Check: view in grayscale and a deuteranopia simulator; measure each series against the background and its neighbours.
- Tailwind: positive `text-sky-600` + `ArrowUp`, negative `text-orange-600` + `ArrowDown`; Recharts `stroke="var(--background)" strokeWidth={2}` on segments; lines at least `strokeWidth={2}`.
- Sources: [Datawrapper: colorblindness](https://www.datawrapper.de/blog/colorblindness-part2), [Few: color rules](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### D21 Label data directly · should

Put names and values next to lines and bars instead of a separate legend where possible; a needed legend sits next to the plot and explains every color; tooltips add detail but are never the only way to read a value.

- Why: matching legend colors is slow and hard for colorblind readers, and hover does not exist on touch.
- Check: each chart has direct labels or an adjacent legend covering every color; key values read without hovering.
- Tailwind: Recharts `<LabelList position="right" className="fill-foreground tabular-nums" />`; `ChartLegend` directly above or below the plot.
- Sources: [Datawrapper: colorblindness](https://www.datawrapper.de/blog/colorblindness-part2), [Datawrapper: choosing colors](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### D22 Build calendar heatmaps for patterns, with a text alternative · should

Single-hue sequential ramp with a few classed steps and a legend of ranges; zero looks different from missing or future days; months and weekdays labelled; no numbers inside cells; exact values on hover and focus plus a text summary or table.

- Why: numbers on dark cells fail contrast and slow pattern scanning; classed steps make ranges readable; heat maps are exempt from 1.4.11, so the text alternative carries accessibility.
- Target size (I5): small cells are allowed only because the summary or table offers the same values another way (the WCAG 2.5.8 "equivalent" exception). Then either keep the cells non-interactive (values in the text alternative, no `onClick` or `cursor-pointer`), or make the grid one tab stop with roving focus and arrow keys. If cells are the only way to read the values, size them for a 24px pitch.
- Check: legend lists step ranges; no-data cells differ from zero cells; each cell has an accessible name with date and value, or the chart has a summary and a table.
- Tailwind: `grid grid-flow-col grid-rows-7 gap-[3px]`; cells `size-3 rounded-[2px]`; `aria-label="Mar 4: 37 items"`; empty days `bg-transparent ring-1 ring-border`.
- Sources: [Few: color rules](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf), [Datawrapper: classed scales](https://www.datawrapper.de/blog/classed-vs-unclassed-color-scales), [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

## Story and recap slides

### D23 Give each slide one idea · must

One hero stat or insight set very large, with at most about 10 words of supporting copy that adds context (comparison, equivalent or time window). Aim for about 10-20 slides shaped as intro, build and payoff.

- Why: tap-through formats are read in seconds, and a hero number without context means nothing (D3).
- Disagreement: AMP says under 10 words per page, Google allows about 280 characters, and NN/g's 5-frame limit is for unsolicited website carousels. Default: AMP's limit for slides.
- Check: count words and stats per slide (one stat); every big number has a context line.
- Tailwind: hero `text-7xl md:text-8xl font-black tabular-nums leading-none`; context `text-lg text-balance max-w-[24ch]`.
- Sources: [AMP story best practices](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/), [Google Web Stories](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices), [NN/g carousels](https://www.nngroup.com/articles/designing-effective-carousels/)

### D24 Time slides to reading speed and give full control · must

Each slide lasts at least its word count ÷ 3 seconds plus about 2 seconds to take in the number. A segmented progress bar has one segment per slide; tap right/left for next/previous, press-and-hold or Space to pause, arrow keys to move, Escape to exit; a visible pause button (I22); advancing stops when the tab is hidden.

- Why: auto-advance faster than reading is a time limit (WCAG 2.2.1), and moving content needs a pause (2.2.2).
- Check: compute duration per slide; segment count equals slide count; pause is reachable by keyboard and screen reader; `visibilitychange` pauses.
- Tailwind: `flex gap-1` of `h-1 flex-1 rounded-full bg-white/30` segments with an inner `bg-white` fill driven by a CSS variable; pause `Button` with `aria-pressed`.
- Sources: [NN/g carousels](https://www.nngroup.com/articles/designing-effective-carousels/), [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html), [web.dev stories component](https://web.dev/articles/building/a-stories-component)

### D25 Keep slide motion short and skippable · must

One entrance group per slide (each slide is its own view under I24): simple entrances under about 500ms, staggered per element, never blocking taps; no perpetual pulsing or looping motion on slide content. Under reduced motion, scale, pan, zoom, parallax, slow background drift and count-ups become fades or the final static value (I23).

- Why: long or large motion delays the story and can trigger vestibular discomfort.
- Check: with reduced motion emulated nothing transforms and counters show final values at once; tapping mid-animation still advances.
- Tailwind: `motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 duration-300`; gate count-ups with `matchMedia`.
- Sources: [AMP story best practices](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/), [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

### D26 Keep full-bleed slide text legible and clear of chrome · must

Body text about 24px or larger with contrast measured against what is actually behind it (C12); key content clear of the top and bottom edges where crops, the progress bar and close button sit; text never baked into images.

- Why: busy backgrounds vary in brightness, and edges get cropped differently per device.
- Check: screenshots at 360×640 and 430×932; contrast at the background's worst spot; nothing important under the progress bar or close button.
- Tailwind: scrim `bg-linear-to-t from-black/75 via-black/30 to-transparent`; safe padding `pt-16 pb-24 px-6`; frame `aspect-[9/16]`, capped on desktop at `max-w-[480px] max-h-[848px]`.
- Sources: [AMP story best practices](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/), [Google Web Stories](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices), [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [web.dev stories component](https://web.dev/articles/building/a-stories-component)

### D27 Make share cards survive any user's data · should

Design the card as a fixed portrait canvas with explicit fit rules for long names, very large or tiny numbers, other scripts and languages, and empty or single-category users.

- Why: shared images that clip or overflow look broken in public.
- Check: render with fixtures: a 40-character name, 0, 1, 9,999,999, an RTL string and a user with an empty section; nothing overflows.
- Tailwind: `aspect-[9/16] @container`, `line-clamp-2 break-words`, `text-[clamp(2.5rem,12cqw,6rem)]`, `Intl.NumberFormat(locale, { notation: "compact" })`.
- Sources: [Spotify Engineering: share cards](https://engineering.atspotify.com/2022/3/jordan-loeser-web-engineer), [Spotify Engineering: 2019 recap](https://engineering.atspotify.com/2020/9/spotify-unwrapped-2019-how-we-built-an-in-app-experience-just-for-you), [AMP story best practices](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/)

### D28 Shape a recap like a martini glass · should

An author-driven story first, then a closing summary slide, then a clear handoff to reader-driven exploration (the dashboard) with a replay option. Expressive styling belongs to the story; precise, calm styling to the exploration.

- Why: narrative visualization balances a guided path with open discovery, and rewarding readers who finish keeps them engaged.
- Check: the last slide summarizes the key stats and offers a primary "View dashboard" action plus a secondary replay; the dashboard is visually calmer than the slides.
- Tailwind: final slide `Button size="lg"` (primary) plus `Button variant="outline"` (replay).
- Sources: [Segel & Heer 2010](https://idl.uw.edu/papers/narrative), [EU guide: martini glass](https://data.europa.eu/apps/data-visualisation-guide/martini-glass-story-structure), [Google Web Stories](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices), [Borkin et al.](https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable)

## Anti-patterns

| Anti-pattern                                                         | Why it hurts                                                | Fix                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------- |
| Radial gauges or speedometers for KPIs                               | Waste space, read poorly, usually lack a comparison         | Number with delta and sparkline, or a bullet graph (D3)           |
| A bare "12,431" with no label, period or comparison                  | Supports no decision                                        | Label, unit, window, comparison (D3)                              |
| A different color per bar, or a rainbow for categories               | Implies meaning that is not there; fails colorblind readers | One neutral hue plus one accent (D18)                             |
| Red vs green as the only good/bad signal                             | The most common deficiency cannot separate them             | Blue/orange with different lightness, plus arrows or text (D20)   |
| Bars on an axis that starts above zero                               | Exaggerates differences                                     | Zero baseline, or a dot plot (D16)                                |
| Pie or donut with many slices                                        | Angles cannot be compared                                   | Sorted bars or one 100% stacked bar (D15)                         |
| 3D, shadows, glossy or gradient fills, patterned plot backgrounds    | Distorts values, distracts                                  | Flat fills, plain background, thin light gridlines (D17)          |
| Centred or proportional numbers in table columns                     | Digits do not line up                                       | `text-right tabular-nums`, fixed decimals (D6)                    |
| Infinite scroll in a data table                                      | No landmarks or counts; position lost                       | Pagination with range and total (D13)                             |
| Wide mobile table with no scroll cue or frozen first column          | Hidden data; lost rows                                      | Sticky first column and header, fade cue, column picker (D10)     |
| Sort arrows on every column, or sort state only in color             | Nobody can tell what is sorted                              | One `aria-sort` column with a directional arrow (D11)             |
| Row actions revealed only on hover                                   | Undiscoverable on touch                                     | Visible inline actions or an overflow menu (I7)                   |
| Numbers inside dark heatmap cells                                    | Unreadable and slows pattern scanning                       | Values on hover/focus plus a text table (D22)                     |
| Legend far from the chart or the only key to many colors             | Back-and-forth reading; colorblind readers lost             | Direct labels or an adjacent legend (D21)                         |
| Accordion inside a tab inside an accordion                           | Three disclosure levels confuse users                       | Summary first, one level of detail (D1)                           |
| Several stats or a paragraph on one slide                            | Cannot be read in the slide's time                          | One stat and about 10 words per slide (D23)                       |
| Slides advancing faster than reading, with no pause                  | Fails WCAG 2.2.1 and 2.2.2                                  | Words ÷ 3 + 2s, tap-hold, Space and a pause button (D24)          |
| Count-ups, zooms and drifting backgrounds that ignore reduced motion | Vestibular discomfort                                       | Final values and fades under reduced motion (D25)                 |
| Light text on a busy photo with no scrim                             | Contrast varies and often fails                             | Gradient scrim or solid backing, measured at the worst spot (D26) |
| Share cards that clip long names, huge numbers or other scripts      | Broken images shared in public                              | Fit rules and edge-case fixtures (D27)                            |

## Numbers

| Item                           | Value                                                                                            | Source                                                                                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Table row heights              | 24 / 32 / 40 (default) / 48 / 64px; 64 only for two-line rows                                    | [Carbon](https://carbondesignsystem.com/components/data-table/usage/)                                                                                                                                     |
| Table column gap and text      | 16px between columns; 14px semibold headers, 14px regular body                                   | [Carbon](https://carbondesignsystem.com/components/data-table/style/)                                                                                                                                     |
| Table actions                  | up to 5 toolbar actions; inline row icons only when a row has fewer than 3 actions               | [Carbon](https://carbondesignsystem.com/components/data-table/usage/)                                                                                                                                     |
| Filter feedback goal           | under 100ms                                                                                      | [Shneiderman](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf)                                                                                                                |
| Treemap learning time          | 10-20 minutes for complex treemaps                                                               | [Shneiderman](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf)                                                                                                                |
| Disclosure depth               | 2 levels at most                                                                                 | [NN/g](https://www.nngroup.com/articles/progressive-disclosure/)                                                                                                                                          |
| Color-vision deficiency        | about 8% of men, 0.5% of women (NN/g); about 10% and 1% (Few)                                    | [NN/g](https://www.nngroup.com/articles/dashboards-preattentive/), [Few](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf)                                  |
| Categorical colors             | at most 7; readers tune out past 3-4                                                             | [Datawrapper](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization), [Datawrapper](https://www.datawrapper.de/blog/colorblindness-part2)                       |
| Chart text and mark contrast   | text 4.5:1 (3:1 large); marks 3:1 (heat maps exempt)                                             | [W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [W3C 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)                                          |
| Carbon data-viz palettes       | categorical 14 colors in fixed order; sequential 10 steps; diverging 8 per side                  | [Carbon](https://carbondesignsystem.com/data-visualization/color-palettes/)                                                                                                                               |
| White space and comprehension  | almost 20% better comprehension (research cited by Carbon)                                       | [Carbon](https://carbondesignsystem.com/data-visualization/dashboards/)                                                                                                                                   |
| Zebra striping study           | 244 participants; no accuracy difference; 46% preferred stripes                                  | [A List Apart](https://alistapart.com/article/zebrastripingdoesithelp/)                                                                                                                                   |
| Pause and time limits          | moving content over 5s needs pause; auto-updating needs it always; time limits adjustable to 10× | [W3C 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [W3C 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html)                                            |
| Reading speed for auto-advance | about 3 words per second                                                                         | [NN/g](https://www.nngroup.com/articles/designing-effective-carousels/)                                                                                                                                   |
| Website carousels              | 5 frames or fewer                                                                                | [NN/g](https://www.nngroup.com/articles/designing-effective-carousels/)                                                                                                                                   |
| Story length                   | at least 4 pages, ideally 10-20, usually under 30                                                | [AMP](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/)                                                                                                                |
| Text per story page            | under 10 words or 200 characters (AMP); about 280 characters (Google)                            | [AMP](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/), [Google](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices)            |
| Story text size and animation  | at least 24pt; simple animations under 500ms                                                     | [AMP](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/)                                                                                                                |
| Story media                    | images 720×1280 or larger; video under 15s (60s max); poster ≥ 640×853, 3:4, no text             | [AMP](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/), [Google](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices)            |
| Desktop story frame            | 480×848px on wide hover-capable screens; full viewport on mobile                                 | [web.dev](https://web.dev/articles/building/a-stories-component)                                                                                                                                          |
| Memorability study             | 2,070 visualizations                                                                             | [Borkin et al.](https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable)                                                                                                  |
| Recap share-card scale         | about 535 million personalized images in a 42-hour job; nearly 100 variants across 30 languages  | [Spotify](https://engineering.atspotify.com/2020/9/spotify-unwrapped-2019-how-we-built-an-in-app-experience-just-for-you), [Spotify](https://engineering.atspotify.com/2022/3/jordan-loeser-web-engineer) |
