# Copilot instructions for Deen

Follow `AGENTS.md` at the repository root. It contains the complete rules for working on this repository.

Key points:

- The Quran uses KFGQPC Uthmanic Hafs v3 text and `public/fonts/UthmanicHafs-v3.0.ttf`. Change Quran or adhkar data only through the scripts, then run `npm run verify:quran`.
- Keep adhkar text corrections in `scripts/adhkar-text-overrides.json` and `scripts/adhkar-extra-items.json`, not only in generated JSON.
- Keep adhkar audio matched by Arabic text through `scripts/build-adhkar-audio.mjs`; it fails when any entry has no recording.
- Qibla converts magnetic compass headings to true north with `geomagnetism` in `src/lib/prayer.ts`. Keep that conversion.
- Add UI strings to all 8 languages in `src/lib/i18n.ts`, with no em or en dashes.
- Run `npm run typecheck`, `npm run verify:quran` and `npm run build` as the minimum checks.
- Release and deploy steps, including GitHub Actions dispatch and post-release checks, are in `AGENTS.md` section 9. Never commit or print credentials.
