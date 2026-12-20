# Working on Deen as an AI agent

This file is the operating guide for every AI coding agent that works on this repository. Read it fully before you change, build, verify, release or deploy anything. `CLAUDE.md` and `.github/copilot-instructions.md` point here.

## 1. What this project is

Deen is a daily worship companion for Muslims. One codebase ships to three targets:

1. Static website exported by Next.js (`output: "export"`, `trailingSlash: true`) to `out/`.
2. Same export served by the Cloudflare Worker `deen` and installable as a PWA.
3. Same export bundled into the Capacitor 8 Android app `com.deen.app`.

There is no backend database and no accounts. All user progress stays on the device in local storage (`deen-state-v1`). The live web app is at `https://deen.obiz.workers.dev/`.

Repository: `farazahmedshakeel/quran-app-sadaqah-for-our-entire-family-Faraz-Gianna` on GitHub.

The app has 8 interface languages: English (`en`), Urdu (`ur`), Arabic (`ar`), Spanish (`es`), Hindi (`hi`), French (`fr`), Italian (`it`) and Bangla (`bn`). All UI strings live in `src/lib/i18n.ts` and every key must exist in all 8 languages. Never let a language switch crash a page.

## 2. Non-negotiable content rules

- Quran text and font: the Arabic Quran text is the KFGQPC Uthmanic Hafs v3 text from `https://text.quran.ws/download?edition=hafs&format=txt` (6,236 ayahs). The Quran font is `public/fonts/UthmanicHafs-v3.0.ttf`, loaded in `src/app/globals.css` and preloaded in `src/app/layout.tsx`. Never show Quran text in another font, never alter the font file, and never change the Quran text by hand. Update it only through `scripts/build-data.py` and record the change in `scripts/verify-quran.mjs` checksums.
- Quranic adhkar entries carry `qpcHafs: true` and must use the exact v3 text. They use the Uthmanic Hafs font. Non-Quranic duas and hadith use Scheherazade New.
- Do not generate or synthesize Quran audio, and do not rewrite the Quran text or Saheeh International translation.
- Adhkar wording corrections are stored in `scripts/adhkar-text-overrides.json` and extra curated entries in `scripts/adhkar-extra-items.json`. Quranic overrides in `scripts/adhkar-qpc-overrides.json` are validated against the live v3 corpus by the build. If you correct a text, put the correction in the right JSON file, not only in the generated `public/data/adhkar.json`.
- Adhkar audio must be a real recording whose Arabic matches the entry. `scripts/build-adhkar-audio.mjs` refuses to finish if any entry has no verified match. Never fill a mismatch with a device voice or a different text.
- Authored lessons, tajweed lessons, Hajj and Umrah guides, quizzes and calendar notes stay marked pending scholarly review until a qualified Sunni scholar approves them. Do not add religious rulings, new acts of worship or ungraded hadith. Every hadith needs a reference and a recognized grading. The app does not issue fatwas.
- Do not use em dashes or en dashes in UI strings, docs or new text. Use plain words, commas, colons or parentheses. Simple English only.
- Keep credentials out of git and out of commits, issues and logs. Live keys, passwords and keystore details are in `CREDENTIALS.local.md`, which is gitignored. Never print its values. Never commit `.env*`, `android/keystore.properties`, the keystore file or `.scratch/`.
- Do not use AI generated images for religious content, fonts or icons. Artwork and icons are original SVG in `src/components` and `src/app`.
- Keep the Arabic-first, word-by-word Quran experience: Arabic first, then transliteration, then meaning, with word-by-word meanings from the KFGQPC v3 aligned tokens. Do not break the rule that word tokens rebuild the ayah.

## 3. Local setup and commands

Requirements: Node 22 or newer (24 works), npm, Python 3.12+ for data builds. On Windows use Git Bash with POSIX paths.

```bash
npm install
npm run dev            # http://127.0.0.1:3000
npm run typecheck      # tsc --noEmit
npm run verify:quran   # checksums + live quran.ws comparison (use --offline without network)
npm run build          # next build + scripts/fix-rsc-paths.mjs, output in out/
npm run data           # python scripts/build-data.py (only when changing bundled data)
```

