#!/usr/bin/env python3
"""Build the offline scripture data for Sadaqah from open, referenced sources.

Sources
  Quran Arabic (KFGQPC Uthmanic Hafs v3):
      https://text.quran.ws/download?edition=hafs&format=txt (KFGQPC UthmanicHafs v3.0)
  Quran transliteration and Saheeh International translation:
      https://quran-json.risanb.com  (CC BY-SA 4.0; credits in manifest)
  Tafsir Al-Mukhtasar (English):
      https://github.com/spa5k/tafsir_api (MIT repository)
  Hadith:
      https://github.com/CheeseWithSauce/HadithsJSONFormat (MIT)
  Adhkar and Duas:
      https://github.com/anno143/Daily-Dhikr-Adhkar-JSON-Dataset (free use with attribution)

The script never generates or edits scripture. It only joins, normalises and stores
the source text with its reference so the app can work offline.
"""
from __future__ import annotations

import concurrent.futures
import io
import json
import re
import shutil
import sys
import time
import urllib.error
import urllib.request
import zipfile
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
SCRATCH = ROOT / ".scratch"
QURAN_BASE = "https://quran-json.risanb.com"
QURAN_V3_URL = "https://text.quran.ws/download?edition=hafs&format=txt"
QURAN_V3_CACHE = "hafs-v3.txt"
ADHKAR_QPC_OVERRIDES_PATH = ROOT / "scripts" / "adhkar-qpc-overrides.json"
ADHKAR_TEXT_OVERRIDES_PATH = ROOT / "scripts" / "adhkar-text-overrides.json"
ADHKAR_EXTRA_ITEMS_PATH = ROOT / "scripts" / "adhkar-extra-items.json"
ADHKAR_STANDALONE_SHADDA_IDS = {"dua-47", "dua-52", "dua-53", "dua-63", "dua-89", "dua-111"}
TAFSIR_BASE = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-tafsir-al-mukhtasar"
HADITH_ZIP = "https://codeload.github.com/CheeseWithSauce/HadithsJSONFormat/zip/refs/heads/main"
ADHKAR_RAW = "https://raw.githubusercontent.com/anno143/Daily-Dhikr-Adhkar-JSON-Dataset/main"
TAFSIR_EDITION = "Al-Mukhtasar (English)"


def log(msg: str) -> None:
    print(msg, flush=True)


def fetch_bytes(url: str, cache_name: str | None = None, retries: int = 4) -> bytes:
    cache_path = SCRATCH / cache_name if cache_name else None
    if cache_path and cache_path.exists() and cache_path.stat().st_size > 20:
        return cache_path.read_bytes()
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "SadaqahBuild/1.0"})
            with urllib.request.urlopen(req, timeout=60) as response:
                payload = response.read()
            if cache_path:
                cache_path.parent.mkdir(parents=True, exist_ok=True)
                cache_path.write_bytes(payload)
            return payload
        except Exception as error:  # noqa: BLE001
            last_error = error
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"Could not fetch {url}: {last_error}")


def fetch_json(url: str, cache_name: str | None = None):
    return json.loads(fetch_bytes(url, cache_name).decode("utf-8-sig"))


