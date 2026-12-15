# Deen verification report

Date: 15 December 2026

## 1. Purpose and limits

This report records what was checked in Deen, what was removed, what was corrected and what still needs qualified scholarly review. It is an engineering and source audit. It is not a fatwa and it is not a scholarly certification of every narration.

The app separates three kinds of content:

1. Bundled scripture and narrations with source references: Quran, tafsir, hadith and adhkar.
2. Authored study material: learning lessons, tajweed lessons, Hajj and Umrah guides, quizzes and calendar notes. These display a pending review badge until a qualified Sunni scholar approves them.
3. Calculated values: prayer times and qibla direction from the `adhan` library and device coordinates.

## 2. Quran and tafsir

| Item | Result |
| --- | --- |
| Surahs | 114 |
| Ayahs | 6,236 |
| Tafsir entries | 6,231 |
| Tafsir edition | Al-Mukhtasar, English |
| Translation | Saheeh International |
| Arabic text | QPC Hafs from the quran-json source |

Checks:

- The build validates that Arabic, transliteration and translation arrays load for all 114 surahs.
- The five ayahs without a tafsir entry are shown with a clear notice instead of invented text.
- Every Quran reference in authored content and calendar notes was resolved against the bundled surah data. Result: 18 references checked, 0 missing.

## 3. Hadith library

Source: HadithsJSONFormat, which states that its texts, references and gradings follow the sunnah.com editions used by the dataset, including al-Albani and Darussalam grades. The app does not add narrations to this library.

| Collection | Kept | Excluded by filter |
| --- | ---: | ---: |
| Sahih al-Bukhari | 7,277 | 0 |
| Sahih Muslim | 7,459 | 0 |
| Sunan Abi Dawud | 4,012 | 1,264 |
| Jami' at-Tirmidhi | 3,097 | 956 |
| Sunan an-Nasa'i | 5,344 | 424 |
| Sunan Ibn Majah | 3,185 | 1,160 |
| Forty Hadith of Imam Nawawi | 42 | 0 |
| Riyad as-Salihin | 1,878 | 18 |
| Total | 32,294 | 3,822 |

Filter rules in `scripts/build-data.py`:

- Sahih al-Bukhari and Sahih Muslim are kept in full.
- The four Sunan collections keep only narrations whose source grade contains Sahih or Hasan and does not contain weakness wording such as da'if, weak, munkar, batil or fabricated.
- Forty Hadith of Imam Nawawi is kept in full.
- Riyad as-Salihin drops entries marked weak or fabricated in the source.
- Grade fields that only contained commentary or a reference were cleared, so a reference cannot appear in a grade slot.
- A post-build scan of all kept narrations found 0 entries whose grade contains weak, da'if, mawdu', fabricated, munkar, batil, rejected or gharib wording.

Important limit: keeping the Sahihayn in full and filtering the other collections relies on the gradings published in the source dataset. No new isnad study was performed for all 32,294 narrations. Displaying a reference and grading from the dataset is attribution to that dataset and its cited graders, not an independent authentication by this project.

## 4. Adhkar and duas

Source: Daily Adhkar & Duas JSON Dataset (179 raw entries: 65 adhkar and 114 duas).

| Item | Result |
| --- | --- |
| Raw entries | 179 |
| Excluded | 4 |
| Curated entry added | 1 |
| Final entries | 176 |
| Categories | 18 |
| Entries without Arabic, translation or reference | 0 |

Excluded entries and reasons, recorded in `public/data/adhkar.json`:

1. `dhikr-37`, Tahlil ten times after Fajr and Maghrib. The source notes a difference of grading: at-Tirmidhi graded it hasan sahih while al-Albani graded it da'if (Jami' at-Tirmidhi 3474). Excluded because the user requested no doubtful narrations.
2. `dhikr-22`, Hasbiyallahu seven times in the morning, a statement of Abu ad-Darda'. The source notes disputed grading; al-Albani graded it mawdu' and others graded the chain hasan (Sunan Abi Dawud 5081). Excluded because of the reported fabrication grading.
3. `dhikr-63`, the evening copy of the same Hasbiyallahu narration. Excluded for the same reason.
4. `dua-8`, the longer entering the home dua. The chain of Sunan Abi Dawud 5096 is graded weak by al-Albani. Excluded.

