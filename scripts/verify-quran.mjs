#!/usr/bin/env node
// Verifies every Quran ayah, every word token and every Quranic adhkar entry.
// Pinned SHA-256 checksums protect local data. The script also compares the text
// against the live KFGQPC Uthmanic Hafs v3 text file from quran.ws when the
// network works, and checks that every adhkar audio URL and every reciter URL
// returns audio. Use --offline to skip the network checks.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const offline = process.argv.includes("--offline");
const LIVE_URL = "https://text.quran.ws/download?edition=hafs&format=txt";
const EXPECTED = {
  ayahs: 6236,
  words: 77429,
  qpcAdhkar: 40,
  quranHash: "93cb17bf2c5908120891612c6bbcf3c7f590b0a835da37437b92951d28045be9",
  wordsHash: "bc364a82721bd95b953830554a43849a2f0bd380631ab6c9ef4387b370ba28d5",
  adhkarHash: "05384e98a80f0099d61deb3ce04283b49b846801230171327017c615c562d344",
};
// These supplications start in the middle of a verse. The first letter carried
// an assimilation shadda from the word before it, which is removed for standalone use.
const STANDALONE_SHADDA_IDS = new Set(["dua-47", "dua-52", "dua-53", "dua-63", "dua-89", "dua-111"]);
const errors = [];
const fail = (message) => errors.push(message);
const sha256 = (value) => crypto.createHash("sha256").update(value, "utf8").digest("hex");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const cleanOfficial = (value) =>
  String(value || "")
    .replace(/[\u00a0\s]+[\u0660-\u0669]+$/, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
const normSpace = (value) => value.replace(/\s+/g, " ").trim();
const forbiddenOrder = /\u0650\u0651/;

let ayahCount = 0;
let wordCount = 0;
let quranHashInput = "";
let wordsHashInput = "";
let basmala1 = "";

for (let surah = 1; surah <= 114; surah += 1) {
  const file = `public/data/quran/${surah}.json`;
  let data;
  try {
    data = readJson(file);
  } catch (error) {
    fail(`${file}: cannot read (${error.message})`);
    continue;
  }
  if (data.id !== surah) fail(`${file}: id is ${data.id}`);
  if (!Array.isArray(data.verses) || data.verses.length !== data.total) {
    fail(`${file}: verse count does not match total`);
  }
  if (data.basmala) {
    if (data.basmala.includes("\u00a0")) fail(`${file}: basmala contains a no-break space`);
    if (forbiddenOrder.test(data.basmala)) fail(`${file}: basmala has kasra before shadda`);
  }
  if (surah === 1 || surah === 9) {
    if (data.basmala) fail(`${file}: basmala must be empty for this surah`);
  } else if (typeof data.basmala !== "string" || !data.basmala) {
    fail(`${file}: basmala is missing`);
  }
  quranHashInput += `B${surah}\t${data.basmala ?? ""}\n`;

  let wordsData;
  try {
    wordsData = readJson(`public/data/words/${surah}.json`);
  } catch (error) {
    fail(`public/data/words/${surah}.json: cannot read (${error.message})`);
    wordsData = null;
  }

  for (let index = 0; index < (data.verses || []).length; index += 1) {
    const verse = data.verses[index];
    ayahCount += 1;
    const label = `${surah}:${verse.n}`;
    if (verse.n !== index + 1) fail(`${label}: verse number is out of order`);
    if (typeof verse.ar !== "string" || !verse.ar) fail(`${label}: Arabic text is missing`);
    else {
      if (verse.ar.includes("\u00a0")) fail(`${label}: Arabic text contains a no-break space`);
      if (/[\u0660-\u0669]\s*$/.test(verse.ar)) fail(`${label}: Arabic text has an ayah number attached`);
      if (forbiddenOrder.test(verse.ar)) fail(`${label}: kasra comes before shadda`);
      if (/\u0640{2,}/.test(verse.ar)) fail(`${label}: repeated tatweel`);
    }
    if (surah === 1 && verse.n === 1) basmala1 = verse.ar;
    quranHashInput += `${label}\t${verse.ar}\n`;

    const verseWords = wordsData?.verses?.[String(verse.n)];
    if (!Array.isArray(verseWords) || verseWords.length === 0) {
      fail(`${label}: word list is missing`);
      continue;
    }
    let joined = "";
    for (const tuple of verseWords) {
      if (!Array.isArray(tuple) || tuple.length < 3) {
        fail(`${label}: malformed word tuple`);
        continue;
      }
      const token = tuple[0];
      if (typeof token !== "string" || !token) fail(`${label}: empty word token`);
      if (token.includes("\u00a0")) fail(`${label}: word token contains a no-break space`);
      if (forbiddenOrder.test(token)) fail(`${label}: word token has kasra before shadda`);
      wordCount += 1;
      joined += token.replace(/\s+/g, "");
      wordsHashInput += `${label}\t${token}\n`;
    }
    if (typeof verse.ar === "string" && joined !== verse.ar.replace(/\s+/g, "")) {
      fail(`${label}: word tokens do not rebuild the ayah`);
    }
  }
}

for (let surah = 2; surah <= 114; surah += 1) {
  if (surah === 9) continue;
  const data = readJson(`public/data/quran/${surah}.json`);
  if (data.basmala !== basmala1) fail(`${surah}: basmala does not match the official 1:1 text`);
}

if (ayahCount !== EXPECTED.ayahs) fail(`ayah count is ${ayahCount}, expected ${EXPECTED.ayahs}`);
if (wordCount !== EXPECTED.words) fail(`word count is ${wordCount}, expected ${EXPECTED.words}`);
const quranHash = sha256(quranHashInput);
const wordsHash = sha256(wordsHashInput);
if (quranHash !== EXPECTED.quranHash) fail(`Quran text checksum differs: ${quranHash}`);
if (wordsHash !== EXPECTED.wordsHash) fail(`Quran word checksum differs: ${wordsHash}`);

const adhkar = readJson("public/data/adhkar.json");
const flagged = adhkar.items.filter((item) => item.qpcHafs);
let adhkarHashInput = "";
for (const item of [...flagged].sort((a, b) => a.id.localeCompare(b.id))) {
  adhkarHashInput += `${item.id}\t${item.arabic}\n`;
  if (item.arabic.includes("\u00a0")) fail(`adhkar ${item.id}: contains a no-break space`);
  if (forbiddenOrder.test(item.arabic)) fail(`adhkar ${item.id}: kasra comes before shadda`);
}
if (flagged.length !== EXPECTED.qpcAdhkar) fail(`QPC adhkar count is ${flagged.length}, expected ${EXPECTED.qpcAdhkar}`);
const adhkarHash = sha256(adhkarHashInput);
if (adhkarHash !== EXPECTED.adhkarHash) fail(`QPC adhkar checksum differs: ${adhkarHash}`);

function v3Corpus(source) {
  const parts = [];
  const basmala = cleanOfficial(source.get(1)?.get(1) || "");
  for (let surah = 1; surah <= 114; surah += 1) {
    if (surah !== 1 && surah !== 9) parts.push(basmala);
    const verses = source.get(surah) || new Map();
    for (let n = 1; n <= verses.size; n += 1) {
      if (!verses.has(n)) throw new Error(`Quran source is missing ${surah}:${n}`);
      parts.push(verses.get(n));
    }
  }
  return normSpace(parts.join(" "));
}

function checkAdhkarAgainstCorpus(corpus) {
  for (const item of flagged) {
    const text = normSpace(item.arabic);
    let ok = corpus.includes(text);
    if (!ok && STANDALONE_SHADDA_IDS.has(item.id) && text.length > 0) {
      const restored = `${text[0]}\u0651${text.slice(1)}`;
      ok = corpus.includes(restored);
    }
    if (!ok) fail(`adhkar ${item.id}: text is not in the KFGQPC Uthmanic Hafs v3 text`);
  }
}

const localSource = new Map();
for (let surah = 1; surah <= 114; surah += 1) {
  const data = readJson(`public/data/quran/${surah}.json`);
  const map = new Map();
  for (const verse of data.verses) map.set(verse.n, cleanOfficial(verse.ar));
  localSource.set(surah, map);
}
checkAdhkarAgainstCorpus(v3Corpus(localSource));

// Audio links: every adhkar entry must have a mapped URL, and every unique
// adhkar URL plus every reciter URL must return an audio response when online.
const adhkarAudio = readJson("public/data/adhkar-audio.json");
const adhkarIds = new Set(adhkar.items.map((item) => item.id));
for (const item of adhkar.items) {
  const entry = adhkarAudio.items?.[item.id];
  if (!entry || typeof entry.url !== "string" || !/^https?:\/\//.test(entry.url)) {
    fail(`adhkar ${item.id}: audio URL is missing`);
  }
}
for (const id of Object.keys(adhkarAudio.items || {})) {
  if (!adhkarIds.has(id)) fail(`adhkar audio has an entry for an unknown item: ${id}`);
}
if (adhkarAudio.counts?.total !== adhkar.items.length) fail(`adhkar audio total is ${adhkarAudio.counts?.total}, expected ${adhkar.items.length}`);
if (adhkarAudio.counts?.deviceVoice !== 0) fail(`adhkar audio device voice count is ${adhkarAudio.counts?.deviceVoice}, expected 0`);

const adhkarUrlMap = new Map();
for (const item of adhkar.items) {
  const url = adhkarAudio.items?.[item.id]?.url;
  if (typeof url !== "string" || !url) continue;
  if (!adhkarUrlMap.has(url)) adhkarUrlMap.set(url, []);
  adhkarUrlMap.get(url).push(item.id);
}

const quranIndex = readJson("public/data/quran/index.json");
const chapters = new Map((quranIndex.chapters || []).map((chapter) => [chapter.id, chapter]));
const reciterChecks = [];
for (const reciter of quranIndex.reciters || []) {
  if (!reciter.id || !reciter.url) {
    fail("reciter entry is missing an id or URL");
    continue;
  }
  for (const sample of [{ surah: 1, ayah: 1 }, { surah: 2, ayah: 255 }]) {
    const chapter = chapters.get(sample.surah);
    if (!chapter) {
      fail(`reciter ${reciter.id}: chapter ${sample.surah} is missing from the Quran index`);
      continue;
    }
    const url = String(reciter.url)
      .replaceAll("{surah3}", String(sample.surah).padStart(3, "0"))
      .replaceAll("{ayah3}", String(sample.ayah).padStart(3, "0"))
      .replaceAll("{surah}", String(sample.surah))
      .replaceAll("{ayah}", String(chapter.startGlobal + sample.ayah - 1));
    if (/[{}]/.test(url)) {
      fail(`reciter ${reciter.id}: URL template has an unknown placeholder: ${reciter.url}`);
      continue;
    }
    reciterChecks.push({ label: `reciter ${reciter.id} ${sample.surah}:${sample.ayah}`, url });
  }
}
const uniqueAdhkarChecks = [...adhkarUrlMap.entries()].map(([url, ids]) => ({ label: `adhkar ${ids.join(", ")}`, url }));
const audioChecks = [...uniqueAdhkarChecks, ...reciterChecks];

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function checkAudioUrl(url) {
  let reason = "no response";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url, {
        method: "GET",
        redirect: "follow",
        headers: { Range: "bytes=0-127", Accept: "audio/*,*/*;q=0.8", "User-Agent": "DeenQuranVerifier/1.0" },
      });
      const status = response.status;
      const type = (response.headers.get("content-type") || "").toLowerCase();
      try {
        await response.body?.cancel();
      } catch {
        /* body already closed */
      }
      if ((status === 200 || status === 206) && /audio|mpeg|mp3|octet-stream/.test(type)) {
        return { ok: true };
      }
      reason = `HTTP ${status}, content type ${type || "missing"}`;
      if (status === 400 || status === 404 || status === 410) break;
    } catch (error) {
      reason = error?.name === "AbortError" ? "request timed out" : String(error?.message || error);
    }
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
  }
  return { ok: false, reason };
}

