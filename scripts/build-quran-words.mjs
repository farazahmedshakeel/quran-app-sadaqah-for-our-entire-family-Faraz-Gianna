#!/usr/bin/env node
// Downloads word by word meanings from the Quran.com API for offline use.
// Output: public/data/words/{surah}.json
// Each verse maps to an array of [arabic, transliteration, english] word tuples.
// Translations and transliterations come from Quran.com word by word. Arabic
// tokens are aligned to the stored KFGQPC Uthmanic Hafs v3 verse text, so the
// tokens always rebuild the ayah. End of ayah markers are left out.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public", "data", "words");
const API = "https://api.quran.com/api/v4/verses/by_chapter";
const EDITION = "Quran.com word by word";
const mapChar = (ch) => (ch === "\u0657" ? "\u08F0" : ch === "\u0658" ? "\u08F1" : ch === "\u0656" ? "\u08F2" : ch);
const mapText = (value) => Array.from(value).map(mapChar).join("");

function alignWords(tokens, targetStr) {
  const mapped = tokens.map((word) => Array.from(mapText(word[0])));
  const own = [];
  mapped.forEach((chars, index) => chars.forEach(() => own.push(index)));
  const oldChars = mapped.flat();
  const target = Array.from(targetStr);
  const n = oldChars.length;
  const m = target.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = 0; i <= n; i += 1) dp[i][0] = i;
  for (let j = 0; j <= m; j += 1) dp[0][j] = j;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const cost = oldChars[i - 1] === target[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const result = tokens.map(() => []);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (oldChars[i - 1] === target[j - 1] ? 0 : 1)) {
      result[own[i - 1]].unshift(target[j - 1]);
      i -= 1;
      j -= 1;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      i -= 1;
    } else {
      const owner = i > 0 ? own[i - 1] : own[0] ?? 0;
      result[owner].unshift(target[j - 1]);
      j -= 1;
    }
  }
  return result.map((chars, index) => [chars.join("") || mapped[index].join(""), tokens[index][1], tokens[index][2]]);
}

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
  const local = JSON.parse(await readFile(path.join(root, "public", "data", "quran", `${surah}.json`), "utf8"));
  const localVerses = new Map(local.verses.map((verse) => [verse.n, verse.ar]));
  const verses = {};
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const params = new URLSearchParams({
      words: "true",
      word_fields: "text_qpc_hafs,translation,transliteration",
      per_page: "50",
      page: String(page),
    });
    const data = await getJson(`${API}/${surah}?${params}`);
    totalPages = data.pagination?.total_pages || 1;
    for (const verse of data.verses || []) {
      const words = (verse.words || [])
        .filter((word) => word.char_type_name === "word")
        .map((word) => {
          const arabic = String(word.text_qpc_hafs || "").trim();
          if (!arabic) throw new Error(`Missing text_qpc_hafs at ${surah}:${verse.verse_number} word ${word.position}`);
          return [
            arabic,
            String(word.transliteration?.text || "").trim(),
            String(word.translation?.text || "").trim(),
          ];
        });
      if (!words.length) continue;
      const target = (localVerses.get(verse.verse_number) || "").replace(/\s+/g, "");
      if (!target) throw new Error(`Missing local Quran text for ${surah}:${verse.verse_number}. Run python scripts/build-data.py first.`);
      const mapped = words.map((word) => mapText(word[0]));
      const aligned = mapped.join("") === target
        ? words.map((word, index) => [mapped[index], word[1], word[2]])
        : alignWords(words, target);
      if (aligned.map((word) => word[0]).join("") !== target) {
        throw new Error(`Word alignment failed for ${surah}:${verse.verse_number}`);
      }
      verses[String(verse.verse_number)] = aligned;
    }
    page += 1;
  }
  return { surah, edition: EDITION, verses };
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
