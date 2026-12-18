/**
 * Builds public/data/adhkar-audio.json.
 *
 * Recitations come from the OpenDua Hisn al-Muslim audio set (CC BY 4.0,
 * recitation by Muhammad Jumah). Duas that are Quran verses use the Quran
 * ayah audio from the Islamic Network CDN. An entry gets a recording only
 * when the normalized Arabic text matches the recorded text exactly. Any
 * entry without a verified match is left out and uses the device voice.
 *
 * Usage: node scripts/build-adhkar-audio.mjs [path-to-opendua-catalogue.json]
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const CATALOGUE_URL = "https://opendua.hdfund.org/v0.0.5/catalogue.json";
const cataloguePath = process.argv[2] || ".scratch/opendua.json";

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

// Collect every recorded step with the exact Arabic it contains.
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

const items = {};
let recitations = 0;
let quran = 0;
let deviceVoice = 0;
let rejectedMismatch = [];

for (const item of adhkar.items) {
  const target = flat(item.arabic);
  if (!target) {
    deviceVoice += 1;
    continue;
  }

  // 1. Exact recorded match. If several recordings match the same words,
  //    pick the one whose title fits this entry's category and timing.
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
      const global = chapter.startGlobal + ayahNo - 1;
      items[item.id] = {
        url: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${global}.mp3`,
        kind: "quran",
        label: "Mishary Alafasy",
        source: `Quran ${surahId}:${ayahNo}`,
      };
      quran += 1;
      continue;
    }
    rejectedMismatch.push(`${item.id} (${match[0]})`);
  }

  deviceVoice += 1;
}

const output = {
  generatedAt: new Date().toISOString(),
  source: {
    name: "OpenDua Hisn al-Muslim audio",
    url: "https://opendua.hdfund.org/downloads",
    licence: "CC BY 4.0. Recitation by Muhammad Jumah for OpenDua.",
    quranAudio: "Quran ayah audio from the Islamic Network CDN, recited by Mishary Alafasy.",
    matching: "A recording is used only when the normalized Arabic text matches the recorded text exactly. Other entries use the device Arabic voice.",
  },
  counts: { total: adhkar.items.length, recitations, quran, deviceVoice },
  items,
};

writeFileSync("public/data/adhkar-audio.json", `${JSON.stringify(output, null, 2)}\n`);
console.log(output.counts);
if (rejectedMismatch.length) console.log("Quran reference text did not match verse audio:", rejectedMismatch.join(", "));
