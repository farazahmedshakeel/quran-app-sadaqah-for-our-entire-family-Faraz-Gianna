# Deen

Built by Faraz and Gianna.

Deen is a calm daily worship companion. It brings the Quran, prayer times and qibla, adhkar and duas, an authentic hadith library, structured learning, tajweed, memorization, the Hijri calendar, Hajj and Umrah guidance, a personal library, quizzes, search and settings into one app. The same static site runs as a website, an installable PWA and a Capacitor Android app.

## Stack

- Next.js 16 App Router with `output: "export"` and `trailingSlash: true`.
- Cloudflare Worker `deen` serving `./out` plus the small Deen Studio API.
- Capacitor 8 Android app with package id `com.deen.app` and app name `Deen`.
- Self-hosted open source fonts: Manrope Variable, Fraunces Variable, Noto Sans Arabic Variable, Noto Nastaliq Urdu, Noto Sans Bengali, Noto Sans Devanagari, Scheherazade New and the unmodified KFGQPC Uthmanic Hafs v3.0 font for the Quran and Quranic adhkar. No AI generated fonts and no third party icon set. All marks, ornaments, icons and diagrams are original SVG drawn in `src/components`.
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
node scripts/build-quran-words.mjs   # only after Quran text or word alignment changes
node scripts/build-adhkar-audio.mjs   # after adhkar text or audio changes
npm run verify:quran
```

The generated data under `public/data` is committed with the app so the build does not need the network. The Quran uses the KFGQPC Uthmanic Hafs v3 text, and `npm run verify:quran` checks it against the live quran.ws file and pinned SHA-256 checksums. The same verification checks that every adhkar audio URL and every reciter URL still returns audio, and both deploy workflows run it before building.

## Environment

Copy `.env.example` to `.env.local` for local values. Never commit real secrets.

| Name | Purpose |
| --- | --- |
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

## Accounts and sync

Deen has no accounts and no sign in. It runs fully on Cloudflare and keeps all progress on the device. The app needs no database and no build environment values.

## Deploy

```bash
npm run build
npx wrangler deploy
```

The Worker name is `deen` and the assets directory is `./out` in `wrangler.jsonc`.

GitHub Actions deploys on pushes to `main` and on manual dispatch. The repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are already set. Android releases are dispatched with `.github/workflows/android-release.yml`. Full agent and release instructions, including the API dispatch steps, are in `AGENTS.md`.

## Documentation

Owners:

- `docs/ADMIN.md`: how Deen Studio works, the password gate, publishing and troubleshooting.
- `CREDENTIALS.local.md`: private list of live URLs, keys and release details. This file is ignored by git. Keep it safe.

Content:

- `docs/VERIFICATION-REPORT.md`: what was checked, what was removed, what still needs qualified scholarly review.
- `docs/CONTENT-SOURCES.md`: datasets, filters and source credits.

Build and release:

- `AGENTS.md`: complete guide for AI coding agents, including content rules, data pipelines, verification and releases. `CLAUDE.md` and `.github/copilot-instructions.md` point to it.
- `docs/ARCHITECTURE.md`: app structure and data flow.
- `docs/RELEASE.md`: release checklist.

Authored learning lessons, tajweed lessons, Hajj and Umrah guides and quizzes are marked pending review until a qualified Sunni scholar approves them. The app does not issue fatwas. For personal rulings, ask a qualified scholar.