Never edit files in `out/`; it is a build output. Do not commit `out/`, `node_modules/` or `.next/`.

Useful scripts:

| Script | What it does |
| --- | --- |
| `scripts/build-data.py` | Rebuilds Quran, tafsir, hadith, adhkar and `public/data/manifest.json` from credited sources and caches. Applies `scripts/adhkar-qpc-overrides.json`, `scripts/adhkar-text-overrides.json` and `scripts/adhkar-extra-items.json`. |
| `scripts/build-quran-words.mjs` | Fetches Quran.com word meanings and aligns Arabic tokens to the local KFGQPC v3 ayah text. Run after `build-data.py`. Requires `public/data/quran` to exist. |
| `scripts/build-adhkar-audio.mjs` | Matches every adhkar entry to a recording (OpenDua, Masnun Dua, Quran Alafasy). Strict Arabic matching; fails on any missing entry. |
| `scripts/verify-quran.mjs` | Verifies 6,236 ayahs, 77,429 word tokens, 40 Quranic adhkar entries, pinned SHA-256 checksums, basmala consistency and live equality with quran.ws. It also checks that every adhkar has a mapped URL, and when online that every unique adhkar audio URL and every reciter URL (1:1 and 2:255 for each reciter) returns an audio response. Any broken link fails the check. `--offline` skips the network checks. |
| `scripts/adhkar-qpc-overrides.json` | Exact v3 Arabic text for Quranic adhkar entries (40 keys). |
| `scripts/adhkar-text-overrides.json` | Wording corrections and full-verse fixes for existing entries. |
| `scripts/adhkar-extra-items.json` | Extra curated entries such as `dua-19b` (After Rising from Ruku). |
| `scripts/set-version.mjs` | Updates version in package.json, `src/lib/constants.ts`, `public/sw.js`, `public/app-config.json` and Android Gradle. |
| `scripts/register-apk.mjs` | Copies the release APK to `public/downloads/` and updates config with size, SHA-256 and URL. |
| `scripts/sync-android-assets.mjs` | Refreshes icons and splash screens and strips downloads from the Android bundle. |

Data rebuild order:

1. `npm run data` (creates `public/data/quran/*.json`, words source check, adhkar.json, manifest.json).
2. `node scripts/build-quran-words.mjs` only if you changed the API word data or alignment logic. It writes `public/data/words/*.json` aligned to the stored v3 Quran text.
3. `node scripts/build-adhkar-audio.mjs` after any adhkar text or audio change.
4. `npm run verify:quran`.

Temporary caches belong in `.scratch/` (gitignored): `hafs-v3.txt`, `UthmanicHafs-v3.0.ttf`, `opendua.json`, `masnun-all.json`, `masnun-ar/`, tafsir/hadith caches. `scripts/build-data.py` downloads and caches sources when a cache is missing. `build-adhkar-audio.mjs` fetches the OpenDua catalogue and rebuilds the Masnun cache from the pinned Masnun Dua commit if `.scratch` is empty. With no network, data rebuilds cannot run, but committed `public/data` is enough for the app build.

## 4. Updating Quran or adhkar data safely

When Quran text or adhkar text changes, `scripts/verify-quran.mjs` pins these expected values:

- `ayahs: 6236` (must never change)
- `words: 77429` (must never change; word tokens must rebuild every ayah)
- `qpcAdhkar`: currently 40
- `quranHash`, `wordsHash`, `adhkarHash`: SHA-256 of the sorted check lines in the script

If you intentionally change any pinned data, update the expected values in the same commit, and explain why in the commit message. Never weaken a check to hide a mismatch. The live check fetches the KFGQPC text from quran.ws and compares every ayah and every Quranic adhkar entry. If the live source changes upstream, do not silently accept it: review, update data through the builders, recompute checksums and note the reason.

Adhkar audio sources and pinned revisions:

