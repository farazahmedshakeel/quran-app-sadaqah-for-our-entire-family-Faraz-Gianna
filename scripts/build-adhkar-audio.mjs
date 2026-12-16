/**
 * Builds public/data/adhkar-audio.json.
 *
 * Recitations come from the OpenDua Hisn al-Muslim audio set (CC BY 4.0,
 * recitation by Muhammad Jumah). Duas that are Quran verses use the Quran
 * ayah audio. Items with no recording are left out and use the device voice.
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

function norm(text) {
  return String(text || "")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF]/g, "")
    .replace(/[\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0600-\u06FF\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text) {
  return new Set(norm(text).split(" ").filter((word) => word.length > 1));
}

function score(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return 0;
  if (na.length >= 12 && nb.includes(na)) return 1;
  if (nb.length >= 12 && na.includes(nb)) return 0.98;
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let common = 0;
  for (const word of ta) if (tb.has(word)) common += 1;
  return common / Math.min(ta.size, tb.size);
}

const steps = [];
for (const entry of catalogue.entries) {
  for (const variation of entry.variations || []) {
    for (const step of variation.steps || []) {
      const duas = (step.items || []).map((item) => item.dua?.arabic).filter(Boolean);
      const recording = (step.recordings || [])[0];
      if (!duas.length || !recording?.url) continue;
      steps.push({ entryId: entry.id, entryTitle: entry.title, duas, url: recording.url });
    }
  }
}

// A few short duas score low against a longer recording but are the same text.
const OVERRIDES = {
  "dhikr-28": /final Tash-ahhud.*\(5 of 11\)/i,
  "dua-82": /sighting the new moon/i,
};

const chapters = new Map(quranIndex.chapters.map((chapter) => [chapter.id, chapter]));
const items = {};
let recitations = 0;
let quran = 0;
const missing = [];

for (const item of adhkar.items) {
  let best = null;
  let bestScore = 0;
  const override = OVERRIDES[item.id];
  for (const step of steps) {
    const value = override && override.test(step.entryTitle) ? 1 : Math.max(...step.duas.map((dua) => score(item.arabic, dua)));
    if (value > bestScore) {
      bestScore = value;
      best = step;
    }
  }

  if (best && bestScore >= 0.8) {
    items[item.id] = {
      url: best.url,
      kind: "recitation",
      label: "Muhammad Jumah",
      source: "OpenDua, Hisn al-Muslim audio (CC BY 4.0)",
    };
    recitations += 1;
    continue;
  }

  const match = /^Quran\s+(\d+):(\d+)/i.exec(item.reference || "");
  if (match) {
    const surahId = Number(match[1]);
    const ayahNo = Number(match[2]);
    const chapter = chapters.get(surahId);
    if (chapter && ayahNo >= 1 && ayahNo <= chapter.total) {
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
  }

  missing.push(item.id);
}

const output = {
  generatedAt: new Date().toISOString(),
  source: {
    name: "OpenDua Hisn al-Muslim audio",
    url: "https://opendua.hdfund.org/downloads",
    licence: "CC BY 4.0. Recitation by Muhammad Jumah for OpenDua.",
    quranAudio: "Quran ayah audio from the Islamic Network CDN, recited by Mishary Alafasy.",
  },
  counts: { total: adhkar.items.length, recitations, quran, deviceVoice: missing.length },
  items,
};

writeFileSync("public/data/adhkar-audio.json", `${JSON.stringify(output, null, 2)}\n`);
console.log(output.counts);
console.log("device voice fallback:", missing.join(", "));