Curated addition: `dhikr-curated-entering-home`, saying `Bismillah` when entering the home, from Sahih Muslim 2018a. The grading text cites Jabir ibn Abdullah and was checked against a second source.

Reference audit for the 176 kept entries:

- 154 unique reference strings.
- All reference collections are Sunni: Quran, Sahih Muslim, Sunan Abi Dawud, Sahih al-Bukhari, Jami' at-Tirmidhi, Sunan Ibn Majah, Sunan an-Nasa'i, Musnad Ahmad, Sahih Ibn Hibban, Muwatta Malik and Al-Adab al-Mufrad.
- A scan for Shia source names such as al-Kafi, Bihar al-Anwar, Nahj al-Balagha, Man la yahduruhu al-Faqih, al-Saduq, al-Kulayni, al-Mufid, al-Tusi and Majlisi found no matches in adhkar references.
- A scan for weak, da'if, mawdu', fabricated, munkar and batil wording in kept entries found no matches.
- Every entry has a reference, Arabic text and English translation.

Important limit: entries that cite Musnad Ahmad, Sahih Ibn Hibban, Muwatta Malik or Al-Adab al-Mufrad were not individually matched to the bundled hadith library, which does not contain those collections. Their source references are shown as given by the dataset. A qualified scholar should still review the full adhkar list, translations and repeat counts.

## 5. Authored content audit

Counts at review date:

- Learning: 13 lessons across 13 subjects.
- Tajweed: 8 lessons.
- Hajj and Umrah: 2 step guides with duas, checklists, tips and common mistakes.
- Quizzes: 6 quizzes with 42 questions and explanations.
- Calendar notes: event descriptions for Ramadan, the last ten nights, Eid, Shawwal, Dhul Hijjah, Arafah, Ashura and white days.

Reference cross-check:

- A script extracted every Quran and hadith reference from authored content and checked it against the bundled data.
- Final result: 18 Quran references checked, 0 invalid. 44 hadith references checked, 0 unresolved. References added to calendar notes were also checked. The script was updated to include `src/lib/calendar.ts` before the final run.

Corrections made during verification:

1. Learning lesson `finance-wealth-as-trust` listed Jami' at-Tirmidhi 1209. The source grades that narration Da'if (Darussalam). It was removed. The lesson now cites Sahih al-Bukhari 2079 and Sahih al-Bukhari 2072 for honest trade and earning.
2. Learning lesson `names-and-attributes` listed Jami' at-Tirmidhi 3507 for the narration of the ninety-nine names. The dataset entry did not carry a clear grade label. It was replaced with Sahih Muslim 2677.
3. The leaving-home quiz cited Jami' at-Tirmidhi 3426 in addition to Sunan Abi Dawud 5095. The Tirmidhi entry had no grade in the dataset, so the reference was reduced to Sunan Abi Dawud 5095, which is graded Sahih in the bundled library.
4. The Hajj guide used the narration "The best dua is the dua of the day of Arafah" from Jami' at-Tirmidhi 3585. Gradings differ and one major edition grades it Da'if. To avoid presenting a disputed narration as established, the Arafah dua card was changed to the tahlil `La ilaha illallahu wahdahu la sharika lah...` with Sahih al-Bukhari 6403 and Sahih Muslim 2691, and the checklist wording was changed to match.
5. Calendar hadith descriptions for Ashura, Shawwal, Dhul Hijjah, Arafah and Laylat al-Qadr were given explicit references: Sahih al-Bukhari 2004, Jami' at-Tirmidhi 754, Sahih Muslim 1164a, Sahih al-Bukhari 969, Sahih Muslim 1162a and Quran 97:3.
6. The unused `src/content/books.ts` file was removed so no unreviewed content is shipped without a screen.

Checks for unauthorised innovation and sectarian content:

- Authored content was reviewed for acts presented as required worship without evidence. The guides describe the rites of Hajj and Umrah, prayer, fasting and adhkar as generally practiced in Sunni Islam. The app does not prescribe new festivals, new rituals or saint veneration.
- Authored content notes where scholars differ, for example prayer calculation methods and moon sighting, and it does not force one view as the only valid view.
- The finance lesson tells readers to consult qualified specialists for personal financial matters. Hajj guidance tells readers to follow their local scholars and official Hajj authorities where procedures vary.
- No authored text was found that presents a weak or fabricated narration as authentic after the corrections above.

