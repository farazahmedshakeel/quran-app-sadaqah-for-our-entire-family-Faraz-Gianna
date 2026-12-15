# Architecture

## Shape of the app

Deen is one codebase with three delivery targets:

1. Static website exported by Next.js to `out/`.
2. Same export served by the Cloudflare Worker `deen` and installable as a PWA.
3. Same export bundled into the Capacitor Android app `com.deen.app`.

There is no server rendering at request time. All pages are client components that read JSON bundles from `/data/` and keep user state in local storage. Query parameters drive deep links because static exports and Capacitor have no dynamic routes for reader state.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard: next prayer, daily goals, heatmap, upcoming events, continue reading |
| `/quran/` | Surah index and reader with Arabic, transliteration, translation, tafsir and audio |
| `/salah/` | Prayer times, qibla compass, prayer log, calculation settings and reminders |
| `/adhkar/` | Categories, counters, session completion, text to speech and saved items |
| `/hadith/` | Collection home and reader with book, grade and search filters |
| `/learn/` | 13 learning subjects and lessons |
| `/tajweed/` | 8 tajweed lessons with example ayahs and audio |
| `/memorize/` | Memorization plans, spaced review, hidden text test and notes |
| `/calendar/` | Hijri month grid, fasting log, event reminders and offset control |
| `/hajj/` | Hajj and Umrah guides with a custom route map, checklists and duas |
| `/library/` | Saved items, folders, colours, filtering and removal |
| `/quizzes/` | Quizzes with instant feedback, results and attempt history |
| `/search/` | Unified search over Quran, adhkar, hadith and authored lessons |
| `/settings/` | Appearance, Quran, prayer, adhkar, offline save, data export and reset |
| `/download/` | Android release details, install steps, PWA install and release notes |
| `/auth/` | Optional Supabase sign in, sign up and sync controls |
| `/admin/` | Deen Studio for announcement, home, modules and Android release config |
| `/privacy/` | Privacy, sources and review status |
| `/offline/` | Cached offline fallback |

## State and persistence

`src/lib/store.ts` holds a Zustand store persisted under `deen-state-v1`. Hydration is skipped on first render (`skipHydration: true`) and components read `useHydrated()` before showing saved values, which keeps static HTML and client render aligned.

Stored slices: settings, prayer log, Quran reading progress, Quran goal and daily log, adhkar counts and completed sessions, memorization plans and history, learning completion, saved items and folders, quiz attempts, calendar fasting and reminders, Hajj checklist, cloud status.

Do not return fresh objects or arrays from Zustand selectors. Use the parent object or a module level constant fallback. A fresh object fallback in `useSyncExternalStore` causes an update depth error; the adhkar page was fixed this way.

## Data loading

`src/lib/data.ts` loads JSON from `public/data` with relative URLs so the same paths work on the web, in the PWA cache and inside Capacitor. `useAsync` in `src/lib/hooks.ts` handles loading, error and data states. Pages render skeleton loaders while data loads.

## Religious data pipeline

`scripts/build-data.py` downloads and transforms source data into `public/data`:

- `quran/{surah}.json`
- `tafsir/{surah}.json`
- `hadith/index.json` and `hadith/collections/{id}.json`
- `adhkar.json`
- `manifest.json`

The build filters weak and fabricated narrations and adhkar and records exclusion counts. See `docs/CONTENT-SOURCES.md`.

## Design system

`src/app/globals.css` defines tokens for light and dark themes, surfaces, lines, text, gold and brand colours. Background pills use neutral surfaces; coloured text sits on neutral backgrounds.

All icons are hand drawn in `src/components/Icon.tsx`. Brand marks, monograms, ornaments, patterns and the loading mark live in `src/components/Brand.tsx`. The qibla compass and Hajj route map are also custom SVG components. Fonts come from Fontsource variable packages.

Shared components in `src/components/ui.tsx`: Button, Tooltip, Badge, PageHeader, SectionHead, Card, Segmented, Tabs, Toggle, ProgressBar, Skeleton, SkeletonLines, LoadingBlock, ErrorBlock, EmptyState, OrnamentRule, ReviewBadge, Modal, SaveButton, Toast.

Tooltips render their bubble only on hover or focus. That avoids hidden bubbles extending the page width. `.app-shell` clips horizontal overflow to keep decorative and popover elements from creating sideways scroll without affecting vertical scrolling.

## Shell and native behavior

`src/components/AppShell.tsx` renders the sidebar, top bar, announcement, mobile header, bottom navigation and More sheet. `ReminderEngine` schedules prayer, adhkar and calendar reminders. In the browser this uses the Notification API while a tab is open. On Android it uses Capacitor Local Notifications and schedules the next eight days.

`SyncEngine` keeps local and Supabase state aligned after sign in. `src/lib/sync.ts` merges guest progress with remote data on the first sign in and pushes later changes with a debounce. Without Supabase environment values, the account page explains that the app is running as a guest and all features remain local.

`src/lib/speech.ts` uses the web Speech Synthesis API on the web and Capacitor Text To Speech on Android. The native plugin is imported lazily so static prerendering never evaluates plugin code on the server. Quran audio streams from `cdn.islamic.network`.

## Service worker

`public/sw.js` caches the app shell and static build assets, serves navigation with network first and falls back to the cached offline page, and caches `/data/` responses with revalidation. It skips `/api/` and `/downloads/`. The worker is registered only in production and not inside Capacitor.

## Deen Studio and deploy

`src/app/admin/page.tsx` edits the `AppConfig` structure from `src/lib/config.ts`. A draft preview is stored in local storage (`deen-studio-preview-v1`). Publishing calls `POST /api/admin/publish` on the Worker with the admin key.

`worker/index.js`:

- validates and normalizes the config,
- reads the current `public/app-config.json` SHA from GitHub,
- commits the new config through the GitHub Contents API,
- optionally starts the deploy workflow with a workflow dispatch.

`/api/admin/deploy` can start the deploy workflow again without changing the config. `/api/health` reports whether Studio, GitHub and workflow settings are present.

`.github/workflows/deploy.yml` runs on pushes to `main` and manual dispatch: installs Node and Python dependencies, builds data if missing, runs `next build`, then runs `wrangler deploy` with repository secrets.

## Android packaging

`capacitor.config.ts` sets app id `com.deen.app`, app name `Deen`, `webDir: "out"` and Android scheme `https`. Installed plugins: app, geolocation, local notifications, share and text to speech. Permissions in the Android manifest cover internet, location, notifications and boot completed. `scripts/register-apk.mjs` copies a built APK into `public/downloads` and updates `public/app-config.json` with its size, SHA-256 and URL.