if (!offline && audioChecks.length) {
  console.log(`Audio link check: testing ${uniqueAdhkarChecks.length} adhkar URLs and ${reciterChecks.length} reciter URLs ...`);
  const failures = [];
  let cursor = 0;
  const worker = async () => {
    while (cursor < audioChecks.length) {
      const check = audioChecks[cursor];
      cursor += 1;
      const result = await checkAudioUrl(check.url);
      if (!result.ok) failures.push(`${check.label}: ${check.url} (${result.reason})`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  if (failures.length) {
    for (const message of failures) fail(`audio URL is broken: ${message}`);
  } else {
    console.log(`Audio link check passed: ${uniqueAdhkarChecks.length} adhkar URLs and ${reciterChecks.length} reciter URLs return audio.`);
  }
} else if (offline) {
  console.log("Audio link check skipped (--offline).");
} else {
  console.log("Audio link check skipped: no audio URLs found to test.");
}

function parseV3Text(text) {
  const source = new Map();
  let count = 0;
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split("|");
    if (parts.length < 3) continue;
    const surah = Number(parts[0]);
    const ayah = Number(parts[1]);
    const verseText = cleanOfficial(parts.slice(2).join("|"));
    if (!surah || !ayah || !verseText) throw new Error(`Unexpected line in the live KFGQPC text: ${line.slice(0, 60)}`);
    if (!source.has(surah)) source.set(surah, new Map());
    source.get(surah).set(ayah, verseText);
    count += 1;
  }
  if (count !== 6236) throw new Error(`Live KFGQPC text has ${count} ayahs, expected 6236`);
  return source;
}

if (!offline && errors.length === 0) {
  try {
    let lastError;
    let live = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(LIVE_URL, {
          headers: { Accept: "text/plain", "User-Agent": "DeenQuranVerifier/1.0" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        live = parseV3Text(await response.text());
        break;
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
      }
    }
    if (!live) throw lastError || new Error("no response");
    for (let surah = 1; surah <= 114; surah += 1) {
      const data = readJson(`public/data/quran/${surah}.json`);
      for (const verse of data.verses) {
        const expected = live.get(surah)?.get(verse.n);
        if (expected !== verse.ar) {
          fail(`live ${surah}:${verse.n}: differs from the KFGQPC Uthmanic Hafs v3 text`);
        }
      }
    }
    const officialBasmala = live.get(1)?.get(1) || "";
    if (officialBasmala !== basmala1) fail("live 1:1: basmala differs from the KFGQPC Uthmanic Hafs v3 text");
    checkAdhkarAgainstCorpus(v3Corpus(live));
    if (errors.length === 0) console.log("Quran check: all 114 surahs, 6,236 ayahs, 77,429 words and 40 Quranic adhkar entries match the live KFGQPC Uthmanic Hafs v3 text.");
  } catch (error) {
    console.warn(`Quran check: live quran.ws check skipped (${error.message}). Pinned checksums passed.`);
  }
}

if (errors.length) {
  console.error("Quran check FAILED:");
  for (const message of errors.slice(0, 40)) console.error(`  - ${message}`);
  if (errors.length > 40) console.error(`  ... and ${errors.length - 40} more`);
  process.exit(1);
}

console.log("Quran check passed: 114 surahs, 6,236 ayahs, 77,429 words, 40 Quranic adhkar entries. Pinned checksums match.");
