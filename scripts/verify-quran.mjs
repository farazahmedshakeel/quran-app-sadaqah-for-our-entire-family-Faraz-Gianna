#!/usr/bin/env node
// Verifies every Quran ayah, every word token and every Quranic adhkar entry.
// Pinned SHA-256 checksums protect local data. The script also compares the text
// against the official Quran.com API v4 QPC Hafs endpoint when the network works.
// Use --offline to skip the live check.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const offline = process.argv.includes("--offline");
const API = "https://api.quran.com/api/v4/quran/verses/qpc_hafs";
const EXPECTED = {
  ayahs: 6236,
  words: 77429,
  qpcAdhkar: 41,
  quranHash: "27011dc07d88139f7b61255d1101db0b31670f7c569ec53b76a12f1a24e5dcd2",
  wordsHash: "c858d359fe03f2d471256ec95c2b07da253debcac303354de306ad6af3ff1dfb",
  adhkarHash: "89784f450aa87cdf80162590263a670072f22d3fb6a8f894136a106e7c8b7a92",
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

function qpcCorpus(source) {
  const parts = [];
  const basmala = cleanOfficial(source.get(1)?.get(1) || "");
  for (let surah = 1; surah <= 114; surah += 1) {
    if (surah !== 1 && surah !== 9) parts.push(basmala);
    const verses = source.get(surah) || new Map();
    for (let n = 1; n <= verses.size; n += 1) {
      if (!verses.has(n)) throw new Error(`Live API data is missing ${surah}:${n}`);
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
    if (!ok) fail(`adhkar ${item.id}: text is not in the official QPC Hafs text`);
  }
}

const localSource = new Map();
for (let surah = 1; surah <= 114; surah += 1) {
  const data = readJson(`public/data/quran/${surah}.json`);
  const map = new Map();
  for (const verse of data.verses) map.set(verse.n, cleanOfficial(verse.ar));
  localSource.set(surah, map);
}
checkAdhkarAgainstCorpus(qpcCorpus(localSource));

if (!offline && errors.length === 0) {
  const fetchChapter = async (surah) => {
    let lastError;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(`${API}?chapter_number=${surah}`, {
          headers: { Accept: "application/json", "User-Agent": "DeenQuranVerifier/1.0" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        const map = new Map();
        for (const verse of payload.verses || []) {
          const n = Number(String(verse.verse_key || "").split(":").pop());
          if (!n) throw new Error("verse key is missing");
          map.set(n, cleanOfficial(verse.text_qpc_hafs));
        }
        if (map.size === 0) throw new Error("empty chapter");
        return map;
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
      }
    }
    throw lastError;
  };

  try {
    const live = new Map();
    let cursor = 1;
    const worker = async () => {
      while (cursor <= 114) {
        const surah = cursor;
        cursor += 1;
        live.set(surah, await fetchChapter(surah));
      }
    };
    await Promise.all(Array.from({ length: 5 }, () => worker()));
    for (let surah = 1; surah <= 114; surah += 1) {
      const data = readJson(`public/data/quran/${surah}.json`);
      const official = live.get(surah);
      for (const verse of data.verses) {
        const expected = official?.get(verse.n);
        if (expected !== verse.ar) {
          fail(`live ${surah}:${verse.n}: differs from the official QPC Hafs text`);
        }
      }
    }
    const officialBasmala = cleanOfficial(live.get(1)?.get(1) || "");
    if (officialBasmala !== basmala1) fail("live 1:1: basmala differs from the official QPC Hafs text");
    checkAdhkarAgainstCorpus(qpcCorpus(live));
    if (errors.length === 0) console.log("Quran check: all 114 surahs, 6,236 ayahs, 77,429 words and 41 Quranic adhkar entries match the official QPC Hafs text.");
  } catch (error) {
    console.warn(`Quran check: live API check skipped (${error.message}). Pinned checksums passed.`);
  }
}

if (errors.length) {
  console.error("Quran check FAILED:");
  for (const message of errors.slice(0, 40)) console.error(`  - ${message}`);
  if (errors.length > 40) console.error(`  ... and ${errors.length - 40} more`);
  process.exit(1);
}

console.log("Quran check passed: 114 surahs, 6,236 ayahs, 77,429 words, 41 Quranic adhkar entries. Pinned checksums match.");
