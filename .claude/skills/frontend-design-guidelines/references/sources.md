# Sources

Every source the rules cite, grouped by the reference file that uses it. Sources cited by more than one file are listed
once under "Shared". All were read during research unless marked **unverified**.

Notes on partial access:

- Apple Human Interface Guidelines pages render client-side; their content was read through Apple's JSON documentation
  data for each page.
- Refactoring UI: only the public table of contents and the free "Building your color palette" preview were read. Rules
  that cite the book rest on chapter and tip titles, not the paid text.
- Material Design 3 values come from Google's Android and Flutter documentation, because m3.material.io could not be
  rendered.
- **Unverified**: [Material Design 3: type scale tokens](https://m3.material.io/styles/typography/type-scale-tokens)
  (Google). Kept because it is the canonical page of a major platform design system; no value in the rules depends on it.

## Shared

- [Web Interface Guidelines (GitHub)](https://github.com/vercel-labs/web-interface-guidelines) and [Web Interface Guidelines (site)](https://vercel.com/design/guidelines) — Vercel. Checkable checklist from the team behind Next.js, covering layout, states, forms, targets and motion.
- [Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — W3C WAI. Normative WCAG 2.2 text contrast thresholds and luminance formula.
- [Understanding SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) — W3C WAI. Normative 3:1 rule for controls, states, focus and chart marks.
- [Understanding SC 1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) — W3C WAI. Normative 200% text resize requirement and its failures.
- [Understanding SC 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) — W3C WAI. Level A rule for moving and auto-advancing content.
- [Human Interface Guidelines: Layout](https://developer.apple.com/design/human-interface-guidelines/layout) — Apple. Platform guidance on ordering, alignment, spacing, safe areas and size classes.
- [Human Interface Guidelines: Typography](https://developer.apple.com/design/human-interface-guidelines/typography) — Apple. Platform default and minimum sizes, weights and truncation advice.
- [frontend-design skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md) — Anthropic. Official agent skill cataloguing the generic tells of AI-built interfaces.
- [Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills) — Anthropic. Explains why models converge on generic design, with concrete remedies.
- [Refactoring UI](https://www.refactoringui.com/) — Adam Wathan & Steve Schoger. The most cited practical UI book for developers, by Tailwind's creators (titles only, see notes).
- [Homepage Design: 5 Fundamental Principles](https://www.nngroup.com/articles/homepage-design-principles/) — Nielsen Norman Group. Research-based homepage structure and motion warnings.
- [Headings](https://practicaltypography.com/headings.html) — Matthew Butterick (Practical Typography). Recognized typographer's rules on heading levels and spacing.
- [Every Layout: Axioms](https://every-layout.dev/rudiments/axioms/) — Heydon Pickering & Andy Bell. Widely cited reference for intrinsic CSS layout and the measure.
- [Layout](https://design-system.service.gov.uk/styles/layout/) — GOV.UK Design System. Heavily user-tested public-sector layout, page width and reading column.
- [Material Design 3 in Compose](https://developer.android.com/develop/ui/compose/designsystems/material3) — Google (Android Developers). Official M3 type scale, color roles, tonal elevation and shape scale.
- [forced-colors media feature](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) — MDN. Reference for high-contrast modes, including shadows being removed.
- [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) — MDN. Reference for the reduced-motion preference and vestibular triggers.
- [Theme variables](https://tailwindcss.com/docs/theme) — Tailwind Labs. Official v4 `@theme`, spacing base, radius scale and concentric radius example.
- [Web Typography: Designing Tables to be Read](https://alistapart.com/article/web-typography-tables/) — A List Apart (Richard Rutter). Book excerpt on numerals and alignment in tables.

## Layout

- [Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes) — Google (Android Developers). Official Material breakpoint definitions.
- [Every Layout: The Switcher](https://every-layout.dev/layouts/switcher/) — Heydon Pickering & Andy Bell. Canonical container-driven row-to-column pattern.
- [Visual Hierarchy in UX](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) — Nielsen Norman Group. Limits on sizes, colors and contrast, and the squint test.
- [F-Shaped Pattern of Reading](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/) — Nielsen Norman Group. Eyetracking on scanning unformatted text.
- [Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/) — Nielsen Norman Group. Evidence that scanning by headings works best.
- [Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/) — Nielsen Norman Group. 2018 eyetracking data on viewing time by scroll depth.
- [Proximity Principle in Visual Design](https://www.nngroup.com/articles/gestalt-proximity/) — Nielsen Norman Group. Gestalt proximity applied to spacing, including responsive stacking failures.
- [Cards: UI-Component Definition](https://www.nngroup.com/articles/cards-component/) — Nielsen Norman Group. When cards help and when lists or tables are better.
- [The Illusion of Completeness](https://www.nngroup.com/articles/illusion-of-completeness/) — Nielsen Norman Group. How heroes, bands and dividers create false floors.
- [Law of Proximity](https://lawsofux.com/law-of-proximity/) — Laws of UX (Jon Yablonski). Well-known summary of Gestalt grouping.
- [Law of Common Region](https://lawsofux.com/law-of-common-region/) — Laws of UX. How borders and backgrounds form groups.
- [Von Restorff Effect](https://lawsofux.com/von-restorff-effect/) — Laws of UX. Isolation effect and the need for restraint.
- [Understanding SC 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) — W3C WAI. Normative 320 CSS px reflow requirement.
- [Responsive design](https://tailwindcss.com/docs/responsive-design) — Tailwind Labs. Official mobile-first breakpoints and container-query variants.
- [max-width](https://tailwindcss.com/docs/max-width) — Tailwind Labs. Official container width scale.
- [Container size and style queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries) — MDN. Standard reference for `@container`.
- [Spacing](https://carbondesignsystem.com/elements/spacing/overview/) — IBM Carbon Design System. Production spacing token scale and use of space for relationships.
- [Meet Utopia: fluid type and space scales](https://www.smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/) — Smashing Magazine (Trys Mudford, James Gilyead). The Utopia authors' write-up on fluid space.

## Typography

- [Summary of key rules](https://practicaltypography.com/summary-of-key-rules.html), [Point size](https://practicaltypography.com/point-size.html), [Line length](https://practicaltypography.com/line-length.html), [Line spacing](https://practicaltypography.com/line-spacing.html), [Letterspacing](https://practicaltypography.com/letterspacing.html), [All caps](https://practicaltypography.com/all-caps.html), [Bold or italic](https://practicaltypography.com/bold-or-italic.html), [Mixing fonts](https://practicaltypography.com/mixing-fonts.html) — Matthew Butterick. Widely cited typographer's numeric rules for size, leading, measure, caps and pairing.
- [Learn Design: Typography](https://web.dev/learn/design/typography) — Google (web.dev). Official responsive design course on measure, leading and clamp().
- [Best practices for fonts](https://web.dev/articles/font-best-practices) — Google (web.dev). Performance guidance on font-display, WOFF2 and subsetting.
- [CSS size-adjust for @font-face](https://web.dev/articles/css-size-adjust) — Google (web.dev). Fallback metric overrides that reduce layout shift.
- [Responsive and fluid typography with Baseline CSS](https://web.dev/articles/baseline-in-action-fluid-type) — Google (web.dev). Current guidance on zoom-safe fluid type.
- [Designing with fluid type scales](https://utopia.fyi/blog/designing-with-fluid-type-scales) and [Fluid type scale calculator](https://utopia.fyi/type/calculator/) — Utopia (James Gilyead, Trys Mudford). Originators of the two-endpoint fluid scale method.
- [Addressing accessibility concerns with fluid type](https://smashingmagazine.com/2023/11/addressing-accessibility-concerns-fluid-type) — Smashing Magazine (Maxwell Barvian). Quantitative source of the 2.5× max/min rule.
- [Responsive Type and Zoom](https://adrianroselli.com/2019/12/responsive-type-and-zoom.html) — Adrian Roselli. Accessibility practitioner's zoom tests of viewport-unit type.
- [Fluid type and the user's default font size](https://oddbird.net/2025/02/12/fluid-type) — OddBird (Miriam Suzanne, CSS WG member). Case for building on the reader's default size.
- [text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap), [font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), [font-size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/font-size-adjust), [font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display), [text-overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/text-overflow), [line-clamp](https://developer.mozilla.org/en-US/docs/Web/CSS/line-clamp), [font-synthesis](https://developer.mozilla.org/en-US/docs/Web/CSS/font-synthesis) — MDN. Canonical CSS references for each property.
- [CSS text-wrap: balance](https://developer.chrome.com/blog/css-text-wrap-balance) and [CSS text-wrap: pretty](https://developer.chrome.com/blog/css-text-wrap-pretty) — Chrome for Developers. Browser vendor notes on limits and intended use.
- [Lighthouse: legible font sizes](https://developer.chrome.com/docs/lighthouse/seo/font-size) — Chrome for Developers. Google's former audit threshold for small text.
- [TextTheme class](https://api.flutter.dev/flutter/material/TextTheme-class.html) — Google (Flutter). Official M3 token table with weights and tracking.
- [Understanding SC 1.4.8 Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) — W3C WAI. AAA limits on line width, justification and spacing.
- [Understanding SC 1.4.12 Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) — W3C WAI. Spacing overrides content must survive, and rules on truncation.
- [Readability: The Optimal Line Length](https://baymard.com/blog/line-length-readability) — Baymard Institute. Large-scale usability testing on long lines.
- [Use a readable font that's at least 16 pixels](https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels) — U.S. HHS (Health Literacy Online). Government plain-language guide with size and leading numbers.
- [More Meaningful Typography](https://alistapart.com/article/more-meaningful-typography/) — A List Apart (Tim Brown). The article that introduced modular scales to web design.
- [Inter: Dynamic Metrics](https://d.rsms.me/inter-website/v3/dynmetrics/) — Rasmus Andersson. The typeface designer's size-dependent tracking formula.
- [Line Length and Reading from Screen](https://journals.uc.edu/index.php/vl/article/view/5671) — Visible Language (Dyson & Kipping, 1998). Peer-reviewed study of screen line length.
- [font-size](https://tailwindcss.com/docs/font-size), [letter-spacing](https://tailwindcss.com/docs/letter-spacing), [text-wrap](https://tailwindcss.com/docs/text-wrap), [font-variant-numeric](https://tailwindcss.com/docs/font-variant-numeric), [line-clamp](https://tailwindcss.com/docs/line-clamp) — Tailwind Labs. Official v4 utility docs.
- [Font Optimization](https://nextjs.org/docs/app/getting-started/fonts) and [Font API reference](https://nextjs.org/docs/app/api-reference/components/font) — Vercel (Next.js). Framework docs and defaults for `next/font`.
- [Flexbox and Truncated Text](https://css-tricks.com/flexbox-truncated-text/) — CSS-Tricks. Explains the `min-width: auto` truncation pitfall.

## Color

- [Understanding SC 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) — W3C WAI. Level A rule against color-only meaning.
- [Technique G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183) — W3C WAI. Sufficient technique for color-only links.
- [APCA in a Nutshell](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html) and [APCA Introduction](https://github.com/Myndex/apca-introduction) — Myndex Research. Primary documentation of the contrast method proposed for WCAG 3.
- [Understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Composing a palette](https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette), [Aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing) — Radix UI (WorkOS). The most copied functional 12-step scale and alias model.
- [Human Interface Guidelines: Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) and [Color](https://developer.apple.com/design/human-interface-guidelines/color) — Apple. Platform guidance on dark appearance, semantic color and contrast.
- [Color theming (Color.md)](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md) — Google (Material Components). M3 tone mapping per role in light and dark.
- [Design a dark theme with Material](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html) — Google. Official dark theme walkthrough with base color and text emphasis.
- [Elevation](https://atlassian.design/foundations/elevation) — Atlassian Design System. Mature production elevation levels, including dark mode.
- [Dark mode](https://tailwindcss.com/docs/dark-mode), [Colors](https://tailwindcss.com/docs/colors), [box-shadow](https://tailwindcss.com/docs/box-shadow), [background-image](https://tailwindcss.com/docs/background-image) — Tailwind Labs. Official v4 docs.
- [Theming](https://ui.shadcn.com/docs/theming) — shadcn/ui. The target stack's token convention and radius scale.
- [Designing Beautiful Shadows in CSS](https://www.joshwcomeau.com/css/designing-shadows/) and [Make Beautiful Gradients in CSS](https://www.joshwcomeau.com/css/make-beautiful-gradients/) — Josh W. Comeau. Recognized CSS educator's testable methods.
- [Building Your Color Palette](https://www.refactoringui.com/previews/building-your-color-palette) — Refactoring UI. The palette method behind Tailwind's colors (free preview, read in full).
- [OKLCH in CSS](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl) — Evil Martians. Influential article by OKLCH tooling authors.
- [color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme) — MDN. Reference for theming native controls.
- [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/) — W3C Design Tokens Community Group. First stable token interchange format.

## Interaction

- [SC 2.5.8 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [SC 2.4.13 Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [SC 2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [SC 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [SC 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [SC 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [SC 1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) — W3C WAI. Normative WCAG 2.2 criteria with official explanations.
- [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/), [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/), [Developing a Keyboard Interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) — W3C ARIA Authoring Practices Guide. Reference keyboard and ARIA contracts (the tooltip pattern is marked work in progress by W3C).
- [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [Animation Duration](https://www.nngroup.com/articles/animation-duration/), [Skeleton Screens 101](https://www.nngroup.com/articles/skeleton-screens/), [Response Times](https://www.nngroup.com/articles/response-times-3-important-limits/), [Progress Indicators](https://www.nngroup.com/articles/progress-indicators/), [Empty States](https://www.nngroup.com/articles/empty-state-interface-design/), [Errors in Forms](https://www.nngroup.com/articles/errors-forms-design-guidelines/) — Nielsen Norman Group. Research-based usability guidance.
- [Human Interface Guidelines: Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) and [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) — Apple. Platform control sizes, spacing and motion principles.
- [Touch target size](https://support.google.com/accessibility/android/answer/7101858) — Google. Official 48dp target guidance.
- [Durations](https://api.flutter.dev/flutter/material/Durations-class.html), [Easing.standard](https://api.flutter.dev/flutter/material/Easing/standard-constant.html), [Easing.emphasizedDecelerate](https://api.flutter.dev/flutter/material/Easing/emphasizedDecelerate-constant.html) — Google (Flutter). Official M3 motion tokens.
- [Optimize CLS](https://web.dev/articles/optimize-cls), [Accessible tap targets](https://web.dev/articles/accessible-tap-targets), [Learn Accessibility: Focus](https://web.dev/learn/accessibility/focus) — Google (web.dev). Core Web Vitals and accessibility guidance.
- [length](https://developer.mozilla.org/en-US/docs/Web/CSS/length), [env()](https://developer.mozilla.org/en-US/docs/Web/CSS/env), [overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior), [scrollbar-gutter](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter) — MDN. Canonical CSS references.
- [Tooltips & Toggletips](https://inclusive-components.design/tooltips-toggletips/) — Heydon Pickering (Inclusive Components). Widely cited accessible component patterns.
- [Accessible Animations with prefers-reduced-motion](https://www.joshwcomeau.com/react/prefers-reduced-motion/) and [Interactive Guide to CSS Transitions](https://www.joshwcomeau.com/animation/css-transitions/) — Josh W. Comeau. React and CSS motion technique.
- [Great Animations](https://emilkowal.ski/ui/great-animations), [You Don't Need Animations](https://emilkowal.ski/ui/you-dont-need-animations), [7 Practical Animation Tips](https://emilkowal.ski/ui/7-practical-animation-tips) — Emil Kowalski. Author of Sonner and Vaul, used by shadcn/ui.
- [Designing accessible focus indicators](https://www.sarasoueidan.com/blog/focus-indicators/) — Sara Soueidan. Accessibility engineer's worked focus calculations.
- [File upload](https://design-system.service.gov.uk/components/file-upload/), [Error message](https://design-system.service.gov.uk/components/error-message/), [Validation](https://design-system.service.gov.uk/patterns/validation/) — GOV.UK Design System. Research-backed upload, error and validation patterns.
- [Hover, focus and other states](https://tailwindcss.com/docs/hover-focus-and-other-states) and [Upgrade guide](https://tailwindcss.com/docs/upgrade-guide) — Tailwind Labs. Official v4 variants and v4 behaviour changes.
- [useOptimistic](https://react.dev/reference/react/useOptimistic) — React team. Official optimistic UI API.
- [16px or Larger Text Prevents iOS Form Zoom](https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/) — CSS-Tricks (Chris Coyier). Long-standing reference for the iOS input zoom threshold.

## Data and story

- [Data Tables](https://www.nngroup.com/articles/data-tables/), [Dashboards: preattentive](https://www.nngroup.com/articles/dashboards-preattentive/), [Mobile Tables](https://www.nngroup.com/articles/mobile-tables/), [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [Carousel Usability](https://www.nngroup.com/articles/designing-effective-carousels/), [Infinite Scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/) — Nielsen Norman Group. Usability research on tables, dashboards, disclosure and carousels.
- [Why Most Dashboards Fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf) (UC Berkeley course mirror) and [Practical Rules for Using Color in Charts](https://www.perceptualedge.com/articles/visual_business_intelligence/rules_for_using_color.pdf) — Stephen Few (Perceptual Edge). Author of Information Dashboard Design.
- [The Eyes Have It](https://webspace.science.uu.nl/~telea001/uploads/VACourse/Shneiderman96.pdf) — Ben Shneiderman (IEEE VL 1996). Origin of the overview-zoom-details mantra.
- [Data table: Style](https://carbondesignsystem.com/components/data-table/style/), [Data table: Usage](https://carbondesignsystem.com/components/data-table/usage/), [Dashboards](https://carbondesignsystem.com/data-visualization/dashboards/), [Color palettes](https://carbondesignsystem.com/data-visualization/color-palettes/) — IBM Carbon Design System. Production specs for tables and data visualization.
- [Table](https://design-system.service.gov.uk/components/table/) — GOV.UK Design System. Researched table alignment, captions and header scope.
- [Design better data tables](https://mattstromawn.com/writing/tables/) — Matthew Ström-Awn. Widely cited practitioner guide to table typography.
- [Zebra Striping: Does it Really Help?](https://alistapart.com/article/zebrastripingdoesithelp/) — A List Apart (Jessica Enders). One of few empirical zebra-striping studies.
- [Sortable Table Example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/) — W3C ARIA Authoring Practices Guide. Reference accessible sortable headers.
- [Colorblind readers](https://www.datawrapper.de/blog/colorblindness-part2), [Choosing colors](https://www.datawrapper.de/academy/what-to-consider-when-choosing-colors-for-data-visualization), [Which color scale](https://www.datawrapper.de/blog/which-color-scale-to-use-in-data-vis), [Classed vs unclassed scales](https://www.datawrapper.de/blog/classed-vs-unclassed-color-scales), [Why bars start at zero](https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero) — Datawrapper (Lisa Charlotte Muth). Newsroom charting tool's color and axis guidance.
- [Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md) — Financial Times. Newsroom-standard chart choice by data relationship.
- [Chart junk and data ink: origins](https://data.europa.eu/apps/data-visualisation-guide/chart-junk-and-data-ink-origins), [Minimalistic vs rich design](https://data.europa.eu/apps/data-visualisation-guide/chart-junk-and-data-ink-minimalistic-vs-rich-design), [Martini glass story structure](https://data.europa.eu/apps/data-visualisation-guide/martini-glass-story-structure) — Publications Office of the EU. Official data-visualization guide.
- [Narrative Visualization: Telling Stories with Data](https://idl.uw.edu/papers/narrative) — Segel & Heer (IEEE InfoVis 2010). Foundational narrative visualization research.
- [What Makes a Visualization Memorable?](https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable) — Borkin et al. (IEEE InfoVis 2013). Large memorability study, counterpoint to strict minimalism.
- [Understanding SC 2.2.1 Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) — W3C WAI. Normative rule for time limits, including auto-advance.
- [Best practices for creating Web Stories](https://developers.google.com/search/docs/appearance/web-stories-creation-best-practices) — Google Search Central. Platform guidance for the tap-through story format.
- [Best practices for a successful Web Story](https://amp.dev/documentation/guides-and-tutorials/start/create_successful_stories/) — AMP Project (OpenJS Foundation). Format maintainers' rules on length, text and animation.
- [Building a Stories component](https://web.dev/articles/building/a-stories-component) — Google (web.dev, Adam Argyle). Reference web implementation of stories.
- [Unwrapped 2019](https://engineering.atspotify.com/2020/9/spotify-unwrapped-2019-how-we-built-an-in-app-experience-just-for-you), [Share-card engineering](https://engineering.atspotify.com/2022/3/jordan-loeser-web-engineer), [Animation landscape of 2023 Wrapped](https://engineering.atspotify.com/2024/1/exploring-the-animation-landscape-of-2023-wrapped) — Spotify Engineering. First-party accounts of building a story-style recap and its share cards (the 2023 animation article was consulted but no rule depends on it).
