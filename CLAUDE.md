# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TTWrapped is a Next.js 16 application that allows users to upload and analyze their TikTok data export (JSON or ZIP
files). The app provides a "Spotify Wrapped"-style slideshow experience showcasing user activity insights, followed by a
comprehensive analytics dashboard. All parsing and analysis of the export happens client-side for privacy. The only
server route the app adds is the opt-in `/api/schema-report` for format reports (see Data Privacy).

## Development Commands

The package manager is pnpm (`packageManager: pnpm@12.26.0` in `package.json`) on Node 24.x. Use `pnpm`, not npm: there
is no `package-lock.json`.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # production build
pnpm start        # serve the production build
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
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

- Runs `tsx --tsconfig tests/tsconfig.json --test "tests/**/*.test.ts"`: Node's built-in test runner (`node:test`,
  `node:assert/strict`) through tsx, with no test framework dependency.
- Tests (`*.test.ts`) live in `tests/`, one folder per area. `tests/tsconfig.json` maps `@/*` to `src/*` and
  `server-only` to `tests/server_only_stub.ts`, so server modules can be imported outside Next.
- `tests/formats/` has a made-up export for every known TikTok format (see Data Validation).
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
- **Tables**: the app's own `Data_Table` (no table library; see Tables)

### UI Components

- **Component Library**: shadcn/ui (Radix UI primitives)
- **Icons**: Lucide React 1.x; brand marks (GitHub, Instagram, YouTube) are in `custom/Brand_Icons.tsx`, since Lucide 1
  has none
- **Animation**: framer-motion 14 and canvas backgrounds
- **Carousel**: Embla Carousel 8.6
- **Slide export**: html2canvas-pro 2 (loaded on demand)

## Project Structure

```
src/
├── app/                              # Next.js App Router
│   ├── layout.tsx                   # Root layout (TikTok Sans via next/font, site-wide metadata)
│   ├── page.tsx                     # Home page
│   ├── error.tsx                    # Error boundary for a page ("Try again" / "Start over")
│   ├── global-error.tsx             # Error boundary for the root layout (renders its own <html>)
│   ├── not-found.tsx                # 404 page
│   ├── robots.ts / sitemap.ts       # robots.txt and sitemap.xml
│   ├── globals.css                  # Global styles and Tailwind imports
│   ├── api/schema-report/route.ts   # Opt-in format report endpoint
│   ├── home/
│   │   ├── TTWrapped.tsx            # Upload / slideshow / dashboard switch
│   │   ├── Header.tsx
│   │   ├── error/Error_Display.tsx  # Upload error display
│   │   └── sections/                # Home page info sections (privacy, instructions, tech stack, ...)
│   ├── terms/page.tsx               # Terms of service
│   └── usage/page.tsx               # Usage guide
├── components/
│   ├── analytics/                   # Dashboard
│   │   ├── Analytics_Dashboard.tsx  # Dashboard container
│   │   ├── shared/                  # Data_Table, Activity_Table (search), Date_Cell
│   │   └── <section>/               # One folder per data section, each with components/
│   ├── custom/                      # Reusable components (File_Upload, Activity_Map, Schema_Report_*, ...)
│   ├── layout/                      # Data_Section_Card, Footer, Site_Nav
│   ├── slideshow/                   # "Wrapped" slideshow
│   │   ├── Story_Slideshow.tsx      # Slideshow controller
│   │   ├── Slideshow_Complete.tsx   # Post-slideshow options (rewatch, download images, dashboard)
│   │   ├── export_slide_as_image.tsx
│   │   ├── backgrounds/             # Canvas-animated slide backgrounds (useCanvasAnimation)
│   │   └── slides/                  # Slide components
│   └── ui/                          # shadcn/ui components
├── demo_data_generator/             # Fake export for demo mode
├── hooks/
│   └── useReduced_Motion.ts         # prefers-reduced-motion
├── lib/
│   ├── page_metadata.ts             # Per-page metadata (canonical, Open Graph, Twitter)
│   ├── schema_report/               # Format report client + server/ (GitHub)
│   └── utils.ts                     # cn() utility (clsx + twMerge)
├── stores/
│   ├── useData_store.ts             # Zustand store
│   ├── types.ts                     # Store state and action types
│   ├── parse_file.ts / validate_sections.ts / build_state.ts
│   ├── constants.ts                 # Names and places TikTok has used (other_names, newer_layout_locations)
│   ├── read_value.ts                # Reads what the app shows, skipping only what can't be read
│   ├── schema_drift.ts              # Schema issues (mismatches, unknown keys) and what the app lost by them
│   ├── field_names.ts               # Words a report may name new fields with (mask_field_name)
│   ├── field_shape.ts               # Field names and types inside content the schema doesn't describe
│   ├── json_types.ts                # JSON type names and checks
│   ├── generate_slides.ts           # Which slides to show
│   ├── slide_sources.ts             # Subsections each stat slide reads (no components; the report server uses it)
│   ├── calculate_stats.ts / calculate_watch_stats.ts
│   └── calculate_user_profile.ts / profiles.ts  # Personality profiles
└── types/
    ├── App_Data_Schema.ts           # The fields the app shows; decides what loads
    └── TikTok_Data_Schema.ts        # Whole exports; only used to notice format changes
```

