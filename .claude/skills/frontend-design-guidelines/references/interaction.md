# Interaction states, motion, accessibility and touch

Focus and keyboard, targets and touch, loading, empty and error states, forms, common widgets, and motion. Review
findings cite the rule IDs (I1, I2, ...). Contrast of text and controls is C8-C11 in [color.md](color.md); reflow at
320px is L16 in [layout.md](layout.md); slideshow timing and controls are D24-D25 in
[data-and-story.md](data-and-story.md).

Priority: **must** = missing it is a defect; **should** = follow unless there is a stated reason; **consider** = apply
when it fits.

## Focus and keyboard

### I1 Never remove focus without a replacement · must

Style keyboard focus with `:focus-visible` as a solid outline at least 2px thick with an offset (3px or more if drawn inside the control, about 4px if dashed).

- Why: keyboard, switch and voice users get lost without it, and box-shadow rings vanish in forced-colors mode while outlines survive.
- Check: every `outline-none` / `focus:outline-none` has a `focus-visible` replacement; tab through each page and screenshot focused controls, including in forced-colors emulation.
- Tailwind: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`. If you keep shadcn's `focus-visible:ring-[3px]`, use `outline-hidden` (not `outline-none`) under it. Bare `ring` in v4 is 1px currentColor.
- Sources: [WCAG 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [Sara Soueidan](https://www.sarasoueidan.com/blog/focus-indicators/), [web.dev focus](https://web.dev/learn/accessibility/focus), [Vercel guidelines](https://vercel.com/design/guidelines), [APG keyboard](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/), [MDN forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors), [Tailwind upgrade guide](https://tailwindcss.com/docs/upgrade-guide)

### I2 Make focus and state cues reach 3:1 · must

Focus rings and checked, selected or current indicators reach 3:1 against neighbours; over photos or gradients use a two-tone ring (dark outline plus light halo).

- Why: WCAG 1.4.11 covers anything needed to see a control's state; hover styles need not reach 3:1 but must not lower contrast.
- Check: DevTools contrast picker on the ring and its surroundings; focus over the lightest and darkest parts of any background image.
- Tailwind: `focus-visible:outline-3 focus-visible:outline-black focus-visible:shadow-[0_0_0_6px_white]` (swap colors on dark UI).
- Sources: [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [WCAG 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [Sara Soueidan](https://www.sarasoueidan.com/blog/focus-indicators/)

### I3 Keep sticky UI from covering focus and anchors · must

Sticky headers, footers, banners and toasts never fully hide the focused element; the scroller gets scroll padding equal to the header and anchor targets get scroll margin.

- Why: WCAG 2.4.11 (AA) fails when focus is completely hidden by author content.
- Check: tab forward and backward through a long page with sticky bars; click in-page links and confirm the heading is not under the header.
- Tailwind: `scroll-pt-16` on `html` for an `h-16` header; `scroll-mt-20` on linked headings.
- Sources: [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [Vercel guidelines](https://vercel.com/design/guidelines), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout)

### I4 Make everything keyboard-operable with native elements · must

`<button>` for actions, `<a>`/`Link` for navigation, no clickable divs, no positive `tabindex`; DOM order matches visual order; composite widgets are one tab stop with arrow keys; a skip link comes first; icon-only buttons have an accessible name and decorative icons are hidden. Anything that looks interactive is interactive.

- Why: native elements bring focus, roles and keys for free, and real links keep Cmd/Ctrl-click.
- Check: grep `onClick` on `div`/`span`, `tabIndex` above 0, unnamed buttons in the accessibility tree; finish each main flow with the keyboard only.
- Tailwind: skip link `sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2`; `<Button size="icon" aria-label="Close"><X aria-hidden /></Button>`; `Button asChild` with `Link`.
- Sources: [APG keyboard](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/), [web.dev focus](https://web.dev/learn/accessibility/focus), [Vercel guidelines](https://vercel.com/design/guidelines)

## Targets and touch

### I5 Make targets at least 24px, and 44px for touch · must

Every pointer target is at least 24×24 CSS px or spaced so a 24px circle on it touches no other target. Icon buttons, close buttons, carousel and nav controls get a 44×44 hit area, enlarged with padding or a pseudo-element rather than a bigger icon.

- Why: WCAG 2.5.8 (AA) sets 24px; small targets cause mis-taps.
- Exceptions (WCAG 2.5.8): inline links in text, targets whose function is also available through a control that meets the size (for example a heatmap with a value table, D22), and sizes set by the user agent.
- Disagreement: recommended touch sizes are 44 (WCAG AAA, Vercel, Apple) or 48dp (Google, web.dev). Default: 44px with 8px between targets.
- Check: measure computed boxes at 390px; flag icon buttons under `size-6` and touch controls under 44px with no hit-area expansion.
- Tailwind: `size-11` or `min-h-11 min-w-11`; `pointer-coarse:min-h-12`; `relative before:absolute before:-inset-2.5`; wrap a checkbox and its text in one `<label className="flex items-center gap-2 py-2.5">`.
- Sources: [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [Vercel guidelines](https://vercel.com/design/guidelines), [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Google touch targets](https://support.google.com/accessibility/android/answer/7101858), [web.dev tap targets](https://web.dev/articles/accessible-tap-targets)

### I6 Give inputs 16px text on mobile and never block zoom · must

Text inputs, selects and textareas use at least 16px below the `md` breakpoint; the viewport has no `maximum-scale=1` or `user-scalable=no`.

- Why: iOS Safari zooms into smaller fields, and disabling zoom harms low-vision users (modern iOS ignores it anyway).
- Check: computed input font size at 390px; Next.js `viewport` export has no `maximumScale` or `userScalable`.
- Tailwind: keep shadcn Input's `text-base md:text-sm`, also on `Textarea` and `SelectTrigger`.
- Sources: [Vercel guidelines](https://vercel.com/design/guidelines), [CSS-Tricks](https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/), [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)

### I7 Treat hover as an enhancement and respond to presses at once · should

Hover, active and focus states look stronger than rest; nothing is reachable only by hover; presses show feedback within about 100ms.

- Why: touch has no hover (Tailwind v4 `hover:` only fires where hover exists), and 0.1s feels instant.
- Check: `opacity-0 group-hover:opacity-100` without focus or touch fallbacks; emulate touch and reach every action; buttons change immediately on press.
- Tailwind: add `group-focus-within:opacity-100 pointer-coarse:opacity-100`; buttons `active:scale-[0.97] transition-transform duration-100 ease-out touch-manipulation`.
- Sources: [Tailwind upgrade guide](https://tailwindcss.com/docs/upgrade-guide), [Inclusive Components](https://inclusive-components.design/tooltips-toggletips/), [Vercel guidelines](https://vercel.com/design/guidelines), [NN/g response times](https://www.nngroup.com/articles/response-times-3-important-limits/), [Emil Kowalski: tips](https://emilkowal.ski/ui/7-practical-animation-tips)

### I8 Give every gesture a tap and keyboard alternative · must

Swipe, drag and path gestures have buttons or keys that do the same (previous/next on carousels and slideshows, move buttons for reordering); custom gesture areas do not block page scrolling.

- Why: WCAG 2.5.7 (AA) requires a single-pointer alternative to dragging.
- Check: operate each carousel or slideshow by click only, then keyboard only; swipe vertically over a horizontal carousel and the page scrolls.
- Tailwind: `touch-pan-y` on horizontal swipe areas; visible `CarouselPrevious`/`CarouselNext` at 44px on touch.
- Sources: [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [Vercel guidelines](https://vercel.com/design/guidelines)

### I9 Use small-viewport units, safe-area insets and overscroll containment · must

Full-height mobile layouts use `dvh` or `svh`, not `vh`; fixed and edge-to-edge bars pad with `env(safe-area-inset-*)` under `viewport-fit=cover`; modals, drawers and inner scrollers contain overscroll while the page keeps pull-to-refresh.

- Why: `vh` means the large viewport, so browser toolbars hide content; insets are 0 without `viewport-fit=cover`; scroll otherwise chains to the page behind.
- Disagreement: `dvh` tracks the visible area but resizes while scrolling. Default: `dvh` for fixed shells and overlays, `svh` for long-flow sections and heroes.
- Check: grep `h-screen` and `100vh`; on a notched simulator bars clear the home indicator; scroll a drawer to its end and the page does not move.
- Tailwind: `min-h-dvh`, `h-svh`, `pb-[max(1rem,env(safe-area-inset-bottom))]`, `overscroll-contain`; Next.js `viewport: { viewportFit: "cover" }`.
- Sources: [MDN length units](https://developer.mozilla.org/en-US/docs/Web/CSS/length), [MDN env()](https://developer.mozilla.org/en-US/docs/Web/CSS/env), [MDN overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior), [Vercel guidelines](https://vercel.com/design/guidelines), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout)

## States and feedback

### I10 Pick loading feedback by expected wait · must

Under about 1s show nothing (show delay 150-300ms, minimum visible time 300-500ms once shown); 1-10s a spinner for one module or a skeleton for a page; over 10s, or for file processing, a determinate bar with percent or step text and a cancel. Async buttons keep their label, add a spinner and block repeat submits.

- Why: 0.1/1/10s are the perception limits, and people wait far longer with a visible percent-done.
- Check: throttle network and CPU; fast actions do not flash a loader; long ones show progress; a double-click submits once.
- Tailwind: `<Progress value={pct} aria-label="Processing file" />` with "Step 3 of 12" text; `<Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />`, `disabled={pending}`, `aria-busy={pending}`.
- Sources: [NN/g response times](https://www.nngroup.com/articles/response-times-3-important-limits/), [NN/g progress indicators](https://www.nngroup.com/articles/progress-indicators/), [NN/g skeletons](https://www.nngroup.com/articles/skeleton-screens/), [Vercel guidelines](https://vercel.com/design/guidelines)

### I11 Make skeletons match the final layout · must

Same blocks, sizes and positions as the loaded content, never just a frame; the swap causes no shift; shimmer stops under reduced motion.

- Why: matching skeletons convey structure and avoid layout shift, and shimmer can distract.
- Check: overlay loading and loaded screenshots; a Performance trace shows no layout shift from the swap.
- Tailwind: `<Skeleton className="h-24 w-full rounded-xl motion-reduce:animate-none" />` sized like the real card.
- Sources: [NN/g skeletons](https://www.nngroup.com/articles/skeleton-screens/), [Vercel guidelines](https://vercel.com/design/guidelines), [web.dev CLS](https://web.dev/articles/optimize-cls)

### I12 Reserve space for anything that arrives later · must

Images, video and iframes get width/height or an aspect ratio; async panels a min-height; nothing is inserted above what the user is reading; scrollbars do not shift layout. Keep CLS at 0.1 or below.

- Why: late content that pushes the page causes misclicks; shifts within 500ms of input are excused, late loads are not.
- Check: Lighthouse or Web Vitals CLS; `<img>` without dimensions; conditional content rendered above existing content.
- Tailwind: `aspect-video`/`aspect-square` wrappers, `<img width height className="h-auto w-full">`, `min-h-[...]` on async sections, `[scrollbar-gutter:stable]`, toasts `fixed`.
- Sources: [web.dev CLS](https://web.dev/articles/optimize-cls), [Vercel guidelines](https://vercel.com/design/guidelines), [MDN scrollbar-gutter](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter)

### I13 Design empty, error, sparse and overflow states · must

An empty state says why it is empty, what will appear and offers one direct action; an error says what went wrong in plain words and how to recover (retry or back); "no data" never shows while loading; no screen is a dead end.

- Why: blank or premature empty messages erode trust, and users need status and a way to recover.
- Check: render each data region with zero, one and hundreds of items, very long strings, a pending request and a thrown error.
- Tailwind: one shared empty-state component (icon `aria-hidden`, heading, one sentence, one `Button`); `break-words min-w-0` for long strings.
- Sources: [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/), [NN/g heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [Vercel guidelines](https://vercel.com/design/guidelines), [Refactoring UI](https://www.refactoringui.com/)

### I14 Announce status changes without moving focus · must

Success messages, result counts, progress text and toasts go in a polite `role="status"` region; `role="alert"` only for urgent errors; the region is mounted before its text changes.

- Why: WCAG 4.1.3 (AA) requires status messages to be exposed, and assertive announcements for routine news are a failure.
- Check: screen reader or accessibility tree shows the announcement; grep `role="alert"` on non-urgent messages.
- Tailwind: `<p role="status" className="sr-only">{message}</p>` kept mounted; Sonner toasts are already polite.
- Sources: [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [Vercel guidelines](https://vercel.com/design/guidelines), [Inclusive Components](https://inclusive-components.design/tooltips-toggletips/)

### I15 Disable controls only when the reason is obvious · should

Use `aria-disabled="true"` when the control must stay focusable and explainable (menu items, tabs, a blocked action with a stated reason); do not disable submit until the form is valid.

- Why: native `disabled` drops out of the tab order, and a faded button explains nothing.
- Check: submit buttons disabled on `!isValid`; disabled menu and toolbar items are still announced where it matters.
- Tailwind: `disabled:pointer-events-none disabled:opacity-50`; with `aria-disabled`, `aria-disabled:opacity-50 aria-disabled:cursor-not-allowed` and a blocked handler.
- Sources: [APG keyboard](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/), [Vercel guidelines](https://vercel.com/design/guidelines), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### I16 Make actions forgiving and state shareable · should

Reversible changes update at once and roll back with a message on failure; destructive actions need a confirmation or an undo window; tab, filter, page and open panel live in the URL.

- Why: user control and error prevention are core heuristics, and URL state survives refresh and Back.
- Check: force a failing request and the UI reverts with a message; each destructive action confirms or offers undo; refresh on a non-default tab keeps it.
- Tailwind: `useOptimistic` inside `startTransition`; shadcn `AlertDialog`; a Sonner toast with an Undo action.
- Sources: [Vercel guidelines](https://vercel.com/design/guidelines), [React useOptimistic](https://react.dev/reference/react/useOptimistic), [NN/g heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)

## Forms and upload

### I17 Label fields and report errors next to them · must

Every field has a visible label, the right `type`, `inputmode` and `autocomplete`, and allows typing and pasting. Errors appear beside the field with text and an icon, linked by `aria-describedby` and `aria-invalid`, in plain words that say how to fix them. Input is kept, and after a failed submit focus moves to the first invalid field or an error summary. No errors while the user is still typing.

- Why: specific, adjacent, announced errors are fixed fastest; vague or blaming wording slows people down.
- Disagreement: NN/g validates when a field loses focus; GOV.UK validates only on submit and found early checks hurt slower typists. Default: validate on submit, then re-check fields on blur as they are fixed.
- Check: submit an empty form; errors appear inline, are announced and receive focus; paste works in every field.
- Tailwind: shadcn `Form` (`FormLabel`, `FormControl`, `FormMessage`); `aria-invalid:border-destructive aria-invalid:ring-destructive/20` plus an `AlertCircle aria-hidden` icon.
- Sources: [Vercel guidelines](https://vercel.com/design/guidelines), [NN/g form errors](https://www.nngroup.com/articles/errors-forms-design-guidelines/), [GOV.UK error message](https://design-system.service.gov.uk/components/error-message/), [GOV.UK validation](https://design-system.service.gov.uk/patterns/validation/), [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

### I18 Make file drop zones work without dragging · must

A focusable button or native input opens the picker; a visible line states accepted types and size limit, and `accept` is set; dragging over shows a clear state; each failure (wrong type, too large, empty, unreadable) has its own message; processing shows progress (I10).

- Why: WCAG 2.5.7 needs a non-drag path and keyboard access is required separately.
- Check: reach the zone with Tab, open the picker with Enter or Space, then try a wrong type, an oversized file and an empty file.
- Tailwind: `<label>` around `<input type="file" accept=".csv,.json" className="sr-only">` (not `hidden`); `has-[input:focus-visible]:outline-2`; `data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5`.
- Sources: [GOV.UK file upload](https://design-system.service.gov.uk/components/file-upload/), [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [NN/g progress indicators](https://www.nngroup.com/articles/progress-indicators/)

## Widgets

### I19 Build dialogs to the APG contract · must

`role="dialog"` with `aria-modal` and a visible title as its name. On open, focus goes to the first control, to the title for long content, or to the least destructive button for confirmations; Tab cycles inside; Escape closes; focus returns to the trigger; a visible close button exists; the background is inert and does not scroll.

- Why: these are the expectations keyboard and screen reader users bring to any modal.
- Check: open each dialog with the keyboard, Tab past the end, press Escape, confirm focus lands on the trigger; scroll to the dialog's end and the page stays put.
- Tailwind: shadcn `Dialog`, `AlertDialog`, `Sheet`; always render `DialogTitle` (in `sr-only` if hidden) and `DialogDescription`; long bodies `max-h-[85dvh] overflow-y-auto overscroll-contain`.
- Sources: [APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Vercel guidelines](https://vercel.com/design/guidelines), [MDN overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior)

### I20 Build tabs and accordions to the APG patterns · must

Tabs: a labelled tablist that is one tab stop, arrow keys with wrap, Home/End, `aria-selected`/`aria-controls`, panels `aria-labelledby` (and `tabindex=0` if they hold nothing focusable); automatic activation only when panels render instantly; the tab in the URL. Accordions: a `<button>` with `aria-expanded`/`aria-controls` inside a heading of the right level, nothing else interactive in that heading, and no `role="region"` when more than about 6 panels can be open.

- Why: these keyboard models are what assistive tech users expect, and too many regions clutter landmark navigation.
- Check: only the active tab is a tab stop; reload with a tab in the URL; DOM shows `heading > button[aria-expanded]` at a level that fits the outline.
- Tailwind: shadcn `Tabs` with `aria-label` on `TabsList` and `activationMode="manual"` for heavy panels; shadcn `Accordion` (header renders as h3, adjust); `data-[state=open]:animate-accordion-down motion-reduce:animate-none`.
- Sources: [APG tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [APG accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/), [APG keyboard](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/), [Vercel guidelines](https://vercel.com/design/guidelines)

### I21 Use tooltips only for supplementary text · must

Never as an element's only name and never with interactive content. A tooltip opens on hover and keyboard focus, closes on Escape, stays while the pointer moves onto it and never hides on a timer. Delay the first one; open neighbours instantly. On touch, use visible labels or a tap-to-open toggletip.

- Why: WCAG 1.4.13 (AA) requires hover and focus content to be dismissible, hoverable and persistent, and touch has no hover.
- Check: focus an icon button: the tooltip appears and Escape closes it; the pointer can move onto it; no `title=` used as a tooltip.
- Tailwind: shadcn `Tooltip` with `delayDuration` on the provider; `Popover` for tap-to-reveal help; `aria-label` on the button itself.
- Sources: [APG tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/), [WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html), [Inclusive Components](https://inclusive-components.design/tooltips-toggletips/), [Emil Kowalski: you don't need animations](https://emilkowal.ski/ui/you-dont-need-animations)

## Motion

### I22 Give auto-moving content a pause control · must

Anything that starts moving or advancing by itself and lasts more than 5 seconds (slideshows, carousels, marquees, loops, live counters) has a visible, persistent pause or stop button. Pausing only while hovered or focused does not count.

- Why: WCAG 2.2.2 (Level A).
- Check: find timers that advance content (`setInterval`, rAF progress, autoplay); a labelled pause stays paused after focus or hover leaves.
- Tailwind: toggle `Button` with `aria-pressed` and `aria-label="Pause slideshow"`, plus an icon change.
- Sources: [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [Vercel guidelines](https://vercel.com/design/guidelines)

### I23 Honor reduced motion per component · must

Under `prefers-reduced-motion: reduce`, replace slides, scale, zoom, parallax, auto-scroll, count-ups and drifting backgrounds with fades or instant changes while keeping state feedback. Write motion inside the no-preference case, pass the flag to JS animation, and assume reduced until hydration.

- Why: large motion can trigger vestibular symptoms; opacity and color changes are not counted as motion.
- Disagreement: many CSS resets cut every duration to near zero globally; Josh Comeau warns that this breaks JS-driven animation and removes harmless fades. Default: handle it per component.
- Check: emulate reduced motion in DevTools and walk every flow; animation code reads the preference.
- Tailwind: `motion-safe:animate-in motion-safe:slide-in-from-bottom-2`, `motion-reduce:transition-none`, `motion-reduce:animate-none`; a `matchMedia` hook that starts as `true` on the server.
- Sources: [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [Josh Comeau: reduced motion](https://www.joshwcomeau.com/react/prefers-reduced-motion/), [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [Tailwind states](https://tailwindcss.com/docs/hover-focus-and-other-states)

### I24 Spend motion on one moment and on feedback · should

At most one orchestrated ambient moment per page (an entrance or a reveal); otherwise animate to show what changed after a user action. In a story or slideshow each slide counts as its own view, so each slide gets one entrance group (D25). No fade-up on every section, no hover lift on every card, no animation on keyboard-triggered or very frequent actions.

- Why: scattered motion delays content, reads as templated and makes repeated actions feel slow.
- Check: count `whileInView` or entrance animations (more than one group is a smell); grep `hover:-translate-y` or `hover:scale` repeated on every card; command menus and tab switches are instant.
- Sources: [Anthropic skill](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md), [NN/g homepage](https://www.nngroup.com/articles/homepage-design-principles/), [Emil Kowalski: you don't need animations](https://emilkowal.ski/ui/you-dont-need-animations), [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)

### I25 Keep durations short · should

About 100ms for presses and toggles, 150-250ms for menus, popovers and tooltips, 200-300ms for dialogs and sheets, up to about 400ms only for long travel on big screens; exits faster than entrances; nothing interactive over about 500ms.

- Why: 500ms already feels sluggish, and a 180ms menu feels faster than a 400ms one.
- Disagreement: Material tokens run to 600-1000ms for expressive transitions. Default: product UI under 300ms; story slides and heroes may run longer.
- Check: grep `duration-500` and up, or keyframes of 400ms or more, on interactive components.
- Tailwind: `duration-100` presses, `duration-150`/`duration-200` popovers, `duration-300` dialogs, `data-[state=closed]:duration-150`.
- Sources: [NN/g animation duration](https://www.nngroup.com/articles/animation-duration/), [Emil Kowalski: great animations](https://emilkowal.ski/ui/great-animations), [Material durations](https://api.flutter.dev/flutter/material/Durations-class.html), [Apple motion](https://developer.apple.com/design/human-interface-guidelines/motion)

### I26 Choose easing by direction · should

Decelerate (ease-out) for entering and responding elements, ease-in-out for on-screen moves and loops, linear only for spinners and progress; prefer strong custom curves and springs for gestures.

- Why: built-in CSS curves are weak, and slow starts feel laggy.
- Disagreement: NN/g and Josh Comeau use ease-in for exits; Emil Kowalski uses ease-out because ease-in starts slowly. Default: ease-out, or a very short exit.
- Check: `ease-linear` on UI transitions; `ease-in` on entrances.
- Tailwind: `@theme { --ease-standard: cubic-bezier(0.2,0,0,1); --ease-emphasized-out: cubic-bezier(0.05,0.7,0.1,1); }`; v4 `ease-out` is a mild `cubic-bezier(0,0,0.2,1)`.
- Sources: [NN/g animation duration](https://www.nngroup.com/articles/animation-duration/), [Josh Comeau: transitions](https://www.joshwcomeau.com/animation/css-transitions/), [Emil Kowalski: tips](https://emilkowal.ski/ui/7-practical-animation-tips), [Material standard easing](https://api.flutter.dev/flutter/material/Easing/standard-constant.html)

### I27 Animate only transform and opacity · must

Name the properties; never `transition: all`; no animating width, height, top, left, margin or box-shadow; `will-change` only while animating.

- Why: transform and opacity skip layout and paint, so they stay smooth and add no CLS.
- Check: grep `transition-all` and transitions on layout properties; a Performance trace shows no layout or paint during animation.
- Tailwind: `transition-transform`, `transition-opacity`, `transition-[opacity,scale]`; in v4 `scale-*`, `translate-*` and `rotate-*` are separate properties, so `transition-[transform]` misses them.
- Sources: [Vercel guidelines](https://vercel.com/design/guidelines), [Emil Kowalski: great animations](https://emilkowal.ski/ui/great-animations), [Josh Comeau: transitions](https://www.joshwcomeau.com/animation/css-transitions/), [Tailwind upgrade guide](https://tailwindcss.com/docs/upgrade-guide)

### I28 Keep motion spatial and interruptible · should

Popovers grow from their trigger; entrances start at scale 0.9-0.95, never 0; exits reverse entrances; state changes use transitions (which can reverse mid-way) rather than keyframes; input cancels any animation; hover effects move a child, not the hovered element.

- Why: origin-aware, reversible motion keeps the spatial link, and moving the hovered element makes its edge flicker.
- Check: menus grow from the trigger edge; reversing mid-animation is smooth; hovering a lifted card's edge does not flicker.
- Tailwind: `origin-(--radix-popover-content-transform-origin)`, `zoom-in-95 fade-in-0`, `group-hover:-translate-y-0.5` on an inner element.
- Sources: [Emil Kowalski: tips](https://emilkowal.ski/ui/7-practical-animation-tips), [Apple motion](https://developer.apple.com/design/human-interface-guidelines/motion), [Vercel guidelines](https://vercel.com/design/guidelines), [Josh Comeau: transitions](https://www.joshwcomeau.com/animation/css-transitions/)

## Anti-patterns

| Anti-pattern                                                                    | Why it hurts                                                   | Fix                                                                                    |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `outline-none` with no `focus-visible` replacement, or a ring-only focus        | Keyboard users lose their place; rings vanish in forced colors | Outline focus, or `outline-hidden` under the ring (I1)                                 |
| Actions shown only on hover                                                     | Unreachable on touch and invisible to keyboard focus           | Focus and coarse-pointer fallbacks, or always visible (I7)                             |
| `<div onClick>` as a button or link                                             | No focus, role or keys; links lose Cmd-click                   | `<button>` or `Link` (I4)                                                              |
| Icon buttons under 24px with no hit-area expansion                              | Fails 2.5.8 and causes mis-taps                                | `size-11` or a pseudo-element hit area (I5)                                            |
| `user-scalable=no` or `maximum-scale=1`                                         | Blocks zoom for low-vision users                               | Remove it; 16px inputs instead (I6)                                                    |
| Sticky header covering focus or anchor targets                                  | Fails 2.4.11                                                   | `scroll-pt-*` and `scroll-mt-*` (I3)                                                   |
| `h-screen` / `100vh` for full-height mobile layouts; bottom bars without insets | Toolbars and the home indicator hide content                   | `min-h-dvh` or `h-svh`; safe-area padding (I9)                                         |
| Spinner flashing for a 200ms action; spinner for a 30s file job                 | Flicker for fast work, uncertainty for slow work               | Show delay; determinate progress with steps and cancel (I10)                           |
| Frame-only skeletons or shimmer that ignores reduced motion                     | No structure, layout shift, distraction                        | Skeletons sized like the content, `motion-reduce:animate-none` (I11)                   |
| Images and async panels without reserved space                                  | CLS over 0.1 and misclicks                                     | Dimensions, `aspect-*`, `min-h-*` (I12)                                                |
| "No data" while loading; blank empty states                                     | Users cannot tell loading from empty from broken               | Skeleton while loading; reason and action when empty (I13)                             |
| `role="alert"` on routine success toasts                                        | Interrupts screen reader users                                 | `role="status"` (I14)                                                                  |
| Submit disabled until valid; errors on every keystroke; red border only         | Users cannot learn what is wrong                               | Validate on submit, focus the first error, text + icon + `aria-describedby` (I15, I17) |
| Drop zone with a `display:none` input                                           | No keyboard or switch path                                     | `sr-only` input in a `<label>` with visible focus (I18)                                |
| Tooltip as the only label or holding links                                      | Unreachable on touch and by keyboard                           | `aria-label`, visible labels, Popover for interactive help (I21)                       |
| Auto-advancing slides with no pause, or pause only on hover                     | Fails 2.2.2 (Level A)                                          | Persistent pause toggle (I22)                                                          |
| Global reduced-motion reset to 0.01ms                                           | Breaks JS animation and drops harmless fades                   | Per-component fallbacks (I23)                                                          |
| Fade-up on every section, hover lift on every card                              | Distracting and templated                                      | One orchestrated moment; feedback motion only (I24)                                    |
| `transition-all`, animating width/height/top/left; popovers from `scale(0)`     | Janky, CLS, no spatial link                                    | Named transform/opacity transitions from `zoom-in-95` at the trigger origin (I27, I28) |

## Numbers

| Item                                    | Value                                                                                                            | Source                                                                                                                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Target size (WCAG 2.5.8 AA / 2.5.5 AAA) | 24×24 CSS px or 24px spacing circle / 44×44                                                                      | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)                                                                                                      |
| Vercel hit targets                      | 24px everywhere, 44px on mobile                                                                                  | [Vercel](https://vercel.com/design/guidelines)                                                                                                                                   |
| Apple control sizes (default / minimum) | iOS 44/28pt, macOS 28/20, visionOS 60/28, tvOS 66/56, watchOS 44/28; spacing about 12pt bezeled, 24pt borderless | [Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility)                                                                                             |
| Google touch targets                    | 48×48dp (about 9mm), 8dp apart                                                                                   | [Google](https://support.google.com/accessibility/android/answer/7101858)                                                                                                        |
| Focus area (WCAG 2.4.13 AAA)            | at least a 2px perimeter; 3px if inset; about 4px if dashed; 3:1 change from unfocused                           | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)                                                                                                         |
| Two-tone ring example                   | 3px dark outline plus 6px light box-shadow                                                                       | [Soueidan](https://www.sarasoueidan.com/blog/focus-indicators/)                                                                                                                  |
| Mobile input text                       | 16px or more                                                                                                     | [Vercel](https://vercel.com/design/guidelines)                                                                                                                                   |
| Pause threshold (WCAG 2.2.2)            | 5 seconds                                                                                                        | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)                                                                                                          |
| Response limits                         | 0.1s instant, 1s flow kept, 10s attention limit                                                                  | [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)                                                                                                      |
| Loader by wait                          | < 1s none; 1-10s spinner or skeleton; > 10s progress bar; people wait about 3× longer with animated progress     | [NN/g](https://www.nngroup.com/articles/skeleton-screens/), [NN/g](https://www.nngroup.com/articles/progress-indicators/)                                                        |
| Loader timing                           | show after 150-300ms; keep 300-500ms once shown                                                                  | [Vercel](https://vercel.com/design/guidelines)                                                                                                                                   |
| Mutation latency budget                 | POST, PATCH, DELETE under 500ms                                                                                  | [Vercel](https://vercel.com/design/guidelines)                                                                                                                                   |
| CLS                                     | good ≤ 0.1; poor > 0.25; shifts within 500ms of input excluded                                                   | [web.dev](https://web.dev/articles/optimize-cls)                                                                                                                                 |
| Durations (NN/g)                        | about 100ms feedback; 200-300ms modals; up to 400ms large moves; 500ms sluggish                                  | [NN/g](https://www.nngroup.com/articles/animation-duration/)                                                                                                                     |
| UI motion cap (Kowalski)                | under 300ms; press scale 0.97; entrance scale ≥ 0.9                                                              | [Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)                                                                                                                  |
| Material durations                      | short 50-200ms, medium 250-400, long 450-600, extra-long 700-1000                                                | [Flutter](https://api.flutter.dev/flutter/material/Durations-class.html)                                                                                                         |
| Material easing                         | standard cubic-bezier(0.2, 0, 0, 1); emphasized decelerate cubic-bezier(0.05, 0.7, 0.1, 1)                       | [Flutter](https://api.flutter.dev/flutter/material/Easing/standard-constant.html), [Flutter](https://api.flutter.dev/flutter/material/Easing/emphasizedDecelerate-constant.html) |
| Hover timing example                    | about 125ms in, 450ms out; 300ms delay before a hover menu closes                                                | [Comeau](https://www.joshwcomeau.com/animation/css-transitions/)                                                                                                                 |
| Accordion regions                       | avoid `role="region"` past about 6 open panels                                                                   | [APG](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)                                                                                                                       |
| Tailwind v4 `ring`                      | 1px currentColor (v3 was 3px blue); use `ring-3` with a color                                                    | [Tailwind](https://tailwindcss.com/docs/upgrade-guide)                                                                                                                           |
