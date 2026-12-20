# Release checklist

For full agent instructions, including the exact GitHub API dispatch commands, read `AGENTS.md` at the repository root.

## Before every web release

1. `npm run typecheck`
2. `npm run verify:quran` (checks checksums, compares all ayahs plus Quranic adhkar with the live KFGQPC Uthmanic Hafs v3 file, and checks that every unique adhkar audio URL and every reciter URL for 1:1 and 2:255 returns audio; use `--offline` only when there is no network)
3. `npm run build`
4. Check `/`, `/quran/`, `/salah/`, `/adhkar/`, `/hadith/`, `/hajj/`, `/search/`, `/settings/`, `/admin/`, `/download/` and `/offline/` in the browser at desktop and phone widths.
5. On `/quran/`, confirm the KFGQPC Uthmanic Hafs v3 text renders in the Uthmanic font, all 8 reciters are listed and the audio URL for the selected reciter works, and Word by word opens with tokens matching the ayah.
6. On `/adhkar/`, confirm the audio notice shows all 177 entries have a real recording and the corrected entries (for example Travel dua `dua-34`, After Rising from Ruku `dua-19b`, `dua-90`, `dua-111`) play a matching recording.
7. On `/salah/`, confirm the qibla note explains that the compass magnetic heading is converted to true north using the location. On a real phone, test outdoor calibration and compare the compass direction with a known qibla direction.
8. Confirm there is no horizontal scroll and no console error.
9. Confirm `public/app-config.json` has the right version, APK URL, size and SHA-256.
10. Deploy by pushing to `main` (the automatic workflow runs verify, build and `wrangler deploy`), or run `npx wrangler deploy` locally if the user asks.

## Android release

### Automated release (preferred)

Use `.github/workflows/android-release.yml`. It needs repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.

1. Make sure the changes are committed and pushed to `main`.
2. Dispatch the workflow with:
   - `version`: the next version, for example `1.0.18` (check `package.json` for the current version).
   - `notes`: release notes, one item per line.
   - `notify_message`: short update notice for installed apps.
   Use the GitHub API steps in `AGENTS.md` section 9 with a token from the local Git credential helper or `CREDENTIALS.local.md`, never printing the token.
3. Wait for the workflow to succeed. It runs `set-version.mjs`, `verify:quran` (including the adhkar and reciter audio URL checks), `npm run build`, `npx cap sync android`, asset sync, signed Gradle release, `register-apk.mjs` and commits `release: Deen Android <version>` to `main`. A failed run must be fixed and dispatched again; never skip verification or signing. If a recording link is broken, update the audio mapping or source, rebuild with `scripts/build-adhkar-audio.mjs`, and run `npm run verify:quran` before releasing again.
4. Pull the release commit locally: `git fetch origin && git pull --ff-only origin main`.
5. Update `CREDENTIALS.local.md` with the version, date, APK URL, byte size and SHA-256. Keep that file out of git.
6. Confirm the live site `https://deen.obiz.workers.dev/` serves the new version, `/app-config.json` matches the new release, the `/downloads/` APK size and SHA-256 match, and the changed pages and data load.

### Manual fallback

1. Build the web export: `npm run build`.
2. Sync Capacitor: `npx cap sync android`.
3. Build the signed release APK from `android/`: `./gradlew assembleRelease`. Requirements: JDK 21 and Android SDK platform 36 with build tools 36.0.0.
4. Register the APK: `node scripts/register-apk.mjs android/app/build/outputs/apk/release/app-release.apk --version X.Y.Z --notes "..." --notify "..."`.
5. Rebuild the web export so the APK and updated config are in `out/`.
6. Deploy the Worker and assets.

Signing files live at `android/keystore.properties` and the keystore file it points to. Both are ignored by git. Back up the keystore and passwords outside the repository. Every future update must be signed with the same key.

## On-device checks after installing the APK

Launch splash, dashboard, Quran reader and audio with each reciter, word by word, prayer location permission, qibla compass outdoors (magnetic heading converted to true north), adhkar audio on a corrected entry, hadith reader, offline launch, reminders permission and the download page link. These checks need real Android hardware and cannot be done by code or build alone.

## Deen Studio setup after first deploy

Set Worker secrets (values are never stored in the repository):

```bash
npx wrangler secret put ADMIN_KEY
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put GITHUB_REPO
npx wrangler secret put GITHUB_ACTIONS_WORKFLOW
```

Then open `/admin/`, type the admin key, edit the release details and press Publish.

For GitHub Actions, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Accounts

Deen has no accounts and no sign in. All progress stays on the device.

## Content review gate

Before a public release that presents the authored lessons, tajweed lessons, Hajj and Umrah guides or quizzes as reviewed, a qualified Sunni scholar must review them. Until then keep the pending review badges visible. Any hadith added outside the bundled datasets needs a reference and a grading from a recognized scholar before it is shown as authentic.
