---
name: frontend-design-guidelines
description: Evidence-based layout and visual design rules for web UI built with React/Next.js, Tailwind CSS v4 and shadcn/ui, covering visual hierarchy, spacing, responsive layout, typography, color and contrast, dark mode, elevation, interaction states, focus, touch targets, motion, dashboards, data tables, charts and story-style slideshows. Use it when designing, building, restyling, or reviewing and auditing pages and components for layout and looks, including design audits that must report findings with file:line, rule, Tailwind fix, severity and effort. Every rule is checkable and cites W3C standards, platform design systems or usability research. It complements, and does not replace, an aesthetic-direction skill; that skill chooses the look, this one makes the result readable, consistent, accessible and robust.
---

# Frontend design guidelines

## Purpose

A checkable rulebook for the structure and finish of web interfaces. Each rule in `references/` has an ID (L = layout,
T = typography, C = color, I = interaction, D = data and story), a priority (**must**, **should**, **consider**), a
one-line reason, a way to check it, a Tailwind hint and its sources. Where sources disagree, the rule says so and names
the default to follow.

If an aesthetic-direction skill is available (for example `frontend-design`), let it choose the look, then apply these
rules to the result. If not, rule L1 covers the minimum direction work.

## When building

1. **Direction and tokens.** Write the direction (L1) and put it in `@theme` before any component: color scales and
   semantic tokens for light and dark (C1, C5, C6, C15), one or two fonts via `next/font` (T22, T23), a small type
   scale (T6), one radius base (C26), the 4px spacing scale (L8).
2. **Structure.** Order each view by importance, with one focal point and one primary action (L4, L6). Build
   mobile-first (L15) and cap widths (L12).
3. **Content and states.** Build with real and extreme content (L22) and design loading, empty, error and long states
   (I10-I13) before polishing the happy path.
4. **Access.** Native elements, visible focus, 24/44px targets, 16px inputs (I1, I4-I6).
5. **Motion last.** One orchestrated moment at most, transform and opacity only, reduced-motion fallbacks, a pause
   control for anything that auto-advances (I22-I28).
6. **Self-review** with the review process below at 390px and 1440px.

## When reviewing

1. **Scope.** List the routes in scope and the components each renders. Note which have data states, a theme toggle,
   motion or auto-advance.
2. **Look at the rendered page first.** For each page capture about 390px wide (390×844) and about 1440px wide
   (1440×900), in light and dark if the app supports both. Then run targeted passes: 320px width for reflow (L16), 200%
   zoom (T11), a keyboard tab-through (I1, I3, I4), reduced-motion emulation (I23), a 5-10px blur for hierarchy (L4).
   Use whatever browser automation is available. If nothing can render the page, say so and mark findings "code only".
3. **Then read the code**, in this order: tokens and fonts (`globals.css` `@theme`, `:root`/`.dark`, root layout), shared
   components (`components/ui`, layout shells), then page components. Run the grep checks from each rule's "Check" line.
4. **Map every problem to a rule ID.** If a real problem fits no rule, write `no rule` and give the reasoning.
5. **One finding per root cause.** List every location it affects. Prefer fixes in tokens or shared components over
   per-page patches.
6. **Verify before reporting.** Confirm each finding in the render or the code; drop what you cannot confirm. Do not
   report rules that pass.
7. **Order** by severity, then by effort (cheapest first).
8. Fixes follow the project's own conventions (its CLAUDE.md or contributing guide) where they differ from the hints.

## Highest-impact rules

- [ ] **L1, L2** Direction taken from the subject and stored as tokens; no templated tells. → layout.md
- [ ] **L4** One focal point and one filled primary action per region. → layout.md
- [ ] **L6, L7** Most important content first and in the first viewport; headings nested in order, styled freely. → layout.md
- [ ] **L8, L9** One 4px spacing scale; gaps inside a group clearly smaller than gaps between groups. → layout.md
- [ ] **L11, L21** Space before borders; no card inside a card; tables or lists for compared items. → layout.md
- [ ] **L15, L16** Mobile-first classes; no page-level horizontal scroll at 320px. → layout.md
- [ ] **L22** Holds up with long strings, huge numbers, missing images and 200% text. → layout.md
- [ ] **T1, T2** Reading text 16px or larger; nothing under 12px. → typography.md
- [ ] **T7, T8** Prose at about 65ch per line (80 max); body line height 1.4-1.65. → typography.md
- [ ] **T15, T16** Wrap before truncating; truncated text reachable; `min-w-0` on flex children. → typography.md
- [ ] **T21** `tabular-nums` on numbers that are compared or change. → typography.md
- [ ] **T22, T23** One or two families loaded with `next/font` and mapped to `@theme`. → typography.md
- [ ] **C5, C6** Semantic tokens with paired foregrounds; themes switch in tokens, not per-component `dark:`. → color.md
- [ ] **C8, C9** All text, muted and placeholder included, 4.5:1 on its real surface in every theme. → color.md
- [ ] **C10, C11** Controls, states and chart marks 3:1; meaning never carried by color alone. → color.md
- [ ] **C12** Text over images measured at the worst spot and backed by a scrim. → color.md
- [ ] **C15-C17** If a dark theme ships, it is designed on its own: gray base, lighter accents, elevation by lightness; a light-only app declares `scheme-light`. → color.md
- [ ] **I1, I4** Visible `focus-visible` outline everywhere; native buttons and links; a full keyboard path. → interaction.md
- [ ] **I5, I6** Targets 24px minimum (44px on touch); inputs 16px on mobile; zoom never blocked. → interaction.md
- [ ] **I10-I13** Loading feedback by wait time, matching skeletons, reserved space, designed empty and error states. → interaction.md
- [ ] **I22, I23** Pause control for auto-moving content; reduced-motion fallbacks per component. → interaction.md
- [ ] **I24, I27** At most one orchestrated motion moment; animate only transform and opacity. → interaction.md
- [ ] **D1, D3** Dashboards show the overview first, and every number has label, unit, period and comparison; stat tiles form one flat grid, not cards. → data-and-story.md
- [ ] **D6, D14-D16** Numbers right-aligned in tables; charts chosen by relationship, position-encoded, bars from zero. → data-and-story.md
- [ ] **D23-D26** Slides: one idea each, timed to reading speed with full controls, short motion, legible over imagery. → data-and-story.md

