# Layout, hierarchy, spacing and composition

Page structure, visual hierarchy, spacing, width, alignment, responsive behaviour and aesthetic direction. Review
findings cite the rule IDs (L1, L2, ...). Related rules live elsewhere: line length, text alignment and truncation in
[typography.md](typography.md); tokens, contrast, elevation and radii in [color.md](color.md); states, focus, targets,
safe areas and motion in [interaction.md](interaction.md); dashboards, tables, charts and slides in
[data-and-story.md](data-and-story.md).

Priority: **must** = missing it is a defect; **should** = follow unless there is a stated reason; **consider** = apply
when it fits.

## Aesthetic direction

### L1 Decide the aesthetic direction before building · must

Take the look from the product's subject and audience and record it as tokens: 4-6 named colors, one or two typefaces with a set scale, a radius, a layout idea and one signature element. Compare it with the generic default and change whatever matches.

- Why: unplanned UIs drift to the statistically common design and end up interchangeable.
- Check: `@theme` defines named color, font and radius tokens that components really use; a greyscale screenshot with the logo removed still hints at the subject.
- Tailwind: `--color-*`, `--font-*`, `--radius-*` in `@theme`, mapped onto the shadcn variables (`--primary`, `--muted`, ...); fonts via `next/font` (T23).
- Sources: [Anthropic frontend-design skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md), [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills), [Refactoring UI](https://www.refactoringui.com/)

### L2 Remove templated tells · must

Unless the brief asks for them, drop: purple or indigo gradients on white, cream with terracotta, near-black with one neon accent; uppercase letter-spaced eyebrows over every heading; one colored or italic word per headline; `A · B · C` meta lines; an arrow on every link; monospace for small labels; identical rounded cards with the same soft shadow; decorative gradient washes; numbered markers on content that is not a sequence.

- Why: these habits mark generated UI and add ornament that carries no information.
- Disagreement: Anthropic's blog suggests layered gradients and lists fonts to avoid (Inter, Roboto, Arial, Open Sans, Lato, system); its later skill calls gradient washes a tell and bans no font. Default: a gradient must encode brand or state, and every font needs a stated reason rather than a blocklist.
- Check: grep `uppercase` with `tracking-widest`/`tracking-[0.2em]`, `from-purple`/`from-indigo`, `·` and `→` in JSX text, `font-mono` on non-code text, one `rounded-xl border shadow-sm` string repeated on every card.
- Tailwind: sentence-case labels with default tracking; a distinct surface treatment per card role.
- Sources: [Anthropic frontend-design skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md), [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)

### L3 Remove labels the content already explains · should

Format values so they describe themselves ("1,204 orders", not "Orders: 1204") and drop caption labels above headings unless they add meaning.

- Why: each extra label adds a hierarchy level and weakens the others.
- Check: for every "Label: value" pair or eyebrow, ask whether deleting it loses meaning; if not, delete or merge it into the value.
- Tailwind: `<p className="text-2xl font-semibold tabular-nums">1,204 <span className="text-base font-normal text-muted-foreground">orders</span></p>`
- Sources: [Refactoring UI](https://www.refactoringui.com/), [Anthropic frontend-design skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

## Hierarchy and order

### L4 One focal point and one primary action per view · must

Each screen and section has one dominant element: at most two elements at the largest size, one filled primary button per region, and the accent color only on the focal element (color meaning: C7).

- Why: emphasis works through contrast, so competing loud elements cancel out and can read as ads.
- Check: blur a screenshot 5-10px (squint test); one area should pull the eye and it should be the intended one. Test with real images, which can steal focus. Count default-variant `Button`s per region (1).
- Tailwind: secondary actions `variant="outline" | "secondary" | "ghost"`; `bg-primary`/`text-primary` only on the focal element.
- Sources: [NN/g visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), [NN/g homepage](https://www.nngroup.com/articles/homepage-design-principles/), [Laws of UX: Von Restorff](https://lawsofux.com/von-restorff-effect/), [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

### L5 Build hierarchy with weight, color and space before size · should

Mute secondary text instead of enlarging primary text. Keep about three text sizes inside one component and two or three heading levels in a section; leave more space above a heading than below it.

- Why: size alone runs out quickly; about three sizes plus value contrast covers most needs.
- Disagreement: Anthropic's blog pushes 3x size jumps and extreme weight contrast for display type. Default: use such jumps only between a hero and body copy, never inside dense components.
- Check: list distinct `text-*` sizes in a card or table row (more than 3 is a smell); metadata uses `text-muted-foreground`, not just a smaller size.
- Tailwind: title `text-base font-semibold`, metadata `text-sm text-muted-foreground`, heading spacing `mt-12 mb-3`.
- Sources: [NN/g visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), [Refactoring UI](https://www.refactoringui.com/), [Butterick: headings](https://practicaltypography.com/headings.html), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)

### L6 Order content by importance · must

Put the most important content at the top and on the leading edge, start headings with their key words, and keep the main value and the primary action in the first viewport.

- Why: attention concentrates at the top and at line starts, and people scan by headings, so headings must carry meaning.
- Check: at 1280×800 and 390×844 the main value or task shows without scrolling; the first two words of each heading name the section; no wall of text without subheads, lists or bold key phrases.
- Tailwind: DOM order matches importance; use `order-*` rarely; do not put key numbers in a right column that drops below the fold on phones.
- Sources: [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [NN/g F-pattern](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/), [NN/g scanning patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/), [NN/g scrolling](https://www.nngroup.com/articles/scrolling-and-attention/)

### L7 Keep heading semantics separate from heading style · must

Headings nest h1 to h6 without skipping, with one h1 per page; the design sets each heading's size, not its level. A big stat can be a `<p>` and a small section label can be an `h2`.

- Why: assistive technology navigates by the outline, and choosing tags for their look breaks it.
- Check: run a heading-outline check: one h1, no skipped levels, no `h4` chosen only because it renders small.
- Tailwind: `<h2 className="text-sm font-medium text-muted-foreground">` is fine.
- Sources: [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines), [Refactoring UI](https://www.refactoringui.com/)

## Spacing and grouping

### L8 Use one spacing scale on a 4px base · must

Take all padding, margins and gaps from the Tailwind scale and favour a geometric subset: 4, 8, 12, 16, 24, 32, 48, 64, 96.

- Why: a constrained scale keeps rhythm consistent and makes decisions fast; random values break the sense of a grid.
- Check: grep for `p-[13px]`, `mt-[22px]`, `gap-[18px]` and inline `style` margins; sibling sections share one section padding.
- Tailwind: `--spacing: 0.25rem` drives every spacing utility; add missing steps once in `@theme`. A fluid scale (L20) still counts as one scale.
- Sources: [Tailwind theme](https://tailwindcss.com/docs/theme), [Carbon spacing](https://carbondesignsystem.com/elements/spacing/overview/), [Refactoring UI](https://www.refactoringui.com/), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Utopia (Smashing)](https://www.smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/)

### L9 Let spacing show what belongs together · must

Space inside a group is clearly smaller, by one or two scale steps, than space between groups. A heading sits closer to its own content than to the block above; a label sits closer to its field than to the next field.

- Why: proximity is the strongest grouping cue, so even gaps make relationships ambiguous and related controls get missed.
- Check: on a screenshot, heading→body < previous block→heading and label→input < field→field; flag one `space-y-*` value spanning group boundaries.
- Tailwind: label→input `gap-2`, fields `space-y-6`, groups `space-y-10`, sections `py-16 md:py-24`.
- Sources: [NN/g proximity](https://www.nngroup.com/articles/gestalt-proximity/), [Laws of UX: proximity](https://lawsofux.com/law-of-proximity/), [NN/g visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), [Carbon spacing](https://carbondesignsystem.com/elements/spacing/overview/)

### L10 Start airy, but avoid false floors · should

Begin with generous white space and tighten it; never let an empty band or a full-width divider look like the end of the page.

- Why: tightening an airy layout is easier than loosening a cramped one, but tall voids make people stop scrolling.
- Check: no card padding under 12px and no text touching edges; no vertical gap over about 40% of the viewport without a cue that more follows.
- Tailwind: cards `p-5`/`p-6`; sections `py-10 md:py-16 lg:py-24`; no `min-h-screen` on content sections.
- Sources: [Refactoring UI](https://www.refactoringui.com/), [NN/g illusion of completeness](https://www.nngroup.com/articles/illusion-of-completeness/)

### L11 Group with space before borders, and never nest cards · should

Add a border, background or shadow only where proximity cannot show the group. Allow one container level at most, and let every divider separate something space could not.

- Why: containers do form groups, but each one adds noise, and structure should carry information rather than decorate.
- Check: count nested bordered or shadowed containers (more than one level is a smell); look for a shadcn `Card` inside a `Card`. Inside a section card, stat tiles, sub-panels and list items use space, a `bg-muted/40` surface or dividers instead of their own border and shadow (D3).
- Tailwind: prefer `bg-muted/40` or spacing over `border shadow rounded` on every block; flatten an inner card to a plain `div`.
- Sources: [Laws of UX: common region](https://lawsofux.com/law-of-common-region/), [NN/g visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), [Carbon spacing](https://carbondesignsystem.com/elements/spacing/overview/), [Refactoring UI](https://www.refactoringui.com/), [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

## Width and alignment

### L12 Cap widths instead of filling the screen · should

Put pages in a centred max-width container and give components their natural width: forms and dialogs about 28-32rem, prose about 65ch (T7). On wide screens the gutters grow, not the content.

- Why: stretched components lose their proportions and make the eye travel too far.
- Check: view at 1920px and at 50% browser zoom; text, forms and tables do not run edge to edge.
- Tailwind: `mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8`; forms `max-w-md`; dialogs `sm:max-w-lg`.
- Sources: [Refactoring UI](https://www.refactoringui.com/), [GOV.UK layout](https://design-system.service.gov.uk/styles/layout/), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines), [Tailwind max-width](https://tailwindcss.com/docs/max-width)

### L13 Align everything to shared edges · must

Snap each element to a common edge, grid line or baseline, keep few distinct left edges per section, indent only to show subordination, and nudge icons about 1px where the geometry is right but looks wrong.

- Why: aligned items read as related and scan faster.
- Check: overlay vertical guides and count unique text start positions; flag 2-8px near misses; icon-plus-label rows are vertically centred and icons scale with the text.
- Tailwind: the same `px-*` on siblings; `items-center`/`items-baseline` on rows; `size-4` icons with `text-sm`, `size-5` with `text-base`.
- Sources: [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines)

### L14 Fix the size of elements that have an intended size · consider

Sidebars, avatars and icons get fixed or min/max sizes; only the main content flexes.

- Why: percentage columns become too thin or too wide at the extremes.
- Check: `w-1/4` sidebars at `md` and `2xl`; the flexing main child has `min-w-0`.
- Tailwind: `grid grid-cols-[16rem_minmax(0,1fr)]`, or `aside w-64 shrink-0` with `main flex-1 min-w-0`.
- Sources: [Refactoring UI](https://www.refactoringui.com/), [Every Layout: axioms](https://every-layout.dev/rudiments/axioms/)

## Responsive behaviour

### L15 Build mobile-first · must

Unprefixed classes describe the phone layout, usually one column; breakpoint prefixes only add or change things upward.

- Why: Tailwind breakpoints are min-width, so `sm:` means 640px and up, not phones.
- Check: grep for phone styles placed behind `sm:`; the base classes alone render a sensible 360px layout.
- Tailwind: `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3`; `max-md:` only for a true range.
- Sources: [Tailwind responsive design](https://tailwindcss.com/docs/responsive-design), [GOV.UK layout](https://design-system.service.gov.uk/styles/layout/)

### L16 Reflow at 320 CSS px without page-level horizontal scroll · must

Nothing is lost or clipped at 320px wide. Only truly two-dimensional content (data tables, maps, charts, code) may scroll, inside its own container, and the controls around it still reflow.

- Why: WCAG 1.4.10 (AA) requires it; 320px is what a 1280px window shows at 400% zoom.
- Check: at 320px, `document.documentElement.scrollWidth <= clientWidth`; paste long words, URLs and emails into content.
- Tailwind: `min-w-0` on flex and grid children, `break-words` or `wrap-anywhere` for URLs, `overflow-x-auto` around tables, `max-w-full` on any fixed width.
- Sources: [WCAG 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines)

### L17 Put breakpoints where the content breaks · should

Choose breakpoints by available width and by where the layout fails, never by device type; test both sides of each breakpoint, plus 320px and ultra-wide.

- Why: split screen, resizing and zoom make device checks unreliable.
- Disagreement: Tailwind uses 640/768/1024/1280/1536px, Material 600/840/1200/1600dp, Utopia prefers fluid values with few breakpoints. Default: Tailwind's set, plus a custom `--breakpoint-*` only where content needs it.
- Check: no `userAgent` or `isMobile` logic driving layout; no JS media-query hook where a CSS variant would do; resize slowly from 320 to 1920px and note where it breaks.
- Sources: [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Android window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes), [Tailwind responsive design](https://tailwindcss.com/docs/responsive-design), [Utopia (Smashing)](https://www.smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/)

### L18 Let reusable components respond to their container · should

Cards, stat tiles and list rows used in more than one context switch on container width, not viewport width. Prefer intrinsic layout (wrapping, auto-fit grids, the Switcher pattern) over JS measurement.

- Why: a viewport breakpoint tuned for the main column breaks the same component in a sidebar.
- Check: components used in two contexts that switch on `md:`/`lg:`; `ResizeObserver` or `getBoundingClientRect` used only for layout; render in 300px and 900px wrappers.
- Tailwind: `@container` on the wrapper with `@md:flex-row` or `@lg:grid-cols-3` inside; `grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]`.
- Sources: [MDN container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries), [Tailwind responsive design](https://tailwindcss.com/docs/responsive-design), [Every Layout: Switcher](https://every-layout.dev/layouts/switcher/), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines)

### L19 Recheck grouping after columns stack · should

After stacking, related items stay adjacent, controls stay next to what they act on, and no feature exists only at desktop width.

- Why: stacking can separate linked items so that phone users miss the second one.
- Check: compare 1440px and 390px screenshots action by action; flag `hidden md:block` on essential controls.
- Tailwind: move extra actions into a `DropdownMenu` or `Sheet` instead of hiding them.
- Sources: [NN/g proximity](https://www.nngroup.com/articles/gestalt-proximity/), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout)

### L20 Use fluid values for large jumps · consider

Use one `clamp()` token for hero sizes and section padding instead of a ladder of breakpoint overrides (fluid type: T4, T5).

- Why: interpolation removes near-duplicate breakpoint values and changes smoothly.
- Check: chains like `py-8 sm:py-10 md:py-12 lg:py-16` or five-step `text-*` ladders.
- Tailwind: `--spacing-section: clamp(3rem, 2rem + 5vw, 8rem)` in `@theme`, used as `py-section`.
- Sources: [Utopia (Smashing)](https://www.smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/), [Every Layout: axioms](https://every-layout.dev/rudiments/axioms/)

## Components and content

### L21 Use cards only for mixed, browsable items · should

Put homogeneous, ranked or compared items in a list or table. A card covers one topic, the whole card is the click target, and secondary actions sit apart from it. Nested radii: C26.

- Why: cards help people browse mixed content but slow scanning and comparison, and a grid of identical cards is the most recognizable template look.
- Check: for each card grid, ask whether the items are the same kind or ordered; if so, use a table or a `divide-y` list. A row of KPI numbers is a compared group too: one flat grid, not cards (D3).
- Tailwind: shadcn `Table` or `<ul className="divide-y">`; make the card one `Link` and keep secondary actions outside it.
- Sources: [NN/g cards](https://www.nngroup.com/articles/cards-component/), [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines)

### L22 Survive real content · must

Test with very long names and numbers, missing images, enlarged text and translations. Reserve image dimensions and truncate on purpose with the full value still reachable (T15).

- Why: layouts tuned to sample content overlap, clip or overflow with real data.
- Check: inject a 60-character name, a 12-digit number and a broken image URL, then zoom text to 200%.
- Tailwind: `min-w-0` plus `truncate` with a `title` or Tooltip; `aspect-square` or width/height on `img`.
- Sources: [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Refactoring UI](https://www.refactoringui.com/)

### L23 Make a landing page's first screen specific · must

The first screen says concretely what this is and what the visitor can do, shows the primary action, shows real examples of the product instead of stock decoration, and lets the next section peek above the fold.

- Why: visitors decide quickly, full-height heroes create false floors, and vague buttons or rotating carousels hide the offer.
- Check: at 1366×768 and 390×844 the value proposition reads in about 5 seconds, the CTA is visible and part of the next section shows.
- Tailwind: hero sized by content or `min-h-[70svh]`, not `h-screen`; buttons use specific verbs instead of "Learn more".
- Sources: [NN/g homepage](https://www.nngroup.com/articles/homepage-design-principles/), [NN/g illusion of completeness](https://www.nngroup.com/articles/illusion-of-completeness/), [NN/g scrolling](https://www.nngroup.com/articles/scrolling-and-attention/), [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

Covered elsewhere: empty, loading and error states (I10-I13), motion restraint (I24), hit targets (I5), safe areas and
sticky bars (I3, I9).

## Anti-patterns

| Anti-pattern                                                                                                       | Why it hurts                                                                | Fix                                                                                        |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| One gap everywhere (`space-y-4` across headings, paragraphs and sections)                                          | Grouping disappears and the page reads as one list                          | Smaller step inside groups, clearly larger between; heading closer to its content (L9)     |
| Several primary buttons or accent-colored elements in one view                                                     | Nothing stands out and the main action gets lost                            | One primary per region; the rest outline, secondary or ghost (L4)                          |
| Forms, tables and cards stretched edge to edge on wide screens                                                     | Proportions break and the eye travels too far                               | Centred max-width container and natural component widths (L12)                             |
| `h-screen` hero with nothing peeking, tall empty bands, full-width dividers                                        | False floor: people assume the page ended                                   | Content-height or about 70svh hero; next section visible (L10, L23)                        |
| Wall of text with no subheads, lists or bold key phrases                                                           | Forces skimming; content on the right and lower down is skipped             | Chunk under informative, front-loaded headings (L6)                                        |
| Grid of identical rounded cards with one soft shadow over a gradient wash                                          | The best-known template look, and poor for comparison                       | Tables or lists for homogeneous data, distinct card roles, space before borders (L11, L21) |
| Purple or indigo gradient on white, cream with terracotta, near-black with one neon; a default font with no reason | Reads as generated and generic                                              | Palette and type taken from the subject and stored as tokens (L1)                          |
| Eyebrows on every heading, one accented word per headline, `A · B · C` meta, `→` on every link, mono micro-labels  | Ornament that adds a hierarchy level without information                    | Remove them; sentence case; emphasis through layout (L2, L3)                               |
| `sm:` classes used to style phones; `isMobile` or user-agent layout switches                                       | Phones get the unstyled base; device checks fail on resize and split screen | Base classes for the smallest screen; CSS media or container queries (L15, L17)            |
| Viewport breakpoints in components that also render in narrow sidebars                                             | Broken in whichever context was not tuned                                   | `@container` with `@md:`/`@lg:`, or an auto-fit grid (L18)                                 |
| Arbitrary spacing (`p-[13px]`, `mt-[22px]`) and uneven section padding                                             | The grid dissolves and drift compounds                                      | Scale utilities; add missing steps once in `@theme` (L8)                                   |
| Long names, URLs or numbers overflowing a flex row                                                                 | Page-level horizontal scroll (WCAG 1.4.10) and overlapping text             | `min-w-0`, truncation with the full value reachable, `break-words` (L16, L22)              |
| Essential actions hidden below `md` (`hidden md:flex`)                                                             | The feature is missing on phones                                            | Move it into a menu or Sheet (L19)                                                         |
| Card nested inside a card                                                                                          | Double borders and padding, muddled hierarchy                               | Flatten the inner card to a plain or tinted region (L11)                                   |
| Auto-rotating hero carousel, animated headline, stock photos                                                       | Distracts, hides the offer, hurts credibility                               | Static specific headline, real product examples, user-controlled galleries (L23)           |

## Numbers

| Item                                | Value                                                                                                       | Source                                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Reflow (WCAG 1.4.10, AA)            | 320 CSS px wide with no 2D scrolling (= 1280px at 400%); 256 CSS px tall for horizontally scrolling content | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)                                        |
| GOV.UK page width                   | 1020px max; main content in a two-thirds column                                                             | [GOV.UK](https://design-system.service.gov.uk/styles/layout/)                                         |
| Type size levels                    | about 3 sizes; body 14-16px, subheads 18-22px, headers up to 32px; at most 2 large elements                 | [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)                              |
| Color and contrast levels           | simple designs 2 primary + 2 secondary colors; complex designs at most 3 contrast variations                | [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)                              |
| Squint test                         | 5-10px blur shows the intended hierarchy                                                                    | [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)                              |
| Viewing time by scroll depth (2018) | 57% above the fold (80% in 2010), 74% in the first two screens, 81% in the first three                      | [NN/g](https://www.nngroup.com/articles/scrolling-and-attention/)                                     |
| Form chunking                       | 12 fields split into 3 meaningful groups feel less daunting                                                 | [NN/g](https://www.nngroup.com/articles/gestalt-proximity/)                                           |
| Tailwind spacing base               | `--spacing: 0.25rem` (4px); `p-4` = 1rem                                                                    | [Tailwind](https://tailwindcss.com/docs/theme)                                                        |
| Tailwind breakpoints (min-width)    | sm 40rem/640px, md 48rem/768px, lg 64rem/1024px, xl 80rem/1280px, 2xl 96rem/1536px                          | [Tailwind](https://tailwindcss.com/docs/responsive-design)                                            |
| Tailwind container queries          | @3xs 256, @2xs 288, @xs 320, @sm 384, @md 448, @lg 512, @xl 576, @2xl 672, @3xl 768 ... @7xl 1280px         | [Tailwind](https://tailwindcss.com/docs/responsive-design)                                            |
| Tailwind max widths                 | md 28rem, lg 32rem, 2xl 42rem, 4xl 56rem, 6xl 72rem, 7xl 80rem                                              | [Tailwind](https://tailwindcss.com/docs/max-width)                                                    |
| Material window width classes       | compact < 600dp, medium 600-839, expanded 840-1199, large 1200-1599, extra-large ≥ 1600                     | [Android](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)  |
| Material window height classes      | compact < 480dp, medium 480-899, expanded ≥ 900                                                             | [Android](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)  |
| Carbon spacing scale                | 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 160px                                                          | [Carbon](https://carbondesignsystem.com/elements/spacing/overview/)                                   |
| Switcher item limit                 | stack vertically at 5 or more items (default limit 4)                                                       | [Every Layout](https://every-layout.dev/layouts/switcher/)                                            |
| Optical alignment nudge             | about ±1px                                                                                                  | [Vercel](https://github.com/vercel-labs/web-interface-guidelines)                                     |
| Ultra-wide check                    | zoom the browser to 50%                                                                                     | [Vercel](https://github.com/vercel-labs/web-interface-guidelines)                                     |
| Deliberate palette size             | 4-6 named colors                                                                                            | [Anthropic](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md) |
| Display type contrast               | size jumps of 3x or more; weights 100-200 against 800-900                                                   | [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)                    |
| Fluid space example                 | grid gap 18px → 44px across the viewport range                                                              | [Utopia](https://www.smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/)      |