## Architecture

### Application Flow

1. **Upload**: User uploads TikTok data export (JSON file or ZIP archive), or opens the demo
2. **Validation**: File parsed, what the app shows is read, and the rest is checked for format changes
3. **Slideshow**: Auto-playing "Wrapped" experience
4. **Complete**: Options to re-watch, download images, or view dashboard
5. **Dashboard**: Full analytics with tabbed sections

### State Management (Zustand)

The store (`src/stores/useData_store.ts`, types in `src/stores/types.ts`) holds:

- One field per data section plus `<section>_is_valid` (e.g. `your_activity`, `your_activity_is_valid`)
- `stats` (slide numbers), `slides`, `schema_issues`, `schema_report_status` / `schema_report_result`
- `error`, `view_state` (`"upload" | "slideshow" | "complete" | "dashboard"`), `is_loading`, `is_demo_mode`,
  `is_exporting`

**Key Actions:**

- `handle_file_load(file)`: parses and validates the export, builds state, goes to the slideshow
- `load_demo_data()`: loads the generated demo export
- `handle_error(error)`, `reset()`
- `go_to_slideshow/complete/dashboard()`: view navigation
- `get_validation_summary()`, `get_did_subsection_fall_back(ref)`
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

Exports with the section names TikTok used until early 2025 (`is_older_export`) are read too, but only what the app lost
in them is recorded, since how they differ from today's format is no news.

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

### Slideshow System

**Location**: `src/components/slideshow/`, slide list in `src/stores/generate_slides.ts` (the subsections each stat
slide reads are in `src/stores/slide_sources.ts`)

**Controller** (`Story_Slideshow.tsx`):

- Auto-advances; each slide lasts by its word count (words ÷ 3 s + 2 s, 5–15 s). The progress bar is driven by
  requestAnimationFrame and stops while paused or while the tab is hidden
- Pointer: left third (previous), center (pause), right third (next). The zones are labelled buttons, and a visible
  Pause/Play button sits next to Close
- Pausing (`useSlide_Motion_Paused`) also stops canvas loops, the video wall and count-ups
- On screens at least 768 px wide and 640 px tall (the `story-frame` variant) the story is a centered 9:16 frame
- Slide text uses the type scale in `Slide_Text.tsx` (`slide_type`: hero, title, context, body)
- Keyboard: Left/Right arrows navigate, Space pauses, Escape closes
- The slideshow is a modal `role="dialog"`: it takes focus on open, keeps Tab inside, and announces the slide number
  through an `aria-live` region

**Slides**: Welcome, then the stat slides (videos, watch time, sessions, daily average, download size, likes, comments,
shares, direct messages, overview/personality). The story ends on Overview; the Complete view then leads to the
dashboard. A stat slide is skipped when nothing of its source subsection could be read or it is empty in the export;
with no stat slide left, `Slideshow_Validation_Error` is shown instead, listing the unreadable parts and the empty ones
the slides read.

**Exported images** (`export_slide_as_image.tsx`): each slide is laid out at 432×768 and drawn by html2canvas-pro at
`EXPORT_SCALE` 2.5 (1080×1920). html2canvas misreads Tailwind v4's `in oklab` gradients and draws seams where a
repeating gradient tile ends, so slide backgrounds and scrims (`Slide_Scrims.tsx`) use plain rgba/hex gradients with
`bg-no-repeat`. html2canvas-pro 2 leaves out an element with its own `opacity` or `filter` inside a transformed
ancestor, so put those on an untransformed wrapper (as `Scrolling_Background_Snippets.tsx` does).

**Reduced motion**: respect `prefers-reduced-motion` in every animation you add.

- framer-motion: the slideshow is wrapped in `MotionConfig reducedMotion="user"`
- Canvas backgrounds: `useCanvasAnimation.tsx` sizes each canvas from its own element at the device pixel ratio (the
  export scale when exporting) and, under reduced motion, draws `REDUCED_MOTION_FRAMES` frames so the scene is laid
  out, then stops
- CSS: use Tailwind's `motion-safe:` / `motion-reduce:` variants

**User Profile Categorization** (`src/stores/calculate_user_profile.ts`, `profiles.ts`):

- 4 dimensions: Consumption, Engagement, Sharing, Creation
- Each dimension: low/medium/high
- 81 profiles with names, descriptions and avatars

### Watch Stats Calculation

**Location**: `src/stores/calculate_watch_stats.ts`

Algorithm:

