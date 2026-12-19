"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { LESSONS } from "@/content/learning";
import { TAJWEED_LESSONS } from "@/content/tajweed";
import { getAllHadithCollections, getAdhkar, getQuranIndex, getSurah } from "@/lib/data";
import { normalizeText } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  arabic?: string;
  quranFont?: boolean;
}

const SUGGESTIONS = ["patience", "mercy", "prayer", "parents", "Ramadan", "forgiveness", "knowledge", "neighbour"];
const BROWSE: { href: string; label: string; text: string; icon: IconName }[] = [
  { href: "/quran/", label: "The Quran", text: "114 surahs with transliteration, translation and tafsir.", icon: "book" },
  { href: "/hadith/", label: "Hadith library", text: "Authentic narrations across eight collections.", icon: "scroll" },
  { href: "/adhkar/", label: "Adhkar and duas", text: "Remembrances for morning, evening and daily life.", icon: "beads" },
  { href: "/learn/", label: "Islamic Learning", text: "Thirteen subjects with evidence and references.", icon: "lamp" },
  { href: "/tajweed/", label: "Tajweed", text: "Rules of recitation with Quran examples.", icon: "wave" },
  { href: "/calendar/", label: "Islamic calendar", text: "Hijri dates, Ramadan and blessed days.", icon: "calendar" },
];

function matchesQuery(haystack: string, query: string): boolean {
  if (!query) return false;
  const lowerHay = haystack.toLowerCase();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.every((term) => lowerHay.includes(term))) return true;
  const normalizedHay = normalizeText(haystack);
  return terms.every((term) => normalizedHay.includes(normalizeText(term)));
}