def write_json(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def clean_space(value: str) -> str:
    return re.sub(r"[ \t]+", " ", (value or "").replace("\r", "")).strip()


_V3_CACHE: dict[int, dict[int, str]] | None = None


def load_v3_chapters() -> dict[int, dict[int, str]]:
    """Load the KFGQPC Uthmanic Hafs v3 text file from quran.ws (cached in .scratch)."""
    global _V3_CACHE
    if _V3_CACHE is not None:
        return _V3_CACHE
    payload = fetch_bytes(QURAN_V3_URL, QURAN_V3_CACHE).decode("utf-8")
    chapters: dict[int, dict[int, str]] = {}
    count = 0
    for raw_line in payload.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split("|", 2)
        if len(parts) != 3:
            raise RuntimeError(f"Unexpected KFGQPC Hafs v3 line: {line[:60]}")
        try:
            surah = int(parts[0])
            ayah = int(parts[1])
        except ValueError as error:
            raise RuntimeError(f"Bad KFGQPC Hafs v3 verse key: {line[:60]}") from error
        text = clean_space(parts[2])
        if not text:
            raise RuntimeError(f"Empty KFGQPC Hafs v3 text for {surah}:{ayah}")
        chapters.setdefault(surah, {})[ayah] = text
        count += 1
    if count != 6236:
        raise RuntimeError(f"Expected 6236 KFGQPC Hafs v3 ayahs, got {count}")
    if sorted(chapters) != list(range(1, 115)):
        raise RuntimeError("KFGQPC Hafs v3 text does not have all 114 surahs")
    for surah in range(1, 115):
        verses = chapters[surah]
        if sorted(verses) != list(range(1, len(verses) + 1)):
            raise RuntimeError(f"Unexpected KFGQPC Hafs v3 verse list for surah {surah}")
    _V3_CACHE = chapters
    return chapters


def qpc_corpus() -> str:
    chapters = load_v3_chapters()
    basmala = chapters[1][1]
    parts: list[str] = []
    for surah in range(1, 115):
        if surah not in (1, 9):
            parts.append(basmala)
        for number in sorted(chapters[surah]):
            parts.append(chapters[surah][number])
    return re.sub(r"\s+", " ", " ".join(parts)).strip()


# ---------------------------------------------------------------------------
# Quran and tafsir
# ---------------------------------------------------------------------------
def build_quran() -> dict:
    log("Building Quran data ...")
    chapters = fetch_json(f"{QURAN_BASE}/chapters.json", "src-chapters.json")
    translit_all = fetch_json(f"{QURAN_BASE}/transliteration/en/quran.json", "src-translit-en.json")
    translation_all = fetch_json(f"{QURAN_BASE}/translations/en-saheeh/quran.json", "src-translation-en-saheeh.json")
    if isinstance(translit_all, dict):
        translit_all = translit_all.get("chapters") or translit_all.get("quran")
    if isinstance(translation_all, dict):
        translation_all = translation_all.get("chapters") or translation_all.get("quran")
    if not (isinstance(translit_all, list) and isinstance(translation_all, list)):
        raise RuntimeError("Unexpected bulk Quran response shape")

    chapters.sort(key=lambda item: item["id"])
    arabic_by_id = load_v3_chapters()
    translit_by_id = {int(c["id"]): c for c in translit_all}
    translation_by_id = {int(c["id"]): c for c in translation_all}

    def load_tafsir(surah: int):
        return fetch_json(f"{TAFSIR_BASE}/{surah}.json", f"src-tafsir/{surah}.json")

    tafsir_raw: dict[int, list] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        futures = {pool.submit(load_tafsir, s["id"]): s["id"] for s in chapters}
        for future in concurrent.futures.as_completed(futures):
            surah = futures[future]
            try:
                tafsir_raw[surah] = future.result()
            except Exception as error:  # noqa: BLE001
                log(f"  tafsir {surah} failed: {error}")
                tafsir_raw[surah] = []

    quran_dir = DATA / "quran"
    tafsir_dir = DATA / "tafsir"
    if quran_dir.exists():
        shutil.rmtree(quran_dir)
    if tafsir_dir.exists():
        shutil.rmtree(tafsir_dir)
    quran_dir.mkdir(parents=True, exist_ok=True)
    tafsir_dir.mkdir(parents=True, exist_ok=True)

    index_chapters = []
    global_number = 0
    basmala = arabic_by_id[1][1]
    total_tafsir = 0

    for chapter in chapters:
        sid = int(chapter["id"])
        a_by_number = arabic_by_id[sid]
        t_verses = translit_by_id[sid]["verses"]
        e_verses = translation_by_id[sid]["verses"]
        expected = int(chapter["total_verses"])
        if not (len(a_by_number) == len(t_verses) == len(e_verses) == expected):
            raise RuntimeError(
                f"Verse count mismatch in surah {sid}: expected {expected}, got "
                f"{len(a_by_number)}/{len(t_verses)}/{len(e_verses)}"
            )
        verses = []
        for index in range(expected):
            global_number += 1
            av = a_by_number[index + 1]
            tv = t_verses[index]
            ev = e_verses[index]
            verse = {
                "n": index + 1,
                "global": global_number,
                "ar": av,
                "translit": clean_space(tv.get("transliteration", "")),
                "en": clean_space(ev.get("translation", "")),
            }
            footnotes = ev.get("footnotes")
            if footnotes:
                verse["footnotes"] = clean_space(str(footnotes))
            verses.append(verse)
        tafsir_entries = tafsir_raw.get(sid, [])
        tafsir_map: dict[int, str] = {}
        if isinstance(tafsir_entries, list):
            for entry in tafsir_entries:
                try:
                    ayah_no = int(entry.get("ayah"))
                except (TypeError, ValueError):
                    continue
                if 1 <= ayah_no <= expected and entry.get("text"):
                    tafsir_map[ayah_no] = clean_space(str(entry["text"]))
        tafsir_verses = [{"n": n, "text": tafsir_map[n]} for n in sorted(tafsir_map)]
        total_tafsir += len(tafsir_verses)

        surah_payload = {
            "id": sid,
            "name": chapter["name"],
            "translitName": chapter.get("transliteration", ""),
            "meaning": chapter.get("translation", ""),
            "type": chapter.get("type", ""),
            "total": expected,
            "startGlobal": verses[0]["global"],
            "endGlobal": verses[-1]["global"],
            "basmala": basmala if (sid not in (1, 9)) else None,
            "verses": verses,
        }
        write_json(quran_dir / f"{sid}.json", surah_payload)
        write_json(tafsir_dir / f"{sid}.json", {"surah": sid, "edition": TAFSIR_EDITION, "verses": tafsir_verses})

        index_chapters.append(
            {
                "id": sid,
                "name": chapter["name"],
                "translitName": chapter.get("transliteration", ""),
                "meaning": chapter.get("translation", ""),
                "type": chapter.get("type", ""),
                "total": expected,
                "startGlobal": verses[0]["global"],
                "endGlobal": verses[-1]["global"],
            }
        )

    if global_number != 6236:
        raise RuntimeError(f"Expected 6236 Quran verses, got {global_number}")

    index = {
        "chapters": index_chapters,
        "totalVerses": global_number,
        "translation": {
            "id": "en-saheeh",
            "name": "Saheeh International",
            "note": "English translation of the meanings. Footnotes are kept where the source provides them.",
        },
        "transliteration": {
            "id": "en",
            "name": "English transliteration with diacritics",
            "note": "Rule-based Latin reading aid generated from the Arabic text. It helps beginners, but it is not a substitute for learning from a teacher.",
        },
        "arabic": {
            "id": "kfgqpc-uthmanic-hafs-v3",
            "name": "KFGQPC Uthmanic Hafs v3",
            "note": "King Fahd Glorious Quran Printing Complex Uthmanic Hafs text, version 3.0, through quran.ws. The basmala is shown as the opening of Surah 1 and as a header for the other surahs, except Surah 9.",
        },
        "tafsir": {"id": "en-tafsir-al-mukhtasar", "name": TAFSIR_EDITION},
        "reciters": [
            {
                "id": "alafasy",
                "name": "Mishary Rashid Alafasy",
                "style": "Murattal",
                "url": "https://cdn.islamic.network/quran/audio/128/ar.alafasy/{ayah}.mp3",
            },
            {
                "id": "abdulbasit",
                "name": "Abdul Basit Abdus-Samad",
                "style": "Murattal",
                "url": "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/{surah3}{ayah3}.mp3",
            },
            {
                "id": "maher",
                "name": "Maher Al Muaiqly",
                "style": "Murattal",
                "url": "https://cdn.islamic.network/quran/audio/128/ar.mahermuaiqly/{ayah}.mp3",
            },
            {
                "id": "yasser",
                "name": "Yasser Al-Dosari",
                "style": "Murattal",
                "url": "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/{surah3}{ayah3}.mp3",
            },
            {
                "id": "sudais",
                "name": "Abdurrahman As-Sudais",
                "style": "Murattal",
                "url": "https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/{surah3}{ayah3}.mp3",
            },
            {
                "id": "minshawi",
                "name": "Mohamed Siddiq Al-Minshawi",
                "style": "Murattal",
                "url": "https://cdn.islamic.network/quran/audio/128/ar.minshawi/{ayah}.mp3",
            },
            {
                "id": "shatri",
                "name": "Abu Bakr Ash-Shatri",
                "style": "Murattal",
                "url": "https://cdn.islamic.network/quran/audio/128/ar.shaatree/{ayah}.mp3",
            },
            {
                "id": "husary",
                "name": "Mahmoud Khalid Al-Husary",
                "style": "Murattal",
                "url": "https://cdn.islamic.network/quran/audio/128/ar.husary/{ayah}.mp3",
            },
        ],
    }
    write_json(quran_dir / "index.json", index)
    log(f"  Quran: 114 surahs, {global_number} ayahs. Tafsir entries: {total_tafsir}.")
    return {"surahs": 114, "ayahs": global_number, "tafsirEntries": total_tafsir}


# ---------------------------------------------------------------------------
# Hadith
# ---------------------------------------------------------------------------
HADITH_COLLECTIONS = [
    {
        "id": "bukhari",
        "name": "Sahih al-Bukhari",
        "arabicName": "صحيح البخاري",
        "sourceDir": "bukhari",
        "description": "The most authentic collection of hadith, compiled by Imam Muhammad ibn Ismail al-Bukhari.",
    },
    {
        "id": "muslim",
        "name": "Sahih Muslim",
        "arabicName": "صحيح مسلم",
        "sourceDir": "muslim",
        "description": "One of the two most authentic hadith collections, compiled by Imam Muslim ibn al-Hajjaj.",
    },
    {
        "id": "abudawud",
        "name": "Sunan Abi Dawud",
        "arabicName": "سنن أبي داود",
        "sourceDir": "abudawud",
        "description": "A major collection of legal hadith compiled by Imam Abu Dawud al-Sijistani.",
    },
    {
        "id": "tirmidhi",
        "name": "Jami' at-Tirmidhi",
        "arabicName": "جامع الترمذي",
        "sourceDir": "tirmidhi",
        "description": "A major collection compiled by Imam Muhammad ibn Isa at-Tirmidhi, with gradings on many narrations.",
    },
    {
        "id": "nasai",
        "name": "Sunan an-Nasa'i",
        "arabicName": "سنن النسائي",
        "sourceDir": "nasai",
        "description": "A major collection of legal hadith compiled by Imam Ahmad ibn Shu'ayb an-Nasa'i.",
    },
    {
        "id": "ibnmajah",
        "name": "Sunan Ibn Majah",
        "arabicName": "سنن ابن ماجه",
        "sourceDir": "ibnmajah",
        "description": "One of the six major hadith collections, compiled by Imam Ibn Majah al-Qazwini.",
    },
    {
        "id": "nawawi",
        "name": "Forty Hadith of Imam Nawawi",
        "arabicName": "الأربعون النووية",
        "sourceDir": "forty",
        "singleFile": "forty_hadith_of_an-nawawi.json",
        "description": "Forty-two foundational hadith selected by Imam Yahya ibn Sharaf an-Nawawi.",
    },
    {
        "id": "riyadussalihin",
        "name": "Riyad as-Salihin",
        "arabicName": "رياض الصالحين",
        "sourceDir": "riyadussalihin",
        "description": "The Gardens of the Righteous, compiled by Imam an-Nawawi, arranged by topic.",
    },
]


def read_hadith_payload(path: Path) -> list[dict]:
    payload = json.loads(path.read_text(encoding="utf-8-sig"))
    if isinstance(payload, dict):
        return [payload]
    return [item for item in payload if isinstance(item, dict)]


def clean_grade(raw: str) -> str:
    text = clean_space(raw or "")
    text = re.sub(r"^Grade\s*:\s*", "", text, flags=re.I)
    text = re.sub(r"\s*حكم\s*:\s*$", "", text)
    text = re.sub(r"\s*Grade\s*:\s*$", "", text, flags=re.I)
    return text.strip()


def keep_hadith(collection_id: str, grade: str) -> bool:
    """Keep only narrations whose source grading is authentic or hasan.

    Bukhari and Muslim are received as authentic collections. An-Nawawi's Forty and
    Riyad as-Salihin are kept except for entries the dataset explicitly labels weak,
    da'if or fabricated. For the four Sunan collections, a narration is kept only when
    the source grade states Sahih or Hasan and carries no weakness wording.
    """
    gl = (grade or "").lower()
    weak = re.search(r"\b(da'?if|daif|weak|mawdu|mawdu'|fabricated|munkar|batil|rejected|gharib)\b", gl)
    authentic = re.search(r"\b(sahih|hasan)\b", gl)
    if collection_id in ("bukhari", "muslim"):
        return not weak
    if collection_id in ("nawawi", "riyadussalihin"):
        return not weak
    return bool(authentic) and not weak


GRADE_WORDS_RE = re.compile(r"\b(sahih|hasan|da'?if|daif|weak|mawdu|mawdu'|fabricated|munkar|batil|rejected|gharib)\b", re.I)


def build_hadith() -> dict:
    log("Building hadith data ...")
    extracted = SCRATCH / "HadithsJSONFormat-main"
    if not extracted.exists():
        zip_path = SCRATCH / "hadiths.zip"
        if not zip_path.exists():
            log("  downloading hadith source archive ...")
            zip_path.write_bytes(fetch_bytes(HADITH_ZIP))
        with zipfile.ZipFile(zip_path) as archive:
            archive.extractall(SCRATCH)
    sunnah_root = extracted / "Sunnah"
    out_dir = DATA / "hadith"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    (out_dir / "collections").mkdir(parents=True, exist_ok=True)

    index_collections = []
    total_hadith = 0

    for meta in HADITH_COLLECTIONS:
        source_dir = sunnah_root / meta["sourceDir"]
        if meta.get("singleFile"):
            files = [source_dir / meta["singleFile"]]
        else:
            files = sorted(source_dir.glob("*.json"))
        hadiths = []
        books: "OrderedDict[str, int]" = OrderedDict()
        sequence = 0
        excluded_count = 0

        for file_path in files:
            if not file_path.exists():
                log(f"  missing file: {file_path}")
                continue
            for raw in read_hadith_payload(file_path):
                arabic = clean_space(str(raw.get("arabic", "")))
                english = clean_space(str(raw.get("english", "")))
                if not english and not arabic:
                    continue
                book_raw = clean_space(str(raw.get("book", "")))
                match = re.match(r"^(\d+)\s+(.*)$", book_raw)
                if match:
                    book_no, book_title = match.group(1), match.group(2).strip()
                else:
                    book_no, book_title = "", book_raw

                reference_raw = clean_space(str(raw.get("reference", "")))
                ref_match = re.search(
                    r"Reference\s*:\s*(.*?)(?=\s*(?:In-book reference|English translation|USC-MSA|$))",
                    reference_raw,
                    flags=re.I,
                )
                ref_number = ref_match.group(1).strip() if ref_match else reference_raw
                inbook_match = re.search(
                    r"In-book reference\s*:\s*(.*?)(?=\s*(?:English translation|USC-MSA|Reference|$))",
                    reference_raw,
                    flags=re.I,
                )
                in_book = inbook_match.group(1).strip() if inbook_match else ""
                chapter_match = re.search(
                    r"Chapter\s*:\s*(.*?)(?=\s*(?:In-book reference|Reference|English translation|USC-MSA|$))",
                    reference_raw,
                    flags=re.I,
                )
                chapter_title = chapter_match.group(1).strip() if chapter_match else ""

                grade_value = clean_grade(str(raw.get("grade", "")))
                if not keep_hadith(meta["id"], grade_value):
                    excluded_count += 1
                    continue
                if not GRADE_WORDS_RE.search(grade_value):
                    grade_value = ""
                sequence += 1
                book_key = f"Book {book_no}: {book_title}" if book_no else (book_title or "General")
                books[book_key] = books.get(book_key, 0) + 1
                hadiths.append(
                    {
                        "id": f"{meta['id']}-{sequence}",
                        "seq": sequence,
                        "sourceId": raw.get("id", sequence),
                        "collection": meta["id"],
                        "bookNo": book_no,
                        "book": book_title or book_key,
                        "bookLabel": book_key,
                        "chapter": chapter_title or in_book,
                        "chapterSource": "title" if chapter_title else ("in-book reference" if in_book else "not stated"),
                        "reference": ref_number,
                        "inBook": in_book,
                        "grade": grade_value,
                        "arabic": arabic,
                        "english": english,
                    }
                )

        payload = {
            "id": meta["id"],
            "name": meta["name"],
            "arabicName": meta["arabicName"],
            "description": meta["description"],
            "source": "HadithsJSONFormat (sunnah.com text, MIT)",
            "books": [{"name": name, "count": count} for name, count in books.items()],
            "hadiths": hadiths,
        }
        write_json(out_dir / "collections" / f"{meta['id']}.json", payload)
        total_hadith += len(hadiths)
        index_collections.append(
            {
                "id": meta["id"],
                "name": meta["name"],
                "arabicName": meta["arabicName"],
                "description": meta["description"],
                "count": len(hadiths),
                "bookCount": len(books),
                "excludedCount": excluded_count,
                "file": f"hadith/collections/{meta['id']}.json",
            }
        )
        log(f"  {meta['name']}: {len(hadiths)} hadith across {len(books)} books (excluded {excluded_count})")

    write_json(
        out_dir / "index.json",
        {
            "total": total_hadith,
            "collections": index_collections,
            "source": {
                "name": "HadithsJSONFormat",
                "url": "https://github.com/CheeseWithSauce/HadithsJSONFormat",
                "note": "Arabic text, English translation, book names, references and gradings are kept from the source. Chapter titles appear only where the source states them; otherwise the in-book reference is shown. Narrations graded weak, da'if or fabricated are excluded. From the four Sunan collections only narrations explicitly graded Sahih or Hasan are included. Forty Hadith of Imam Nawawi is included in full; Riyad as-Salihin includes only entries not marked weak in the source.",
            },
        },
    )
    return {"collections": len(index_collections), "hadith": total_hadith}


# ---------------------------------------------------------------------------
# Adhkar and Duas
# ---------------------------------------------------------------------------
REQUIRED_CATEGORIES = [
    ("morning", "Morning Adhkar", "Start the day with remembrance and protection."),
    ("evening", "Evening Adhkar", "Close the day with gratitude and trust in Allah."),
    ("after_salah", "After Salah", "Short remembrances to say after the obligatory prayers."),
    ("before_sleep", "Before Sleeping", "Duas for the end of the day and for sleep."),
    ("upon_waking", "Upon Waking", "Duas for when you wake up."),
    ("entering_home", "Entering the House", "Duas for coming home."),
    ("leaving_home", "Leaving the House", "Duas for stepping out with trust in Allah."),
    ("entering_mosque", "Entering the Mosque", "Duas for entering the mosque."),
    ("leaving_mosque", "Leaving the Mosque", "Duas for leaving the mosque."),
    ("before_eating", "Before Eating", "Begin a meal with the name of Allah."),
    ("after_eating", "After Eating", "Thank Allah after a meal."),
    ("travel", "Travel", "Duas for journeys and returning home."),
    ("protection", "Protection", "Duas for safety from harm and evil."),
    ("forgiveness", "Forgiveness", "Istighfar and duas for seeking Allah's forgiveness."),
    ("quranic_duas", "Quranic Duas", "Supplications taken from the Quran."),
    ("prophetic_duas", "Prophetic Duas", "Supplications taught by the Prophet ﷺ in the Sunnah."),
    ("general", "General Supplications", "Everyday remembrances and supplications."),
    ("prayer", "Prayer & Mosque", "Duas said during prayer and around the mosque."),
]


def extract_count(text: str) -> int:
    match = re.search(r"(\d+)\s*[x×]", text or "")
    if match:
        value = int(match.group(1))
        return value if 1 <= value <= 1000 else 1
    match = re.search(r"\b(\d+)\s*times\b", text or "", flags=re.I)
    if match:
        value = int(match.group(1))
        return value if 1 <= value <= 1000 else 1
    return 1


def grading_note(reference: str, *notes: str) -> str:
    joined = " ".join([reference, *notes]).lower()
    if re.search(r"\b(weak|da'?if|daif|fabricated|mawdu|munkar)\b", joined):
        return "The source notes a weakness or caution about this narration. Read the reference note before sharing it."
    if "quran" in reference.lower() and not re.search(r"sahih|sunan|tirmidhi|bukhari|muslim|ibn majah|ahmad|malik|adab", reference.lower()):
        return "Quranic text. The reference is given in the source."
    return "Grade is not stated in the source dataset. Refer to the cited collection and a qualified scholar."


FLAGGED_ADHKAR = {
    "dhikr-37": "Tahlil ten times after Fajr and Maghrib. The source notes a difference of grading: at-Tirmidhi graded it hasan sahih while al-Albani graded it da'if (Jami' at-Tirmidhi 3474).",
    "dhikr-22": "Hasbiyallahu la ilaha illa Huwa seven times, a statement of Abu ad-Darda'. The source notes disputed grading; al-Albani graded it mawdu' and others graded the chain hasan (Sunan Abi Dawud 5081).",
    "dhikr-63": "Hasbiyallahu la ilaha illa Huwa seven times, a statement of Abu ad-Darda'. The source notes disputed grading; al-Albani graded it mawdu' and others graded the chain hasan (Sunan Abi Dawud 5081).",
    "dua-8": "Entering the Home dua. The chain of Sunan Abi Dawud 5096 is graded weak by al-Albani.",
}
WEAK_TEXT_RE = re.compile(r"\b(weak|da'?if|daif|fabricated|mawdu|munkar|batil|rejected)\b", re.I)


def is_weak_text(*values: str) -> bool:
    return bool(WEAK_TEXT_RE.search(" ".join(v or "" for v in values)))


def build_adhkar() -> dict:
    log("Building adhkar and duas ...")
    adhkar_raw = fetch_json(f"{ADHKAR_RAW}/Adhkar.json", "src-adhkar.json")
    duas_raw = fetch_json(f"{ADHKAR_RAW}/Duas.json", "src-duas.json")
    duas = duas_raw.get("duas", duas_raw) if isinstance(duas_raw, dict) else duas_raw

    items: list[dict] = []
    excluded: list[dict] = []

    for raw in adhkar_raw:
        raw_id = f"dhikr-{raw.get('id')}"
        if raw_id in FLAGGED_ADHKAR:
            excluded.append({"id": raw_id, "title": clean_space(raw.get("dhikr", "")), "reason": FLAGGED_ADHKAR[raw_id]})
            continue
        if is_weak_text(raw.get("reference", ""), raw.get("recommended_count", "")):
            excluded.append({"id": raw_id, "title": clean_space(raw.get("dhikr", "")), "reason": "The source reference itself notes a weakness or caution."})
            continue
        category = raw.get("category", "general")
        tags: list[str] = []
        if category == "morning":
            tags += ["morning"]
        elif category == "evening":
            tags += ["evening"]
        elif category == "after_prayer":
            tags += ["after_salah"]
        elif category == "forgiveness":
            tags += ["forgiveness", "general"]
        elif category == "general":
            tags += ["general"]
        elif category == "salawat":
            tags += ["general", "prophetic_duas"]
        elif category == "distress":
            tags += ["general", "protection", "prophetic_duas"]
        else:
            tags += ["general"]
        title = clean_space(raw.get("dhikr", "Dhikr"))
        if category in ("morning", "evening") and re.search(r"protection|ayat al-kursi|ruqyah|well-being", title, flags=re.I):
            tags.append("protection")
        count_note = clean_space(raw.get("recommended_count", ""))
        items.append(
            {
                "id": f"dhikr-{raw.get('id')}",
                "sourceId": raw.get("id"),
                "kind": "dhikr",
                "title": title,
                "titleAr": clean_space(raw.get("dhikr_ar", "")),
                "arabic": clean_space(raw.get("arabic", "")),
                "transliteration": clean_space(raw.get("transliteration", "")),
                "translation": clean_space(raw.get("translation_english", "")),
                "reference": clean_space(raw.get("reference", "")),
                "categories": list(dict.fromkeys(tags)),
                "sourceGroup": category.replace("_", " ").title(),
                "count": extract_count(count_note),
                "countNote": count_note,
                "when": count_note,
                "grading": grading_note(raw.get("reference", ""), count_note, raw.get("translation_english", "")),
                "reviewStatus": "source-linked",
            }
        )

    for raw in duas:
        raw_id = f"dua-{raw.get('id')}"
        if raw_id in FLAGGED_ADHKAR:
            excluded.append({"id": raw_id, "title": clean_space(raw.get("title", "")), "reason": FLAGGED_ADHKAR[raw_id]})
            continue
        if is_weak_text(raw.get("reference", ""), raw.get("when", "")):
            excluded.append({"id": raw_id, "title": clean_space(raw.get("title", "")), "reason": "The source reference itself notes a weakness or caution."})
            continue
        topic = raw.get("topic", "general")
        title = clean_space(raw.get("title", "Dua"))
        when = clean_space(raw.get("when", ""))
        ref = clean_space(raw.get("reference", ""))
        if topic == "sleep":
            if "Waking" in title:
                tags = ["upon_waking", "prophetic_duas"]
            elif "Bad Dream" in title:
                tags = ["distress", "protection", "general", "prophetic_duas"]
            else:
                tags = ["before_sleep", "prophetic_duas"]
        elif topic == "home":
            tags = ["leaving_home" if "Leaving" in title else "entering_home", "prophetic_duas"]
        elif topic == "mosque_prayer":
            if title == "Entering the Mosque":
                tags = ["entering_mosque", "prayer", "prophetic_duas"]
            elif title == "Leaving the Mosque":
                tags = ["leaving_mosque", "prayer", "prophetic_duas"]
            elif "Quran" in ref:
                tags = ["prayer", "quranic_duas"]
            else:
                tags = ["prayer", "prophetic_duas", "general"]
        elif topic == "food_drink":
            if title in ("Before Eating", "If You Forget Bismillah"):
                tags = ["before_eating", "prophetic_duas"]
            elif title in ("After Eating", "After Eating (Abundant Praise)"):
                tags = ["after_eating", "prophetic_duas"]
            else:
                tags = ["general", "after_eating", "prophetic_duas"]
        elif topic == "travel":
            tags = ["travel", "prophetic_duas"]
        elif topic == "distress":
            tags = ["distress", "prophetic_duas", "general"]
            if "Quran" in ref:
                tags.append("quranic_duas")
        elif topic == "forgiveness":
            tags = ["forgiveness", "prophetic_duas"]
            if "Quran" in ref:
                tags.append("quranic_duas")
        elif topic == "protection":
            tags = ["protection", "prophetic_duas", "general"]
            if "Quran" in ref:
                tags.append("quranic_duas")
        elif topic == "quranic":
            tags = ["quranic_duas"]
            if re.search(r"sahih|sunan|tirmidhi|bukhari|muslim|ibn majah|ahmad|nasai|abi dawud", ref, flags=re.I):
                tags.append("prophetic_duas")
        else:
            tags = ["general", "prophetic_duas"]
            if "Quran" in ref:
                tags.append("quranic_duas")
        if "Quran" in ref and "quranic_duas" not in tags:
            tags.append("quranic_duas")
        count_note = when or "Once"
        items.append(
            {
                "id": f"dua-{raw.get('id')}",
                "sourceId": raw.get("id"),
                "kind": "dua",
                "title": title,
                "titleAr": clean_space(raw.get("title_ar", "")),
                "arabic": clean_space(raw.get("arabic", "")),
                "transliteration": clean_space(raw.get("transliteration", "")),
                "translation": clean_space(raw.get("translation_english", "")),
                "reference": ref,
                "categories": list(dict.fromkeys(tags)),
                "sourceGroup": "Dua",
                "topic": topic,
                "count": extract_count(count_note),
                "countNote": count_note,
                "when": when,
                "grading": grading_note(ref, when, raw.get("translation_english", "")),
                "reviewStatus": "source-linked",
            }
        )

    # Curated authentic replacement for the removed entering-home dua.
    items.append(
        {
            "id": "dhikr-curated-entering-home",
            "sourceId": 0,
            "kind": "dhikr",
            "title": "Mention Allah's name when entering",
            "titleAr": "ذكر اسم الله عند الدخول",
            "arabic": "بِسْمِ اللَّهِ",
            "transliteration": "Bismillah",
            "translation": "In the name of Allah.",
            "reference": "Sahih Muslim 2018a",
            "categories": ["entering_home", "prophetic_duas", "general"],
            "sourceGroup": "Curated",
            "topic": "home",
            "count": 1,
            "countNote": "Once when entering",
            "when": "On entering the home",
            "grading": "Authentic. Sahih Muslim 2018a. Jabir ibn Abdullah reported that the Prophet ﷺ said: 'When a person enters his house and mentions the name of Allah at the time of entering it and while eating the food, Satan says: You have no place to spend the night and no evening meal.'",
            "reviewStatus": "verified",
        }
    )

    # Apply the Quranic text overrides. Each override is checked against the
    # KFGQPC Uthmanic Hafs v3 corpus so a stale or edited entry cannot slip in.
    overrides = json.loads(ADHKAR_QPC_OVERRIDES_PATH.read_text(encoding="utf-8"))
    item_ids = {item["id"] for item in items}
    missing_overrides = sorted(set(overrides) - item_ids)
    if missing_overrides:
        raise RuntimeError(f"Adhkar QPC overrides point to missing items: {missing_overrides}")
    corpus = qpc_corpus()
    applied = 0
    for item in items:
        text = overrides.get(item["id"])
        if text is None:
            continue
        normalized = re.sub(r"\s+", " ", text).strip()
        valid = normalized in corpus
        if not valid and item["id"] in ADHKAR_STANDALONE_SHADDA_IDS and normalized:
            restored = normalized[0] + "\u0651" + normalized[1:]
            valid = restored in corpus
        if not valid:
            raise RuntimeError(f"Adhkar QPC override for {item['id']} is not in the KFGQPC Uthmanic Hafs v3 text")
        item["arabic"] = clean_space(text)
        item["qpcHafs"] = True
        applied += 1
    if applied != len(overrides):
        raise RuntimeError(f"Applied {applied} adhkar QPC overrides, expected {len(overrides)}")
    log(f"  Adhkar Quranic overrides applied: {applied}.")

    # Apply wording corrections and extra entries checked against Hisn al-Muslim
    # and the cited narrations. Values live in scripts/ so future data rebuilds
    # keep the same corrections.
    text_overrides = json.loads(ADHKAR_TEXT_OVERRIDES_PATH.read_text(encoding="utf-8"))
    missing_text = sorted(set(text_overrides) - item_ids)
    if missing_text:
        raise RuntimeError(f"Adhkar text overrides point to missing items: {missing_text}")
    for item in items:
        fields = text_overrides.get(item["id"])
        if not fields:
            continue
        for key, value in fields.items():
            if key == "removeQpcHafs":
                item.pop("qpcHafs", None)
            else:
                item[key] = value
    extras = json.loads(ADHKAR_EXTRA_ITEMS_PATH.read_text(encoding="utf-8"))
    for extra in extras:
        if extra["id"] in item_ids:
            raise RuntimeError(f"Extra adhkar item already exists: {extra['id']}")
        items.append(extra)
        item_ids.add(extra["id"])
    log(f"  Adhkar text overrides applied: {len(text_overrides)}. Extra items added: {len(extras)}.")

    counts = Counter(tag for item in items for tag in item["categories"])
    categories = [
        {"id": cid, "name": name, "description": desc, "count": counts.get(cid, 0)}
        for cid, name, desc in REQUIRED_CATEGORIES
    ]
    missing = [c["id"] for c in categories if c["count"] == 0]
    if missing:
        raise RuntimeError(f"Empty adhkar categories: {missing}")

    write_json(
        DATA / "adhkar.json",
        {
            "total": len(items),
            "categories": categories,
            "items": items,
            "excluded": excluded,
            "source": {
                "name": "Daily Adhkar & Duas JSON Dataset",
                "url": "https://github.com/anno143/Daily-Dhikr-Adhkar-JSON-Dataset",
                "license": "Free to use in personal and commercial projects with a link back to the repository.",
                "note": "Arabic, transliteration, translation, repetition notes and references come from the source dataset. Corrected entries follow the cited Hisn al-Muslim and hadith wording, with corrections stored in scripts/adhkar-text-overrides.json. Category tags group the entries for reading. Quranic entries use the exact KFGQPC Uthmanic Hafs v3 text and are flagged qpcHafs for the Uthmanic Hafs font.",
            },
        },
    )
    log(f"  Adhkar: {len(adhkar_raw)} entries; Duas: {len(duas)} entries; excluded: {len(excluded)}; kept: {len(items)}. Categories: {len(categories)}.")
    return {"categories": len(categories), "items": len(items)}


def main() -> int:
    DATA.mkdir(parents=True, exist_ok=True)
    SCRATCH.mkdir(parents=True, exist_ok=True)
    quran = build_quran()
    hadith = build_hadith()
    adhkar = build_adhkar()
    manifest = {
        "generatedBy": "scripts/build-data.py",
        "quran": quran,
        "hadith": hadith,
        "adhkar": adhkar,
        "sources": [
            {"name": "KFGQPC Uthmanic Hafs v3", "url": "https://text.quran.ws/download?edition=hafs&format=txt", "license": "King Fahd Glorious Quran Printing Complex UthmanicHafs v3.0 text; redistribution subject to KFGQPC terms"},
            {"name": "Quran JSON (translation and transliteration)", "url": "https://quran-json.risanb.com", "license": "CC BY-SA 4.0; translation and transliteration under their stated licences"},
            {"name": "Tafsir API", "url": "https://github.com/spa5k/tafsir_api", "license": "MIT repository licence"},
            {"name": "HadithsJSONFormat", "url": "https://github.com/CheeseWithSauce/HadithsJSONFormat", "license": "MIT"},
            {"name": "Daily Adhkar & Duas JSON Dataset", "url": "https://github.com/anno143/Daily-Dhikr-Adhkar-JSON-Dataset", "license": "Free use with attribution"},
            {"name": "OpenDua Hisn al-Muslim audio", "url": "https://opendua.hdfund.org/downloads", "license": "CC BY 4.0, recitation by Muhammad Jumah"},
            {"name": "Masnun Dua audio", "url": "https://github.com/islamicapi/masnun-dua", "license": "Open source library, free to use"},
        ],
    }
    write_json(DATA / "manifest.json", manifest)
    log("Data build complete.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        log(f"DATA BUILD FAILED: {exc}")
        raise