1. Filter videos to last 365 days
2. Group into sessions (30-min gap = session boundary)
3. Estimate watch time per video (gap between views, capped at 3 min)
4. Calculate totals, averages, longest session, download estimates

### Tables

Dashboard tables use `Data_Table` (`src/components/analytics/shared/Data_Table.tsx`); don't add a table library.
TanStack Table's `useReactTable` made the React Compiler skip every component that used it.

- Columns are `Data_Table_Column<Row>`: `id`, `header`, `cell(row)`, and optional `sort_value(row)` (makes the column
  sortable) and `search_value(row)` (text the search box matches)
- Use `Date_Cell` and `date_sort_value` for date columns
- `Activity_Table` wraps `Data_Table` with a title and a search box
- Every table needs a `caption` (visually hidden) for screen readers; `row_details` adds expandable rows

### SEO and Metadata

- Each page exports `metadata = page_metadata({ title, description, path })` (`src/lib/page_metadata.ts`), which sets
  the canonical URL, Open Graph and Twitter tags. `layout.tsx` sets `metadataBase` (`https://ttwrapped.com`)
- Add new public pages to `src/app/sitemap.ts`; `robots.ts` keeps `/api/` out of crawlers

### Error Pages

- `src/app/error.tsx`: errors inside a page. "Try again" re-renders; "Start over" also resets the store
- `src/app/global-error.tsx`: errors in the root layout; must render its own `<html>` and `<body>`
- `src/app/not-found.tsx`: 404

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
  schema. `Schema_Report_Dialog` previews the exact payload; `send_report.ts` POSTs it only on "Send report". One send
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
- Ignores: `.next/`, `out/`, `build/`, `next-env.d.ts`

## Development Guidelines

### Component Organization

- **custom/**: Generic reusable components (File_Upload, Empty_State)
- **layout/**: Layout primitives (Data_Section_Card, Footer)
- **analytics/**: Dashboard sections, one folder per data section; shared table pieces in `analytics/shared/`
- **slideshow/**: Wrapped slideshow system & slides
- **ui/**: shadcn/ui component wrappers

### Code Style

#### Naming Conventions

- **Component files**: PascalCase with underscores (e.g., `Home_Page.tsx`, `Slide_Overview.tsx`)
- **Type files**: PascalCase (e.g., `TikTok_Data_Schema.ts`)
- **Hook files**: "use" prefix (e.g., `useReduced_Motion.ts`)
- **Variables & functions**: snake_case (e.g., `json_data`, `handle_file_load`, `calculate_watch_stats`)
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
- Name functions descriptively (e.g., `calculate_watch_stats`, `format_hours`)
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
- The only server route is the opt-in `/api/schema-report`: field names (new ones only in known export terms), data
  types and counts only, sent after explicit confirmation and published as public GitHub issues
- Images from the export (profile photo, AI self, connected-platform photos, slideshow photos, post covers) load as
  plain `<img>` straight from TikTok's CDN, so their URLs never reach Vercel. Never put an export URL through
  `next/image` without `unoptimized`: the optimizer would fetch and cache it. The privacy copy promises this
- Never call `@vercel/analytics` `track()` with anything derived from the export or a format report: the privacy copy
  promises analytics is never connected to TikTok data
- Privacy claims live in `Privacy_Section.tsx`, `Seo_Info_Section.tsx`, `Tech_Stack_Section.tsx`, `terms/page.tsx`,
  `usage/page.tsx` and `README.md`; keep them in sync when data flows change
- ZIP files extracted in-browser using JSZip

### Key Files

- **Schemas**: `src/types/App_Data_Schema.ts` (what the app shows) and `src/types/TikTok_Data_Schema.ts` (whole exports)
- **Names and places TikTok has used**: `src/stores/constants.ts`
- **State management**: `src/stores/useData_store.ts`
- **Slideshow controller**: `src/components/slideshow/Story_Slideshow.tsx`
- **Profile categorization**: `src/stores/calculate_user_profile.ts` and `src/stores/profiles.ts`
- **Dashboard tables**: `src/components/analytics/shared/Data_Table.tsx`
- **Page metadata**: `src/lib/page_metadata.ts`
- **Format report endpoint**: `src/app/api/schema-report/route.ts` (shared logic in `src/lib/schema_report/`)

### Assets

- 93 video-wall images in `/public/slideshow_backgrounds/video_wall/` (used by `Scrolling_Background_Snippets`)
- 81 profile avatars in `/public/user_profiles/`: the 1024 px PNG originals, older JPG copies (unused) and the 150 px
  WebP copies the slideshow shows (made with sharp; regenerate the WebP when a PNG changes)

## Important Instruction Reminders

- Do what has been asked; nothing more, nothing less
- Prefer editing an existing file to creating a new one; add a file when the change needs one (a component, route or
  test), placed as Project Structure shows
- Don't create documentation or README files unless asked
