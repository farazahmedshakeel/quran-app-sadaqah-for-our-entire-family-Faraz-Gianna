#!/usr/bin/env node
// Downloads word by word Quran meanings from the Quran.com API for offline use.
// Output: public/data/words/{surah}.json
// Each verse maps to an array of [arabic, transliteration, english] word tuples.
// Only the "word" tokens are kept. End of ayah markers are left out.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public", "data", "words");
const API = "https://api.quran.com/api/v4/verses/by_chapter";
const EDITION = "Quran.com word by word";

async function getJson(url, tries = 4) {
  let lastError;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "DeenBuild/1.0" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function buildSurah(surah) {
  const verses = {};
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const params = new URLSearchParams({
      words: "true",
      word_fields: "text_uthmani,translation,transliteration",
      per_page: "50",
      page: String(page),
    });
    const data = await getJson(`${API}/${surah}?${params}`);
    totalPages = data.pagination?.total_pages || 1;
    for (const verse of data.verses || []) {
      const words = (verse.words || [])
        .filter((word) => word.char_type_name === "word")
        .map((word) => [
          String(word.text_uthmani || word.text || "").trim(),
          String(word.transliteration?.text || "").trim(),
          String(word.translation?.text || "").trim(),
        ])
        .filter((word) => word[0]);
      if (words.length) verses[String(verse.verse_number)] = words;
    }
    page += 1;
  }
  return { surah, edition: EDITION, verses };
}

async function existsValid(file) {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    return parsed && parsed.surah && parsed.verses && Object.keys(parsed.verses).length > 0;
  } catch {
    return false;
  }
}

await mkdir(outDir, { recursive: true });
const ids = Array.from({ length: 114 }, (_, index) => index + 1);
let done = 0;
let cursor = 0;
const worker = async () => {
  while (cursor < ids.length) {
    const surah = ids[cursor];
    cursor += 1;
    const file = path.join(outDir, `${surah}.json`);
    if (await existsValid(file)) {
      done += 1;
      continue;
    }
    const data = await buildSurah(surah);
    await writeFile(file, `${JSON.stringify(data)}\n`, "utf8");
    done += 1;
    if (done % 10 === 0 || done === ids.length) console.log(`Saved word meanings for ${done} of ${ids.length} surahs`);
  }
};

const errors = [];
await Promise.all(
  Array.from({ length: 4 }, () =>
    worker().catch((error) => {
      errors.push(error);
    }),
  ),
);
if (errors.length) {
  console.error("Some surahs did not finish:", errors.map((error) => String(error)).join("; "));
  process.exit(1);
}
console.log("Quran word meanings complete.");
