"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, ErrorBlock, PageHeader, ProgressBar, SectionHead, Skeleton, Tabs, Toast, Tooltip, useToast } from "@/components/ui";
import { getQuranIndex, getSurah } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { MemPlan, QuranIndex, QuranSurah } from "@/lib/types";
import { addDaysKey, cn, formatDate, pct, parseDateKey } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type PlanTab = "learn" | "review" | "all";

function dayDiff(fromKey: string, toKey: string): number {
  return Math.round((parseDateKey(toKey).getTime() - parseDateKey(fromKey).getTime()) / 86400000);
}

export default function MemorizePage() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const today = useTodayKey();
  const toast = useToast();
  const { celebrate } = useReward();
  const plans = useAppStore((state) => state.memorize.plans);
  const history = useAppStore((state) => state.memorize.history);
  const notes = useAppStore((state) => state.memorize.notes);
  const createMemPlan = useAppStore((state) => state.createMemPlan);
  const deleteMemPlan = useAppStore((state) => state.deleteMemPlan);
  const markMemorized = useAppStore((state) => state.markMemorized);
  const reviewMem = useAppStore((state) => state.reviewMem);
  const setMemNote = useAppStore((state) => state.setMemNote);

  const indexState = useAsync<QuranIndex>(getQuranIndex, []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<PlanTab>("learn");
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ surahId: 1, from: 1, to: 7, daily: 2, title: "" });
  const [formError, setFormError] = useState("");

  const chapters = indexState.data?.chapters || [];
  const selectedChapter = chapters.find((chapter) => chapter.id === form.surahId);

  useEffect(() => {
    if (!hydrated) return;
    if (plans.length === 0) {
      setSelectedId(null);
      setShowCreate(true);
      return;
    }
    if (!selectedId || !plans.some((plan) => plan.id === selectedId)) {
      setSelectedId(plans[0].id);
    }
  }, [hydrated, plans, selectedId]);

  useEffect(() => {
    if (selectedChapter) {
      setForm((current) => ({ ...current, to: Math.min(current.to, selectedChapter.total), from: Math.min(current.from, selectedChapter.total) }));
    }
  }, [selectedChapter]);

  const selectedPlan = plans.find((plan) => plan.id === selectedId) || null;
  const surahState = useAsync<QuranSurah>(() => (selectedPlan ? getSurah(selectedPlan.surahId) : Promise.resolve(null as unknown as QuranSurah)), [selectedPlan?.id, selectedPlan?.surahId]);

  const totals = useMemo(() => {
    let memorized = 0;
    let due = 0;
    for (const plan of plans) {
      memorized += plan.completed.length;
      due += Object.values(plan.revision).filter((revision) => revision.due <= today).length;
    }
    return { memorized, due };
  }, [plans, today]);

  const submitPlan = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedChapter) return;
    const from = Math.max(1, Math.min(selectedChapter.total, Number(form.from) || 1));
    const to = Math.max(1, Math.min(selectedChapter.total, Number(form.to) || 1));
    const daily = Math.max(1, Math.min(30, Number(form.daily) || 1));
    if (from > to) {
      setFormError("The first ayah must come before or equal the last ayah.");
      return;
    }
    const id = createMemPlan({
      title: form.title.trim() || `${selectedChapter.translitName} ${from}-${to}`,
      surahId: selectedChapter.id,
      fromAyah: from,
      toAyah: to,
      dailyTarget: daily,
    });
    setSelectedId(id);
    setTab("learn");
    setShowCreate(false);
    setForm({ surahId: selectedChapter.id, from: Math.min(to + 1, selectedChapter.total), to: Math.min(to + 7, selectedChapter.total), daily: 2, title: "" });
    setFormError("");
    toast.show("Plan created. Start with your first ayahs.");
  };

  const startNewPlan = () => {
    const last = plans[0];
    const baseSurah = last?.surahId || 1;
    const chapter = chapters.find((item) => item.id === baseSurah);
    setForm({ surahId: baseSurah, from: 1, to: Math.min(7, chapter?.total || 7), daily: 2, title: "" });
    setFormError("");
    setShowCreate(true);
  };

  // Reset reveal state when plan or tab changes.
  useEffect(() => {
    setRevealed(new Set());
  }, [selectedId, tab]);

  if (!hydrated || indexState.loading) {
    return (
      <div role="status" aria-label="Loading memorization">
        <Skeleton style={{ height: 110, borderRadius: 24, marginBottom: 20 }} />
        <div className="grid">
          <Skeleton className="col-4 skeleton-card" style={{ height: 430 }} />
          <Skeleton className="col-8 skeleton-card" style={{ height: 430 }} />
        </div>
      </div>
    );
  }
  if (indexState.error || !indexState.data) {
    return <ErrorBlock message={indexState.error || "The Quran index could not be loaded."} onRetry={indexState.reload} />;
  }

  const surah = surahState.data && selectedPlan && surahState.data.id === selectedPlan.surahId ? surahState.data : null;

  const toggleReveal = (global: number) => {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(global)) next.delete(global);
      else next.add(global);
      return next;
    });
  };

  const deletePlan = (plan: MemPlan) => {
    if (window.confirm(`Delete the plan "${plan.title}"? Your memorized progress for this plan will be removed from this device.`)) {
      deleteMemPlan(plan.id);
      setSelectedId(null);
      toast.show("Plan deleted.");
    }
  };

  const renderAyah = (plan: MemPlan, surahData: QuranSurah, global: number, mode: "learn" | "review" | "all") => {
    const verse = surahData.verses.find((item) => item.global === global);
    if (!verse) return null;
    const revision = plan.revision[String(global)];
    const memorized = plan.completed.includes(global);
    const isDue = Boolean(revision && revision.due <= today);
    const isRevealed = revealed.has(global);
    const hide = mode === "review" ? !isRevealed : mode === "all" ? isRevealed : false;
    const note = notes[String(global)] || "";
    return (
      <article key={global} id={`mem-${global}`} className="adhkar-card" style={{ padding: 20 }}>
        <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 8 }}>
          <div className="row-wrap">
            <Badge tone="green">{surahData.translitName} {surahData.id}:{verse.n}</Badge>
            {memorized ? <Badge tone="green" icon="check">Memorized</Badge> : <Badge icon="clock">New</Badge>}
            {isDue ? <Badge tone="gold" icon="bell">Review due</Badge> : revision ? <Badge icon="calendar">Next review {formatDate(parseDateKey(revision.due))}</Badge> : null}
            {revision && revision.streak > 0 ? <Badge tone="gold" icon="flame">Streak {revision.streak}</Badge> : null}
          </div>
          <Link href={`/quran/?surah=${surahData.id}&ayah=${verse.n}`} className="link small" style={{ flex: "none" }}>Open in Quran <Icon name="arrowRight" size={13} /></Link>
        </div>

        <p className={cn("arabic arabic-quran", hide && "hide-verse")} lang="ar" dir="rtl" style={{ fontSize: "1.9rem", lineHeight: 2 }}>{verse.ar}</p>

        {mode === "review" ? (
          hide ? (
            <div className="row-between" style={{ marginTop: 8, flexWrap: "wrap", gap: 10 }}>
              <p className="small muted">The Arabic and meaning are hidden. Recite from memory, then reveal to check.</p>
              <Button variant="primary" size="sm" icon="eye" onClick={() => toggleReveal(global)}>Show answer</Button>
            </div>
          ) : (
            <>
              <p className="small" style={{ fontWeight: 600, lineHeight: 1.75, marginBottom: 6 }}>{verse.translit}</p>
              <p className="small muted" style={{ lineHeight: 1.75, marginBottom: 10 }}>{verse.en}</p>
              <div className="row-wrap">
                <Button variant="primary" size="sm" icon="checkCircle" onClick={() => { reviewMem(plan.id, global, true); setRevealed((current) => { const next = new Set(current); next.delete(global); return next; }); celebrate("memorize_review"); toast.show("Recorded as remembered. Next review is scheduled further out."); }}>I remembered</Button>
                <Button variant="secondary" size="sm" icon="refresh" onClick={() => { reviewMem(plan.id, global, false); setRevealed((current) => { const next = new Set(current); next.delete(global); return next; }); toast.show("Marked for practice again tomorrow."); }}>Needs practice</Button>
                <Button variant="ghost" size="sm" icon="eyeOff" onClick={() => toggleReveal(global)}>Hide again</Button>
              </div>
            </>
          )
        ) : hide ? (
          <div className="row-between" style={{ marginTop: 8, flexWrap: "wrap", gap: 10 }}>
            <p className="small muted">The Arabic, transliteration and meaning are hidden for self testing. Recite from memory, then show the text to check.</p>
            <Button variant="primary" size="sm" icon="eye" onClick={() => toggleReveal(global)}>Show text</Button>
          </div>
        ) : (
          <>
            <p className="small" style={{ fontWeight: 600, lineHeight: 1.75, marginBottom: 6 }}>{verse.translit}</p>
            <p className="small muted" style={{ lineHeight: 1.75, marginBottom: 10 }}>{verse.en}</p>
            <div className="row-wrap" style={{ marginBottom: 10 }}>
              {mode === "learn" && !memorized ? <Button variant="primary" size="sm" icon="checkCircle" onClick={() => { markMemorized(plan.id, global); celebrate("memorize_learn"); toast.show("Marked as memorized. It will come back for review tomorrow."); }}>Mark as memorized</Button> : null}
              {mode === "all" ? <Button variant="secondary" size="sm" icon="eyeOff" onClick={() => toggleReveal(global)}>Test yourself</Button> : null}
            </div>
            {mode === "all" && memorized ? (
              <label className="field">
                <span className="label">Your note for this ayah</span>
                <textarea className="textarea notes-area" defaultValue={note} placeholder="Write a memory hook, a similar phrase, or a reminder for yourself." onBlur={(event) => setMemNote(global, event.target.value)} />
              </label>
            ) : null}
          </>
        )}
      </article>
    );
  };

  const renderDetail = () => {
    if (!selectedPlan) {
      return (
        <Card>
          <EmptyState icon="memorize" title="Create your first plan" text="Choose a surah and the ayahs you want to memorize. Deen will suggest a small daily portion and bring each ayah back for review on a spaced schedule." action={<Button variant="primary" icon="plus" onClick={startNewPlan}>New plan</Button>} />
        </Card>
      );
    }
    if (surahState.loading || !surah) {
      return (
        <div className="stack">
          <Skeleton style={{ height: 130, borderRadius: 24 }} />
          {[0, 1].map((i) => <Skeleton key={i} style={{ height: 230, borderRadius: 24 }} />)}
        </div>
      );
    }
    const totalAyahs = selectedPlan.toAyah - selectedPlan.fromAyah + 1;
    const memorizedInRange = selectedPlan.completed.filter((global) => global >= surah.startGlobal + selectedPlan.fromAyah - 1 && global <= surah.startGlobal + selectedPlan.toAyah - 1);
    const globalOf = (ayahNo: number) => surah.startGlobal + ayahNo - 1;
    const newAyahs: number[] = [];
    for (let ayahNo = selectedPlan.fromAyah; ayahNo <= selectedPlan.toAyah; ayahNo += 1) {
      if (!selectedPlan.completed.includes(globalOf(ayahNo))) newAyahs.push(ayahNo);
    }
    const todaysNew = newAyahs.slice(0, selectedPlan.dailyTarget);
    const dueGlobals = selectedPlan.completed.filter((global) => {
      const revision = selectedPlan.revision[String(global)];
      return revision && revision.due <= today;
    });
    const upcoming = selectedPlan.completed
      .map((global) => ({ global, revision: selectedPlan.revision[String(global)] }))
      .filter((item) => item.revision && item.revision.due > today)
      .sort((a, b) => a.revision.due.localeCompare(b.revision.due));
    const planDone = newAyahs.length === 0;

    return (
      <div className="stack">
        <Card>
          <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 10 }}>
            <div className="grow">
              <div className="row-wrap" style={{ marginBottom: 7 }}>
                <Badge tone="gold" icon="memorize">Hifz plan</Badge>
                <Badge icon="book">{surah.translitName} {selectedPlan.fromAyah}-{selectedPlan.toAyah}</Badge>
                <Badge icon="clock">{selectedPlan.dailyTarget} ayahs a day</Badge>
                {planDone ? <Badge tone="green" icon="checkCircle">All ayahs memorized</Badge> : null}
              </div>
              <h2>{selectedPlan.title}</h2>
              <p className="small muted" style={{ marginTop: 4 }}>{memorizedInRange.length} of {totalAyahs} ayahs memorized · {dueGlobals.length} {dueGlobals.length === 1 ? "review" : "reviews"} due today · {upcoming.length} scheduled later</p>
            </div>
            <Tooltip label="Delete this plan">
              <Button variant="ghost" size="icon-sm" aria-label="Delete plan" onClick={() => deletePlan(selectedPlan)}><Icon name="trash" size={16} /></Button>
            </Tooltip>
          </div>
          <ProgressBar value={pct(memorizedInRange.length, totalAyahs)} label="Memorization progress" />
          <div style={{ marginTop: 14 }}>
            <Tabs<PlanTab>
              value={tab}
              onChange={setTab}
              options={[
                { value: "learn", label: "Learn", icon: "lamp", count: newAyahs.length },
                { value: "review", label: "Review", icon: "refresh", count: dueGlobals.length },
                { value: "all", label: "All ayahs", icon: "list", count: totalAyahs },
              ]}
            />
          </div>
        </Card>

        {tab === "learn" ? (
          todaysNew.length > 0 ? (
            <>
              <div className="notice"><Icon name="lamp" /><span><strong>Today&apos;s portion:</strong> {todaysNew.length} {todaysNew.length === 1 ? "ayah" : "ayahs"} from {surah.translitName}. Read each ayah several times, then look away and recite it before you mark it as memorized.</span></div>
              {todaysNew.map((ayahNo) => renderAyah(selectedPlan, surah, globalOf(ayahNo), "learn"))}
            </>
          ) : (
            <EmptyState icon="checkCircle" title="Every ayah in this plan is memorized" text={dueGlobals.length ? `You have ${dueGlobals.length} reviews due today. Keep them strong with a short review session.` : "Nothing is due for review right now. Come back when the next review is scheduled, or start a new plan to keep going."} action={<div className="row-wrap">{dueGlobals.length ? <Button variant="primary" icon="refresh" onClick={() => setTab("review")}>Review due ayahs</Button> : null}<Button variant="secondary" icon="plus" onClick={startNewPlan}>Start a new plan</Button></div>} />
          )
        ) : null}

        {tab === "review" ? (
          dueGlobals.length > 0 ? (
            <>
              <div className="notice gold"><Icon name="refresh" /><span><strong>Review session:</strong> {dueGlobals.length} {dueGlobals.length === 1 ? "ayah is" : "ayahs are"} due. Recite each one from memory before you reveal the text. Honest answers keep the schedule useful.</span></div>
              {dueGlobals.map((global) => renderAyah(selectedPlan, surah, global, "review"))}
              {upcoming.length > 0 ? (
                <Card>
                  <SectionHead title="Coming up" description="Ayahs scheduled for later review." />
                  {upcoming.slice(0, 8).map(({ global, revision }) => {
                    const verse = surah.verses.find((item) => item.global === global);
                    return (
                      <div key={global} className="revision-day">
                        <span className="prayer-dot next" />
                        <strong style={{ fontSize: "0.86rem" }}>{surah.translitName} {surah.id}:{verse?.n}</strong>
                        <span className="tiny muted" style={{ marginLeft: "auto" }}>{formatDate(parseDateKey(revision.due), { weekday: "short", day: "numeric", month: "short" })} · in {dayDiff(today, revision.due)} {dayDiff(today, revision.due) === 1 ? "day" : "days"} · streak {revision.streak}</span>
                      </div>
                    );
                  })}
                </Card>
              ) : null}
            </>
          ) : (
            <EmptyState icon="checkCircle" title="No reviews due today" text={memorizedInRange.length === 0 ? "Once you mark ayahs as memorized, they will return here on a spaced review schedule: tomorrow first, then after longer gaps each time you remember them." : "Your memorized ayahs are scheduled for later. You can still practise any ayah from the All ayahs tab."} action={memorizedInRange.length === 0 ? <Button variant="primary" onClick={() => setTab("learn")}>Start learning</Button> : <Button variant="secondary" icon="list" onClick={() => setTab("all")}>Open all ayahs</Button>} />
          )
        ) : null}

        {tab === "all" ? (
          <>
            <div className="notice"><Icon name="info" /><span>Use <strong>Test yourself</strong> to hide the Arabic, transliteration and meaning, then try to recite. Saved ayahs show a note box for your own memory hooks.</span></div>
            {Array.from({ length: totalAyahs }, (_, i) => selectedPlan.fromAyah + i).map((ayahNo) => renderAyah(selectedPlan, surah, globalOf(ayahNo), "all"))}
          </>
        ) : null}
      </div>
    );
  };

  const last14 = Array.from({ length: 14 }, (_, i) => addDaysKey(today, -13 + i));
  const historyCounts = last14.map((key) => history.filter((event) => event.at.slice(0, 10) === key).length);

  return (
    <div>
      <PageHeader
        eyebrow={t("page.memorize.eyebrow")}
        icon="memorize"
        title={t("page.memorize.title")}
        description="Build a hifz plan, learn a small portion each day and review it on a spaced schedule. Test yourself with the text hidden, and keep private notes for the ayahs that need extra care."
        actions={<Button variant="primary" icon="plus" onClick={startNewPlan}>New plan</Button>}
      />

      <div className="grid" style={{ marginBottom: 20 }}>
        <Card className="col-12">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div className="row-wrap" style={{ gap: 22 }}>
              <div className="stat"><span className="stat-value">{plans.length}</span><span className="stat-label">Active plans</span></div>
              <div className="stat"><span className="stat-value">{totals.memorized}</span><span className="stat-label">Ayahs memorized</span></div>
              <div className="stat"><span className="stat-value" style={{ color: totals.due ? "var(--gold-strong)" : undefined }}>{totals.due}</span><span className="stat-label">Reviews due today</span></div>
              <div className="stat"><span className="stat-value">{history.length}</span><span className="stat-label">Sessions logged</span></div>
            </div>
            <div style={{ minWidth: 170 }}>
              <p className="tiny muted" style={{ marginBottom: 6 }}>Last 14 days of activity</p>
              <div className="row" style={{ gap: 4, alignItems: "flex-end", height: 42 }}>
                {historyCounts.map((count, i) => (
                  <span key={last14[i]} title={`${last14[i]}: ${count} sessions`} style={{ width: 8, height: `${Math.max(8, Math.min(100, count * 26))}%`, borderRadius: 4, background: count ? "var(--brand-2)" : "var(--surface-3)", display: "block" }} />
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid">
        <div className="col-4 stack">
          {showCreate || plans.length === 0 ? (
            <Card>
              <SectionHead title="New hifz plan" description="Pick a surah and a range of ayahs." />
              <form onSubmit={submitPlan} className="stack-sm">
                <label className="field">
                  <span className="label">Surah</span>
                  <select className="select" value={form.surahId} onChange={(event) => { const id = Number(event.target.value); const chapter = chapters.find((item) => item.id === id); setForm((current) => ({ ...current, surahId: id, from: 1, to: Math.min(7, chapter?.total || 7) })); }}>
                    {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.id}. {chapter.translitName} ({chapter.total} ayahs)</option>)}
                  </select>
                </label>
                <div className="grid grid-2" style={{ gap: 10 }}>
                  <label className="field">
                    <span className="label">From ayah</span>
                    <input className="input" type="number" min={1} max={selectedChapter?.total || 1} value={form.from} onChange={(event) => setForm((current) => ({ ...current, from: Number(event.target.value) }))} />
                  </label>
                  <label className="field">
                    <span className="label">To ayah</span>
                    <input className="input" type="number" min={1} max={selectedChapter?.total || 1} value={form.to} onChange={(event) => setForm((current) => ({ ...current, to: Number(event.target.value) }))} />
                  </label>
                </div>
                <label className="field">
                  <span className="label">Daily portion (ayahs)</span>
                  <input className="input" type="number" min={1} max={30} value={form.daily} onChange={(event) => setForm((current) => ({ ...current, daily: Number(event.target.value) }))} />
                </label>
                <label className="field">
                  <span className="label">Plan name (optional)</span>
                  <input className="input" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder={`${selectedChapter?.translitName || "Surah"} ${form.from}-${form.to}`} maxLength={60} />
                </label>
                {formError ? <p className="small" style={{ color: "var(--err)" }}>{formError}</p> : null}
                <div className="row-wrap" style={{ marginTop: 4 }}>
                  <Button type="submit" variant="primary" icon="plus">Create plan</Button>
                  {plans.length > 0 ? <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button> : null}
                </div>
              </form>
              <p className="tiny muted" style={{ marginTop: 10 }}>A small daily portion that you keep is better than a large portion that you leave. Choose an amount you can maintain.</p>
            </Card>
          ) : (
            <Button variant="secondary" icon="plus" onClick={startNewPlan}>New plan</Button>
          )}

          {plans.length > 0 ? (
            <Card>
              <SectionHead title="Your plans" description={`${plans.length} ${plans.length === 1 ? "plan" : "plans"} saved on this device.`} />
              <div className="stack-sm">
                {plans.map((plan) => {
                  const total = plan.toAyah - plan.fromAyah + 1;
                  const done = plan.completed.length;
                  const due = Object.values(plan.revision).filter((revision) => revision.due <= today).length;
                  return (
                    <button key={plan.id} type="button" className={cn("cat-item", plan.id === selectedId && "active")} style={{ padding: "10px 10px" }} onClick={() => setSelectedId(plan.id)}>
                      <span className="cat-icon"><Icon name="memorize" /></span>
                      <span className="grow">
                        <strong>{plan.title}</strong>
                        <small>{done}/{total} ayahs{due ? ` · ${due} due` : ""}</small>
                        <span className="progress" style={{ display: "block", height: 5, marginTop: 5 }}><span style={{ width: `${pct(done, total)}%` }} /></span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          ) : null}

          <Card>
            <h3>How the review works</h3>
            <p className="small muted" style={{ marginTop: 6, lineHeight: 1.7 }}>When you mark an ayah as memorized, it returns the next day. Each time you remember it, the gap grows: two days, four, eight and up to sixty days. If you need practice, it returns the next day. Honest answers make the schedule work for you.</p>
          </Card>
        </div>

        <div className="col-8">{renderDetail()}</div>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
