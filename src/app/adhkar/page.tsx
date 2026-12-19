"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Ornament } from "@/components/Brand";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, ErrorBlock, PageHeader, SaveButton, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { getAdhkar, getAdhkarAudio } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { usePlayer, type PlayerTrack } from "@/lib/player";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { AdhkarAudioFile, AdhkarCategory, AdhkarFile, AdhkarItem } from "@/lib/types";
import { cn, copyText, normalizeText, pct } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const CATEGORY_ICONS: Record<string, IconName> = {
  morning: "sun",
  evening: "moon",
  after_salah: "prayer",
  before_sleep: "moon",
  upon_waking: "sun",
  entering_home: "home",
  leaving_home: "arrowRight",
  entering_mosque: "prayer",
  leaving_mosque: "prayer",
  before_eating: "sparkle",
  after_eating: "sparkle",
  travel: "compass",
  protection: "shield",
  forgiveness: "refresh",
  quranic_duas: "book",
  prophetic_duas: "scroll",
  general: "beads",
  prayer: "prayer",
};

function CounterRing({ value, target }: { value: number; target: number }) {
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, target > 0 ? value / target : 0);
  const complete = value >= target;
  return (
    <svg className="ring" width="48" height="48" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r={radius} fill="none" stroke="var(--line)" strokeWidth="4" />
      <circle cx="26" cy="26" r={radius} fill="none" stroke={complete ? "var(--gold)" : "var(--brand-3)"} strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} transform="rotate(-90 26 26)" style={{ transition: "stroke-dashoffset 0.35s ease" }} />
    </svg>
  );
}

const EMPTY_COUNTS: Record<string, number> = {};
const EMPTY_DONE: string[] = [];

