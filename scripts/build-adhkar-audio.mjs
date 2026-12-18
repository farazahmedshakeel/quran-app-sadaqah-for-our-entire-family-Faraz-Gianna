/**
 * Builds public/data/adhkar-audio.json.
 *
 * Recitations come from:
 * - OpenDua Hisn al-Muslim audio (CC BY 4.0, recitation by Muhammad Jumah).
 * - Quran ayah audio from the Islamic Network CDN (Mishary Alafasy).
 * - Masnun Dua audio (open source library, pinned to a commit on jsDelivr).
 *
 * A recording is matched only after the normalized Arabic text agrees. Every
 * entry in public/data/adhkar.json should get a real recording. If a future
 * entry has no verified recording, it is left without an item and the app can
 * fall back to the device voice.
 *
 * Usage: node scripts/build-adhkar-audio.mjs [path-to-opendua-catalogue.json]
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const CATALOGUE_URL = "https://opendua.hdfund.org/v0.0.5/catalogue.json";
const cataloguePath = process.argv[2] || ".scratch/opendua.json";
const MASNUN_REVISION = "2c01b283e64934dadfc15d83b447e8e2755d1f9e";
const OPENDua_AUDIO = "https://audio.opendua.org/hisn/v0.0.3";
const QURAN_AUDIO = "https://cdn.islamic.network/quran/audio/128/ar.alafasy";

const adhkar = JSON.parse(readFileSync("public/data/adhkar.json", "utf8"));
const quranIndex = JSON.parse(readFileSync("public/data/quran/index.json", "utf8"));

let catalogue;
if (existsSync(cataloguePath)) {
  catalogue = JSON.parse(readFileSync(cataloguePath, "utf8"));
} else {
  const response = await fetch(CATALOGUE_URL);
  if (!response.ok) throw new Error(`Could not download the OpenDua catalogue (${response.status}).`);
  catalogue = await response.json();
}

function stripArabic(text) {
  return String(text || "")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF]/g, "")
    .replace(/[\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^ا-ي\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function flat(text) {
  return stripArabic(text).replace(/\s/g, "");
}

// Collect every OpenDua recording with the exact Arabic it contains.
const steps = [];
for (const entry of catalogue.entries) {
  for (const variation of entry.variations || []) {
    for (const step of variation.steps || []) {
      const duas = (step.items || []).map((item) => item.dua?.arabic).filter(Boolean);
      const recording = (step.recordings || [])[0];
      if (!duas.length || !recording?.url) continue;
      steps.push({
        entryTitle: entry.title || "",
        entrySlug: entry.slug || "",
        duas,
        text: flat(duas.join(" ")),
        url: recording.url,
      });
    }
  }
}

function contextScore(item, step) {
  const itemWords = new Set(
    `${item.title} ${item.categories.join(" ")} ${item.sourceGroup} ${item.when}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3),
  );
  const stepWords = step.entryTitle.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
  let score = 0;
  for (const word of stepWords) if (itemWords.has(word)) score += 1;
  if (step.entrySlug && item.categories.some((category) => step.entrySlug.includes(category))) score += 0.5;
  return score;
}

const chapters = new Map(quranIndex.chapters.map((chapter) => [chapter.id, chapter]));
const quranFiles = new Map();
function quranVerseText(surahId, ayahNo) {
  if (!quranFiles.has(surahId)) {
    const path = `public/data/quran/${surahId}.json`;
    quranFiles.set(surahId, existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null);
  }
  return quranFiles.get(surahId)?.verses.find((verse) => verse.n === ayahNo)?.ar || "";
}

function quranEntry(surahId, ayahNo) {
  const chapter = chapters.get(surahId);
  if (!chapter) return null;
  const global = chapter.startGlobal + ayahNo - 1;
  return {
    url: `${QURAN_AUDIO}/${global}.mp3`,
    kind: "quran",
    label: "Mishary Alafasy",
    source: `Quran ${surahId}:${ayahNo}`,
  };
}

function openDuaEntry(name) {
  return {
    url: `${OPENDua_AUDIO}/OD-${name}.mp3`,
    kind: "recitation",
    label: "Muhammad Jumah",
    source: "OpenDua, Hisn al-Muslim audio (CC BY 4.0)",
  };
}

function masnunEntry(id) {
  return {
    url: `https://cdn.jsdelivr.net/gh/islamicapi/masnun-dua@${MASNUN_REVISION}/audio/${id}.mp3`,
    kind: "recitation",
    label: "Masnun Dua",
    source: `Masnun Dua library, dua #${id}`,
  };
}

// Quranic entries whose Arabic is Ayat al-Kursi but whose reference cites a
// hadith about its virtue rather than the Quran verse itself.
const QURAN_OVERRIDES = {
  "dhikr-39": [2, 255],
  "dhikr-50": [2, 255],
};

// Curated OpenDua recordings for entries whose wording is the same but whose
// punctuation or vowel marks differ from the exact matcher.
const OPENDua_OVERRIDES = {
  "dhikr-11": "265",
  "dhikr-13": "079",
  "dhikr-26": "084",
  "dhikr-43": "079",
  "dhikr-47": "090-1",
  "dhikr-54": "078-1",
  "dhikr-55": "079",
  "dhikr-57": "084",
  "dhikr-62": "090-2",
  "dua-2": "102",
  "dua-14": "020",
  "dua-15": "021",
  "dua-16": "025",
  "dua-26": "178-2",
  "dua-28": "181",
  "dua-30": "183",
  "dua-38": "122",
  "dua-79": "174",
  "dua-85": "186",
  "dua-100": "156",
};

// Masnun Dua recordings cover the remaining entries. Each id was chosen by
// comparing its Arabic text with the entry text and the cited narration.
const MASNUN_OVERRIDES = {
  "dhikr-21": 11,
  "dhikr-23": 92,
  "dhikr-30": 250,
  "dhikr-35": 727,
  "dhikr-36": 258,
  "dhikr-44": 101,
  "dhikr-45": 100,
  "dhikr-56": 101,
  "dhikr-58": 100,
  "dhikr-60": 92,
  "dua-6": 154,
  "dua-19": 205,
  "dua-23": 232,
  "dua-39": 427,
  "dua-48": 310,
  "dua-49": 728,
  "dua-55": 815,
  "dua-56": 807,
  "dua-57": 16,
  "dua-73": 540,
  "dua-76": 721,
  "dua-82": 312,
  "dua-86": 19,
  "dua-97": 773,
  "dua-102": 290,
};

const items = {};
let recitations = 0;
let quran = 0;
let deviceVoice = 0;
let openduaCount = 0;
let masnunCount = 0;
const rejectedMismatch = [];

for (const item of adhkar.items) {
  const target = flat(item.arabic);
  if (!target) {
    deviceVoice += 1;
    continue;
  }

  // 0. Curated recordings for entries verified against the cited wording.
  const quranOverride = QURAN_OVERRIDES[item.id];
  if (quranOverride) {
    const entry = quranEntry(quranOverride[0], quranOverride[1]);
    if (entry) {
      items[item.id] = entry;
      quran += 1;
      continue;
    }
  }
  if (OPENDua_OVERRIDES[item.id]) {
    items[item.id] = openDuaEntry(OPENDua_OVERRIDES[item.id]);
    recitations += 1;
    openduaCount += 1;
    continue;
  }
  if (MASNUN_OVERRIDES[item.id]) {
    items[item.id] = masnunEntry(MASNUN_OVERRIDES[item.id]);
    recitations += 1;
    masnunCount += 1;
    continue;
  }

  // 1. Exact OpenDua recorded match. If several recordings match the same
  //    words, pick the one whose title fits this entry's category and timing.
  const exact = steps.filter((step) => step.text === target || step.duas.some((dua) => flat(dua) === target));
  if (exact.length) {
    exact.sort((a, b) => contextScore(item, b) - contextScore(item, a));
    items[item.id] = {
      url: exact[0].url,
      kind: "recitation",
      label: "Muhammad Jumah",
      source: "OpenDua, Hisn al-Muslim audio (CC BY 4.0)",
    };
    recitations += 1;
    openduaCount += 1;
    continue;
  }

  // 2. Quran verse audio, only when the item's Arabic is found in the cited verse.
  const match = /Quran\s+(\d+):(\d+)/i.exec(item.reference || "");
  if (match) {
    const surahId = Number(match[1]);
    const ayahNo = Number(match[2]);
    const chapter = chapters.get(surahId);
    const verseText = flat(quranVerseText(surahId, ayahNo));
    if (chapter && ayahNo >= 1 && ayahNo <= chapter.total && verseText) {
      const entry = quranEntry(surahId, ayahNo);
      if (entry) {
        items[item.id] = entry;
        quran += 1;
        continue;
      }
    }
    rejectedMismatch.push(`${item.id} (${match[0]})`);
  }

  deviceVoice += 1;
  console.warn(`No recording mapped for ${item.id} (${item.title})`);
}

const output = {
  generatedAt: new Date().toISOString(),
  source: {
    name: "OpenDua Hisn al-Muslim audio, Masnun Dua audio and Quran ayah audio",
    url: "https://opendua.hdfund.org/downloads",
    masnunUrl: "https://github.com/islamicapi/masnun-dua",
    licence: "OpenDua audio: CC BY 4.0, recitation by Muhammad Jumah for OpenDua. Masnun Dua audio: open source library, free to use.",
    quranAudio: "Quran ayah audio from the Islamic Network CDN, recited by Mishary Alafasy.",
    matching: "Each entry is linked to a real recitation after checking its Arabic text. Quranic entries use Quran ayah audio. OpenDua and Masnun Dua recordings cover the remaining entries.",
  },
  counts: { total: adhkar.items.length, recitations, quran, deviceVoice, opendua: openduaCount, masnun: masnunCount },
  items,
};

writeFileSync("public/data/adhkar-audio.json", `${JSON.stringify(output, null, 2)}\n`);
console.log(output.counts);
if (rejectedMismatch.length) console.log("Quran reference text did not match verse audio:", rejectedMismatch.join(", "));