function makeSnippet(text: string, query: string, max = 210): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const firstTerm = query.toLowerCase().split(/\s+/).filter(Boolean)[0] || "";
  const at = firstTerm ? clean.toLowerCase().indexOf(firstTerm) : -1;
  if (at < 0) return `${clean.slice(0, max).trim()}…`;
  const start = Math.max(0, at - 70);
  const end = Math.min(clean.length, start + max);
  return `${start > 0 ? "…" : ""}${clean.slice(start, end).trim()}${end < clean.length ? "…" : ""}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = Array.from(new Set(query.toLowerCase().split(/\s+/).filter((term) => term.length > 1)));
  if (!terms.length) return <>{text}</>;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);
  return <>{parts.map((part, index) => (terms.includes(part.toLowerCase()) ? <mark key={`${part}-${index}`}>{part}</mark> : <span key={`${part}-${index}`}>{part}</span>))}</>;
}

interface GroupState {
  quran: SearchResult[] | null;
  quranLoading: boolean;
  hadith: SearchResult[] | null;
  hadithLoading: boolean;
  adhkar: SearchResult[] | null;
  adhkarLoading: boolean;
}

function SearchInner() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const qParam = (params.get("q") || "").trim();
  const [input, setInput] = useState(qParam);
  const [groups, setGroups] = useState<GroupState>({ quran: null, quranLoading: false, hadith: null, hadithLoading: false, adhkar: null, adhkarLoading: false });

  useEffect(() => {
    setInput(qParam);
  }, [qParam]);

  const localResults = useMemo(() => {
    if (qParam.length < 2) return { learning: [] as SearchResult[], tajweed: [] as SearchResult[] };
    const learning: SearchResult[] = [];
    for (const lesson of LESSONS) {
      const haystack = `${lesson.title} ${lesson.summary} ${lesson.sections.map((section) => `${section.heading} ${section.body} ${(section.bullets || []).join(" ")}`).join(" ")} ${lesson.references.join(" ")}`;
      if (matchesQuery(haystack, qParam)) {
        learning.push({ id: `lesson-${lesson.id}`, title: lesson.title, subtitle: `Islamic Learning · ${lesson.level} · ${lesson.minutes} min`, snippet: makeSnippet(lesson.summary, qParam), href: `/learn/?lesson=${lesson.id}` });
      }
    }
    const tajweed: SearchResult[] = [];
    for (const lesson of TAJWEED_LESSONS) {
      const haystack = `${lesson.title} ${lesson.arabicTitle} ${lesson.summary} ${lesson.sections.map((section) => `${section.heading} ${section.body} ${(section.bullets || []).join(" ")}`).join(" ")} ${lesson.references.join(" ")}`;
      if (matchesQuery(haystack, qParam)) {
        tajweed.push({ id: `tajweed-${lesson.id}`, title: `${lesson.order}. ${lesson.title}`, subtitle: `Tajweed · ${lesson.level} · ${lesson.minutes} min`, snippet: makeSnippet(lesson.summary, qParam), href: `/tajweed/?lesson=${lesson.id}` });
      }
    }
    return { learning, tajweed };
  }, [qParam]);

  useEffect(() => {
    const q = qParam;
    if (q.length < 2) {
      setGroups({ quran: null, quranLoading: false, hadith: null, hadithLoading: false, adhkar: null, adhkarLoading: false });
      return;
    }
    let cancelled = false;
    setGroups({ quran: null, quranLoading: true, hadith: null, hadithLoading: true, adhkar: null, adhkarLoading: true });

    const run = async () => {
      // Adhkar and duas
      try {
        const adhkar = await getAdhkar();
        if (cancelled) return;
        const found: SearchResult[] = [];
        for (const item of adhkar.items) {
          const haystack = `${item.title} ${item.titleAr} ${item.transliteration} ${item.translation} ${item.reference} ${item.arabic}`;
          if (matchesQuery(haystack, q)) {
            const category = item.categories[0] || "general";
            found.push({ id: `adhkar-${item.id}`, title: item.title, subtitle: `${item.kind === "dua" ? "Dua" : "Dhikr"} · ${item.reference || "Adhkar and duas"}`, snippet: makeSnippet(item.translation, q), href: `/adhkar/?category=${category}`, arabic: item.arabic, quranFont: Boolean(item.qpcHafs) });
            if (found.length >= 25) break;
          }
        }
        setGroups((current) => ({ ...current, adhkar: found, adhkarLoading: false }));
      } catch {
        if (!cancelled) setGroups((current) => ({ ...current, adhkar: [], adhkarLoading: false }));
      }

      // Quran
      try {
        const index = await getQuranIndex();
        const surahs = await Promise.all(index.chapters.map((chapter) => getSurah(chapter.id)));
        if (cancelled) return;
        const found: SearchResult[] = [];
        const hasArabic = /[\u0600-\u06FF]/.test(q);
        for (const surah of surahs) {
          for (const verse of surah.verses) {
            const haystack = hasArabic ? verse.ar : `${verse.en} ${verse.translit} ${surah.translitName} ${verse.ar}`;
            if (matchesQuery(haystack, q)) {
              found.push({ id: `quran-${surah.id}-${verse.n}`, title: `${surah.translitName} ${surah.id}:${verse.n}`, subtitle: `Quran · ${surah.meaning}`, snippet: makeSnippet(verse.en, q), href: `/quran/?surah=${surah.id}&ayah=${verse.n}`, arabic: verse.ar });
              if (found.length >= 40) break;
            }
          }
          if (found.length >= 40) break;
        }
        setGroups((current) => ({ ...current, quran: found, quranLoading: false }));
      } catch {
        if (!cancelled) setGroups((current) => ({ ...current, quran: [], quranLoading: false }));
      }

      // Hadith
      try {
        const collections = await getAllHadithCollections();
        if (cancelled) return;
        const found: SearchResult[] = [];
        const hasArabic = /[\u0600-\u06FF]/.test(q);
        for (const collection of collections) {
          for (const hadith of collection.hadiths) {
            const haystack = hasArabic ? hadith.arabic : `${hadith.english} ${hadith.arabic} ${hadith.reference} ${hadith.book}`;
            if (matchesQuery(haystack, q)) {
              found.push({ id: `hadith-${hadith.id}`, title: `${collection.name} · ${hadith.reference || hadith.id}`, subtitle: `${hadith.bookLabel}${hadith.grade ? ` · ${hadith.grade}` : ""}`, snippet: makeSnippet(hadith.english, q), href: `/hadith/?collection=${collection.id}&hadith=${encodeURIComponent(hadith.id)}`, arabic: hadith.arabic });
              if (found.length >= 40) break;
            }
          }
          if (found.length >= 40) break;
        }
        setGroups((current) => ({ ...current, hadith: found, hadithLoading: false }));
      } catch {
        if (!cancelled) setGroups((current) => ({ ...current, hadith: [], hadithLoading: false }));
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [qParam]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    router.replace(value ? `/search/?q=${encodeURIComponent(value)}` : "/search/");
  };

  const quickSearch = (value: string) => {
    setInput(value);
    router.replace(`/search/?q=${encodeURIComponent(value)}`);
  };

  const searching = groups.quranLoading || groups.hadithLoading || groups.adhkarLoading;
  const loadingSkeletons = (count: number) => (
    <div className="stack-sm" style={{ padding: "8px 0" }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
          <Skeleton style={{ height: 14, width: "36%", marginBottom: 8 }} />
          <Skeleton style={{ height: 12, width: "92%", marginBottom: 5 }} />
          <Skeleton style={{ height: 12, width: "68%" }} />
        </div>
      ))}
    </div>
  );

  const groupSection = (title: string, subtitle: string, icon: IconName, results: SearchResult[] | null, loading: boolean, limit: number) => {
    if (results === null && !loading) return null;
    if (results !== null && results.length === 0 && !loading) return null;
    const shown = results ? results.slice(0, limit) : [];
    return (
      <section key={title} className="search-group">
        <div className="card" style={{ padding: "clamp(18px, 2.2vw, 26px)" }}>
          <div className="section-head">
            <div>
              <h2 className="row" style={{ gap: 9, fontSize: "1.35rem" }}><span className="routine-icon"><Icon name={icon} /></span>{title}</h2>
              <p>{loading ? subtitle : `${results?.length || 0}${(results?.length || 0) >= limit ? "+" : ""} ${results?.length === 1 ? "match" : "matches"} · ${subtitle}`}</p>
            </div>
            {loading ? <span className="spinner" aria-label="Searching" /> : null}
          </div>
          {loading && !results ? loadingSkeletons(2) : (
            <div>
              {shown.map((item) => (
                <Link key={item.id} href={item.href} className="result-row">
                  <div className="row-between" style={{ alignItems: "flex-start", gap: 8 }}>
                    <strong style={{ fontSize: "0.92rem" }}><Highlight text={item.title} query={qParam} /></strong>
                    <span className="link small" style={{ flex: "none" }}>Open <Icon name="arrowRight" size={13} /></span>
                  </div>
                  <div className="tiny muted" style={{ marginTop: 2 }}><Highlight text={item.subtitle} query={qParam} /></div>
                  {item.arabic && /[\u0600-\u06FF]/.test(qParam) ? <p className={item.id.startsWith("quran-") || item.quranFont ? "arabic arabic-quran" : "arabic"} lang="ar" dir="rtl" style={{ fontSize: "1.25rem", lineHeight: 1.9, margin: "6px 0" }}>{item.arabic}</p> : null}
                  <p className="result-snippet"><Highlight text={item.snippet} query={qParam} /></p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const hasAny = Boolean((groups.quran && groups.quran.length) || (groups.hadith && groups.hadith.length) || (groups.adhkar && groups.adhkar.length) || localResults.learning.length || localResults.tajweed.length);
  const finished = qParam.length >= 2 && !searching;

  return (
    <div>
      <PageHeader
        eyebrow={t("page.search.eyebrow")}
        icon="search"
        title={t("page.search.title")}
        description="One search across the Quran, hadith collections, adhkar and duas, learning lessons and tajweed notes. Search runs on your device, so your words stay private."
      />

      <Card style={{ marginBottom: 20 }}>
        <form onSubmit={submit} className="search-hero" role="search">
          <div className="search-box">
            <Icon name="search" size={18} />
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search for a word, a theme or a reference" aria-label="Search all content" autoFocus style={{ paddingRight: 14, height: 48, fontSize: "0.95rem" }} />
          </div>
          <Button type="submit" variant="primary" icon="search" size="sm" style={{ minHeight: 48, padding: "0 20px" }}>Search</Button>
          {input ? <Button variant="ghost" icon="close" onClick={() => { setInput(""); router.replace("/search/"); }}>Clear</Button> : null}
        </form>
        <div className="row-wrap" style={{ marginTop: 12 }}>
          <span className="tiny muted">Try:</span>
          {SUGGESTIONS.map((word) => <button key={word} type="button" className="chip" onClick={() => quickSearch(word)}>{word}</button>)}
        </div>
      </Card>

      {qParam.length === 1 ? (
        <div className="notice gold" style={{ marginBottom: 18 }}><Icon name="info" /><span>Type at least two letters to search.</span></div>
      ) : null}

      {qParam.length < 2 ? (
        <section>
          <div className="section-head"><div><h2>Browse instead</h2><p>Jump straight to a section of the app.</p></div></div>
          <div className="learn-grid">
            {BROWSE.map((item) => (
              <Link key={item.href} href={item.href} className="learn-card">
                <span className="learn-icon"><Icon name={item.icon} /></span>
                <h3>{item.label}</h3>
                <p>{item.text}</p>
                <span className="link small">Open <Icon name="arrowRight" size={13} /></span>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className="row-wrap" style={{ marginBottom: 16 }}>
            <Badge tone="green" icon="search">Results for &quot;{qParam}&quot;</Badge>
            {searching ? <Badge icon="refresh">Searching your library, this can take a few seconds</Badge> : <Badge icon="checkCircle">Search complete</Badge>}
          </div>

          {groupSection("The Quran", "Arabic, English translation and transliteration", "book", groups.quran, groups.quranLoading, 20)}
          {groupSection("Hadith", "Authentic narrations across eight collections", "scroll", groups.hadith, groups.hadithLoading, 20)}
          {groupSection("Adhkar and duas", "Remembrances and supplications with references", "beads", groups.adhkar, groups.adhkarLoading, 15)}
          {groupSection("Islamic Learning", "Lessons from the thirteen subjects", "lamp", localResults.learning, false, 15)}
          {groupSection("Tajweed", "Rules of recitation with examples", "wave", localResults.tajweed, false, 15)}

          {finished && !hasAny ? (
            <EmptyState
              icon="search"
              title={`No results for "${qParam}"`}
              text="Try a shorter word, a different spelling, a related theme, or an Arabic word. You can also browse the Quran, hadith and learning sections directly."
              action={<div className="row-wrap"><Link href="/quran/" className="btn btn-primary btn-sm">Open Quran</Link><Link href="/hadith/" className="btn btn-secondary btn-sm">Browse hadith</Link><Button size="sm" icon="refresh" onClick={() => quickSearch("patience")}>Try "patience"</Button></div>}
            />
          ) : null}

          {finished && hasAny ? (
            <div className="mushaf-note" style={{ marginTop: 8 }}>
              <strong>About these results.</strong> Quran results show the Saheeh International translation with the Arabic text. Hadith results come only from narrations included after the authenticity filter. Adhkar links open the matching category; use the copy button or read the full entry there.
            </div>
          ) : null}
          {searching ? (
            <div className="loading-block" role="status"><span className="spinner" /><span>Still searching the larger collections</span></div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening search</span></div>}>
      <SearchInner />
    </Suspense>
  );
}