- OpenDua Hisn al-Muslim audio: `https://audio.opendua.org/hisn/v0.0.3/OD-*.mp3` (CC BY 4.0, Muhammad Jumah).
- Masnun Dua: `https://cdn.jsdelivr.net/gh/islamicapi/masnun-dua@2c01b283e64934dadfc15d83b447e8e2755d1f9e/audio/{id}.mp3`. Do not use moving branches. Known missing files (919, 997, 630, 982, 621) must stay avoided.
- Quran ayah audio for adhkar: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/{globalAyah}.mp3`.

Reciters live in `public/data/quran/index.json` and in `scripts/build-data.py`. There are 8: `alafasy` (islamic.network), `abdulbasit` (EveryAyah), `maher` (islamic.network), `yasser` (EveryAyah), `sudais` (EveryAyah), `minshawi` (islamic.network), `shatri` (islamic.network), `husary` (islamic.network). URL templates use `{ayah}` or `{surah}`/`{ayah3}`/`{surah3}` placeholders, handled by `ayahAudioUrl` in `src/lib/data.ts`. Test any new or changed reciter URL for both `1:1` and `2:255` before release (HTTP 200).

## 5. Qibla and prayer

Qibla bearing from `adhan` is already correct relative to true north. The compass sensor reports magnetic heading. `src/lib/prayer.ts` provides `getMagneticDeclination(lat, lng)` using `geomagnetism` (WMM 2025 model, valid to 2029) and `magneticToTrueHeading`. `src/app/salah/page.tsx` must convert the raw sensor heading to true heading with the declination for the user's location before comparing to the qibla bearing. Do not remove the declination step or hardcode a declination value. `salah.qiblaMagnetic` in all 8 languages explains this to the user.

## 6. i18n

- Edit `src/lib/i18n.ts` for UI text. Add or change every key in all 8 language blocks.
- Use natural, simple wording. Never use em or en dashes. Keep interpolation tokens like `{size}` intact.
- After changing i18n, run `npm run typecheck` and `npm run build`. If you can, open the page and switch languages to confirm no page crashes.
- The language selector and stored language must never throw, including on first load and on pages with data loading.

## 7. Build, preview and verification

Minimum checks for any change:

```bash
npm run typecheck
npm run verify:quran
npm run build
```

`verify:quran` needs the network for the quran.ws comparison and audio link checks. It tests all unique adhkar audio URLs and 2 sample ayah URLs for each reciter. Use `node scripts/verify-quran.mjs --offline` only when there is no network; this skips those checks.

For UI changes, start a dev server or preview (for example `npm run dev` on `127.0.0.1:3000` or serve `out/`) and look at the changed page at desktop and phone widths. Check `/quran/` (KFGQPC v3 text, Uthmanic Hafs font, all 8 reciters selectable, word by word opens), `/adhkar/` (audio notice says all 177 entries have a real recording; travel dua and other corrected entries play the matched recording), `/salah/` (qibla note mentions magnetic north converted to true north) and `/settings/` (reciter help mentions both CDNs). Confirm there is no horizontal scroll and no console error.

Limits of automated checks: there is no Android emulator or hardware in the coding environment. Compass sensor behavior, APK install, restored reminders, native audio playback and real-device geolocation cannot be verified by code alone. Say so clearly in your report. Never claim a UI result you did not view.

Tests or screenshots for routine changes are not required unless the task asks for them. Do not run broad unrelated suites. When a check fails, fix the cause, do not weaken the check.

## 8. Git workflow

- Work on `main`. Never force push. Keep commits focused and use a clear sentence: what changed and why.
- Before committing, review `git status` and `git diff --stat`. Make sure `.scratch/`, `CREDENTIALS.local.md`, `.env*`, keystores, `out/`, `node_modules/` and `.next/` are not staged.
- Commit locally only for changes you made. Do not commit other people's uncommitted work unless the user asked. Do not push to a different branch or open a pull request unless asked.

## 9. Web deploy and Android release

Web deploy is automatic: a push to `main` (or a manual run of `.github/workflows/deploy.yml`) runs `npm ci`, `verify:quran` (text, adhkar audio URLs and reciter URLs), `npm run build` and `npx wrangler deploy` to Cloudflare Workers. The live site is `https://deen.obiz.workers.dev/`. Do not run `wrangler deploy` locally unless the user asks; do not put the Cloudflare token in git.