function AdhkarReader() {
  const { t } = useI18n();
  const params = useSearchParams();
  const today = useTodayKey();
  const toast = useToast();
  const { celebrate } = useReward();
  const state = useAsync<AdhkarFile>(getAdhkar, []);
  const audioState = useAsync<AdhkarAudioFile>(getAdhkarAudio, []);
  const counts = useAppStore((store) => store.adhkar.counts[today]) ?? EMPTY_COUNTS;
  const doneToday = useAppStore((store) => store.adhkar.done[today]) ?? EMPTY_DONE;
  const incrementAdhkar = useAppStore((store) => store.incrementAdhkar);
  const resetAdhkarCount = useAppStore((store) => store.resetAdhkarCount);
  const toggleAdhkarDone = useAppStore((store) => store.toggleAdhkarDone);

  const data = state.data;
  const paramCategory = params.get("category");
  const [category, setCategory] = useState(paramCategory || "morning");
  const [query, setQuery] = useState("");
  const { track, status: playerStatus, queue: playerQueue, playQueue, stop: stopPlayer } = usePlayer();

  useEffect(() => {
    if (paramCategory) setCategory(paramCategory);
  }, [paramCategory]);

  const activeCategory: AdhkarCategory | undefined = data?.categories.find((item) => item.id === category) || data?.categories[0];
  const activeId = activeCategory?.id || "morning";

  const visibleItems = useMemo(() => {
    if (!data) return [];
    const q = query.trim();
    if (q) {
      const lower = q.toLowerCase();
      const normalized = normalizeText(q);
      return data.items.filter((item) => {
        const haystack = `${item.title} ${item.titleAr} ${item.transliteration} ${item.translation} ${item.reference} ${item.arabic}`;
        return haystack.toLowerCase().includes(lower) || (normalized.length > 0 && normalizeText(haystack).includes(normalized));
      });
    }
    return data.items.filter((item) => item.categories.includes(activeId));
  }, [data, query, activeId]);

  const tracksFor = (indices: number[]): PlayerTrack[] => {
    const result: PlayerTrack[] = [];
    for (const index of indices) {
      const item = visibleItems[index];
      const entry = item ? audioState.data?.items[item.id] : undefined;
      if (!item || !entry?.url) continue;
      result.push({
        id: `adhkar:${item.id}`,
        title: item.title,
        subtitle: `${entry.kind === "quran" ? "Quran recitation" : "Recitation"}: ${entry.label}`,
        url: entry.url,
        kind: "adhkar",
      });
    }
    return result;
  };

  const startQueue = (startIndex = 0, single = false) => {
    const item = visibleItems[startIndex];
    if (!item) return;
    if (single) {
      if (track?.id === `adhkar:${item.id}`) {
        stopPlayer();
        return;
      }
      const one = tracksFor([startIndex]);
      if (one.length) playQueue(one, 0, { continuous: false });
      return;
    }
    if (track?.kind === "adhkar" && playerQueue.length > 1) {
      stopPlayer();
      return;
    }
    const all = tracksFor(visibleItems.map((_, index) => index));
    if (all.length) playQueue(all, 0, { continuous: true });
  };

  if (state.loading) {
    return (
      <div className="stack" role="status" aria-label="Loading adhkar">
        <div className="grid">
          <Skeleton className="col-4 skeleton-card" style={{ height: 120 }} />
          <Skeleton className="col-8 skeleton-card" style={{ height: 120 }} />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="card">
            <Skeleton style={{ height: 16, width: "32%", marginBottom: 16 }} />
            <Skeleton style={{ height: 34, width: "88%", marginLeft: "auto", marginBottom: 10 }} />
            <Skeleton style={{ height: 14, width: "90%", marginBottom: 8 }} />
            <Skeleton style={{ height: 14, width: "64%" }} />
          </div>
        ))}
      </div>
    );
  }
  if (state.error || !data || !activeCategory) {
    return <ErrorBlock message={state.error || "The adhkar file is not available."} onRetry={state.reload} />;
  }

  const targetOf = (item: AdhkarItem) => Math.max(1, Math.min(100, item.count || 1));
  const valueOf = (item: AdhkarItem) => counts[item.id] || 0;
  const completeCount = visibleItems.filter((item) => valueOf(item) >= targetOf(item)).length;
  const sessionDone = doneToday.includes(activeId);
  const isPlaying = track?.kind === "adhkar" && playerStatus !== "idle";
  const playAllLoading = isPlaying && playerQueue.length > 1 && playerStatus === "loading";

  const copyItem = async (item: AdhkarItem) => {
    const text = `${item.title}\n\n${item.arabic}\n\n${item.transliteration}\n\n${item.translation}\n\n${item.reference}`;
    const copied = await copyText(text);
    toast.show(copied ? "Copied. You can share it now." : "Copying is not available in this browser.");
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("page.adhkar.eyebrow")}
        icon="beads"
        title={t("page.adhkar.title")}
        description="Authentic remembrances and supplications for morning, evening, sleep, travel, meals and more. Each entry keeps its Arabic, transliteration, meaning, reference and repetition count."
        actions={
          <>
            <Tooltip label={isPlaying ? "Stop the recitation" : "Play the visible items in order"}>
              <Button variant="primary" icon={isPlaying ? "stop" : "volume"} loading={playAllLoading} onClick={() => startQueue(0)} disabled={visibleItems.length === 0}>
                {isPlaying ? "Stop listening" : "Play all"}
              </Button>
            </Tooltip>
            <Badge tone="gold" icon="book">{data.total} entries with references</Badge>
          </>
        }
      />

      <div className="notice" style={{ marginBottom: 16 }}>
        <Icon name="info" />
        <span>
          Entries come from the cited collections and duas from the Quran and Sunnah. Four narrations with known weakness were removed from this library: the ten times tahlil after Fajr and Maghrib, two copies of the seven times &quot;Hasbiyallahu&quot; narration, and the longer entering home dua. Audio uses real recitations by Muhammad Jumah for OpenDua (CC BY 4.0), Masnun Dua open recordings, and Quran ayahs by Mishary Alafasy. {audioState.data ? (audioState.data.counts.deviceVoice > 0 ? `${audioState.data.counts.deviceVoice} entries without a verified recording use your device's Arabic voice.` : `All ${audioState.data.counts.total} entries have a real recording.`) : "Every entry is linked to a real recording."}
        </span>
      </div>

      <div className="session-bar">
        <div className="row grow" style={{ minWidth: 200 }}>
          <span className="routine-icon"><Icon name={CATEGORY_ICONS[activeId] || "beads"} /></span>
          <div className="grow">
            <strong style={{ display: "block", fontSize: "0.9rem" }}>{query.trim() ? `Search results for "${query.trim()}"` : activeCategory.name}</strong>
            <span className="tiny muted">{visibleItems.length} {visibleItems.length === 1 ? "entry" : "entries"} · {completeCount} counted to the full amount</span>
          </div>
        </div>
        <div className="row-wrap">
          <select className="select" style={{ width: 200, minHeight: 36, padding: "5px 30px 5px 10px", fontSize: "0.8rem" }} value={activeId} onChange={(event) => { setQuery(""); setCategory(event.target.value); }} aria-label="Choose a category">
            {data.categories.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.count})</option>)}
          </select>
          {!query.trim() ? (
            <Tooltip label={sessionDone ? "Mark this session as not finished" : "Mark this whole session as finished"}>
              <Button variant={sessionDone ? "primary" : "secondary"} size="sm" icon={sessionDone ? "checkCircle" : "check"} onClick={() => { if (!sessionDone) celebrate("dhikr", { item: activeCategory?.name }); toggleAdhkarDone(activeId); }}>
                {sessionDone ? "Session complete" : "Mark session complete"}
              </Button>
            </Tooltip>
          ) : null}
        </div>
      </div>

      <div className="adhkar-layout">
        <aside className="card" style={{ padding: 14 }} aria-label="Adhkar categories">
          <div className="search-box" style={{ marginBottom: 12 }}>
            <Icon name="search" size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search adhkar and duas" aria-label="Search adhkar and duas" style={{ paddingRight: 12 }} />
          </div>
          <div className="cat-list">
            {data.categories.map((item) => {
              const done = doneToday.includes(item.id);
              return (
                <button key={item.id} type="button" className={cn("cat-item", !query.trim() && item.id === activeId && "active")} onClick={() => { setQuery(""); setCategory(item.id); }}>
                  <span className="cat-icon"><Icon name={CATEGORY_ICONS[item.id] || "beads"} /></span>
                  <span className="grow"><strong>{item.name}</strong><small>{item.count} {item.count === 1 ? "entry" : "entries"}</small></span>
                  {done ? <Icon name="checkCircle" size={15} style={{ color: "var(--brand-2)", flex: "none" }} /> : null}
                </button>
              );
            })}
          </div>
        </aside>

        <section aria-live="polite">
          {!query.trim() ? (
            <div className="card-soft" style={{ marginBottom: 14, padding: "14px 18px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <div className="grow">
                <h2 style={{ fontSize: "1.25rem" }}>{activeCategory.name}</h2>
                <p className="small muted" style={{ marginTop: 3 }}>{activeCategory.description}</p>
              </div>
              <div className="stack-sm" style={{ minWidth: 130 }}>
                <span className="tiny muted">{completeCount} of {visibleItems.length} complete</span>
                <div className="progress"><span style={{ width: `${pct(completeCount, Math.max(1, visibleItems.length))}%` }} /></div>
              </div>
            </div>
          ) : null}

          {visibleItems.length === 0 ? (
            <EmptyState icon="search" title="Nothing matches this search" text="Try a shorter word, an Arabic phrase, or a reference such as Muslim or Bukhari. Clear the search to browse by category." action={<Button size="sm" icon="refresh" onClick={() => setQuery("")}>Clear search</Button>} />
          ) : (
            <div className="stack">
              {visibleItems.map((item, index) => {
                const target = targetOf(item);
                const value = valueOf(item);
                const complete = value >= target;
                const isCurrent = track?.kind === "adhkar" && track.id === `adhkar:${item.id}`;
                const playingThis = Boolean(isCurrent) && playerStatus !== "paused" && playerStatus !== "error" && playerStatus !== "idle";
                const loadingThis = Boolean(isCurrent) && playerStatus === "loading";
                const audioEntry = audioState.data?.items[item.id];
                const topCategory = item.categories[0] || activeId;
                const isQuranText = Boolean(item.qpcHafs) || item.title === "Ayat al-Kursi" || item.title === "Last Two Verses of Al-Baqarah";
                return (
                  <article key={item.id} className={cn("adhkar-card", isCurrent && "current")} aria-current={isCurrent ? "true" : undefined}>
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <div className="grow">
                        <div className="row-wrap" style={{ marginBottom: 5 }}>
                          <span className="ref-ornament"><Ornament size={22} /> {item.title}</span>
                          {item.kind === "dua" ? <Badge tone="blue">Dua</Badge> : <Badge tone="green">Dhikr</Badge>}
                          {playingThis ? <Badge tone="gold"><span className="playing-dot" /> Playing</Badge> : null}
                        </div>
                        <p className="tiny muted">Repeat {target} {target === 1 ? "time" : "times"}{item.countNote && item.countNote !== "Once" ? ` · ${item.countNote}` : ""}</p>
                      </div>
                      <div className="row" style={{ gap: 4 }}>
                        <Tooltip label={playingThis ? "Stop recitation" : "Listen to this entry"}>
                          <Button
                            variant={playingThis ? "primary" : "secondary"}
                            size="icon-sm"
                            aria-label={playingThis ? "Stop recitation" : "Listen to this entry"}
                            aria-busy={loadingThis}
                            loading={loadingThis}
                            onClick={() => startQueue(index, true)}
                          >
                            {loadingThis ? null : <Icon name={isCurrent ? "stop" : "volume"} size={15} />}
                          </Button>
                        </Tooltip>
                        <SaveButton
                          item={{
                            id: `adhkar:${item.id}`,
                            type: item.kind === "dua" ? "dua" : "adhkar",
                            title: item.title,
                            subtitle: item.reference || "Adhkar and duas",
                            snippet: item.translation.slice(0, 190),
                            arabic: item.arabic,
                            href: `/adhkar/?category=${topCategory}`,
                            audio: true,
                          }}
                        />
                        <Tooltip label="Copy this entry">
                          <Button variant="ghost" size="icon-sm" aria-label="Copy entry" onClick={() => void copyItem(item)}><Icon name="copy" size={15} /></Button>
                        </Tooltip>
                      </div>
                    </div>

                    <p className={cn("arabic", isQuranText && "arabic-quran")} lang="ar" dir="rtl">{item.arabic}</p>
                    {item.transliteration ? <p className="small" style={{ fontWeight: 600, lineHeight: 1.75, marginBottom: 8 }}>{item.transliteration}</p> : null}
                    <p className="small muted" style={{ lineHeight: 1.75 }}>{item.translation}</p>
                    <p className="tiny muted" style={{ marginTop: 6 }}>
                      {loadingThis
                        ? "Loading recitation..."
                        : audioEntry
                          ? `${audioEntry.kind === "quran" ? "Quran recitation" : "Recitation"}: ${audioEntry.label} · ${audioEntry.source}`
                          : "Audio: device Arabic voice"}
                    </p>

                    <div className="row-between" style={{ marginTop: 16, alignItems: "center" }}>
                      <div className="adhkar-meta">
                        <Badge icon="scroll" className="pill-ref">{item.reference || "Reference in source"}</Badge>
                        {item.grading.startsWith("Authentic") ? <Badge tone="green" icon="shield">Authentic</Badge> : null}
                      </div>
                      <div className="row" style={{ gap: 8 }}>
                        <Tooltip label="Reset today's count">
                          <Button variant="ghost" size="icon-sm" aria-label="Reset count" onClick={() => { resetAdhkarCount(item.id); toast.show("Count reset."); }} disabled={value === 0}>
                            <Icon name="refresh" size={15} />
                          </Button>
                        </Tooltip>
                        <button type="button" className={cn("counter-btn", complete && "done")} onClick={() => { if (!complete) { incrementAdhkar(item.id); if (value + 1 === target) celebrate("dhikr", { item: item.title, source: item.reference }); } }} aria-label={`Count ${item.title}, ${value} of ${target}`} aria-disabled={complete}>
                          <CounterRing value={value} target={target} />
                          <span>
                            <strong>{value}</strong> / {target}
                            <span style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, opacity: 0.75 }}>{complete ? "Complete" : "Tap to count"}</span>
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mushaf-note">
            <strong>Review status.</strong> Wording, references and grading notes are kept from the source dataset, except the curated entering home entry, which is taken directly from Sahih Muslim 2018a. See the verification report in the project documents for the full review list. For religious rulings, ask a qualified scholar.
          </div>
        </section>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}

export default function AdhkarPage() {
  const hydrated = useHydrated();
  void hydrated;
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening adhkar and duas</span></div>}>
      <AdhkarReader />
    </Suspense>
  );
}
