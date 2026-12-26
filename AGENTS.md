# TTWrapped

## Project Overview

TTWrapped is a Next.js 16 application that allows users to upload and analyze their TikTok data export (JSON, TXT or ZIP
files). The app provides a "Spotify Wrapped"-style story with pictures drawn from the user's own numbers, followed by a
comprehensive analytics dashboard. All parsing and analysis of the export happens client-side for privacy. The app
adds two server routes, both opt-in: `/api/schema-report` for format reports and `/api/habit-counts` for how far people go
with each habit (see Data Privacy). The site is in 40 languages (see Languages).

## Working in this repository

Read the relevant sections of [ARCHITECTURE.md](ARCHITECTURE.md) before changing the app. It covers the application
flow, store, story, dashboard, charts, tables, metadata, offline behaviour, error pages and both opt-in APIs.
Language, export validation, privacy and coding rules are below. Update user-facing text in all 40 languages.

### Project skills

T3 Code with Codex discovers the skills in `.agents/skills/`. Use the names below or read the linked files directly
if your client does not list them. Claude Code exposes the same instructions through its slash commands.

- [`$frontend-design-guidelines`](.agents/skills/frontend-design-guidelines/SKILL.md) for designing or reviewing
  the UI, including responsive layout, accessibility, charts and story slides.
- [`$fix-github-issues`](.agents/skills/fix-github-issues/SKILL.md) when explicitly requested. Use the issue numbers
  the user gives, or check all open issues if none are specified. Pushing to `main` deploys the site.

On Windows, use `pnpm.cmd` if PowerShell blocks the `pnpm.ps1` shim. Run each check separately and inspect its exit code.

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

## Languages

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
files, copy `results.ts` (it puts the texts of the results into one download) and save its pictures for the home page (see
Assets). Look at its dates first, also in the day search.

The fonts for Chinese, Japanese and Korean (`src/fonts/`) only have the letters of our own messages. Run `scripts/subset_fonts.py` when
those change.

## Data Validation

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
- Ignores: `.next/`, `.worktrees/`, `.claude/worktrees/`, `out/`, `build/`, `next-env.d.ts`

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

- `src/components/slideshow/pictures/animal_art.ts`: the 18 animals as SVG, one per id in `characters.ts`, in the colors of
  `pictures/palette.ts`. Each fills its square, because it is shown in a circle. They are in the code because every visitor
  loads them in advance, and Vercel charges for each request
- `/public/story_preview/<language>/`: pictures of the demo's story on the home page, 480×693 from the middle of the
  pictures to share, and `link.jpg` (1200×630), which apps show for a link to the site. Save them again, in every language,
  when those slides or their texts change

## Important Instruction Reminders

- Do what has been asked; nothing more, nothing less
- Prefer editing an existing file to creating a new one; add a file when the change needs one (a component, route or
  test), next to similar files (see Component Organization)
- Don't create documentation or README files unless asked

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
