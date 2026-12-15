# Release checklist

## Before every web release

1. `npm run typecheck`
2. `npm run build`
3. Check `/`, `/quran/`, `/salah/`, `/adhkar/`, `/hadith/`, `/hajj/`, `/search/`, `/admin/`, `/download/` and `/offline/` in the browser at desktop and phone widths.
4. Confirm there is no horizontal scroll and no console error.
5. Confirm `public/app-config.json` has the right version, APK URL, size and SHA-256.
6. Deploy with `npx wrangler deploy` or let the GitHub workflow run after a push to `main`.

## Android release

1. Build the web export: `npm run build`.
2. Sync Capacitor: `npx cap sync android`.
3. Build the signed release APK from `android/`: `./gradlew assembleRelease`.
4. Register the APK: `node scripts/register-apk.mjs android/app/build/outputs/apk/release/app-release.apk`.
5. Rebuild the web export so the APK and updated config are in `out/`.
6. Deploy the Worker and assets.
7. Install the APK on an Android device and check: launch splash, dashboard, Quran reader and audio, prayer location permission, qibla, adhkar text to speech, hadith reader, offline launch, reminders permission and the download page link.

Signing files live at `android/keystore.properties` and the keystore file it points to. Both are ignored by git. Back up the keystore and passwords outside the repository. Every future update must be signed with the same key.

## Deen Studio setup after first deploy

Set Worker secrets (values are never stored in the repository):

```bash
npx wrangler secret put ADMIN_KEY
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put GITHUB_REPO
npx wrangler secret put GITHUB_ACTIONS_WORKFLOW
```

Then open `/admin/`, type the admin key, edit the release details and press Publish.

For GitHub Actions, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` only when cloud sync is enabled.

## Cloud sync

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Add the two `NEXT_PUBLIC_SUPABASE_*` secrets or `.env.local` values.
4. Sign up on `/auth/` and confirm that progress appears on a second device after signing in.

## Content review gate

Before a public release that presents the authored lessons, tajweed lessons, Hajj and Umrah guides or quizzes as reviewed, a qualified Sunni scholar must review them. Until then keep the pending review badges visible. Any hadith added outside the bundled datasets needs a reference and a grading from a recognized scholar before it is shown as authentic.