## Severity

- **high**: breaks usability or accessibility, or looks broken. Examples: a WCAG A or AA failure (text under 4.5:1,
  invisible focus, sideways page scroll at 320px, auto-advance without pause, color-only meaning, an action the
  keyboard cannot reach); clipped or overlapping content; layout shifting under the pointer; the primary task hidden
  or pushed off the first screen on phones.
- **medium**: a clear inconsistency or hierarchy problem. Examples: competing primary actions; off-scale spacing or
  type that visibly misaligns; cards used for compared data; a missing empty or error state; dark-mode layers that
  merge; raw palette classes that break theming; templated tells.
- **low**: polish. Examples: optical alignment, missing `text-balance`, small radius or shadow mismatches, tracking,
  slightly long durations.

Rule priority is a hint, not the severity: a missed **must** is usually high or medium, a missed **consider** is
usually low. Judge by the impact you saw.

Effort: **S** = a few classes in one file (about 15 minutes); **M** = one component or a few files (up to about 2
hours); **L** = cross-cutting (tokens, a widely used shared component, a layout restructure).

## Finding format

Report each finding exactly like this:

```text
### F<n> · <severity> · <short title>

- Location: `<path>:<line>` (also `<path>:<line>`, ...) · seen at <viewport> <theme>, or "code only"
- Problem: <what is wrong, as observed>
- Why: <rule ID> (<reference file>): <one-clause reason>. Source: [<name>](<url>)
- Fix: <concrete change in Tailwind or shadcn terms, naming the classes or props to add, remove or replace>
- Severity: high | medium | low
- Effort: S | M | L
```

- The location is the line to change; for token problems, the token's definition in the CSS file.
- A problem with no matching rule uses `Why: no rule: <reasoning>`.
- If the caller asks for JSON, emit one object per finding with the keys `location`, `problem`, `why`, `fix`,
  `severity`, `effort` and the same content.

Example:

```markdown
### F3 · medium · Stat tiles show bare numbers

- Location: `src/components/StatTile.tsx:18` · seen at 390px and 1440px, light
- Problem: each tile shows a value and a label only, with no period or comparison.
- Why: D3 (data-and-story.md): a number without context supports no decision. Source: [Few](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf)
- Fix: add the period to each `<dt>` label; add a delta line `text-sm text-muted-foreground` with an `ArrowUp`/`ArrowDown` icon and a sign; keep the value `text-3xl font-semibold tabular-nums`; render the tiles as one flat `<dl>` grid rather than separate cards (D3, L11).
- Severity: medium
- Effort: S
```

## Reference files

| File                                                         | Read it when                                                                                                                                |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [references/layout.md](references/layout.md)                 | Setting aesthetic direction; composing pages and sections; hierarchy, spacing, width, alignment, responsive behaviour, cards, landing pages |
| [references/typography.md](references/typography.md)         | Choosing fonts and a type scale; line length and leading; wrapping, truncation, caps, weights, numerals, font loading                       |
| [references/color.md](references/color.md)                   | Defining tokens and palettes; contrast; color-only meaning; dark mode; shadows, borders, radii, gradients                                   |
| [references/interaction.md](references/interaction.md)       | Focus and keyboard; targets and touch; loading, empty and error states; forms and upload; dialogs, tabs, tooltips; motion                   |
| [references/data-and-story.md](references/data-and-story.md) | Dashboards and stat tiles; data tables; charts and heatmaps; story slideshows, recaps and share cards                                       |
| [references/sources.md](references/sources.md)               | Checking a source, its publisher, why it is trusted, or whether it was verified                                                             |

For a full audit, read all five domain files before starting. For a single component, read the files its checklist
lines point to. Each domain file ends with an anti-pattern table (quick grep targets) and a "Numbers" table of
thresholds.
