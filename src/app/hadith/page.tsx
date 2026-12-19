"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, ErrorBlock, PageHeader, SaveButton, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { getAllHadithCollections, getHadithCollection, getHadithIndex } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import type { Hadith, HadithCollectionFile, HadithCollectionMeta, HadithIndex } from "@/lib/types";
import { cn, copyText, normalizeText } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const PAGE_SIZE = 8;

function gradeTone(grade: string): "green" | "gold" | "muted" {
  const g = grade.toLowerCase();
  if (g.includes("sahih")) return "green";
  if (g.includes("hasan")) return "gold";
  return "muted";
}

function gradeLabel(hadith: { grade: string; collection: string }): string {
  const grade = (hadith.grade || "").trim();
  if (!grade) return "";
  // The source repeats the collection reference in the grade field for Bukhari and Muslim.
  if ((hadith.collection === "bukhari" || hadith.collection === "muslim") && /^sahih/i.test(grade)) return "Sahih";
  return grade;
}

function matches(haystack: string, query: string): boolean {
  if (!query) return true;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const lower = haystack.toLowerCase();
  if (terms.every((term) => lower.includes(term))) return true;
  const normalized = normalizeText(haystack);
  return terms.every((term) => normalized.includes(normalizeText(term)));
}

function HadithHome() {
  const { t } = useI18n();
  const indexState = useAsync<HadithIndex>(getHadithIndex, []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ hadith: Hadith; collectionName: string }[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState("");
  const [collectionCount, setCollectionCount] = useState(0);
  const [limitHit, setLimitHit] = useState(false);

  const runSearch = async (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) {
      setSearchNote("Type at least two letters to search.");
      return;
    }
    setSearching(true);
    setSearchNote("");
    setResults(null);
    setLimitHit(false);
    setCollectionCount(0);
    try {
      const collections = await getAllHadithCollections();
      const found: { hadith: Hadith; collectionName: string }[] = [];
      let limit = false;
      for (const collection of collections) {
        if (limit) break;
        setCollectionCount((value) => value + 1);
        for (const hadith of collection.hadiths) {
          if (matches(`${hadith.english} ${hadith.arabic} ${hadith.reference} ${hadith.book}`, q)) {
            found.push({ hadith, collectionName: collection.name });
            if (found.length >= 120) {
              limit = true;
              break;
            }
          }
        }
      }
      setResults(found);
      setLimitHit(limit);
    } catch {
      setSearchNote("Search could not load the collections. Check your connection and try again.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("page.hadith.eyebrow")}
        icon="scroll"
        title={t("page.hadith.title")}
        description="Read across eight collections in Arabic with English translation, book and chapter labels, and the grading recorded in the source. Weak and fabricated narrations are filtered out."
      />

      <Card style={{ marginBottom: 22 }}>
        <form onSubmit={runSearch} className="search-hero" role="search">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search every collection, for example: intention, neighbour, patience" aria-label="Search hadith" style={{ paddingRight: 14 }} />
          </div>
          <Button type="submit" variant="primary" icon="search" loading={searching}>Search all</Button>
          {results !== null ? <Button variant="ghost" icon="close" onClick={() => { setResults(null); setSearchNote(""); setQuery(""); }}>Clear</Button> : null}
        </form>
        <p className="tiny muted" style={{ marginTop: 10 }}>
          Search runs on your device over the saved hadith text. For a focused search inside one book, open a collection below. Only narrations graded authentic or hasan are included from the four Sunan collections.
        </p>
      </Card>

      {searching ? (
        <Card style={{ marginBottom: 22 }}>
          <div className="row" style={{ marginBottom: 12 }}><span className="spinner" /><strong>Searching the collections</strong></div>
          <p className="small muted" style={{ marginBottom: 12 }}>Loaded {collectionCount} of 8 collections. The first search takes a little longer while the text is fetched.</p>
          <div className="stack-sm">{[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 72, borderRadius: 14 }} />)}</div>
        </Card>
      ) : null}

      {searchNote ? <div className="notice gold" style={{ marginBottom: 18 }}><Icon name="info" /><span>{searchNote}</span></div> : null}

      {results !== null && !searching ? (
        <section style={{ marginBottom: 26 }}>
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h2>{results.length === 0 ? "No narrations found" : `${results.length}${limitHit ? "+" : ""} matches for "${query.trim()}"`}</h2>
            {limitHit ? <Badge tone="gold">Showing the first 120 matches. Open a collection to search it in full.</Badge> : null}
          </div>
          {results.length === 0 ? (
            <EmptyState icon="search" title="Try a different word" text="Use a single word or a short phrase in English or Arabic. Spelling variants may help, for example neighbour or neighbor." />
          ) : (
            <div className="stack">
              {results.map(({ hadith, collectionName }) => (
                <article key={`${hadith.collection}-${hadith.id}`} className="hadith-card">
                  <div className="row-wrap" style={{ marginBottom: 6 }}>
                    <Badge tone="green">{collectionName}</Badge>
                    <Badge icon="link">{hadith.reference || hadith.id}</Badge>
                    {gradeLabel(hadith) ? <Badge tone={gradeTone(hadith.grade)} icon="shield">{gradeLabel(hadith)}</Badge> : null}
                  </div>
                  {hadith.arabic ? <p className="arabic" lang="ar" dir="rtl">{hadith.arabic}</p> : null}
                  <p className="english">{hadith.english}</p>
                  <div className="row-wrap" style={{ marginTop: 12 }}>
                    <Link href={`/hadith/?collection=${hadith.collection}&hadith=${encodeURIComponent(hadith.id)}`} className="btn btn-secondary btn-sm">Open in {collectionName} <Icon name="arrowRight" size={14} /></Link>
                    <SaveButton
                      item={{ id: `hadith:${hadith.id}`, type: "hadith", title: `${collectionName} ${hadith.reference || hadith.id}`, subtitle: hadith.bookLabel, snippet: hadith.english.slice(0, 190), arabic: hadith.arabic.slice(0, 380), href: `/hadith/?collection=${hadith.collection}&hadith=${encodeURIComponent(hadith.id)}` }}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <section>
        <div className="section-head">
          <div>
            <h2>Browse the collections</h2>
            <p>{indexState.data ? `${indexState.data.total.toLocaleString("en")} narrations across ${indexState.data.collections.length} collections.` : "Loading the collections."}</p>
          </div>
        </div>
        {indexState.loading ? (
          <div className="collection-grid">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} style={{ height: 190, borderRadius: 20 }} />)}</div>
        ) : indexState.error || !indexState.data ? (
          <ErrorBlock message={indexState.error || "The hadith index could not load."} onRetry={indexState.reload} />
        ) : (
          <div className="collection-grid">
            {indexState.data.collections.map((collection: HadithCollectionMeta) => (
              <Link key={collection.id} href={`/hadith/?collection=${collection.id}`} className="collection-card">
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div className="grow">
                    <div className="arabic-ui" lang="ar" dir="rtl">{collection.arabicName}</div>
                    <h3 style={{ marginTop: 4 }}>{collection.name}</h3>
                  </div>
                  <span className="routine-icon"><Icon name="scroll" /></span>
                </div>
                <p className="small muted" style={{ lineHeight: 1.6, flex: 1 }}>{collection.description}</p>
                <div className="row-wrap">
                  <Badge tone="green" icon="book">{collection.count.toLocaleString("en")} narrations</Badge>
                  <Badge icon="layers">{collection.bookCount} {collection.bookCount === 1 ? "book" : "books"}</Badge>
                </div>
                <span className="link small">Open collection <Icon name="arrowRight" size={14} /></span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="mushaf-note">
        <strong>Selection and grading.</strong> Sahih al-Bukhari and Sahih Muslim are included in full. From Sunan Abi Dawud, Jami&apos; at-Tirmidhi, Sunan an-Nasa&apos;i and Sunan Ibn Majah, only narrations that the source explicitly grades Sahih or Hasan are included. Forty Hadith of Imam Nawawi is included in full. Riyad as-Salihin includes only narrations not marked weak or fabricated in the source. Gradings are quoted from the source dataset (for example al-Albani or Darussalam) and have not been re-graded by this app.
      </div>
    </div>
  );
}

function pageList(current: number, total: number): (number | "gap")[] {
  const pages: (number | "gap")[] = [];
  for (let i = 1; i <= total; i += 1) {
    if (i === 1 || i === total || Math.abs(i - current) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }
  return pages;
}

function HadithReader({ collectionId, initialHadith, initialQuery }: { collectionId: string; initialHadith: string | null; initialQuery: string }) {
  const router = useRouter();
  const state = useAsync<HadithCollectionFile>(() => getHadithCollection(collectionId), [collectionId]);
  const toast = useToast();
  const [query, setQuery] = useState(initialQuery);
  const [book, setBook] = useState("all");
  const [grade, setGrade] = useState<"all" | "sahih" | "hasan">("all");
  const [page, setPage] = useState(1);
  const [highlight, setHighlight] = useState<string | null>(initialHadith);
  const [pendingJump, setPendingJump] = useState<string | null>(initialHadith);
  const highlightRef = useRef<HTMLElement | null>(null);

  const data = state.data && state.data.id === collectionId ? state.data : null;

  useEffect(() => {
    setQuery(initialQuery);
    setBook("all");
    setGrade("all");
    setHighlight(initialHadith);
    setPendingJump(initialHadith);
    setPage(1);
  }, [collectionId, initialHadith, initialQuery]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim();
    return data.hadiths.filter((hadith) => {
      if (book !== "all" && hadith.bookLabel !== book) return false;
      if (grade === "sahih" && !hadith.grade.toLowerCase().includes("sahih")) return false;
      if (grade === "hasan" && !hadith.grade.toLowerCase().includes("hasan")) return false;
      if (!q) return true;
      return matches(`${hadith.english} ${hadith.arabic} ${hadith.reference} ${hadith.bookLabel} ${hadith.chapter}`, q);
    });
  }, [data, query, book, grade]);

  // Jump to a linked narration when it exists in the loaded collection.
  useEffect(() => {
    if (!data || !pendingJump) return;
    const index = data.hadiths.findIndex((hadith) => hadith.id === pendingJump);
    if (index >= 0) {
      setQuery("");
      setBook("all");
      setGrade("all");
      setPage(Math.floor(index / PAGE_SIZE) + 1);
      setHighlight(pendingJump);
    } else {
      setHighlight(null);
    }
    setPendingJump(null);
  }, [data, pendingJump]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => {
      if (highlightRef.current) highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [highlight, currentPage, data]);

  const changeFilter = (updater: () => void) => {
    updater();
    setPage(1);
  };

  const copyHadith = async (hadith: Hadith) => {
    const label = gradeLabel(hadith);
    const text = `${data?.name || "Hadith"} · ${hadith.reference || hadith.id}\n\n${hadith.arabic}\n\n${hadith.english}\n\n${label ? `Grade: ${label}` : ""}`;
    const copied = await copyText(text);
    toast.show(copied ? "Hadith copied. You can share it now." : "Copying is not available in this browser.");
  };

  return (
    <div>
      <div className="row-wrap" style={{ marginBottom: 14 }}>
        <Button variant="secondary" size="sm" icon="arrowLeft" onClick={() => router.push("/hadith/")}>All collections</Button>
        {data ? <Badge tone="green" icon="scroll">{data.name}</Badge> : null}
      </div>

      {state.loading || !data ? (
        state.error ? <ErrorBlock message={state.error} onRetry={state.reload} /> : (
          <div className="stack" role="status" aria-label="Loading collection">
            <Skeleton style={{ height: 150, borderRadius: 24 }} />
            {[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 210, borderRadius: 24 }} />)}
          </div>
        )
      ) : (
        <>
          <PageHeader eyebrow="Hadith reader" icon="scroll" title={data.name} description={`${data.description} ${data.hadiths.length.toLocaleString("en")} narrations across ${data.books.length} books are included in Deen.`} />

          <Card style={{ marginBottom: 16 }}>
            <div className="search-box" style={{ maxWidth: "none", marginBottom: 12 }}>
              <Icon name="search" size={17} />
              <input value={query} onChange={(event) => changeFilter(() => setQuery(event.target.value))} placeholder={`Search inside ${data.name}`} aria-label={`Search inside ${data.name}`} style={{ paddingRight: 14 }} />
            </div>
            <div className="grid grid-3" style={{ gap: 10 }}>
              <label className="field">
                <span className="label">Book</span>
                <select className="select" value={book} onChange={(event) => changeFilter(() => setBook(event.target.value))}>
                  <option value="all">All books ({data.books.length})</option>
                  {data.books.map((item) => <option key={item.name} value={item.name}>{item.name} ({item.count})</option>)}
                </select>
              </label>
              <label className="field">
                <span className="label">Grading</span>
                <select className="select" value={grade} onChange={(event) => changeFilter(() => setGrade(event.target.value as "all" | "sahih" | "hasan"))}>
                  <option value="all">All included gradings</option>
                  <option value="sahih">Sahih only</option>
                  <option value="hasan">Hasan only</option>
                </select>
              </label>
              <div className="field">
                <span className="label">Results</span>
                <div className="row" style={{ minHeight: 42 }}>
                  <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>{filtered.length.toLocaleString("en")}</strong>
                  <span className="small muted">narrations</span>
                  {query || book !== "all" || grade !== "all" ? <Button variant="ghost" size="sm" icon="close" onClick={() => changeFilter(() => { setQuery(""); setBook("all"); setGrade("all"); setHighlight(null); })}>Reset</Button> : null}
                </div>
              </div>
            </div>
          </Card>

          {pageItems.length === 0 ? (
            <EmptyState icon="search" title="No narrations match these filters" text="Try a shorter search, choose all books, or reset the grading filter. Every narration included in Deen has passed the authenticity filter described on the library page." action={<Button size="sm" icon="refresh" onClick={() => changeFilter(() => { setQuery(""); setBook("all"); setGrade("all"); })}>Reset filters</Button>} />
          ) : (
            <div className="stack">
              {pageItems.map((hadith) => (
                <article
                  key={hadith.id}
                  id={`hadith-${hadith.id}`}
                  ref={highlight === hadith.id ? (element) => { highlightRef.current = element; } : undefined}
                  className={cn("hadith-card", highlight === hadith.id && "hadith-highlight")}
                >
                  <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 6 }}>
                    <div className="row-wrap">
                      <Badge tone="green">{data.name}</Badge>
                      <Badge icon="link">{hadith.reference || hadith.id}</Badge>
                      {gradeLabel(hadith) ? <Badge tone={gradeTone(hadith.grade)} icon="shield">{gradeLabel(hadith)}</Badge> : hadith.collection === "nawawi" ? <Badge tone="green" icon="shield">From Imam Nawawi&apos;s Forty</Badge> : <Badge icon="info">Grade not listed in source</Badge>}
                    </div>
                    <div className="row" style={{ gap: 4 }}>
                      <SaveButton
                        item={{ id: `hadith:${hadith.id}`, type: "hadith", title: `${data.name} · ${hadith.reference || hadith.id}`, subtitle: hadith.bookLabel, snippet: hadith.english.slice(0, 190), arabic: hadith.arabic.slice(0, 380), href: `/hadith/?collection=${data.id}&hadith=${encodeURIComponent(hadith.id)}` }}
                      />
                      <Tooltip label="Copy this narration">
                        <Button variant="ghost" size="icon-sm" aria-label="Copy hadith" onClick={() => void copyHadith(hadith)}><Icon name="copy" size={15} /></Button>
                      </Tooltip>
                    </div>
                  </div>
                  <p className="tiny muted" style={{ marginBottom: 4 }}>{hadith.bookLabel}{hadith.chapter ? ` · ${hadith.chapter}` : ""}{hadith.inBook ? ` · ${hadith.inBook}` : ""}</p>
                  {hadith.arabic ? <p className="arabic" lang="ar" dir="rtl">{hadith.arabic}</p> : null}
                  <p className="english">{hadith.english}</p>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="row-between" style={{ marginTop: 20 }} aria-label="Hadith pages">
              <Button variant="secondary" size="sm" icon="chevronLeft" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button>
              <div className="row-wrap" style={{ gap: 5, justifyContent: "center" }}>
                {pageList(currentPage, totalPages).map((item, index) =>
                  item === "gap" ? <span key={`gap-${index}`} className="muted small">...</span> : (
                    <button key={item} type="button" className={cn("page-num", item === currentPage && "active")} onClick={() => setPage(item)} aria-current={item === currentPage ? "page" : undefined}>{item}</button>
                  ),
                )}
              </div>
              <Button variant="secondary" size="sm" iconRight="chevronRight" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</Button>
            </nav>
          ) : null}

          <div className="mushaf-note">
            <strong>Text and grading source.</strong> {data.source}. Narration numbering follows this edition, so a number here may differ from other printings. To check a narration against another edition, use the reference and book shown above. A hadith marked hasan is good in grade according to the scholar or edition named beside it.
          </div>
        </>
      )}
      <Toast message={toast.message} />
    </div>
  );
}

function HadithContent() {
  const params = useSearchParams();
  const collectionId = params.get("collection");
  const hadithParam = params.get("hadith");
  const qParam = params.get("q") || "";
  if (collectionId) return <HadithReader collectionId={collectionId} initialHadith={hadithParam} initialQuery={qParam} />;
  return <HadithHome />;
}

export default function HadithPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening the hadith library</span></div>}>
      <HadithContent />
    </Suspense>
  );
}
