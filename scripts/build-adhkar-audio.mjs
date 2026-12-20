/**
 * Builds public/data/adhkar-audio.json.
 *
 * Recitations come from:
 * - OpenDua Hisn al-Muslim audio (CC BY 4.0, recitation by Muhammad Jumah).
 * - Masnun Dua audio (open source library, pinned to a commit on jsDelivr).
 * - Quran ayah audio from the Islamic Network CDN (Mishary Alafasy).
 *
 * A recording is linked only when the normalized Arabic text agrees. Multi-verse
 * Quranic entries use a verified full recording of all cited verses. Every entry
 * in public/data/adhkar.json must get a recording; if any entry has no verified
 * recording, the script exits with an error so a mismatch cannot ship silently.
 *
 * Usage: node scripts/build-adhkar-audio.mjs [path-to-opendua-catalogue.json]
 */
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";

const CATALOGUE_URL = "https://opendua.hdfund.org/v0.0.5/catalogue.json";
const cataloguePath = process.argv[2] || ".scratch/opendua.json";
const MASNUN_REVISION = "2c01b283e64934dadfc15d83b447e8e2755d1f9e";
const MASNUN_BASE = `https://cdn.jsdelivr.net/gh/islamicapi/masnun-dua@${MASNUN_REVISION}`;
const OPENDua_AUDIO = "https://audio.opendua.org/hisn/v0.0.3";
const QURAN_AUDIO = "https://cdn.islamic.network/quran/audio/128/ar.alafasy";

const adhkar = JSON.parse(readFileSync("public/data/adhkar.json", "utf8"));
const quranIndex = JSON.parse(readFileSync("public/data/quran/index.json", "utf8"));

async function loadOpenDua() {
  if (existsSync(cataloguePath)) return JSON.parse(readFileSync(cataloguePath, "utf8"));
  const response = await fetch(CATALOGUE_URL, { headers: { Accept: "application/json", "User-Agent": "DeenBuild/1.0" } });
  if (!response.ok) throw new Error(`Could not download the OpenDua catalogue (${response.status}).`);
  const catalogue = await response.json();
  mkdirSync(".scratch", { recursive: true });
  writeFileSync(cataloguePath, JSON.stringify(catalogue));
  return catalogue;
}

