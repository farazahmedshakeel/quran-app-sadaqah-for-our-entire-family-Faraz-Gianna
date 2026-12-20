# Instructions for Claude and other AI agents

Read `AGENTS.md` at the repository root first. It is the single source of truth for content rules, data builds, verification, git workflow and the Android and web release process.

Quick summary:

- Quran Arabic text and font are KFGQPC Uthmanic Hafs v3. Do not edit them by hand. Use `scripts/build-data.py`, `scripts/build-quran-words.mjs`, `scripts/build-adhkar-audio.mjs` and `npm run verify:quran`.
- Adhkar corrections live in `scripts/adhkar-text-overrides.json`, `scripts/adhkar-extra-items.json` and `scripts/adhkar-qpc-overrides.json`.
- Qibla uses `geomagnetism` magnetic declination to convert the compass heading to true north in `src/lib/prayer.ts` and `src/app/salah/page.tsx`. Do not revert that.
- i18n has 8 languages in `src/lib/i18n.ts`. No em or en dashes. Never crash on language switch.
- Run `npm run typecheck`, `npm run verify:quran` and `npm run build` before saying a change is done.
- Web deploy is automatic on push to `main`. Android release is dispatched through `.github/workflows/android-release.yml` with `version`, `notes` and `notify_message`. Follow the exact API steps in `AGENTS.md` section 9.
- Never commit or print secrets. `CREDENTIALS.local.md`, `.scratch/`, keystores and `.env*` are local only.
- Do not claim UI or device checks you did not perform. There is no Android hardware or emulator in the coding environment.
