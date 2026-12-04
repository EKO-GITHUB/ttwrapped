# Color, contrast, dark mode and theming

Palettes and tokens, text and non-text contrast, meaning without color, dark mode, elevation, borders, radii and
gradients. Review findings cite the rule IDs (C1, C2, ...). Focus indicators are I1-I2 in
[interaction.md](interaction.md); chart palettes are D18-D20 in [data-and-story.md](data-and-story.md); the
aesthetic choice of palette is L1 in [layout.md](layout.md).

Priority: **must** = missing it is a defect; **should** = follow unless there is a stated reason; **consider** = apply
when it fits.

## Palette and tokens

### C1 Define fixed color scales before building · must

Every color is a named scale of about 9-13 steps; never make shades on the fly with lighten/darken or one-off hex values.

- Why: ad-hoc shades pile up into near-duplicates and break consistency.
- Disagreement: scale lengths differ (Radix 12, Tailwind 11, Refactoring UI 9, Material 13 tones). Default: Tailwind's 11 steps (50-950).
- Check: grep components for hex, rgb or oklch literals and `bg-[#...]`-style classes; every color resolves to a scale step or semantic token.
- Tailwind: scales in `@theme` (`--color-brand-50` ... `--color-brand-950`) in oklch; `--color-*: initial` locks the palette to what you redeclare.
- Sources: [Refactoring UI: palette](https://www.refactoringui.com/previews/building-your-color-palette), [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Tailwind colors](https://tailwindcss.com/docs/colors), [Tailwind theme](https://tailwindcss.com/docs/theme), [Material color roles](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md)

### C2 Compose the palette from neutral, brand and semantic scales · should

One neutral scale for most surfaces, borders and text; one brand scale (two at most); separate scales for danger, success, warning and info, never recolored brand.

- Why: grays carry most of an interface and accents work best when scarce; a neutral tinted slightly toward the brand hue is fine, but strongly saturated grays clash, especially in dark mode.
- Check: the theme lists one neutral, one or two brand scales and explicit destructive, success, warning and info tokens; most pixels on screen are neutral.
- Tailwind: one of neutral/zinc/slate/stone as the neutral; add `--success`, `--warning`, `--info` with `-foreground` pairs next to `--destructive`.
- Sources: [Refactoring UI: palette](https://www.refactoringui.com/previews/building-your-color-palette), [Radix: composing a palette](https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette)

### C3 Give each scale step one job · should

Steps 1-2 app and subtle backgrounds; 3-5 component fills at rest, hover and pressed; 6-8 borders (subtle, interactive, strong or focus); 9-10 solid fills and their hover; 11-12 low- and high-contrast text.

- Why: fixed roles give predictable contrast and state changes; in Radix, step 11 on step 2 reaches APCA Lc 60 and step 12 reaches Lc 90.
- Check: similar components move the same number of steps on hover; borders come from one band; text never uses a mid-scale step.
- Tailwind: encode roles as tokens (`--accent-bg`, `--accent-bg-hover`, `--accent-border`, `--accent-solid`, `--accent-text`).
- Sources: [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Radix aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing)

### C4 Author colors in OKLCH and stay in gamut · should

Build scales by stepping lightness while holding hue and roughly holding chroma; keep base values inside sRGB and put P3 variants behind `@media (color-gamut: p3)`.

- Why: OKLCH lightness matches perception, unlike HSL, and out-of-gamut colors can clip with a hue shift.
- Check: theme values use `oklch()`; hover variants differ mainly in L; high-chroma brand values are checked in an OKLCH picker.
- Tailwind: v4 defaults are already oklch; derive tints with relative color syntax or `--alpha()` instead of new hex values.
- Sources: [Evil Martians: OKLCH](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl), [Tailwind colors](https://tailwindcss.com/docs/colors)

### C5 Components use semantic tokens with paired foregrounds · must

Components reference roles (`background`, `foreground`, `card`, `primary`, `muted`, `border`, `ring`, `destructive`), never palette primitives, and every surface token is used with its own foreground token.

- Why: roles let themes change in one place, and fixed pairs guarantee contrast; mixing roles across pairs breaks it.
- Check: grep for `bg-blue-600`, `text-gray-500`, `border-zinc-200` in components; each `bg-X` appears with `text-X-foreground`.
- Tailwind: `bg-primary text-primary-foreground`, `bg-muted text-muted-foreground`; new roles go in `:root` and `.dark`, then `@theme inline { --color-warning: var(--warning); }`.
- Sources: [shadcn theming](https://ui.shadcn.com/docs/theming), [Material 3 (Android)](https://developer.android.com/develop/ui/compose/designsystems/material3), [Material color roles](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md)

### C6 Switch themes in the alias layer · should

Use two tiers: primitives (scale steps) and role aliases named by function. Theme switching happens in the aliases (`:root` vs `.dark`), so components need no `dark:` color overrides.

- Why: per-component dark overrides drift apart and get forgotten on new components.
- Disagreement: Radix advises against component-specific names like `card-bg`, while shadcn keeps `card`, `popover` and `sidebar`. Default: a few surface tokens are fine, one token per component is not.
- Check: count `dark:` color variants in components (most should be unnecessary); token names describe roles, not hues.
- Tailwind: `:root { --primary: oklch(...) } .dark { --primary: oklch(...) }` with `@theme inline` (not plain `@theme`) when values reference variables. If tokens are exported as JSON, use the DTCG 2025.10 format.
- Sources: [Radix aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing), [shadcn theming](https://ui.shadcn.com/docs/theming), [Tailwind theme](https://tailwindcss.com/docs/theme), [DTCG format](https://www.designtokens.org/tr/2025.10/format/)

### C7 Keep color meanings consistent and accents scarce · should

One filled primary action per region (L4), destructive red only for destructive actions and errors, and the link or interactive color never on plain text.

- Why: each color should mean one thing, and accent on many controls at once dilutes it.
- Check: count `bg-primary` buttons per region; look for primary-colored headings that are not clickable; red appears only on errors and destructive actions.
- Tailwind: secondary actions `variant="outline"`, `"secondary"` or `"ghost"`; `bg-destructive`/`text-destructive` only for destruction and errors.
- Sources: [Apple color](https://developer.apple.com/design/human-interface-guidelines/color), [Refactoring UI: palette](https://www.refactoringui.com/previews/building-your-color-palette)

## Contrast and meaning

### C8 Text meets 4.5:1 against the surface it actually sits on · must

Large text (24px regular or about 18.7px bold and up) needs 3:1. Never round up: 4.49:1 fails.

- Why: WCAG 2.2 AA; Apple recommends 7:1 for custom colors and small text, which is also the AAA level.
- Check: measure every pair, including text on card, popover, muted, accent and hover backgrounds, in both themes.
- Tailwind: verify `text-muted-foreground` on `bg-muted` and `bg-card`, `text-primary` on `bg-background`, badge text on `bg-*/10`.
- Sources: [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)

### C9 Treat muted, caption and placeholder text as text · must

They need the same 4.5:1 (3:1 if large). Only disabled controls, pure decoration, logos and incidental text in photos are exempt.

- Why: WCAG has no exemption for de-emphasized text.
- Disagreement: APCA accepts Lc 30 for placeholder and disabled text. Default: WCAG 2 ratios govern conformance.
- Check: measure the lightest gray used for timestamps, helper text, table metadata, empty-state copy and placeholders.
- Tailwind: avoid `text-gray-400` or `text-muted-foreground/60` on white and `opacity-50` on content; pick a darker neutral step.
- Sources: [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [APCA in a nutshell](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html)

### C10 Give controls, states and meaningful graphics 3:1 · must

Input borders that are the only boundary, checkbox and radio outlines and marks, switch tracks, selected indicators, meaningful icons, and chart lines and segments reach 3:1 against adjacent colors. Focus indicators: I1-I2.

- Why: WCAG 1.4.11; decorative borders and hover tints are exempt, but a field identified only by a hairline is not.
- Check: measure input border vs page, switch-off track vs background, icon vs surface; `neutral-200` on white is about 1.3:1.
- Tailwind: a stronger `--input` token (about the 400-500 neutral range on white) or a filled `bg-muted` field; keep separators on `border-border`.
- Sources: [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)

### C11 Never use color as the only signal · must

Errors, required fields, status badges, trends, selection and chart series also carry text, an icon, a sign, shape, pattern or position. Underline inline links, or make color-only links 3:1 against surrounding text.

- Why: WCAG 1.4.1 (A) failures F73, F81 and F13; roughly one man in twelve has a color-vision deficiency.
- Check: view screenshots in grayscale and a color-blindness simulator; every state, trend and series stays distinguishable.
- Tailwind: error fields get `aria-invalid`, an icon and a message, not just `border-destructive`; links `underline underline-offset-4`; trends show `+`/`-` or an arrow.
- Sources: [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [W3C G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183), [Apple color](https://developer.apple.com/design/human-interface-guidelines/color)

### C12 Measure text over images at the worst point · must

Over photos, video or gradients, test contrast where it is weakest and add a scrim, overlay or solid backing so that spot still passes.

- Why: WCAG says to test gradients at their least-contrasting area, and failing image backgrounds are a listed failure (F83).
- Check: sample the lightest area behind light text (darkest behind dark text) across every image or slide that can appear.
- Tailwind: `bg-linear-to-t from-black/70 via-black/30 to-transparent`, or `bg-black/50` behind the text block.
- Sources: [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### C13 Check translucent colors on every surface they can sit on · should

Use alpha colors only where the backdrop is known or the tint is decorative; otherwise switch to a solid step.

- Why: `bg-primary/10` composites differently on background, card and muted surfaces and in each theme.
- Check: measure badge, alert and selected-row text against the composite on each possible surface, in both themes.
- Tailwind: `bg-primary/10 text-primary` only after that check; otherwise solid `--accent-subtle` and `--accent-subtle-foreground` tokens.
- Sources: [Tailwind colors](https://tailwindcss.com/docs/colors), [Radix aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing), [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### C14 Use APCA as a second check, especially in dark mode · consider

Aim for body text at Lc 75 or more (90 preferred), other content text Lc 60, large headings Lc 45, dividers Lc 15.

- Why: WCAG 2 math overstates contrast for dark pairs, so a 4.5:1 pair near black can still be hard to read.
- Disagreement: APCA is proposed for WCAG 3 and is not a conformance method. Default: WCAG 2 ratios are required; APCA only adds warnings.
- Check: run dark-mode pairs (muted on card, primary on background, badges) through an APCA calculator; flag WCAG passes under Lc 60.
- Sources: [APCA in a nutshell](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html), [APCA introduction](https://github.com/Myndex/apca-introduction), [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)

## Dark mode

Rules C15-C21 apply when the product ships a dark theme. Shipping one is a product decision, not a defect: a light-only
product declares `color-scheme: light` (`scheme-light` on `html`) and carries no untested `dark:` styles, and is then
reviewed against C8-C14 in light only. A product that styles some surfaces for dark but not others has a defect (C15).

### C15 Design the dark theme as its own values · must

Pick a separate step for each role: brand and accent colors become lighter tones, containers darker tones, and foregrounds follow.

- Why: dark colors are not inversions; Material maps primary to tone 40 in light and 80 in dark.
- Check: `.dark` values do not mirror `:root` step for step; dark `--primary` is lighter than light `--primary`; every pair is rechecked.
- Tailwind: in `.dark`, `--primary` from about the brand 300-400 range with a dark `--primary-foreground`.
- Sources: [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode), [Material color roles](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md), [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)

### C16 Use a dark gray base and off-white text · should

Base the dark theme on a dark gray, not pure black, and set long text in an off-white rather than pure white.

- Why: pure white on near-black glares and bleeds, and a gray base leaves room to show elevation.
- Check: `.dark` background is not `#000` or `oklch(0 0 0)`; long body text is not pure `#fff`; medium-emphasis text still meets 4.5:1.
- Tailwind: `.dark { --background: oklch(0.145 0 0); --foreground: oklch(0.985 0 0); }`; no `dark:bg-black` on app surfaces.
- Sources: [Material dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html), [APCA in a nutshell](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html), [shadcn theming](https://ui.shadcn.com/docs/theming)

### C17 Show dark-mode elevation through lightness · must

Each higher layer (card, popover, dialog) is lighter than the one below, often with a faint light border; shadows alone do not work.

- Why: shadows barely show on dark backgrounds.
- Disagreement: Material tints raised surfaces toward primary, Apple and Atlassian use lighter neutrals, and Atlassian keeps shadows too. Default: lighter neutral surfaces plus a faint border.
- Check: in a dark screenshot, cards, menus and dialogs are distinguishable from the page with shadows ignored.
- Tailwind: `.dark { --card: <lighter than --background>; --popover: <≥ --card>; --border: oklch(1 0 0 / 10%); }`
- Sources: [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode), [Material 3 (Android)](https://developer.android.com/develop/ui/compose/designsystems/material3), [Atlassian elevation](https://atlassian.design/foundations/elevation), [Material dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html)

### C18 Lighten and desaturate accents on dark surfaces · should

Keep large saturated fills out of dark mode and keep the accent area small.

- Why: saturated colors vibrate against dark backgrounds.
- Check: the brand token's L is higher and C equal or lower in dark mode; no full-bleed saturated bands in dark mode.
- Tailwind: `.dark { --primary: oklch(0.78 0.12 H) }` instead of reusing `oklch(0.55 0.22 H)`.
- Sources: [Material dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html), [Material color roles](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md), [Refactoring UI: palette](https://www.refactoringui.com/previews/building-your-color-palette)

### C19 Follow the OS scheme and apply the theme before first paint · must

Default to the system scheme. A toggle, if offered, has three states (light, dark, system); the class is set before paint, and `color-scheme` is declared so native controls and scrollbars match. With a single light theme, C19 reduces to declaring `scheme-light`.

- Why: Apple treats appearance as a system setting, and a late class causes a white flash and light scrollbars in a dark UI.
- Disagreement: Apple discourages app-only toggles; web apps commonly offer one. Default: system first, toggle optional.
- Check: reload in dark OS mode with no stored preference: no flash, and selects, date pickers, scrollbars and autofill render dark.
- Tailwind: `@custom-variant dark (&:where(.dark, .dark *));` plus an inline head script or `next-themes`; `scheme-light` / `dark:scheme-dark` on `html`.
- Sources: [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode), [Tailwind dark mode](https://tailwindcss.com/docs/dark-mode), [MDN color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)

### C20 Check light, dark and forced-colors separately · should

Review every key view in each theme the product ships and in forced-colors mode, instead of inferring one from another.

- Why: passing in one theme proves nothing about another, and forced colors replace author colors and remove shadows and background gradients.
- Check: screenshot key views in light, dark and DevTools forced-colors emulation; badges, selected tabs, progress bars and focus stay visible.
- Tailwind: `forced-colors:` for small fixes such as `forced-colors:border`; no separate theme.
- Sources: [Atlassian elevation](https://atlassian.design/foundations/elevation), [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode), [MDN forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors)

### C21 Soften bright images and fix vanishing artwork in dark mode · consider

Dim bright content images slightly on dark surfaces and give logos and icons that disappear on dark a variant that stays visible.

- Why: white-background images glow on dark pages, and dark-outlined logos or icons disappear.
- Check: dark screenshots for glaring white rectangles and vanishing logos.
- Tailwind: `dark:brightness-90` on content images; swap assets with `dark:hidden` / `hidden dark:block` or `<picture>`.
- Sources: [Apple dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)

## Elevation, borders, radii and gradients

### C22 Use a small elevation scale tied to purpose · should

Page and flat cards: no shadow (border if needed); raised and focal items: small shadow; floating overlays (menus, popovers, dialogs, toasts): the largest. Pair each surface level with its own shadow.

- Why: without levels everything floats and competes.
- Check: at most 3-4 distinct `shadow-*` values; static cards no larger than `shadow-sm`; dropdowns and dialogs not flat.
- Tailwind: flat `shadow-none`/`shadow-xs` + border, raised `shadow-sm`, overlay `shadow-lg`/`shadow-xl`; override `--shadow-*` in `@theme`, no `shadow-[...]`.
- Sources: [Atlassian elevation](https://atlassian.design/foundations/elevation), [Tailwind box-shadow](https://tailwindcss.com/docs/box-shadow), [Tailwind theme](https://tailwindcss.com/docs/theme)

### C23 Cast all shadows from one light source · should

Same direction and x:y ratio everywhere (light from above); higher elevation means larger offset, larger blur and lower opacity; layer two or more shadows.

- Why: mixed light directions look wrong, and layering gives a natural falloff.
- Check: computed `box-shadow` values share direction; no shadow points another way; shadow stacks are not animated (costly).
- Tailwind: the default `--shadow-*` scale or a custom set with one direction; no `shadow-[4px_-2px_...]`.
- Sources: [Josh Comeau: shadows](https://www.joshwcomeau.com/css/designing-shadows/), [Tailwind box-shadow](https://tailwindcss.com/docs/box-shadow)

### C24 Match the shadow to its surface and shape · consider

Tint shadows on colored backgrounds toward that hue, make shadow color a per-theme token, and use `drop-shadow` for cut-outs, icons and arrowed tooltips.

- Why: black shadows on color look muddy; `box-shadow` follows the box, not the visible shape.
- Check: gray halos around cards on brand sections; rectangular shadows around transparent artwork.
- Tailwind: `shadow-lg shadow-brand-950/20` on brand backgrounds; `drop-shadow-md` on transparent images.
- Sources: [Josh Comeau: shadows](https://www.joshwcomeau.com/css/designing-shadows/), [Radix aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing)

### C25 Draw borders from role tokens · should

Subtle borders for non-interactive separation, stronger ones for controls, strongest for focus or emphasis; one width (usually 1px) across similar elements.

- Why: assorted grays and widths look inconsistent, and an interactive border that is the only cue must reach 3:1 (C10).
- Check: `border-*` colors resolve to `border-border`, `border-input` or ring tokens; no mixed widths on peers.
- Tailwind: `border-border` for cards and separators, `border-input` for fields, `outline-ring` for focus; dark borders like `oklch(1 0 0 / 10%)`.
- Sources: [Radix scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [shadcn theming](https://ui.shadcn.com/docs/theming), [Atlassian elevation](https://atlassian.design/foundations/elevation)

### C26 Derive radii from one base and nest them concentrically · should

Use a few steps by element size (small for controls, larger for containers, full for pills and avatars); an inner radius equals the outer radius minus the padding between.

- Why: one-off radii look like mixed kits, and equal nested radii leave uneven corner gaps.
- Check: no `rounded-[...]` px values; peers share one radius; 3-4 distinct radii overall; an inner element of a padded rounded card is not the same radius.
- Tailwind: `--radius: 0.625rem` with derived `--radius-sm` to `--radius-xl`; inputs `rounded-md`, cards `rounded-xl`; inner `rounded-[calc(var(--radius-xl)-0.5rem)]` inside `p-2`.
- Sources: [shadcn theming](https://ui.shadcn.com/docs/theming), [Tailwind theme](https://tailwindcss.com/docs/theme), [Material 3 (Android)](https://developer.android.com/develop/ui/compose/designsystems/material3), [Vercel WIG](https://github.com/vercel-labs/web-interface-guidelines)

### C27 Interpolate gradients in a perceptual space · should

Blend in oklab or oklch, or add midpoint stops, so distant hues do not pass through gray.

- Why: averaging sRGB channels creates a muddy middle band.
- Check: look at the midpoint of each multi-hue gradient; plain `linear-gradient(...)` arbitrary values with no `in` color space are suspects.
- Tailwind: `bg-linear-to-r/oklch from-indigo-500 to-teal-400`, `via-*` for long hue spans; CSS `linear-gradient(to right in oklch, ...)`.
- Sources: [Josh Comeau: gradients](https://www.joshwcomeau.com/css/make-beautiful-gradients/), [Tailwind background-image](https://tailwindcss.com/docs/background-image)

## Anti-patterns

| Anti-pattern                                                                              | Why it hurts                                             | Fix                                                                                |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Palette classes or hex in components (`bg-blue-600`, `text-gray-500`, `border-[#e5e7eb]`) | Theming needs many edits and pairs drift out of contrast | Role tokens with paired foregrounds (C5)                                           |
| `dark:` color overrides on every component                                                | Dark values become inconsistent and get forgotten        | Swap token values under `.dark` (C6)                                               |
| Dark mode by inversion: pure black, pure white, the same saturated brand                  | Glare, vibrating accents, no elevation                   | Dark gray base, off-white text, lighter accents, lighter raised surfaces (C15-C18) |
| Dark cards and dialogs the same color as the page, separated only by shadow               | Layers merge                                             | Step up surface lightness and add a faint border (C17)                             |
| Gray or reduced-opacity text on color or photos                                           | Falls below 4.5:1 and looks muddy                        | Tint of the background hue or full white/black, plus a scrim on images (C9, C12)   |
| Pale hairline as the only sign of an input                                                | Fails 1.4.11; fields are hard to find                    | 3:1 border or a filled field (C10)                                                 |
| Status, errors or trends shown by hue alone                                               | Fails 1.4.1 and vanishes in grayscale                    | Icon, text, sign or pattern as well (C11)                                          |
| Shades generated per component (`lighten()`, new `/15` or `/35` alphas)                   | Near-duplicates and unpredictable contrast               | Fixed scales and role tokens (C1, C13)                                             |
| Multi-hue gradient interpolated in sRGB                                                   | Gray band in the middle                                  | oklch interpolation or `via-*` stops (C27)                                         |
| Mixed shadow directions, `shadow-2xl` on static cards                                     | Wrong light, everything competes                         | 3-4 elevation tokens, one direction (C22, C23)                                     |
| Mixed radii on peers; inner radius equal to outer                                         | Inconsistent kit look; bulging corners                   | One radius base; inner = outer - padding (C26)                                     |
| Theme class applied after hydration; no `color-scheme`                                    | White flash; light native controls in dark UI            | Head script or theme provider; `color-scheme` per theme (C19)                      |
| Rounding 4.47:1 up to pass, or testing only against the page background                   | Strict thresholds fail on real surfaces                  | Measure each composited surface, both themes, no rounding (C8)                     |
| High-chroma OKLCH or P3 colors shipped without a gamut check                              | Unpredictable clipping and hue shift                     | sRGB base with a P3 media-query override (C4)                                      |

## Numbers

| Item                                                      | Value                                                                                                                  | Source                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal text contrast (AA)                                 | 4.5:1, no rounding                                                                                                     | [W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)                                                                                                                                                                                                                             |
| Large text contrast (AA)                                  | 3:1 for ≥ 24px regular or ≥ about 18.7px bold                                                                          | [W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)                                                                                                                                                                                                                             |
| Enhanced contrast (AAA; Apple's advice for custom colors) | 7:1                                                                                                                    | [Apple](https://developer.apple.com/design/human-interface-guidelines/dark-mode)                                                                                                                                                                                                                           |
| Contrast formula                                          | (L1 + 0.05) / (L2 + 0.05), sRGB relative luminance, 1:1 to 21:1                                                        | [W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)                                                                                                                                                                                                                             |
| Non-text contrast                                         | 3:1 against adjacent colors (2.999:1 fails)                                                                            | [W3C 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)                                                                                                                                                                                                                           |
| Color-only link vs surrounding text                       | 3:1                                                                                                                    | [W3C G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183)                                                                                                                                                                                                                                          |
| APCA targets                                              | body Lc 90 preferred, 75 minimum; other text 60; large headings 45; placeholder/disabled 30; non-text 15; AAA-like +15 | [APCA](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html)                                                                                                                                                                                                                                 |
| APCA range by polarity                                    | dark on light about 0 to 106; light on dark about -108 to 0                                                            | [APCA intro](https://github.com/Myndex/apca-introduction)                                                                                                                                                                                                                                                  |
| Radix step roles                                          | 1-2 backgrounds; 3/4/5 rest/hover/pressed; 6/7/8 borders; 9/10 solid; 11/12 text                                       | [Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)                                                                                                                                                                                                                  |
| Scale lengths                                             | Tailwind 11 (50-950, OKLCH); Radix 12; Refactoring UI 9 (100-900) with 8-10 grays; Material 13 tones                   | [Tailwind](https://tailwindcss.com/docs/colors), [Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [RUI](https://www.refactoringui.com/previews/building-your-color-palette), [Android](https://developer.android.com/develop/ui/compose/designsystems/material3) |
| Material light/dark tones                                 | primary 40/80; on-primary 100/20; primary-container 90/30; surface 98/6; on-surface 10/90                              | [Material](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md)                                                                                                                                                                                           |
| Material dark base and text emphasis                      | #121212; white at 87% high, 60% medium, 38% disabled                                                                   | [Codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html)                                                                                                                                                                                                            |
| shadcn dark neutrals                                      | background oklch(0.145 0 0), foreground oklch(0.985 0 0), border oklch(1 0 0 / 10%)                                    | [shadcn](https://ui.shadcn.com/docs/theming)                                                                                                                                                                                                                                                               |
| shadcn radius                                             | `--radius` 0.625rem; sm 0.6×, md 0.8×, lg 1×, xl 1.4×, 2xl 1.8×, 3xl 2.2×, 4xl 2.6×                                    | [shadcn](https://ui.shadcn.com/docs/theming)                                                                                                                                                                                                                                                               |
| Tailwind radius scale                                     | xs 0.125, sm 0.25, md 0.375, lg 0.5, xl 0.75, 2xl 1, 3xl 1.5, 4xl 2rem                                                 | [Tailwind](https://tailwindcss.com/docs/theme)                                                                                                                                                                                                                                                             |
| Material shape scale                                      | 4 / 8 / 12 / 16 / 24dp                                                                                                 | [Android](https://developer.android.com/develop/ui/compose/designsystems/material3)                                                                                                                                                                                                                        |
| Tailwind `shadow-sm` / `shadow-lg`                        | 0 1px 3px + 0 1px 2px -1px at 10% black / 0 10px 15px -3px + 0 4px 6px -4px at 10% black                               | [Tailwind](https://tailwindcss.com/docs/box-shadow)                                                                                                                                                                                                                                                        |
| Tailwind `ring`                                           | 1px, built on box-shadow, removed in forced-colors mode                                                                | [Tailwind](https://tailwindcss.com/docs/box-shadow)                                                                                                                                                                                                                                                        |
| Layered shadow example                                    | vertical offset about 2× horizontal; about 5 layers at about 7.5% opacity, offsets doubling                            | [Comeau](https://www.joshwcomeau.com/css/designing-shadows/)                                                                                                                                                                                                                                               |
| Atlassian elevation                                       | sunken, default, raised, overlay; shadows only on raised and overlay                                                   | [Atlassian](https://atlassian.design/foundations/elevation)                                                                                                                                                                                                                                                |
| OKLCH ranges                                              | L 0-1; C 0 to under about 0.37 (hue-dependent); H 0-360                                                                | [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)                                                                                                                                                                                                                         |
| Display P3 vs sRGB                                        | about 30% more colors                                                                                                  | [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)                                                                                                                                                                                                                         |
| Tailwind gradient interpolation                           | oklab by default; modifiers /srgb, /hsl, /oklab, /oklch, /longer, /shorter                                             | [Tailwind](https://tailwindcss.com/docs/background-image)                                                                                                                                                                                                                                                  |
| `in <colorspace>` gradient support                        | about 91% (late 2025); keep fallback stops                                                                             | [Comeau](https://www.joshwcomeau.com/css/make-beautiful-gradients/)                                                                                                                                                                                                                                        |
| Token interchange format                                  | DTCG 2025.10: `$value`, `$type`, `{group.token}` aliases                                                               | [DTCG](https://www.designtokens.org/tr/2025.10/format/)                                                                                                                                                                                                                                                    |