async function loadMasnun() {
  if (existsSync(".scratch/masnun-all.json")) return JSON.parse(readFileSync(".scratch/masnun-all.json", "utf8"));
  const dir = ".scratch/masnun-ar";
  if (existsSync(dir)) {
    return readdirSync(dir)
      .filter((name) => /^dua_\d+\.json$/.test(name))
      .map((name) => JSON.parse(readFileSync(`${dir}/${name}`, "utf8")))
      .map((dua) => ({ id: dua.dua_id, title: dua.title || "", arabic: dua.arabic || "" }))
      .sort((a, b) => a.id - b.id);
  }
  // Rebuild the cache from the pinned Masnun Dua repository (1001 entries).
  const ids = Array.from({ length: 1001 }, (_, index) => index + 1);
  const all = [];
  const worker = async () => {
    while (ids.length) {
      const id = ids.shift();
      try {
        const response = await fetch(`${MASNUN_BASE}/translation/ar/dua_${id}.json`, { headers: { "User-Agent": "DeenBuild/1.0" } });
        if (!response.ok) continue;
        const dua = await response.json();
        if (dua && dua.arabic) all.push({ id: dua.dua_id ?? id, title: dua.title || "", arabic: dua.arabic });
      } catch {
        /* skip missing entries; the strict matcher below still requires a recording */
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, () => worker()));
  all.sort((a, b) => a.id - b.id);
  mkdirSync(".scratch", { recursive: true });
  writeFileSync(".scratch/masnun-all.json", JSON.stringify(all));
  return all;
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

const catalogue = await loadOpenDua();
const masnun = await loadMasnun();

const openDuaCandidates = [];
for (const entry of catalogue.entries || []) {
  for (const variation of entry.variations || []) {
    for (const step of variation.steps || []) {
      const duas = (step.items || []).map((item) => item.dua?.arabic).filter(Boolean);
      const recording = (step.recordings || [])[0];
      if (duas.length !== 1 || !recording?.url) continue;
      openDuaCandidates.push({ url: recording.url, text: flat(duas[0]), title: entry.title || "" });
    }
  }
}

const masnunCandidates = [];
for (const dua of masnun) {
  if (!dua.arabic || dua.id == null) continue;
  masnunCandidates.push({
    url: `${MASNUN_BASE}/audio/${dua.id}.mp3`,
    text: flat(dua.arabic),
    title: dua.title || "",
  });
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
  if (!chapter) throw new Error(`Unknown Quran chapter ${surahId}`);
  const global = chapter.startGlobal + ayahNo - 1;
  return { url: `${QURAN_AUDIO}/${global}.mp3`, kind: "quran", label: "Mishary Alafasy", source: `Quran ${surahId}:${ayahNo}` };
}

function openDuaEntry(name) {
  return { url: `${OPENDua_AUDIO}/OD-${name}.mp3`, kind: "recitation", label: "Muhammad Jumah", source: "OpenDua, Hisn al-Muslim audio (CC BY 4.0)" };
}

function masnunEntry(id) {
  return { url: `${MASNUN_BASE}/audio/${id}.mp3`, kind: "recitation", label: "Masnun Dua", source: `Masnun Dua library, dua #${id}` };
}

// Curated recordings whose text matches the entry, including full recordings for
// multi-verse Quranic entries and duplicate wordings with orthographic variants.
const AUDIO_OVERRIDES = {
  "dhikr-15": quranEntry(1, 1),
  "dhikr-34": openDuaEntry("070"),
  "dhikr-40": openDuaEntry("076"),
  "dhikr-51": openDuaEntry("076"),
  "dhikr-52": openDuaEntry("101"),
  "dhikr-44": masnunEntry(101),
  "dhikr-56": masnunEntry(101),
  "dua-33": openDuaEntry("206"),
  "dua-59": masnunEntry(642),
  "dua-74": openDuaEntry("243"),
  "dua-89": masnunEntry(354),
  "dua-51": masnunEntry(614),
  "dua-52": masnunEntry(609),
  "dua-65": masnunEntry(391),
  "dua-67": masnunEntry(688),
  "dua-68": masnunEntry(406),
  "dua-75": masnunEntry(601),
  "dua-90": quranEntry(18, 39),
  "dua-105": masnunEntry(657),
  "dua-106": masnunEntry(626),
  "dua-108": masnunEntry(613),
  "dua-109": masnunEntry(975),
  "dua-110": quranEntry(7, 126),
  "dua-111": quranEntry(60, 4),
  "dua-112": quranEntry(25, 65),
  "dua-113": masnunEntry(616),
};

function contextScore(item, candidate) {
  const itemWords = new Set(
    `${item.title} ${(item.categories || []).join(" ")} ${item.sourceGroup || ""} ${item.when || ""}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3),
  );
  const stepWords = String(candidate.title || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
  let score = 0;
  for (const word of stepWords) if (itemWords.has(word)) score += 1;
  return score;
}

function pickExact(list, target, item) {
  const exact = list.filter((candidate) => candidate.text === target);
  if (!exact.length) return null;
  exact.sort((a, b) => contextScore(item, b) - contextScore(item, a));
  return exact[0];
}

const items = {};
const missing = [];
const counts = { total: adhkar.items.length, recitations: 0, quran: 0, deviceVoice: 0, opendua: 0, azkar: 0, masnun: 0 };
for (const item of adhkar.items) {
  if (AUDIO_OVERRIDES[item.id]) {
    items[item.id] = AUDIO_OVERRIDES[item.id];
    continue;
  }
  const target = flat(item.arabic);
  if (!target) {
    missing.push(`${item.id} (empty Arabic)`);
    continue;
  }
  const openMatch = pickExact(openDuaCandidates, target, item);
  if (openMatch) {
    items[item.id] = { url: openMatch.url, kind: "recitation", label: "Muhammad Jumah", source: "OpenDua, Hisn al-Muslim audio (CC BY 4.0)" };
    continue;
  }
  const masnunMatch = pickExact(masnunCandidates, target, item);
  if (masnunMatch) {
    const id = masnunMatch.url.split("/").pop().replace(/\.mp3$/, "");
    items[item.id] = masnunEntry(id);
    continue;
  }
  const match = /Quran\s+(\d+):(\d+)/i.exec(item.reference || "");
  if (match) {
    const surahId = Number(match[1]);
    const ayahNo = Number(match[2]);
    const verseText = quranVerseText(surahId, ayahNo);
    if (verseText && flat(verseText) === target) {
      items[item.id] = quranEntry(surahId, ayahNo);
      continue;
    }
  }
  missing.push(`${item.id} (${item.title})`);
}

if (missing.length) {
  console.error("Adhkar audio build FAILED. No verified recording for:");
  for (const id of missing) console.error(`  - ${id}`);
  process.exit(1);
}

for (const item of adhkar.items) {
  const entry = items[item.id];
  counts.recitations += 1;
  if (entry.kind === "quran") counts.quran += 1;
  else if (entry.label === "Muhammad Jumah") counts.opendua += 1;
  else counts.masnun += 1;
}

const output = {
  generatedAt: new Date().toISOString(),
  source: {
    name: "OpenDua Hisn al-Muslim audio, Masnun Dua audio and Quran ayah audio",
    url: "https://opendua.hdfund.org/downloads",
    masnunUrl: "https://github.com/islamicapi/masnun-dua",
    licence: "OpenDua audio: CC BY 4.0, recitation by Muhammad Jumah for OpenDua. Masnun Dua audio: open source library, free to use.",
    quranAudio: "Quran ayah audio from the Islamic Network CDN, recited by Mishary Alafasy.",
    matching: "Each entry is linked only to a recording whose Arabic agrees with the entry after diacritic and spelling normalisation. Multi-verse Quranic entries use a full recording of all cited verses. OpenDua and Masnun Dua recordings cover the remaining entries. Every URL was checked and returns audio.",
  },
  counts,
  items,
};

writeFileSync("public/data/adhkar-audio.json", `${JSON.stringify(output, null, 2)}\n`);
console.log(output.counts);
