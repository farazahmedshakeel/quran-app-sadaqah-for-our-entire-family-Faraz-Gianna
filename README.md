# Deen

Built by Faraz and Gianna.

Deen is a calm daily worship companion. It brings the Quran, prayer times and qibla, adhkar and duas, an authentic hadith library, structured learning, tajweed, memorization, the Hijri calendar, Hajj and Umrah guidance, a personal library, quizzes, search and settings into one app. The same static site runs as a website, an installable PWA and a Capacitor Android app.

## Stack

- Next.js 16 App Router with `output: "export"` and `trailingSlash: true`.
- Cloudflare Worker `deen` serving `./out` plus the small Deen Studio API.
- Capacitor 8 Android app with package id `com.deen.app` and app name `Deen`.
- Optional Supabase cloud sync. Guest mode works without an account.
- Self-hosted open source fonts: Manrope Variable, Fraunces Variable, Noto Sans Arabic Variable and Amiri Quran. No AI generated fonts and no third party icon set. All marks, ornaments, icons and diagrams are original SVG drawn in `src/components`.
- Zustand persisted local state with schema version `deen-state-v1`.

## Local development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000`.

```bash
npm run typecheck
npm run build
```

The static export is written to `out/`.

Rebuild bundled offline data only when needed:

```bash
npm run data
```

The generated data under `public/data` is committed with the app so the build does not need the network.

## Environment

Copy `.env.example` to `.env.local` for local values. Never commit real secrets.

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional Supabase project URL for account and sync |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional Supabase anon key |
| `CLOUDFLARE_API_TOKEN` | Local `wrangler deploy` only |
| `CLOUDFLARE_ACCOUNT_ID` | Local `wrangler deploy` only |

Worker secrets for Deen Studio are not build variables:

| Secret | Purpose |
| --- | --- |
| `ADMIN_KEY` | Passphrase typed in Deen Studio |
| `GITHUB_TOKEN` | Fine grained token with Contents read and write and Actions read and write |
| `GITHUB_REPO` | `owner/repository` |
| `GITHUB_ACTIONS_WORKFLOW` | Optional workflow file name, for example `deploy.yml` |
| `GITHUB_BRANCH` | Optional, defaults to `main` |
| `CONFIG_PATH` | Optional, defaults to `public/app-config.json` |

## Deen Studio

Deen Studio is private. It is not linked in the app navigation. Owners open `/admin/` directly and enter the `ADMIN_KEY` password. The full guide is in `docs/ADMIN.md`.

The Studio is a single small form:

1. Turn the announcement on or off, write its line, link and label.
2. Edit the home hero line and the featured lesson.
3. Switch modules on or off.
4. Edit Android release version, date, size, minimum Android, APK URL, SHA-256 and release notes.
5. Save a draft preview in this browser if needed, then Publish.

Publishing sends the validated config to the Worker. The Worker commits `public/app-config.json` to GitHub with the Contents API and can start the deploy workflow. The workflow builds the app and deploys the Worker and assets. Changes appear after the deploy finishes.

## Android app

Requirements: JDK 21 and the Android SDK with platform 36 and build tools 36.0.0.

```bash
npm run build
npx cap sync android
node scripts/sync-android-assets.mjs
```

`sync-android-assets.mjs` refreshes the launcher icons and splash screens and removes `assets/public/downloads` from the Android bundle so the APK never contains a copy of itself. Build the APK from `android/`:

```bash
cd android
./gradlew assembleRelease
```

Then register it with the download page and config:

```bash
node scripts/register-apk.mjs android/app/build/outputs/apk/release/app-release.apk
```

The APK is copied to `public/downloads/deen-<version>.apk`, and the SHA-256, byte size, release date and URL are written to `public/app-config.json`. Run `npm run build` again before deploying so the new APK and config are included in `out/`.

Release signing uses `android/keystore.properties` and the keystore file it points to. Both are ignored by git. Keep a backup of the keystore: Android needs the same key for every future update.

## Cloud sync

Cloud sync is switched off. Deen runs fully on Cloudflare and keeps all progress on the device. The optional Supabase code stays in the project for later use. To turn it on, run `supabase/schema.sql` in a Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the build.

## Deploy

```bash
npm run build
npx wrangler deploy
```

The Worker name is `deen` and the assets directory is `./out` in `wrangler.jsonc`.

GitHub Actions deploys on pushes to `main` and on manual dispatch once these repository secrets exist: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and optionally `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Documentation

Owners:

- `docs/ADMIN.md`: how Deen Studio works, the password gate, publishing and troubleshooting.
- `CREDENTIALS.local.md`: private list of live URLs, keys and release details. This file is ignored by git. Keep it safe.

Content:

- `docs/VERIFICATION-REPORT.md`: what was checked, what was removed, what still needs qualified scholarly review.
- `docs/CONTENT-SOURCES.md`: datasets, filters and source credits.

Build and release:

- `docs/ARCHITECTURE.md`: app structure and data flow.
- `docs/RELEASE.md`: release checklist.

Authored learning lessons, tajweed lessons, Hajj and Umrah guides and quizzes are marked pending review until a qualified Sunni scholar approves them. The app does not issue fatwas. For personal rulings, ask a qualified scholar.