Important limit: the authored lessons, tajweed lessons, Hajj and Umrah guides, quizzes and calendar notes are still marked `pending` review. They are study summaries written for this app and have not been certified by a qualified Sunni scholar. They should be reviewed by a scholar before the app presents them as reviewed material.

## 6. Prayer times, qibla and calendar calculations

- Prayer times use the `adhan` library. The user selects a calculation method and Asr madhab (Shafi'i, Maliki, Hanbali or Hanafi). The app states that local mosque timings and high latitude rules can differ.
- Qibla direction is calculated from device coordinates to the Kaaba with the `qibla` function in the `adhan` library and drawn on a custom compass. Location is optional and stays on the device unless the user turns on cloud sync.
- The Hijri calendar uses the browser `Intl` Umm al-Qura calendar with a user adjustable day offset of plus or minus two days. The offset control is shown because moon sighting and local authority dates can differ.
- None of these calculated values is presented as revelation or as a binding fatwa.

## 7. Copy checks

- Source scan for em dash and en dash characters in `src`: 0 matches.
- Scan for litotes patterns such as "not only", "not merely", "no small", "not uncommon", "not without" and "not bad": matches were rewritten. The final scan found none.
- Background pills use neutral surfaces and coloured text. This is implemented in the design tokens and checked in the shared CSS.
- No third party icon library is used. All icons, marks, ornaments and diagrams are original SVG.

## 8. Build and runtime checks performed

- `npm run typecheck`: passed.
- `npm run build`: passed. Static export produced 22 routes.
- Browser check at 1280 px width for all 19 routes: each route rendered its expected heading, had no console error and no horizontal overflow.
- Adhkar page initially crashed with a maximum update depth error from unstable Zustand selector fallbacks. The selectors now use stable module level fallbacks. After the fix, `/adhkar/` loaded with no console error and no overflow.
- Tooltips were causing a 36 px horizontal overflow on desktop because hidden bubbles stayed in layout. Bubbles now render only on hover or focus, tooltips at the right edge align to the right, and the shell clips horizontal overflow. After the fix, measured `scrollWidth` equalled `innerWidth`.
- The brand header subtitle was stacking beside the wordmark instead of below it. The header layout was corrected.
- Mobile browser check at 390 px width for home, Quran, adhkar, salah, Hajj and Studio: no horizontal overflow.
- Android release APK built with JDK 21, Android SDK 36 and Gradle 8.14.3. `apksigner` verifies the v2 signature. `aapt2` badging confirms package `com.deen.app`, version name `1.0.0`, label `Deen` and permissions for internet, location, notifications, boot completed and exact alarms. The registered APK is 20,199,242 bytes with SHA-256 `09c57f754fce1052216b3c31db80f45328ca8eecd34160730351bbe8123d6042`. The live download matches that size and hash and contains no nested copy of itself.
- The APK was not installed on a physical Android device or emulator during this audit. On-device checks of the splash screen, permissions, reminders, text to speech and audio playback remain for the release checklist.
- Live site check after deploy at `https://deen.obiz.workers.dev`: home and download pages loaded at 390 px and 1280 px with no console error and no horizontal overflow. `/api/health` reports `studio: true`, `github: false`, `workflow: false`. Studio publishing waits for GitHub secrets.

## 9. What still needs human review before public religious use

1. A qualified Sunni scholar should review the authored learning lessons, tajweed lessons, Hajj and Umrah guides, quiz questions and explanations. Remove the pending badge only after approval.
2. A scholar should sample or review the adhkar translations, repeat counts and references that come from the third party dataset, especially entries from collections outside the bundled hadith library.
3. The dataset gradings should be spot checked against the cited printed or online editions if the app is used as a primary reference.
4. Prayer times and qibla should be checked in the user's city against the local mosque and a trusted local authority.
5. Any future hadith or dua added to the app must carry a reference and a recognized grading before it is merged.

## 10. Sign-off statement

Within the limits above, the shipped data pipeline excludes narrations and adhkar marked weak or fabricated by its cited sources, resolves the references used in authored content, avoids Shia source collections in adhkar, adds citations to calendar notes and displays pending review badges on authored material. The project does not claim that this engineering audit replaces review by qualified scholars.
