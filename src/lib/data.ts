import type {
  AdhkarAudioFile,
  AdhkarFile,
  HadithCollectionFile,
  HadithIndex,
  QuranIndex,
  QuranSurah,
  QuranWordsFile,
  TafsirFile,
} from "./types";

const cache = new Map<string, Promise<unknown>>();

export function loadJson<T>(path: string): Promise<T> {
  const key = path;
  const existing = cache.get(key);
  if (existing) return existing as Promise<T>;
  const promise = fetch(path)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
      return (await response.json()) as T;
    })
    .catch((error) => {
      cache.delete(key);
      throw error;
    });
  cache.set(key, promise);
  return promise;
}

export const dataUrl = {
  manifest: "/data/manifest.json",
  quranIndex: "/data/quran/index.json",
  surah: (id: number) => `/data/quran/${id}.json`,
  words: (id: number) => `/data/words/${id}.json`,
  tafsir: (id: number) => `/data/tafsir/${id}.json`,
  adhkar: "/data/adhkar.json",
  adhkarAudio: "/data/adhkar-audio.json",
  hadithIndex: "/data/hadith/index.json",
  hadithCollection: (id: string) => `/data/hadith/collections/${id}.json`,
};

export function getQuranIndex(): Promise<QuranIndex> {
  return loadJson<QuranIndex>(dataUrl.quranIndex);
}

export function getSurah(id: number): Promise<QuranSurah> {
  return loadJson<QuranSurah>(dataUrl.surah(id));
}

export function getSurahWords(id: number): Promise<QuranWordsFile> {
  return loadJson<QuranWordsFile>(dataUrl.words(id));
}

export function getTafsir(id: number): Promise<TafsirFile> {
  return loadJson<TafsirFile>(dataUrl.tafsir(id));
}

export function getAdhkar(): Promise<AdhkarFile> {
  return loadJson<AdhkarFile>(dataUrl.adhkar);
}

export function getAdhkarAudio(): Promise<AdhkarAudioFile> {
  return loadJson<AdhkarAudioFile>(dataUrl.adhkarAudio);
}

export function getHadithIndex(): Promise<HadithIndex> {
  return loadJson<HadithIndex>(dataUrl.hadithIndex);
}

export function getHadithCollection(id: string): Promise<HadithCollectionFile> {
  return loadJson<HadithCollectionFile>(dataUrl.hadithCollection(id));
}

export async function getAllHadithCollections(): Promise<HadithCollectionFile[]> {
  const index = await getHadithIndex();
  return Promise.all(index.collections.map((collection) => getHadithCollection(collection.id)));
}

export async function getVerseByRef(ref: string): Promise<{ surah: QuranSurah; verse: QuranSurah["verses"][number] } | null> {
  const [s, a] = ref.split(":").map(Number);
  if (!s || !a) return null;
  const surah = await getSurah(s);
  const verse = surah.verses.find((item) => item.n === a);
  return verse ? { surah, verse } : null;
}

export async function getVersesByRefs(refs: string[]): Promise<{ ref: string; surah: QuranSurah; verse: QuranSurah["verses"][number] }[]> {
  const uniqueSurahs = Array.from(new Set(refs.map((ref) => Number(ref.split(":")[0])).filter(Boolean)));
  const surahs = new Map<number, QuranSurah>();
  await Promise.all(
    uniqueSurahs.map(async (id) => {
      try {
        surahs.set(id, await getSurah(id));
      } catch {
        /* a missing reference is skipped in the UI */
      }
    }),
  );
  const output: { ref: string; surah: QuranSurah; verse: QuranSurah["verses"][number] }[] = [];
  for (const ref of refs) {
    const [s, a] = ref.split(":").map(Number);
    const surah = surahs.get(s);
    const verse = surah?.verses.find((item) => item.n === a);
    if (surah && verse) output.push({ ref, surah, verse });
  }
  return output;
}

export function ayahAudioUrl(global: number, reciterId: string, reciters: QuranIndex["reciters"], verse?: { surah?: number; ayah?: number }, bitrate: 64 | 128 = 128): string {
  const reciter = reciters.find((item) => item.id === reciterId) || reciters[0];
  if (reciter?.url) {
    const surah = verse?.surah;
    const ayah = verse?.ayah;
    const pad = (value: number | undefined, width: number) => (value == null ? "" : String(value).padStart(width, "0"));
    return reciter.url
      .replace("{ayah}", String(global))
      .replace("{surah}", surah == null ? "" : String(surah))
      .replace("{ayah3}", pad(ayah, 3))
      .replace("{surah3}", pad(surah, 3));
  }
  const slug = reciterId === "maher" ? "ar.mahermuaiqly" : reciterId === "husary" ? "ar.husary" : reciterId === "minshawi" ? "ar.minshawi" : reciterId === "shatri" ? "ar.shaatree" : "ar.alafasy";
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${slug}/${global}.mp3`;
}

export function clearDataCache(): void {
  cache.clear();
}
