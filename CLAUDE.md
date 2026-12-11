# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TTWrapped is a Next.js 16 application that allows users to upload and analyze their TikTok data export (JSON, TXT or ZIP
files). The app provides a "Spotify Wrapped"-style story with pictures drawn from the user's own numbers, followed by a
comprehensive analytics dashboard. All parsing and analysis of the export happens client-side for privacy. The app
adds two server routes, both opt-in: `/api/schema-report` for format reports and `/api/habit-counts` for how far people go
with each habit (see Data Privacy). The site is in 40 languages (see Languages).

## Development Commands

The package manager is pnpm (`packageManager: pnpm@12.26.0` in `package.json`) on Node 24.x. Use `pnpm`, not npm: there
is no `package-lock.json`.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # production build; fails when a translation is missing
pnpm start        # serve the production build
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
pnpm habits:show  # print and evaluate what people shared about their habits
pnpm habits:update # copy the habit counts of production into the app
pnpm test         # unit tests
pnpm exec prettier --write .
```

### Definition of Done

A change is done only when all of these pass:

- `pnpm lint` reports 0 problems (warnings count; don't add disable comments to get there)
- `pnpm typecheck` passes
- `pnpm test` passes
- `pnpm exec prettier --check .` reports no changes

### Package Manager and Deployment

- `vercel.json` runs install and build through `npx pnpm@12.26.0` because Vercel otherwise picks pnpm by project
  creation date. When you change pnpm's version, change `packageManager` in `package.json` and both commands in
  `vercel.json` together.
- `pnpm-workspace.yaml` holds pnpm settings: `allowBuilds` (packages allowed to run install scripts: esbuild, sharp,
  unrs-resolver), `overrides` and `peerDependencyRules` (lets the ESLint plugins `eslint-config-next` uses accept ESLint
  10 until they list it). Add a package to `allowBuilds` only if it needs its install script.
- `engines.node` is `24.x`, matching the Node.js version set in the Vercel project.

### Code Formatting

Prettier (`prettier.config.mjs`):

- Print width 120, single attribute per line for JSX, LF line endings
- Tailwind class sorting (`prettier-plugin-tailwindcss`, reading `src/app/globals.css`)
- Import order (`@trivago/prettier-plugin-sort-imports`): packages, then `@/` imports, then relative imports

Line endings are LF everywhere: `.gitattributes` normalizes text files to LF (and marks images, fonts and archives
binary) and `.editorconfig` sets LF, UTF-8 and 2-space indentation.

### Checking the Schema Against Real Exports

Put TikTok data exports (`*.json` or `*.zip`) into `schema_samples/` in the project root. The folder is gitignored
because exports contain personal data; never commit it.

```bash
pnpm schema:check                  # validate every export like the app does
pnpm schema:check --json           # same, machine-readable (pnpm's banner goes to stderr)
pnpm schema:generate               # infer one merged Zod schema from all exports
```

- `schema:check` lists missing sections, subsections that don't match the schema (expected/received types, and whether
  the app still shows them), subsections found under another top-level key, empty subsections, unknown keys and contents
  the schema doesn't describe yet, with the field names and types inside them, never values. Exits 1 on missing
  sections, mismatches or unreadable files; the rest alone exits 0.
- `schema:generate` writes `schema_samples/generated/TikTok_Data_Schema.generated.ts` (quicktype). It is a reference to
  diff against `src/types/TikTok_Data_Schema.ts` by hand; check it for personal data before copying anything.

### Running Tests

```bash
pnpm test
```

- Runs Node's built-in test runner (`node:test`, `node:assert/strict`) through tsx, with no test framework dependency.
- Tests start with the English texts (`tests/start_in_english.ts`). `use_language` changes the language; change it back
  afterwards.
- Tests (`*.test.ts`) live in `tests/`, one folder per area. `tests/tsconfig.json` maps `@/*` to `src/*` and
  `server-only` to `tests/server_only_stub.ts`, so server modules can be imported outside Next.
- `tests/formats/` has a made-up export for every known TikTok format (see Data Validation), TXT ones in
  `txt_exports.ts`.
- Tests never call GitHub: the client is exercised against a fake GitHub API (`tests/schema_report/fake_github.ts`)
  through a stubbed `fetch`.

## Technology Stack

### Core

- **Framework**: Next.js 16.5.0 (App Router)
- **React**: 19.3.1 (with React Compiler enabled)
- **TypeScript**: 6.0, strict, plus `noUncheckedIndexedAccess`, `noUnusedLocals` and `noUnusedParameters`. Pinned to
  `~6.0` because typescript-eslint (through `eslint-config-next`) supports TypeScript below 6.1
- **Styling**: Tailwind CSS 4
- **Package manager**: pnpm 12.26.0, Node 24.x

### State & Data

- **State Management**: Zustand 5.1.0
- **Schema Validation**: Zod 4.6.7 (runtime validation)
- **ZIP Processing**: JSZip 3.10.2
- **Storage**: one private file in Vercel Blob (`@vercel/blob` 2.9, only on the server; see Comparing Habits)
- **Tables**: the app's own `Data_Table` (no table library; see Tables)

### UI Components

- **Component Library**: shadcn/ui (Radix UI primitives)
- **Icons**: Lucide React 1.x; brand marks (GitHub, Instagram, YouTube) are in `custom/Brand_Icons.tsx`, since Lucide 1
  has none
- **Story pictures**: drawn on canvas by the app itself, on screen and for sharing (see Story)
- **Carousel**: Embla Carousel 8.6

## Architecture

### Application Flow

1. **Upload**: User uploads TikTok data export (the ZIP, or JSON or TXT files from it; also several exports or a
   folder), or opens the demo, also through a link to `/#demo`
2. **Validation**: File parsed, what the app shows is read, and the rest is checked for format changes
3. **Story** (`slideshow`): plays by itself up to its last slide, which waits
4. **Finish view** (`complete`): cards and pictures to share, a link to compare with a friend, watch again, how the
   numbers are made, the dashboard
5. **Dashboard**: Full analytics in sections

Every view has its own entry in the browser's history (`useBack_Button`), so Back goes one view back. Add an entry only
when somebody opens a view, never in answer to Back: Chrome skips entries a page adds on its own. The logo goes home and
keeps the file, where `Resume_Bar` leads back to the results.

`src/lib/file_request.ts` remembers in `localStorage` for two weeks that somebody went to TikTok's download page or tapped
"I've requested it", so `Request_Bar` can ask on a later visit whether the file is ready. Apart from that, the app only
stores the language somebody picked (see Languages).

TikTok sends phones that aren't logged in from its download page to its video feed. So lead people on phones through the
TikTok app (`TikTok_Path`), and never only to that address.

Below `sm`, the home page starts with the story pictures and the way to the file. With a bar for somebody who was here
before or came through a friend, the pictures stay further down: give every such bar `data-bar`.

### Languages

**Location**: `src/messages/<language>/*.json` (texts), `src/i18n/` (code and `notes/` for translators)

English is at `/`, the other languages of `src/i18n/languages.ts` at `/de`, `/de/terms` and so on. `src/app/(english)/` and
`src/app/[language]/` only pass the language on to the same components in `src/components/pages/`. Links inside the site go
through `localize_path`.

Whoever comes to `/` from elsewhere is sent to the page in their language (`src/proxy.ts`): the one they picked in the list of
languages before (`chosen_language.ts`, a cookie), else the first of their browser's that the site has or one close to it
(`find_language`), else English. Never guess from the IP address. Links on the site to the English page, crawlers and link
previews get English, and nobody is sent away from any other address: there, `Language_Bar` offers the visitor's language.
The cookie is only set by a tap in that list, where `languages_note` says so, because EU rules want that for one that stays.

No text that visitors see is in the code, except on `global-error.tsx` and `global-not-found.tsx`, the lines of a format report
and everything only developers see. How to get one depends on where the code runs:

- `t` and `t_rich` from `src/i18n/texts.ts`: whatever only runs in the browser (store, story, pictures, dashboard). The texts
  of the results are loaded with the first view that needs them, so don't call `t` outside a function in a module the first
  page loads. The slides are chosen before that: what decides whether a slide exists must not use `t`
- `useTexts()`: client components the server renders too. They only have `page.json`, which is sent with every page, so keep it
  small
- `await get_texts(language)`: server components and metadata, with `page.json` and `long.json`

To add or change a text:

1. Put it into `src/messages/en/<file>.json` (`src/i18n/messages.ts` says what each file is for), and a note into
   `src/i18n/notes/<file>.json` when the text alone doesn't say where it stands, what its values look like or how long it can be
2. Put it into the other 39 languages, at the same place in the file. A change of meaning in English needs one in all of them
3. Run the tests: they compare keys, values and plural forms, and find texts nothing uses. `pnpm build` runs the comparison
   (`tests/i18n/translations.test.ts`) first, so nothing is deployed while a language lacks a text

A message is a whole sentence or label. Never join sentences from pieces or add an "s": other languages have another order and
other plurals. `src/i18n/format_message.ts` knows `{name}`, `{count, plural, one {# video} other {# videos}}`,
`{kind, select, a {...} other {...}}` and `<link>text</link>`. Numbers are formatted by the message; dates, times, lists and
percentages by `src/lib/format.ts`. Don't use `Intl` for them elsewhere: Chrome doesn't know Hausa (`hausa_dates.ts`), and some
of its French, Italian, Marathi, Telugu and Thai dates are wrong (`fix_date`).

The results follow the visitor's country where it matters (`find_locale`): "1 May" in Britain, "24.556" in Spain. What the server
renders can't, or React would find other texts in the browser.

Arabic, Hebrew and Urdu run from right to left. Use `ms-`, `pe-`, `start-` and `text-start` instead of left and right, `rtl:` for icons
that point somewhere, `follow_reading_direction` for pictures that are read from one side to the other, and
`follow_page_direction` for two values in a row ("47% / 53%").

To add a language, add it to `LANGUAGES`, give it a font in `src/lib/fonts.ts` if TikTok Sans lacks its letters, write its ten
files and save its pictures for the home page (see Assets). Look at its dates first, also in the day search.

The fonts for Chinese, Japanese and Korean (`src/fonts/`) only have the letters of our own messages. Run `scripts/subset_fonts.py` when
those change.

### State Management (Zustand)

The store (`src/stores/useData_store.ts`, types in `src/stores/types.ts`) holds:

- One field per data section plus `<section>_is_valid` (e.g. `your_activity`, `your_activity_is_valid`)
- `story_stats` (every number of the story), `slide_ids`, and what the person chose in it: `guesses`,
  `picked_character`, `card_facts`, `shows_name`, `uncovered_slides`, `keeps_covered`
- `schema_issues`, `schema_report_status` / `schema_report_result`
- `watch_gaps`: days between joined exports that none of them covers
- `export_format` (`"json" | "txt" | "mixed"`), `error` (a `Load_Error`: title, advice, details)
- `friend`: the numbers from a friend's link
- `view_state` (`"upload" | "slideshow" | "complete" | "dashboard"`), `is_loading`, `is_demo_mode`

**Key Actions:**

- `handle_file_load(files)`: parses, joins and validates the chosen files, builds state, goes to the slideshow. When that
  fails, results that were open stay open
- `load_demo_data()`: loads the generated demo export
- `reset()`: keeps `friend`
- `go_to_slideshow()`, `finish_story()`, `close_story()`, `go_to_dashboard()`, `go_to_results()`, `go_home()`,
  `show_view(view)`: view navigation
- `send_schema_report(report)`

### Data Validation

TikTok's exports carry no version, and TikTok changes parts of them independently, so there is no list of whole formats
to match. `validate_sections` looks up every subsection on its own, by each name and in each place TikTok has used, and
uses two schemas:

- `App_Data_Schema` has only the fields the app shows and decides what loads. `read_value` skips what it can't read: a
  list entry without a field it needs is left out, and a list is unreadable only when most of its entries are. Fields
  are plain (needed), `.catch(...)` (what to show instead) or `.optional()` (left out).
- `TikTok_Data_Schema` describes whole exports and only finds differences to report. Each issue's `loss` says what the
  app lost by it: `all` (nothing of the subsection is shown), `some` (entries or fields are missing) or `none`.

When the app starts showing a field, add it to `App_Data_Schema` (a test checks it against `TikTok_Data_Schema`). The
store holds the 9 sections the app shows: ads_and_data, app_settings, comment, direct_message, post, profile,
tiktok_shop, tiktok_live and your_activity.

When TikTok changes its format:

1. Renamed: add the new name to `other_names` in `src/stores/constants.ts`. Names that differ only in case, spaces or
   punctuation are recognised already (`tidy_value`).
2. Moved: add the place to `newer_layout_locations` in the same file. Until then, a moved subsection is still read when
   it has everything the app needs, and reported.
3. New or different: change `TikTok_Data_Schema`.
4. Add a made-up export in the new format to `tests/formats/`, named after the month, and list it in
   `formats.test.ts`. Keep the older ones: they are the list of formats the app must read. Never put real data in them.

TXT exports: `parse_file` goes by a file's content before its extension and throws a `File_Error` (`load_error.ts`) that
says what is wrong and what to choose instead. `parse_txt_export` turns TXT files into the shape of the JSON export, so
everything after it is the same. It is driven by the schema: a file is recognised by its name and a label by its text,
both through `other_names`, and the folders are ignored. TikTok translates TXT exports, and only the English and Dutch
names are known; to support another language, add its names to `other_names`. Until then, `recognize_txt` finds the watch
history (by its pauses of seconds) and the chats by what is in them, in any language. The rest isn't guessed, and
`has_unknown_files` in the store makes the notice say so. Subsection names must stay unique across sections. Format reports are only offered and sent when every file was JSON (`export_format` in the store).

Several files: `parse_files` reads each one, `join_exports.ts` puts them together. Loose files from one export are parts
of a whole; several exports of one account are joined list by list, an entry that is in both counts once, and the newest
export decides about everything that isn't a list. A subsection the newest one lacks comes from the older one, with its
issues. Exports of two accounts are refused. When two watch histories don't meet, `watch_gaps` has the days between,
unless that is no longer than the person's own longest pause. The story never crosses a gap: `calculate_best_part` takes
the newest part that is long enough for one.

Exports with the section names TikTok used until early 2025 (`is_older_export`) are read too. For them and for TXT
exports, only what the app lost is recorded, since how they differ from today's format is no news.

TikTok writes `{}` for a subsection it has nothing to export for. Validation reads such a subsection as empty and
records it as `empty_subsection`: it skips the slides that read it, but it is not drift, so it never shows the drift
notice or goes into a format report. When a subsection has more than one place (its own section and
`newer_layout_locations`), a place with content wins over one where it is `{}`.

TikTok also writes `null` for any list or map with nothing in it. Validation reads `null` as empty wherever the schema
has a `z.array` or `z.record` (`tidy_value`), so don't make lists nullable one by one. Otherwise model what
exports contain instead of loosening the schema until a report goes away: `.optional()` only for what some exports leave
out, and placeholders (`z.unknown()`, `Unseen_Collection_Schema`) only for what has been empty in every export. Once a
placeholder has contents, validation reports them as `undescribed` with their structure; replace it with that.

TikTok's newer export layout (first seen in December 2026) moves subsections under other top-level keys: "Profile And
Settings", "Likes and Favorites", "TikTok Live", "Income+ Wallet", and the Ads and data subsections under "Your
Activity". `newer_layout_locations` in `src/stores/constants.ts` maps where each moved subsection lives; validation
reads it from its own section first, then from those keys, so both layouts load into the same store fields. Schema
issues (and so `schema:check` output and format reports) always use the schema's section names; unknown keys directly
under a top-level key only the newer layout has are reported under the section in `newer_layout_owners`.

### Story

**Location**: `src/components/slideshow/` (views and pictures), `src/stores/story/` (numbers and words, without React)

The pieces, in the order data goes through them:

1. `calculate_story_stats.ts`: every number, in one pass per list. `null` means the export doesn't have it, which is not
   0
2. `generate_slides.ts`: which slides there is enough data for. `slide_sources.ts` says which subsections each slide
   reads; it must not import components because the report server uses it too. Without a slide between the cover and the
   animal, `Slideshow_Validation_Error` is shown instead
3. `slide_copy.ts`: everything a slide says, as data, from the messages in `story.json`. The slide, its picture, its time on
   screen, screen readers and the tests use the same strings
4. `slide_registry.ts`: colors, layout and the `draw_*` function of each slide (`pictures/`)

To add a slide, add it to `slide_sources.ts`; TypeScript then asks for the other three.

**Slides**: cover, feed, video age, time (with a guess first), hours, days, busiest day, likes (with a guess first), comeback,
comments, searches, chats, you and others (`usage_study.ts`), animal (`character` in the code), TikTok personality (`title` and
`scroll_title` in the code).

**Numbers**

- The period ends at the newest video in the export, not today, and covers at most 365 days. TikTok often exports only
  about 180 days, so never write "year" or "2026" for it
- A day runs from 5 AM to 5 AM in the visitor's time zone (`get_story_day`). The dashboard uses the same days
- The export says when a video came up, not how long it was watched. `estimate_video_time` uses the gap to the next
  video: at most 3 minutes, and 21 seconds before a break of 10 minutes or more. Texts call the result an estimate
- A rate compares both lists over the same days: likes go back much further than the watch history

**Words**

- Videos "came up"; they were never "watched", and they aren't "your videos", which are the ones somebody posted
- Each slide speaks to the visitor ("you") on screen and for them ("me") on pictures. Usernames, search terms and the
  person's own words are only in "you" strings
- Search terms, the top chat and what somebody wrote are only in the page after a tap (`get_private_texts`). Those slides
  stay longer (`CHOICE_TIME`), then go on covered. "Keep covered" answers for the rest of the story
- The tap must not move the slide's text or buttons. Comments and the top chat are said by `Speech_Bubbles` over the picture,
  which makes `room` for them; search terms replace their bars, and the first and latest search the note, whose place is kept.
  Only where bubbles don't fit (large text on a small phone) do the words go below the sentences
- No text may make a light or a heavy user feel bad

**Animals** (`characters.ts`): 18, each from one number in the export. The story reveals the one that stands out most and
offers up to two others. It comes before the personality, whose first bar would give it away. The first is never about the
time of day or the days opened, so nobody's nights end up on a card unless they choose that.

**TikTok personality** (`scroll_title.ts`): the same scores as bars from 1 to 5, and a title for the two strongest habits, like
"Secret Admirer" for lots of hearts and few comments. Every two habits that can go together have one, 73 in all, so a new
habit needs a title with each of the others (a test checks this). Other languages can have other titles, but no title twice.
When and how much somebody watches never counts.
The limits are fixed until there are counts to compare with (see Comparing Habits).

**Pictures** (`pictures/draw_*.ts`): plain canvas functions. `t` goes from 0 to 1 once; after that nothing is drawn until
something changes. The same function draws the slide, the tile in the finish view and the 1080×1920 picture to share
(`render_image.ts`), so use `unit`, `box` and `variant` instead of fixed sizes. A canvas doesn't wait for fonts: call
`load_story_fonts()` first.

**Controller** (`Story_Slideshow.tsx`)

- Each slide lasts by its words (`count_words`). It stops while paused, while the tab is hidden, while a dialog is open
  at a question and on the last slide
- Pointer: left third (previous), center (pause), right third (next), press and hold (stops until released). Keyboard:
  Left/Right arrows, Space, Escape. In Arabic, Hebrew and Urdu, the left third and the left arrow are next, the right ones previous
- Swiping or scrolling up leads to the next slide, down to the previous one (`useSlide_Motion.ts`, rules in `swipe.ts`). While
  slides move, two `Story_Panel`s are there, and only the current one can be used. The page must never take over a finger that
  moves up or down: pulling it down would reload it, and the file would be gone
- After a tap, a key, the wheel or when the calendar's time is up, the slide about the busiest day opens from its red bar, which
  `draw_days` marks with `mark_spot`. Without a finished picture, with several busiest days or a finger, it moves like the others
- "Next" at a question shows the answer. Going back shows the slide finished
- The story is a modal `role="dialog"`: it takes focus on open, keeps Tab inside, and reads each slide's `read_aloud`
  through an `aria-live` region. Dialogs without a trigger need `useReturn_Focus`
- On screens at least 768 px wide and 640 px tall (the `story-frame` variant) the story is a centered 9:16 frame. A phone
  on its side has the text on the left and the picture on the right (`is_sideways`)
- Sizes inside the frame use `--rem`, which follows the browser's text size up to 21 px. When the text needs the room, the
  picture's note gives way first, then the picture, then the text scrolls (`has_to_scroll`). Try new texts at 360×640 and
  with a large text size

**Comparing with a friend** (`friend_numbers.ts`, `Friend_Section.tsx`): a link holds a few rounded numbers after the "#",
which browsers never send to a server. `TTWrapped.tsx` reads them and leaves them in the address until the visitor's own
results are shown, so a reload keeps them; the calendar reminder and "Copy the address" in apps hand them on too.
`Site_Analytics` cuts off everything after a "#". Never put usernames, words, dates or times of day into the link, and
list on the page everything it holds.

**Reduced motion**: pictures are drawn finished (`is_still`). Respect `prefers-reduced-motion` in every animation you add;
in CSS, use Tailwind's `motion-safe:` / `motion-reduce:` variants.

**Without a connection** (`src/lib/preload_app.ts`): everything loaded on demand is fetched once the page is idle. Add new
`import()` calls there (a test checks it) and new story images to `src/lib/story_images.ts`.

### Dashboard

**Location**: `src/components/analytics/`, calculations in `src/lib/dashboard/` (pure functions, tests in
`tests/dashboard/`)

- Order: find box (searches, comments, messages, chat partners), headline tiles, `When_You_Watched` (month, hour,
  weekday), then the sections
- `Dashboard_View` holds what is open, so one part can lead to another: `show_watched_videos(day)` and
  `show_chat(name, index)` open the section, then scroll to and focus the element that has `useJump_Target`
- `get_watch_views` and `get_watch_patterns` cache by list, so use them instead of walking the watch history again. It
  can have 270,000 entries
- What the story also says must be the same here, so reuse its rules: `get_story_day` (a day of watching runs from 5 AM
  to 5 AM, also in months, weekdays, streaks and the search for a day), `estimate_video_time` and `BREAK` from
  `src/stores/story/calculate_story_stats.ts`, `format_age`, and `get_upload_time` from `src/lib/export_date.ts`.
  `tests/dashboard/story_agreement.test.ts` compares both. The story covers the last 365 days at most and rounds more;
  the dashboard covers the whole history
- Hours are those of the clock, and lists that aren't about watching use calendar days (`to_day`)
- Time watched is an estimate, so label it as one and format it with `format_estimate`
- `tests/dashboard/evening_watcher.ts` builds a made-up person whose true answers are known

### Charts

`Column_Chart` (`src/components/analytics/shared/Column_Chart.tsx`) draws one series in plain HTML; don't add a chart
library. Every chart needs its `table`, and every column a `name` and `detail` in words: they are the text alternative
and the line above the chart.

### Tables

Dashboard tables use `Data_Table` (`src/components/analytics/shared/Data_Table.tsx`); don't add a table library.
TanStack Table's `useReactTable` made the React Compiler skip every component that used it.

- Columns are `Data_Table_Column<Row>`: `id`, `header`, `cell(row)`, and optional `sort_value(row)` (makes the column
  sortable), `search_value(row)` (text the search box matches), `search_link(row)` (a link, matched by a pasted
  link or a long part of its number) and `search_day(row)` (the number of a day it matches, typed as "sep 12" or
  "2026-09")
- Use `date_column` for date columns and `video_column` for links to videos
- `Activity_Table` wraps `Data_Table` with a title and a search box (`search_hint`)
- Every table needs a `caption` (visually hidden) for screen readers; `row_details` adds expandable rows
- Every list can be saved: pass `csv` with a file name and `Csv_Column`s. Files are made in the browser by
  `src/lib/dashboard/csv.ts`, which keeps spreadsheets from running text as formulas; don't build CSV text elsewhere

### SEO and Metadata

- Each page exports `generateMetadata` with `page_metadata(language, page)` (`src/lib/page_metadata.ts`), which sets the
  canonical URL, the addresses in other languages, Open Graph and Twitter tags
- Add new public pages to `PATHS` there, with `<page>_title` and `<page>_description` in `page.json`. The sitemap follows;
  `robots.ts` keeps `/api/` out of crawlers

### Pages Translated by the Browser

Browsers that translate a page replace its text nodes, which makes React throw when it removes or adds nodes next to them.
`src/instrumentation-client.ts` calls `survive_translation` (`src/lib/survive_translation.ts`) before React starts.

### Working Without a Connection

`preload_app` (`src/lib/preload_app.ts`) loads everything that is loaded on demand in the background once the page is
idle, unless the browser asks to save data, so upload, story, image export and dashboard work when the connection drops.

- Add a new `import()` to its `PARTS` (a test checks this), and new story images to `src/lib/story_images.ts` and to the
  Cache-Control headers in `next.config.ts`. Left out on purpose: the demo, which is large, and `Friend_Bar`, which is only
  needed at once or never
- Code that can't be loaded throws a `ChunkLoadError`. Check for it with `is_connection_error` and blame the connection,
  not the file
- `TTWrapped.tsx` loads its views with `useView` instead of `next/dynamic`, which never tries again after a failure

### Error Pages

- `src/components/pages/Error_Page.tsx` (in an `error.tsx` for English and one for the other languages): errors inside a page.
  "Try again" re-renders; "Start over" also resets the store
- `src/app/global-error.tsx`: errors in a root layout; must render its own `<html>` and `<body>`
- `src/app/global-not-found.tsx`: 404, also with its own document, because there are two root layouts

### Schema Drift Reports (`/api/schema-report`)

Opt-in "Report to developer" flow that tells the maintainer when TikTok changes its export format. Nothing is sent
without the user's click and confirmation, and nothing is sent in demo mode.

- **Notice**: `Schema_Drift_Notice` lists the parts the app couldn't show, or only in part, and renders
  `Schema_Report_Button`. When an export has something new or different that cost the visitor nothing, only the Complete
  view asks for a report.
- **Client**: `build_report_details()` (`src/lib/schema_report/build_report.ts`) turns `schema_issues` into a value-free
  report: known schema paths (`[]` for arrays, `*` for records), JSON type names, `loss`, and whether every list item is
  affected or only some. Unknown keys, unknown top-level sections and undescribed contents are sent with the field names
  and types inside them. Their names go through `mask_field_name` (`src/stores/field_names.ts`): only words of schema
  keys and `EXPORT_TERMS` stay, any other word becomes `?`, and an object that looks keyed by data (usernames, ids) gets
  `*` instead of names. This keeps personal data out of public issues and stops forged reports from posting free text;
  to see more of a name, add its words to `EXPORT_TERMS`. When a report is too long, new content is dropped first, then
  lines with loss `none`. A subsection missing from its place but found under another top-level key (`validate_sections`
  scans for it) is one "missing, but found under ..." line: the key is named only when it is in `FOUND_IN_VALUES` (a
  top-level key either layout uses), otherwise "unrecognised_section" or "top_level", plus whether it still fits its
  schema. A section or subsection that isn't in the export at all is never sent: TikTok lets people ask for only some of
  their data, so it says nothing about the format, and what TikTok renamed or moved turns up as new content or as found
  elsewhere. `check_report_item` reads such a line as stale, on the server too. `schema:check` still lists them, since
  a fresh export of your own has all data. `Schema_Report_Dialog` previews the exact payload; `send_report.ts` POSTs it only on "Send report". One send
  per upload, and the only retry is a single user-initiated one after a network error.
- **Route** (`src/app/api/schema-report/route.ts`): checks Content-Type, Origin/Sec-Fetch-Site, a 16 KiB ASCII-only
  body and the strict wire schema (`report_wire_schema.ts`), then re-validates every item against `TikTok_Data_Schema`
  (`schema_walker.ts`). It never reads IP or user-agent headers and logs one line of codes and counts per request.
- **GitHub** (`src/lib/schema_report/server/`): an issue, labelled `schema-drift`, covers one or more sections (the
  export layout counts as one), listed in its body marker. A report's lines for sections an open issue covers update
  that issue; all its other lines go into one new issue, so a report is never split across creates. The bot never
  reopens a closed issue. Lines a closed issue lists are left out while it settles them: closed as "not planned" (muted
  for good), or closed as "completed" after the running build was made (fix not deployed yet). Any other line, including
  one a completed issue lists once a later build still reports it, goes into an open or new issue. Writes stay within a
  fixed per-request budget; lines left over are counted as `unfiled` in the response, and the app says so. The body
  lists what the app lost, what differs without costing it anything and what is new apart from each other; later reports
  complete the contents of a new field's row, and a row keeps the greatest loss reported. Below the lines, the body says
  which slides they skip (from `slide_sources.ts`), what is shown in part and how to fix them: `pnpm schema:check` on a
  fresh export, the schema file at the last build, `other_names` for a renamed field and `newer_layout_locations` when a
  subsection was found elsewhere. An open issue by the repo owner labelled `schema-drift` and `schema-drift-paused` is a
  kill switch. Every tracked issue, closed ones included, must fit one page of 100, or reporting fails closed.
- **Modes** (`server/report_config.ts`):
  - `live`: `VERCEL_ENV=production`, `SCHEMA_REPORT_LIVE=1`, complete GitHub config and a commit SHA.
  - `dry_run`: any non-production environment, including `next dev` and a local `next start` (`VERCEL_ENV` unset). No
    network; the response shows the issue text that would be filed.
  - `off` (503): production without complete config.
  - Sandbox: a non-production deployment runs `live` only with `SCHEMA_REPORT_LIVE=1` and `SCHEMA_REPORT_GH_REPO`
    pointing at a repo other than `EKO-GITHUB/ttwrapped`.

Environment variables (values belong in Vercel or an untracked `.env.local`, never in git):

- `NEXT_PUBLIC_SCHEMA_REPORT_ENABLED`: `1` shows the "Report to developer" button (inlined at build time; always
  shown under `next dev`)
- `SCHEMA_REPORT_LIVE`: `1` allows live mode (filing real issues) once the GitHub config is complete
- `SCHEMA_REPORT_GH_APP_CLIENT_ID`: GitHub App client ID, used as the JWT issuer
- `SCHEMA_REPORT_GH_APP_PRIVATE_KEY`: GitHub App private key, PEM or base64 of the PEM (secret)
- `SCHEMA_REPORT_GH_INSTALLATION_ID`: GitHub App installation used to mint installation tokens
- `SCHEMA_REPORT_GH_REPO_ID`: numeric ID of the repo the installation token is scoped to
- `SCHEMA_REPORT_GH_TOKEN`: fallback fine-grained PAT, used only when the App variables are incomplete (secret)
- `SCHEMA_REPORT_GH_REPO`: `owner/name` of the repo issues are filed in
- `SCHEMA_REPORT_GH_BOT_LOGIN`: login that authors tracked issues (`<app-slug>[bot]`, or the PAT owner)
- `SCHEMA_REPORT_ALLOWED_ORIGINS`: comma-separated allowed `Origin` values (default `https://ttwrapped.com`;
  non-production also allows the Vercel deployment URLs and `http://localhost:3000`)
- `SCHEMA_REPORT_BUILD_TIME`: set by `next.config.ts` at build time to decide whether a closed issue's fix is deployed;
  don't set it
- `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA`, `VERCEL_URL`, `VERCEL_BRANCH_URL`: Vercel system variables (mode, build ID
  shown in issues, preview origins)

### Comparing Habits (`/api/habit-counts`)

Opt-in "Do others go further?" in the finish view. It collects what is needed to say how far somebody goes compared with
others, without collecting anybody's numbers.

- **Scales** (`src/lib/habit_counts/scales.ts`, in words in `describe_step.ts`): ten, with fixed steps. People share the
  step they are on, never the number. "None" is a step of its own (`ANY`), because the people without any would blur the
  comparison of those who do something rarely. The edges of a scale never change (a test checks this); one with other
  edges gets another name and starts at 0, and the rest counts on. Send nothing else: a username, a date, an ID or the
  personality would let somebody's steps be put together again
- **When TikTok changes its file**: a wrong count can't be taken back, so `get_habit_steps` (`habit_steps.ts`) is
  stricter than the story. It leaves a habit out when its list was only read in part, has a date in a form that isn't
  known, stops long before or starts long after the watch history, or (videos from friends) when chats should have
  videos but none are found. It shares nothing when the watch history is unusual. `tests/habit_counts/drift.test.ts`
  changes the demo's file in these ways; add what TikTok does next
- **Client**: `get_habit_steps` needs a watch history of four weeks. `Share_Habits.tsx` shows every line and the exact
  JSON before "Share". Once per file, never in the demo
- **Server** (`src/lib/habit_counts/server/`): `add_to_counts` adds one to each step in a single JSON file in Vercel
  Blob, which is only overwritten if nobody else did since it was read. The counts are in batches of about a month, so
  that one can be left out, and a batch only ends with `MIN_BATCH` people: one with a single person would be that
  person's steps. At most `MAX_PEOPLE_PER_DAY`, which needs Vercel's Pro plan. Logs have fixed codes only
- **Looking at them**: `pnpm habits:show` prints how many people are on each step, how many get 3 or 5 bars with the fixed
  limits, where the limits would be if people were compared with each other, and what `check_batches.ts` finds. It changes
  nothing. `--preview` is for what was counted on previews
- **Totals**: `pnpm habits:update` copies production's counts into `src/stores/story/habit_totals.json`, but only once
  every scale has `MIN_PEOPLE`: the repository is public. Never write that file by hand. The command compares every
  batch with the ones before (`check_batches.ts`). That finds what a single file can't show, such as a list TikTok
  leaves empty. It then writes nothing until you use `--without=<month>` (needed every time from then on) or `--anyway`.
  Both commands need `BLOB_STORE_ID` in `.env.local`, `vercel login` and `vercel link`, and the store connected to the Development
  environment. When `vercel link` offers to pull the environment variables, answer no: they would replace `.env.local`,
  and `--yes` pulls them without asking. Don't pull production's variables: they include the GitHub App's key
- **Comparison** (`compare_habits.ts`): with totals, three bars mean that at most a quarter of the people go further,
  five at most 5%, for titles and animals alike. Without totals, the limits in `characters.ts` count. It all happens in
  the browser. Texts must say that these are people who use TTWrapped and chose to share
- **Modes** (`counts_config.ts`): `live` on Vercel with a store (previews count in a file of their own), `dry_run`
  anywhere else outside production (checks, saves nothing), `off` (503) in production without a store. The question is
  shown when there was a store at build time (`HAS_HABIT_STORE`, set by `next.config.ts`; don't set it) and always under
  `next dev`, so deploy again after connecting or disconnecting the store

Environment variables:

- `BLOB_STORE_ID`: set by Vercel when a private Blob store is connected to the project; `BLOB_READ_WRITE_TOKEN` (secret)
  works too
- `SCHEMA_REPORT_ALLOWED_ORIGINS` (above) counts for this route too

## Key Configuration

### Next.js Configuration

- React Compiler enabled (`reactCompiler: true`)
- Remote image patterns: GitHub avatars only. Export images never go through `next/image` (see Data Privacy)
- App Router architecture

### TypeScript Configuration

- Target: ES2022
- `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`
- Path aliases: `@/*` → `./src/*`
- JSX mode: `react-jsx`

With `noUncheckedIndexedAccess`, `list[i]` and `record[key]` are `T | undefined`. Handle the undefined case: a guard,
`for...of`, `.at(-1)` with a check, or a `??` fallback. Use `!` only when the value exists by construction (for
example right after a length check). Data from the export or from HTTP input always needs a real guard.

### ESLint Configuration

- Uses Next.js core web vitals and TypeScript configs
- `@next/next/no-img-element` is off: export images are plain `<img>` on purpose (see Data Privacy)
- Ignores: `.next/`, `.claude/worktrees/`, `out/`, `build/`, `next-env.d.ts`

## Development Guidelines

### Component Organization

- **custom/**: Generic reusable components (File_Upload, Empty_State)
- **layout/**: Layout primitives (Data_Section_Card, Footer)
- **pages/**: What the routes of every language show
- **analytics/**: Dashboard sections, one folder per data section; shared table pieces in `analytics/shared/`
- **slideshow/**: The story, its pictures and the finish view
- **ui/**: shadcn/ui component wrappers

### Code Style

#### Naming Conventions

- **Component files**: PascalCase with underscores (e.g., `Home_Page.tsx`, `Story_Slide.tsx`)
- **Type files**: PascalCase (e.g., `TikTok_Data_Schema.ts`)
- **Hook files**: "use" prefix (e.g., `useReduced_Motion.ts`)
- **Variables & functions**: snake_case (e.g., `json_data`, `handle_file_load`, `calculate_story_stats`)
- **Type names**: PascalCase (e.g., `TikTok_Data`, `Watch_Stats`)

#### TypeScript

- **Strict mode enabled** - Maintain comprehensive type definitions
- **Zod for runtime validation** - All TikTok data validated at runtime
- **Always use `type`** - Never use `interface`; use `type` for all type definitions

#### React Patterns

- **"use client" directive** - Place at top of files that use hooks or browser APIs
- **Component props** - Define explicit prop types
- **State management** - Use Zustand store for global state, React hooks for local state
- **Event handlers** - Prefix with "handle" (e.g., `handle_file_load`, `handle_click`)

#### Helper Functions

- Place helper functions below the main component
- Comment a helper function only to state a constraint the code itself can't show (a workaround or a non-obvious
  reason), never to say what it does
- Name functions descriptively (e.g., `calculate_story_stats`, `format_count`)
- Keep functions focused on a single responsibility

### Path Aliases

Always use `@/*` for imports within src:

```typescript
import { useData_store } from "@/stores/useData_store";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
```

## Important Notes

### Data Privacy

- All export parsing and analysis happens client-side (browser); the export is never uploaded
- Two server routes, each used only after somebody saw exactly what is sent and confirmed. `/api/schema-report`: field names
  (new ones only in known export terms), data types and counts, published as public GitHub issues. `/api/habit-counts`: a
  range for each habit, of which only the number of people in it is saved
- Images from the export (profile photo, AI self, connected-platform photos, slideshow photos, post covers) load as
  plain `<img>` straight from TikTok's CDN, so their URLs never reach Vercel. Never put an export URL through
  `next/image` without `unoptimized`: the optimizer would fetch and cache it. The privacy copy promises this
- Never call `@vercel/analytics` `track()` with anything derived from the export, a format report or habits: the privacy copy
  promises analytics is never connected to TikTok data
- Privacy claims live in `long.json` (`privacy_*`, `terms_*`, `usage_*`, `about_*`), `page.json`, the dialogs' texts in
  `reports.json` and `cards.json` (`share_habits_*`), and `README.md`. When data flows change, change them in every language
- `privacy_visits_*` says what Vercel does with visitors' data. Check it when the Vercel plan changes: request logs are kept
  for a day at most on the Hobby and Pro plans, but for 30 days with Observability Plus
- Pictures to share are made in the browser and contain no search terms, other people's names or text the person wrote,
  apart from the emoji they use most. Their own username is on a card only when they switch it on
- Addresses from the export go through `Export_Image` and `get_web_address`, which only let http(s) ones through
- ZIP files extracted in-browser using JSZip

### Key Files

- **Schemas**: `src/types/App_Data_Schema.ts` (what the app shows) and `src/types/TikTok_Data_Schema.ts` (whole exports)
- **Names and places TikTok has used**: `src/stores/constants.ts`
- **Reading files**: `src/stores/parse_file.ts`, `parse_txt_export.ts` and `load_error.ts` (messages)
- **State management**: `src/stores/useData_store.ts`
- **Texts**: `src/messages/en/` and `src/i18n/notes/`; languages in `src/i18n/languages.ts`
- **Story**: `src/stores/story/` (numbers, words, characters), `src/components/slideshow/Story_Slideshow.tsx` (controller)
  and `slide_registry.ts`
- **Dashboard tables and charts**: `src/components/analytics/shared/Data_Table.tsx` and `Column_Chart.tsx`
- **Dashboard calculations**: `src/lib/dashboard/`
- **Page metadata**: `src/lib/page_metadata.ts`
- **Who runs the site** (Impressum, privacy section, terms): `src/lib/operator.ts`
- **Format report endpoint**: `src/app/api/schema-report/route.ts` (shared logic in `src/lib/schema_report/`)
- **Habit counts endpoint**: `src/app/api/habit-counts/route.ts` (shared logic in `src/lib/habit_counts/`)

### Assets

- `/public/animals/`: the 18 animals, one SVG per id in `characters.ts`, in the colors of `pictures/palette.ts`. Each fills
  its square, because it is shown in a circle
- `/public/story_preview/<language>/`: pictures of the demo's story on the home page, 480×693 from the middle of the
  pictures to share, and `link.jpg` (1200×630), which apps show for a link to the site. Save them again, in every language,
  when those slides or their texts change

## Important Instruction Reminders

- Do what has been asked; nothing more, nothing less
- Prefer editing an existing file to creating a new one; add a file when the change needs one (a component, route or
  test), next to similar files (see Component Organization)
- Don't create documentation or README files unless asked