Android release is manual via GitHub Actions `.github/workflows/android-release.yml`. It runs `scripts/set-version.mjs <version>`, `verify:quran`, build, `cap sync`, Android icons, signed Gradle release APK, `register-apk.mjs` and commits `release: Deen Android <version>` to `main`, which triggers the web deploy.

Preferred way for an agent to dispatch it:

1. Get a token from the local Git credential helper without printing it (Git Bash):
   ```bash
   TOKEN=$(printf 'protocol=https\nhost=github.com\n\n' | GCM_INTERACTIVE=never git credential fill | sed -n 's/^password=//p')
   ```
   If the helper returns a username with no password, get a token with repo and workflow scope from `CREDENTIALS.local.md` (read it without echoing values).
2. Dispatch the workflow through the GitHub API with `version`, `notes` (one item per line) and `notify_message`:
   ```bash
   curl -s -X POST \
     -H "Authorization: Bearer $TOKEN" \
     -H "Accept: application/vnd.github+json" \
     "https://api.github.com/repos/farazahmedshakeel/quran-app-sadaqah-for-our-entire-family-Faraz-Gianna/actions/workflows/android-release.yml/dispatches" \
     -d '{"ref":"main","inputs":{"version":"1.0.18","notes":"...","notify_message":"..."}}'
   ```
   Use Node or a file for the JSON body if notes contain quotes or newlines.
3. Poll the Actions runs list for workflow `android-release.yml` until the new run completes. The verify step checks the Quran text, all adhkar audio URLs and all reciter URLs before building. If it fails, read the failed job log, fix the cause on `main`, push and dispatch again. Never bypass the signing or verify steps.
4. After success, run `git fetch origin && git pull --ff-only origin main` so the local tree has the release commit, APK, updated `public/app-config.json` and version files.
5. Update `CREDENTIALS.local.md` with the new version, release date, APK URL, size and SHA-256. Keep the file out of git.
6. Verify live: `https://deen.obiz.workers.dev/` loads, `/app-config.json` shows the new version and matching APK URL, the APK in `/downloads/` downloads with the same size and SHA-256, and the new pages/data are served. Check `/quran/`, `/adhkar/` and `/salah/` after deploy.

Manual fallback for Android (only if Actions is unavailable): requirements JDK 21, Android SDK platform 36, build tools 36.0.0. Run `npm run build`, `npx cap sync android`, `node scripts/sync-android-assets.mjs`, `cd android && ./gradlew assembleRelease`, `node scripts/register-apk.mjs android/app/build/outputs/apk/release/app-release.apk --version X.Y.Z`, `npm run build`, then deploy. The signing keystore and `android/keystore.properties` must stay ignored by git; the same key must sign every future update. Back up the keystore outside the repo.

Release secrets are GitHub repository secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and Cloudflare Worker secrets (`ADMIN_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_ACTIONS_WORKFLOW`). Values are never stored in the repository. Do not print or commit them.

Before a release, bump nothing by hand: `set-version.mjs` in the workflow updates `package.json`, `src/lib/constants.ts`, `public/sw.js`, `public/app-config.json` and Android versionCode/versionName. The current release line is 1.0.x; check `package.json` for the latest version and use the next patch version.

## 10. Documentation map

- `README.md`: project overview, local development, stack, deploy basics.
- `AGENTS.md`: this guide.
- `docs/ARCHITECTURE.md`: routes, state, data pipeline, worker, Android packaging.
- `docs/CONTENT-SOURCES.md`: datasets, filters, credits, fonts, audio.
- `docs/RELEASE.md`: release checklist and troubleshooting.
- `docs/VERIFICATION-REPORT.md`: audit results, corrections, limits and what needs scholarly review.
- `docs/ADMIN.md`: Deen Studio owner guide.
- `CREDENTIALS.local.md` (gitignored, local only): live URLs, keys and release details. Never commit or print it.

When you change data sources, scripts, fonts, workflow steps, verification checks or release flow, update this file and the matching docs in the same change.

## 11. Next.js upgrade reminders

<!-- BEGIN:nextjs-agent-upgrade -->

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
