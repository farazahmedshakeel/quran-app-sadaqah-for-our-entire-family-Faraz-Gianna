"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, ErrorBlock, Modal, PageHeader, SaveButton, SectionHead, Segmented, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { ayahAudioUrl, getQuranIndex, getSurah, getSurahWords, getTafsir } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { useAppStore, useHydrated } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { QuranIndex, QuranSurah, QuranVerse, QuranWord, QuranWordsFile, TafsirFile } from "@/lib/types";
import { cn, copyText, localDateKey } from "@/lib/utils";

type ListFilter = "all" | "juz30" | "short";

function cleanTranslation(text: string): string {
  return text
    .replace(/^\(\d+\)\s*/, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\s+-\s*$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function toArabicNumber(value: number): string {
  return value.toLocaleString("ar-EG");
}

function WordList({ words, onWord }: { words?: QuranWord[]; onWord: (word: QuranWord, position: number) => void }) {
  if (!words || !words.length) return <p className="tiny muted">Word by word meanings are not available for this ayah.</p>;
  return (
    <div className="word-chips">
      {words.map((word, index) => (
        <button
          key={index}
          type="button"
          className="word-chip"
          title={word[2] ? `${word[1]}${word[1] ? " · " : ""}${word[2]}` : word[0]}
          onClick={(event) => {
            event.stopPropagation();
            onWord(word, index);
          }}
        >
          <span className="word-chip-ar" lang="ar" dir="rtl">{word[0]}</span>
          <span className="word-chip-en">{word[2] || word[1]}</span>
        </button>
      ))}
    </div>
  );
}

function SurahSkeleton() {
  return (
    <div aria-label="Loading surah" role="status">
      <Skeleton style={{ height: 34, width: "42%", marginBottom: 12 }} />
      <Skeleton style={{ height: 14, width: "64%", marginBottom: 26 }} />
      {[0, 1, 2].map((item) => (
        <div key={item} style={{ padding: "18px 0", borderBottom: "1px solid var(--line)" }}>
          <Skeleton style={{ height: 20, width: "22%", marginBottom: 14 }} />
          <Skeleton style={{ height: 30, width: "96%", marginBottom: 8, marginLeft: "auto" }} />
          <Skeleton style={{ height: 30, width: "82%", marginBottom: 14, marginLeft: "auto" }} />
          <Skeleton style={{ height: 12, width: "92%", marginBottom: 7 }} />
          <Skeleton style={{ height: 12, width: "72%" }} />
        </div>
      ))}
    </div>
  );
}

interface LoadedSurah {
  surah: QuranSurah;
  words: QuranWordsFile | null;
}

function MushafView({
  index,
  settings,
  onWord,
  onOpenSurah,
}: {
  index: QuranIndex;
  settings: { translit: boolean; translation: boolean; arabicFontSize: number };
  onWord: (surah: QuranSurah, verse: QuranVerse, word: QuranWord, position: number, edition: string) => void;
  onOpenSurah: (id: number, ayah?: number) => void;
}) {
  const [visibleCount, setVisibleCount] = useState(3);
  const [loaded, setLoaded] = useState<Record<number, LoadedSurah>>({});
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const sentinel = useRef<HTMLDivElement | null>(null);
  const total = index.chapters.length;

  useEffect(() => {
    const pending = index.chapters.slice(0, visibleCount).filter((chapter) => !loaded[chapter.id]);
    if (!pending.length) {
      setLoading(false);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    Promise.all(
      pending.map(async (chapter) => {
        const [surah, words] = await Promise.all([getSurah(chapter.id), getSurahWords(chapter.id).catch(() => null)]);
        return [chapter.id, { surah, words }] as const;
      }),
    )
      .then((entries) => {
        if (cancelled) return;
        setLoaded((previous) => {
          const next = { ...previous };
          for (const [id, value] of entries) next[id] = value;
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [index, visibleCount, loaded, retry]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || visibleCount >= total) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisibleCount((value) => Math.min(total, value + 3));
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleCount, total]);

  return (
    <div className="mushaf-view">
      <div className="card-soft mushaf-intro">
        <div>
          <strong>The full mushaf</strong>
          <p className="tiny muted">Read every surah in order in the Uthmani script. Open Word by word under an ayah to see word meanings and save a word. Tap a surah or an ayah to open audio and tafsir.</p>
        </div>
        <Badge tone="green" icon="book">{`Surahs 1 to ${Math.min(visibleCount, total)} of ${total}`}</Badge>
      </div>

      {index.chapters.slice(0, visibleCount).map((chapter) => {
        const item = loaded[chapter.id];
        if (!item) {
          return (
            <div key={chapter.id} className="mushaf-surah" role="status" aria-label={`Loading ${chapter.translitName}`}>
              <Skeleton style={{ height: 28, width: "38%", marginBottom: 12 }} />
              <Skeleton style={{ height: 26, width: "92%", marginBottom: 8, marginLeft: "auto" }} />
              <Skeleton style={{ height: 26, width: "76%", marginBottom: 10, marginLeft: "auto" }} />
              <Skeleton style={{ height: 12, width: "88%" }} />
            </div>
          );
        }
        const { surah, words } = item;
        return (
          <section key={surah.id} id={`mushaf-surah-${surah.id}`} className="mushaf-surah">
            <div className="reader-head">
              <div>
                <div className="row-wrap" style={{ marginBottom: 7 }}>
                  <Badge tone="green">Surah {surah.id}</Badge>
                  <Badge>{surah.type === "meccan" ? "Makkah" : "Madinah"}</Badge>
                  <Badge icon="book">{surah.total} ayahs</Badge>
                </div>
                <h2 style={{ fontSize: "clamp(1.6rem, 2.6vw, 2.1rem)" }}>{surah.translitName}</h2>
                <p className="small muted">“{surah.meaning}”</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="surah-title-ar">{surah.name}</div>
                <div className="row-wrap" style={{ justifyContent: "flex-end", marginTop: 8 }}>
                  <SaveButton
                    compact={false}
                    item={{
                      id: `surah:${surah.id}`,
                      type: "book",
                      title: `Surah ${surah.translitName} (${surah.id})`,
                      subtitle: `${surah.meaning} · ${surah.total} ayahs`,
                      snippet: `Surah ${surah.id} of the Quran`,
                      arabic: surah.name,
                      href: `/quran/?surah=${surah.id}`,
                    }}
                  />
                  <Button variant="secondary" size="sm" icon="book" onClick={() => onOpenSurah(surah.id)}>Open surah</Button>
                </div>
              </div>
            </div>
            {surah.basmala ? (
              <div className="basmala" lang="ar" dir="rtl">{surah.basmala}</div>
            ) : surah.id === 9 ? (
              <div className="notice" style={{ marginTop: 12 }}><Icon name="info" /><span>Surah At-Tawbah does not open with the basmala.</span></div>
            ) : null}
            <div className="mushaf-verses" style={{ ["--arabic-size" as string]: settings.arabicFontSize } as CSSProperties}>
              {surah.verses.map((verse) => {
                const verseWords = words?.verses[String(verse.n)];
                return (
                  <div key={verse.n} id={`mushaf-${surah.id}-${verse.n}`} className="mushaf-verse">
                    <div className="row-between mushaf-verse-head">
                      <span className="ayah-ref"><Ornament size={20} />{surah.translitName} {surah.id}:{verse.n}</span>
                      <div className="row" style={{ gap: 2 }}>
                        <SaveButton
                          item={{
                            id: `quran:${surah.id}:${verse.n}`,
                            type: "ayah",
                            title: `${surah.translitName} ${surah.id}:${verse.n}`,
                            subtitle: "Quran ayah with audio",
                            snippet: cleanTranslation(verse.en).slice(0, 190),
                            arabic: verse.ar,
                            href: `/quran/?surah=${surah.id}&ayah=${verse.n}`,
                            audio: true,
                          }}
                        />
                        <Tooltip label="Open with audio and tafsir">
                          <Button variant="ghost" size="icon-sm" aria-label="Open ayah with audio and tafsir" onClick={() => onOpenSurah(surah.id, verse.n)}><Icon name="arrowRight" size={16} /></Button>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="ayah-ar" lang="ar" dir="rtl">
                      {verse.ar}
                      <span className="mushaf-ayah-num">{toArabicNumber(verse.n)}</span>
                    </div>
                    {settings.translit && verse.translit ? <p className="ayah-translit" lang="en">{verse.translit}</p> : null}
                    {settings.translation ? <p className="ayah-en">{cleanTranslation(verse.en)}</p> : null}
                    {verseWords && verseWords.length ? (
                      <details className="ayah-notes">
                        <summary>Word by word</summary>
                        <WordList words={verseWords} onWord={(word, position) => onWord(surah, verse, word, position, words?.edition || "Quran.com word by word")} />
                      </details>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {failed ? (
        <div className="mushaf-more">
          <ErrorBlock message="Some surahs could not load. Check your connection and try again." onRetry={() => { setFailed(false); setRetry((value) => value + 1); }} />
        </div>
      ) : null}

      {visibleCount < total ? (
        <div ref={sentinel} className="mushaf-more">
          {loading ? <span className="spinner" aria-hidden="true" /> : null}
          <p className="tiny muted">Showing surahs 1 to {visibleCount} of {total}. Scroll for more or load the next surahs.</p>
          <Button variant="secondary" icon="chevronDown" loading={loading} onClick={() => setVisibleCount((value) => Math.min(total, value + 3))}>Load next surahs</Button>
        </div>
      ) : (
        <p className="tiny muted center">You reached the end of the Quran. Surah 114 of 114.</p>
      )}
    </div>
  );
}

function QuranReader() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const toast = useToast();
  const { celebrate } = useReward();
  const rawSurah = Number(params.get("surah")) || 1;
  const surahId = Math.min(114, Math.max(1, rawSurah));
  const ayahParam = Number(params.get("ayah")) || null;
  const isMushaf = params.get("view") === "mushaf";

  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const markAyahRead = useAppStore((state) => state.markAyahRead);
  const readAyahs = useAppStore((state) => state.quran.readAyahs);
  const recordQuranOpen = useAppStore((state) => state.recordQuranOpen);

  const markReadAndCelebrate = (global: number, showReward = true) => {
    const state = useAppStore.getState();
    if (state.quran.readAyahs.includes(global)) return;
    const today = localDateKey();
    const nextCount = (state.quran.logs[today] || 0) + 1;
    markAyahRead(global);
    if (!showReward) return;
    if (nextCount >= state.quran.dailyGoal) celebrate("quran_goal");
    else celebrate("quran");
  };

  const indexState = useAsync<QuranIndex>(getQuranIndex, []);
  const surahState = useAsync<QuranSurah>(() => getSurah(surahId), [surahId]);
  const wordsState = useAsync<QuranWordsFile | null>(() => (isMushaf ? Promise.resolve(null) : getSurahWords(surahId)), [surahId, isMushaf]);

  const [listQuery, setListQuery] = useState("");
  const [listFilter, setListFilter] = useState<ListFilter>("all");
  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [tafsir, setTafsir] = useState<TafsirFile | null>(null);
  const [tafsirOpen, setTafsirOpen] = useState<number | null>(null);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [player, setPlayer] = useState<{ global: number; status: "playing" | "paused" | "loading" | "error" } | null>(null);
  const [autoplay, setAutoplay] = useState(true);
  const [selectedWord, setSelectedWord] = useState<{ surah: QuranSurah; verse: QuranVerse; word: QuranWord; position: number; edition: string } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef(player);
  const autoRef = useRef(autoplay);
  const surahRef = useRef(surahState.data);
  const reciterRef = useRef(indexState.data?.reciters || []);
  const settingsRef = useRef(settings);
  const endedRef = useRef<() => void>(() => undefined);
  playerRef.current = player;
  autoRef.current = autoplay;
  surahRef.current = surahState.data;
  reciterRef.current = indexState.data?.reciters || [];
  settingsRef.current = settings;

  const index = indexState.data;
  const surah = surahState.data && surahState.data.id === surahId ? surahState.data : null;

  const startAyah = useCallback(async (global: number) => {
    const audio = audioRef.current;
    const data = surahRef.current;
    if (!audio || !data) return;
    const url = ayahAudioUrl(global, settingsRef.current.reciterId, reciterRef.current);
    setPlayer({ global, status: "loading" });
    setActiveAyah(global);
    audio.src = url;
    try {
      await audio.play();
      setPlayer((current) => (current && current.global === global ? { global, status: "playing" } : current));
    } catch {
      if (playerRef.current?.global === global) setPlayer({ global, status: "error" });
    }
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    const onEnded = () => endedRef.current();
    const onError = () => {
      // Ignore the error that is fired when the source is cleared on purpose.
      if (!audio.getAttribute("src")) return;
      if (audio.error && audio.error.code === 1) return;
      const current = playerRef.current;
      if (current && current.status === "loading") setPlayer({ global: current.global, status: "error" });
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  endedRef.current = () => {
    const current = playerRef.current;
    const data = surahRef.current;
    if (!current || !data) return;
    markReadAndCelebrate(current.global, false);
    const nextGlobal = current.global + 1;
    if (autoRef.current && nextGlobal <= data.endGlobal) {
      void startAyah(nextGlobal);
    } else {
      setPlayer(null);
    }
  };

  // Stop the player when the reader changes to another surah.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.pause();
    setPlayer(null);
    setTafsir(null);
    setTafsirOpen(null);
    setSelectedWord(null);
    setActiveAyah(ayahParam && ayahParam >= 1 ? ayahParam : 1);
    if (surahState.data && surahState.data.id === surahId) {
      const verse = surahState.data.verses[Math.min(surahState.data.total, Math.max(1, ayahParam || 1)) - 1];
      recordQuranOpen(surahId, verse.n, verse.global);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahId, ayahParam, surahState.data]);

  useEffect(() => {
    if (!surah || activeAyah == null) return;
    const element = document.getElementById(`ayah-${activeAyah}`);
    if (element) element.scrollIntoView({ behavior: "smooth", block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah?.id, ayahParam]);

  const openTafsir = async (ayahNo: number) => {
    if (tafsirOpen === ayahNo) {
      setTafsirOpen(null);
      return;
    }
    setTafsirOpen(ayahNo);
    if (tafsir && tafsir.surah === surahId) return;
    setTafsirLoading(true);
    try {
      setTafsir(await getTafsir(surahId));
    } catch {
      setTafsir(null);
    } finally {
      setTafsirLoading(false);
    }
  };

  const togglePlayer = async (global: number) => {
    const audio = audioRef.current;
    const current = playerRef.current;
    if (!audio) return;
    if (current && current.global === global) {
      if (current.status === "playing") {
        audio.pause();
        setPlayer({ global, status: "paused" });
      } else if (current.status === "paused") {
        try {
          await audio.play();
          setPlayer({ global, status: "playing" });
        } catch {
          setPlayer({ global, status: "error" });
        }
      } else {
        void startAyah(global);
      }
      return;
    }
    void startAyah(global);
  };

  const stopPlayer = () => {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.removeAttribute("src");
    setPlayer(null);
  };

  const shareAyah = async (surahData: QuranSurah, verse: QuranSurah["verses"][number]) => {
    const text = `${surahData.translitName} ${surahData.id}:${verse.n}\n\n${verse.en}\n\nRead on Deen: /quran/?surah=${surahData.id}&ayah=${verse.n}`;
    const nav = navigator as Navigator & { share?: (data: { title: string; text: string }) => Promise<void> };
    try {
      if (nav.share) {
        await nav.share({ title: `Quran ${surahData.id}:${verse.n}`, text });
        return;
      }
      const copied = await copyText(text);
      toast.show(copied ? "Ayah copied. You can share it now." : "Sharing is not available in this browser.");
    } catch {
      /* the user cancelled the share sheet */
    }
  };

  const filteredChapters = useMemo(() => {
    if (!index) return [];
    const query = listQuery.trim().toLowerCase();
    return index.chapters.filter((chapter) => {
      if (listFilter === "juz30" && chapter.id < 78) return false;
      if (listFilter === "short" && chapter.total > 40) return false;
      if (!query) return true;
      return `${chapter.id} ${chapter.translitName} ${chapter.meaning} ${chapter.name}`.toLowerCase().includes(query);
    });
  }, [index, listQuery, listFilter]);

  const reciter = index?.reciters.find((item) => item.id === settings.reciterId) || index?.reciters[0];
  const tafsirText = tafsir?.verses.find((entry) => entry.n === tafsirOpen)?.text;
  const showTranslit = settings.translit;

  const goSurah = (id: number) => router.push(`/quran/?surah=${id}`);
  const openWord = (surahData: QuranSurah, verse: QuranVerse, word: QuranWord, position: number, edition = "Quran.com word by word") => {
    setSelectedWord({ surah: surahData, verse, word, position, edition });
  };
  const openSurahView = (id: number, ayah?: number) => router.push(ayah ? `/quran/?surah=${id}&ayah=${ayah}` : `/quran/?surah=${id}`);

  return (
    <div>
      <PageHeader
        eyebrow="The Quran"
        icon="book"
        title="Read, listen and understand"
        description="The full mushaf in Uthmani script, with English transliteration, a clear English translation and tafsir for every passage. Made for readers who are starting their journey and for those who return every day."
        actions={
          <>
            {isMushaf ? (
              <Button variant="primary" size="sm" icon="book" onClick={() => openSurahView(surahId)}>Single surah view</Button>
            ) : (
              <Button variant="primary" size="sm" icon="layers" onClick={() => { stopPlayer(); router.push("/quran/?view=mushaf"); }}>Read full mushaf</Button>
            )}
            <Link href="/memorize/" className="btn btn-secondary btn-sm"><Icon name="memorize" size={15} /> Memorize</Link>
            <Link href="/settings/" className="btn btn-secondary btn-sm"><Icon name="sliders" size={15} /> Reading settings</Link>
          </>
        }
      />

      <div className="quran-layout">
        <aside className="card" style={{ padding: 16 }} aria-label="Surah index">
          <button type="button" className={cn("mushaf-toggle", isMushaf && "active")} onClick={() => router.push("/quran/?view=mushaf")} aria-pressed={isMushaf}>
            <Icon name="layers" size={19} />
            <span className="grow">
              <strong>Full mushaf</strong>
              <small>Read all 114 surahs in one place</small>
            </span>
            {isMushaf ? <Icon name="checkCircle" size={16} /> : <Icon name="chevronRight" size={16} />}
          </button>
          <div className="search-box" style={{ marginBottom: 10 }}>
            <Icon name="search" size={16} />
            <input value={listQuery} onChange={(event) => setListQuery(event.target.value)} placeholder="Find a surah" aria-label="Find a surah" style={{ paddingRight: 12 }} />
          </div>
          <div className="row-wrap" style={{ marginBottom: 12 }}>
            <Segmented<ListFilter>
              label="Filter surahs"
              value={listFilter}
              onChange={setListFilter}
              options={[
                { value: "all", label: "All 114" },
                { value: "juz30", label: "Juz 30" },
                { value: "short", label: "Short" },
              ]}
            />
          </div>
          {!hydrated || indexState.loading ? (
            <div className="stack-sm" aria-label="Loading surahs">
              {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} style={{ height: 46, borderRadius: 12 }} />)}
            </div>
          ) : indexState.error ? (
            <ErrorBlock message={indexState.error} onRetry={indexState.reload} />
          ) : (
            <div className="surah-list" role="list">
              {filteredChapters.map((chapter) => (
                <button key={chapter.id} type="button" className={cn("surah-item", chapter.id === surahId && "active")} onClick={() => goSurah(chapter.id)} aria-current={chapter.id === surahId ? "true" : undefined}>
                  <span className="surah-num">{chapter.id}</span>
                  <span className="grow">
                    <strong>{chapter.translitName}</strong>
                    <small>{chapter.meaning}, {chapter.total} ayahs</small>
                  </span>
                  <span className="surah-ar">{chapter.name}</span>
                </button>
              ))}
              {filteredChapters.length === 0 ? <p className="small muted" style={{ padding: 12 }}>No surah matches this filter.</p> : null}
            </div>
          )}
        </aside>

        <section className={isMushaf ? "mushaf-shell" : "card"} aria-live="polite">
          {isMushaf ? (
            !hydrated || indexState.loading || !index ? (
              indexState.error ? <ErrorBlock message={indexState.error} onRetry={indexState.reload} /> : <SurahSkeleton />
            ) : (
              <MushafView index={index} settings={settings} onWord={openWord} onOpenSurah={openSurahView} />
            )
          ) : !hydrated || surahState.loading || !surah ? (
            surahState.error ? <ErrorBlock message={surahState.error} onRetry={surahState.reload} /> : <SurahSkeleton />
          ) : (
            <>
              <div className="reader-head">
                <div>
                  <div className="row-wrap" style={{ marginBottom: 7 }}>
                    <Badge tone="green">Surah {surah.id}</Badge>
                    <Badge>{surah.type === "meccan" ? "Makkah" : "Madinah"}</Badge>
                    <Badge icon="book">{surah.total} ayahs</Badge>
                  </div>
                  <h2 style={{ fontSize: "clamp(1.8rem, 3vw, 2.35rem)" }}>{surah.translitName}</h2>
                  <p className="small muted">“{surah.meaning}” · {surah.type === "meccan" ? "Revealed in Makkah" : "Revealed in Madinah"}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="surah-title-ar">{surah.name}</div>
                  <div className="row-wrap" style={{ justifyContent: "flex-end", marginTop: 8 }}>
                    <Tooltip label="Play this surah from the first ayah">
                      <Button variant="primary" size="sm" icon="play" onClick={() => startAyah(surah.verses[0].global)}>Listen</Button>
                    </Tooltip>
                    <SaveButton
                      compact={false}
                      item={{
                        id: `surah:${surah.id}`,
                        type: "book",
                        title: `Surah ${surah.translitName} (${surah.id})`,
                        subtitle: `${surah.meaning} · ${surah.total} ayahs`,
                        snippet: `Surah ${surah.id} of the Quran`,
                        arabic: surah.name,
                        href: `/quran/?surah=${surah.id}`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="row-wrap" style={{ justifyContent: "space-between", margin: "12px 0 2px", gap: 10 }}>
                <div className="row-wrap">
                  <Tooltip label="Show or hide the English transliteration">
                    <button type="button" className={cn("chip", showTranslit && "active")} onClick={() => updateSettings({ translit: !showTranslit })} aria-pressed={showTranslit}>
                      <Icon name="type" size={14} /> Transliteration
                    </button>
                  </Tooltip>
                  <Tooltip label="Show or hide the English meaning">
                    <button type="button" className={cn("chip", settings.translation && "active")} onClick={() => updateSettings({ translation: !settings.translation })} aria-pressed={settings.translation}>
                      <Icon name="quote" size={14} /> Meaning
                    </button>
                  </Tooltip>
                </div>
                <div className="row-wrap">
                  <div className="row" style={{ gap: 4 }}>
                    <Tooltip label="Smaller Arabic text">
                      <Button variant="secondary" size="icon-sm" aria-label="Smaller Arabic text" onClick={() => updateSettings({ arabicFontSize: Math.max(24, settings.arabicFontSize - 2) })}><Icon name="minus" size={15} /></Button>
                    </Tooltip>
                    <span className="tiny muted" style={{ minWidth: 54, textAlign: "center" }}>Arabic {settings.arabicFontSize}px</span>
                    <Tooltip label="Larger Arabic text">
                      <Button variant="secondary" size="icon-sm" aria-label="Larger Arabic text" onClick={() => updateSettings({ arabicFontSize: Math.min(48, settings.arabicFontSize + 2) })}><Icon name="plus" size={15} /></Button>
                    </Tooltip>
                  </div>
                </div>
              </div>

              <p className="tiny muted" style={{ marginTop: 8 }}>The Arabic text is shown exactly as received from the QPC Hafs Mushaf. Open Word by word under an ayah to see each word's meaning and save it.</p>

              {!showTranslit && !settings.translation ? (
                <div className="notice" style={{ marginTop: 12 }}><Icon name="info" /><span>Arabic only is on. Turn on Transliteration or Meaning above whenever you want help with the words.</span></div>
              ) : null}

              <article style={{ ["--arabic-size" as string]: settings.arabicFontSize } as CSSProperties}>
                {surah.basmala ? (
                  <div className="basmala" lang="ar" dir="rtl">{surah.basmala}</div>
                ) : surah.id === 9 ? (
                  <div className="notice" style={{ marginTop: 16 }}><Icon name="info" /><span>Surah At-Tawbah does not open with the basmala.</span></div>
                ) : null}

                {surah.verses.map((verse) => {
                  const isPlaying = player?.global === verse.global && player.status !== "paused" && player.status !== "error";
                  const isCurrentAudio = player?.global === verse.global;
                  const isRead = readAyahs.includes(verse.global);
                  return (
                    <section key={verse.n} id={`ayah-${verse.n}`} className={cn("ayah", activeAyah === verse.n && "active")} onClick={() => setActiveAyah(verse.n)}>
                      <div className="ayah-head">
                        <span className="ayah-ref">
                          <Ornament size={22} />
                          {surah.translitName} {surah.id}:{verse.n}
                        </span>
                        <span className="tiny muted">Ayah {verse.n} of {surah.total}</span>
                        {isRead ? <Badge tone="green" icon="check">Read</Badge> : null}
                      </div>
                      <div className="ayah-ar" lang="ar" dir="rtl">{verse.ar}</div>
                      {showTranslit ? <p className="ayah-translit" lang="en">{verse.translit || "Transliteration is not available for this ayah."}</p> : null}
                      {settings.translation ? <p className="ayah-en">{cleanTranslation(verse.en)}</p> : null}
                      <details className="ayah-notes">
                        <summary>Word by word</summary>
                        <WordList words={wordsState.data?.verses[String(verse.n)]} onWord={(word, position) => openWord(surah, verse, word, position, wordsState.data?.edition || "Quran.com word by word")} />
                      </details>
                      {settings.translation && verse.footnotes ? (
                        <details className="ayah-notes">
                          <summary>Translation notes</summary>
                          <p>{verse.footnotes}</p>
                        </details>
                      ) : null}

                      <div className="ayah-actions">
                        <Tooltip label={isCurrentAudio && isPlaying ? "Pause recitation" : "Listen to this ayah"}>
                          <Button variant="secondary" size="sm" icon={isCurrentAudio && isPlaying ? "pause" : "play"} onClick={(event) => { event.stopPropagation(); void togglePlayer(verse.global); }} loading={isCurrentAudio && player?.status === "loading"}>
                            {isCurrentAudio && isPlaying ? "Pause" : "Listen"}
                          </Button>
                        </Tooltip>
                        <Tooltip label="Open or close the tafsir for this ayah">
                          <Button variant={tafsirOpen === verse.n ? "primary" : "secondary"} size="sm" icon="scroll" onClick={(event) => { event.stopPropagation(); void openTafsir(verse.n); }}>
                            Tafsir
                          </Button>
                        </Tooltip>
                        <Tooltip label={isRead ? "Already marked as read" : "Mark this ayah as read"}>
                          <Button variant="ghost" size="icon-sm" aria-label="Mark ayah as read" onClick={(event) => { event.stopPropagation(); if (!isRead) { markReadAndCelebrate(verse.global); toast.show("Ayah marked as read."); } }}>
                            <Icon name={isRead ? "checkCircle" : "check"} size={16} style={isRead ? { color: "var(--brand-2)" } : undefined} />
                          </Button>
                        </Tooltip>
                        <SaveButton
                          item={{
                            id: `quran:${surah.id}:${verse.n}`,
                            type: "ayah",
                            title: `${surah.translitName} ${surah.id}:${verse.n}`,
                            subtitle: "Quran ayah with audio",
                            snippet: verse.en.slice(0, 190),
                            arabic: verse.ar,
                            href: `/quran/?surah=${surah.id}&ayah=${verse.n}`,
                            audio: true,
                          }}
                        />
                        <Tooltip label="Share this ayah">
                          <Button variant="ghost" size="icon-sm" aria-label="Share ayah" onClick={(event) => { event.stopPropagation(); void shareAyah(surah, verse); }}>
                            <Icon name="share" size={16} />
                          </Button>
                        </Tooltip>
                      </div>

                      {tafsirOpen === verse.n ? (
                        <div className="tafsir-panel">
                          <div className="row-between" style={{ marginBottom: 8 }}>
                            <strong className="small row"><Icon name="scroll" size={15} style={{ color: "var(--brand-2)" }} /> Tafsir · {tafsir?.edition || "Al-Mukhtasar"}</strong>
                            <span className="tiny muted">English explanation</span>
                          </div>
                          {tafsirLoading ? (
                            <div><Skeleton className="skeleton-text" /><Skeleton className="skeleton-text" style={{ width: "86%" }} /><Skeleton className="skeleton-text" style={{ width: "62%" }} /></div>
                          ) : tafsirText ? (
                            <p>{tafsirText}</p>
                          ) : (
                            <p>This tafsir edition does not include a passage for this ayah. The translation and other resources remain available.</p>
                          )}
                        </div>
                      ) : null}
                    </section>
                  );
                })}
              </article>

              {player ? (
                <div className="player-bar" role="region" aria-label="Quran audio player">
                  <Tooltip label={player.status === "playing" ? "Pause recitation" : "Resume recitation"}>
                    <Button variant="primary" size="icon" className="btn-circle" aria-label={player.status === "playing" ? "Pause" : "Play"} onClick={() => { if (player.status === "playing") { audioRef.current?.pause(); setPlayer({ ...player, status: "paused" }); } else if (player.status === "paused") { void audioRef.current?.play().then(() => setPlayer({ ...player, status: "playing" })).catch(() => setPlayer({ ...player, status: "error" })); } else if (player.status !== "loading") { void startAyah(player.global); } }}>
                      <Icon name={player.status === "playing" ? "pause" : "play"} size={16} />
                    </Button>
                  </Tooltip>
                  <div className="now">
                    <strong>{surah.translitName} {surah.id}:{surah.verses.find((item) => item.global === player.global)?.n || ""}</strong>
                    <small>{player.status === "error" ? "Audio did not load. Check your connection and try again." : player.status === "loading" ? "Loading recitation" : player.status === "paused" ? "Paused" : `Playing · ${reciter?.name || "Reciter"}`}</small>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <Tooltip label="Previous ayah">
                      <Button variant="ghost" size="icon-sm" aria-label="Previous ayah" onClick={() => { if (player.global > surah.startGlobal) void startAyah(player.global - 1); }}><Icon name="chevronLeft" size={17} /></Button>
                    </Tooltip>
                    <Tooltip label={autoplay ? "Continuous play is on" : "Continuous play is off"}>
                      <Button variant={autoplay ? "secondary" : "ghost"} size="icon-sm" aria-label="Toggle continuous play" onClick={() => setAutoplay((value) => !value)}><Icon name="refresh" size={16} /></Button>
                    </Tooltip>
                    <Tooltip label="Next ayah">
                      <Button variant="ghost" size="icon-sm" aria-label="Next ayah" onClick={() => { if (player.global < surah.endGlobal) void startAyah(player.global + 1); }}><Icon name="chevronRight" size={17} /></Button>
                    </Tooltip>
                    <Tooltip label="Stop recitation">
                      <Button variant="ghost" size="icon-sm" aria-label="Stop audio" onClick={stopPlayer}><Icon name="stop" size={15} /></Button>
                    </Tooltip>
                  </div>
                </div>
              ) : null}

              <div className="row-between" style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
                <Button variant="secondary" size="sm" icon="chevronLeft" disabled={surah.id <= 1} onClick={() => goSurah(surah.id - 1)}>Previous surah</Button>
                <span className="tiny muted">Surah {surah.id} of 114</span>
                <Button variant="secondary" size="sm" iconRight="chevronRight" disabled={surah.id >= 114} onClick={() => goSurah(surah.id + 1)}>Next surah</Button>
              </div>

              <div className="mushaf-note">
                <strong>Sources.</strong> Arabic: {index?.arabic.name || "QPC Hafs"}. Translation: {index?.translation.name || "Saheeh International"}. Transliteration: {index?.transliteration.name || "English transliteration"}. Tafsir: {index?.tafsir.name || "Al-Mukhtasar"}. Text is stored as received from these sources.
              </div>
            </>
          )}
        </section>
      </div>

      <Modal open={Boolean(selectedWord)} onClose={() => setSelectedWord(null)} title="Word meaning">
        {selectedWord ? (
          <div className="word-panel">
            <div className="word-ar" lang="ar" dir="rtl">{selectedWord.word[0]}</div>
            {selectedWord.word[1] ? <div className="word-tr">{selectedWord.word[1]}</div> : null}
            <p className="word-en">{selectedWord.word[2] || "No English meaning is listed for this word."}</p>
            <div className="notice" style={{ marginTop: 12 }}>
              <Icon name="book" />
              <span>{selectedWord.surah.translitName} {selectedWord.surah.id}:{selectedWord.verse.n} · word {selectedWord.position + 1} · {selectedWord.edition || "Quran.com word by word"}</span>
            </div>
            <div className="row-wrap" style={{ marginTop: 14 }}>
              <SaveButton
                compact={false}
                item={{
                  id: `word:${selectedWord.surah.id}:${selectedWord.verse.n}:${selectedWord.position + 1}`,
                  type: "word",
                  title: selectedWord.word[0],
                  subtitle: `${selectedWord.surah.translitName} ${selectedWord.surah.id}:${selectedWord.verse.n}`,
                  snippet: `${selectedWord.word[1]}${selectedWord.word[2] ? ` · ${selectedWord.word[2]}` : ""}`,
                  arabic: selectedWord.word[0],
                  href: `/quran/?surah=${selectedWord.surah.id}&ayah=${selectedWord.verse.n}`,
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                icon="book"
                onClick={() => {
                  const targetSurah = selectedWord.surah.id;
                  const targetAyah = selectedWord.verse.n;
                  setSelectedWord(null);
                  openSurahView(targetSurah, targetAyah);
                }}
              >
                Open this ayah
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast message={toast.message} />
    </div>
  );
}

export default function QuranPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening the Quran</span></div>}>
      <QuranReader />
    </Suspense>
  );
}
