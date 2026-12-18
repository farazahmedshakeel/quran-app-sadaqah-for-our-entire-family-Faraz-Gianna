"use client";

import { useMemo, useState } from "react";
import { Icon } from "./Icon";
import { PrayerStatusModal } from "./PrayerStatusModal";
import { Badge, Button, Card, SectionHead, Toast, useToast } from "./ui";
import { PRAYERS } from "@/lib/constants";
import {
  collectPrayerHistory,
  monthKey,
  monthLabelFromKey,
  statusLabel,
  summarizePrayerHistory,
  type PrayerDisplayStatus,
  type PrayerHistoryEntry,
} from "@/lib/prayerLog";
import { prayerRewardKind, useReward } from "@/lib/rewards";
import { useAppStore } from "@/lib/store";
import type { PrayerKey, PrayerStatus } from "@/lib/types";
import { cn, daysBetweenKeys, formatDate, parseDateKey } from "@/lib/utils";

type FilterKey = "all" | "review" | "missed" | "qada" | "ontime" | "jamaah" | "unlogged";
type SortKey = "newest" | "oldest";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All dates" },
  { key: "review", label: "Needs review" },
  { key: "missed", label: "Missed" },
  { key: "qada", label: "Made up" },
  { key: "ontime", label: "On time" },
  { key: "jamaah", label: "Congregation" },
  { key: "unlogged", label: "Not logged" },
];

function statusTone(status: PrayerDisplayStatus): "green" | "gold" | "rose" | "blue" | "muted" {
  if (status === "ontime" || status === "jamaah") return "green";
  if (status === "qada") return "blue";
  if (status === "missed") return "rose";
  return "muted";
}

function relativeDay(date: string, todayKey: string): string {
  const diff = daysBetweenKeys(date, todayKey);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1) return `${diff} days ago`;
  if (diff === -1) return "Tomorrow";
  return `In ${Math.abs(diff)} days`;
}

export function PrayerRecord({ todayKey }: { todayKey: string }) {
  const toast = useToast();
  const { celebrate } = useReward();
  const prayers = useAppStore((state) => state.prayers);
  const prayerTracking = useAppStore((state) => state.prayerTracking);
  const logPrayer = useAppStore((state) => state.logPrayer);
  const logPrayerBulk = useAppStore((state) => state.logPrayerBulk);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [month, setMonth] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<{ date: string; key: PrayerKey; name: string; current: PrayerStatus | null } | null>(null);

  const entries = useMemo(() => collectPrayerHistory(prayers, prayerTracking, todayKey), [prayers, prayerTracking, todayKey]);
  const summary = useMemo(() => summarizePrayerHistory(entries), [entries]);
  const months = useMemo(() => {
    const keys = new Set(entries.map((entry) => monthKey(entry.date)));
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const counts = useMemo(() => {
    const map: Record<FilterKey, number> = {
      all: entries.length,
      review: 0,
      missed: 0,
      qada: 0,
      ontime: 0,
      jamaah: 0,
      unlogged: 0,
    };
    for (const entry of entries) {
      if (entry.autoMissed) map.review += 1;
      if (entry.status === "missed") map.missed += 1;
      if (entry.status === "qada") map.qada += 1;
      if (entry.status === "ontime") map.ontime += 1;
      if (entry.status === "jamaah") map.jamaah += 1;
      if (entry.status === "unlogged") map.unlogged += 1;
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    return entries
      .filter((entry) => {
        if (month !== "all" && monthKey(entry.date) !== month) return false;
        if (filter === "all") return true;
        if (filter === "review") return entry.autoMissed;
        return entry.status === filter;
      })
      .sort((a, b) => (sort === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [entries, filter, month, sort]);

  const grouped = useMemo(() => {
    const groups: { date: string; entries: PrayerHistoryEntry[] }[] = [];
    for (const entry of filtered) {
      const last = groups[groups.length - 1];
      if (last && last.date === entry.date) last.entries.push(entry);
      else groups.push({ date: entry.date, entries: [entry] });
    }
    return groups;
  }, [filtered]);

  const visibleIds = useMemo(() => filtered.map((entry) => entry.id), [filtered]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  const changeFilter = (next: FilterKey) => {
    setFilter(next);
    setSelected(new Set());
  };
  const changeMonth = (next: string) => {
    setMonth(next);
    setSelected(new Set());
  };

  const toggleSelected = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected(allVisibleSelected ? new Set() : new Set(visibleIds));
  };

  const applyBulk = (status: PrayerStatus) => {
    const picked = entries.filter((entry) => selected.has(entry.id));
    if (!picked.length) return;
    logPrayerBulk(picked.map((entry) => ({ date: entry.date, key: entry.key })), status);
    setSelected(new Set());
    toast.show(`${picked.length} ${picked.length === 1 ? "prayer" : "prayers"} marked as ${statusLabel(status).toLowerCase()}.`);
  };

  const saveSingle = (date: string, key: PrayerKey, name: string, status: PrayerStatus | null) => {
    logPrayer(date, key, status);
    if (status) celebrate(prayerRewardKind(status), { prayerName: name });
  };

  return (
    <div className="stack">
      <div className="prayer-stats">
        <div className="prayer-stat">
          <span className="prayer-stat-icon"><Icon name="checkCircle" size={17} /></span>
          <strong>{summary.logged}</strong>
          <span>Prayed in time</span>
          <small>{summary.ontime} on time · {summary.jamaah} congregation</small>
        </div>
        <div className="prayer-stat">
          <span className="prayer-stat-icon"><Icon name="refresh" size={17} /></span>
          <strong>{summary.qada}</strong>
          <span>Made up</span>
          <small>Prayers you completed later</small>
        </div>
        <div className="prayer-stat">
          <span className="prayer-stat-icon"><Icon name="alert" size={17} /></span>
          <strong>{summary.missed}</strong>
          <span>Missed</span>
          <small>{summary.review} need your review</small>
        </div>
        <div className="prayer-stat">
          <span className="prayer-stat-icon"><Icon name="calendar" size={17} /></span>
          <strong>{summary.unlogged}</strong>
          <span>Not logged</span>
          <small>Includes today&apos;s open prayers</small>
        </div>
      </div>

      {summary.review > 0 ? (
        <div className="notice gold prayer-review-notice">
          <Icon name="alert" />
          <span>
            <strong>You still have {summary.review} unlogged {summary.review === 1 ? "prayer" : "prayers"} from earlier days.</strong>{" "}
            Deen marks unlogged prayers as missed after the day ends. Select them below and log them as you actually prayed, or keep them as missed.
          </span>
          <Button size="sm" variant="secondary" icon="list" onClick={() => changeFilter("review")}>Show needs review</Button>
        </div>
      ) : null}

      <Card>
        <SectionHead
          title="Prayer record"
          description="Every day and every prayer with its full date. Use the filters and sort to see missed prayers, made up prayers and the prayers you logged. Tap any prayer to change it, or select several and log them together."
        />

        <div className="record-controls">
          <div className="row-wrap" role="tablist" aria-label="Filter prayer record">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                className={cn("chip", filter === item.key && "active")}
                onClick={() => changeFilter(item.key)}
              >
                {item.label} ({counts[item.key]})
              </button>
            ))}
          </div>
          <div className="record-selects">
            <label className="field field-inline">
              <span className="label">Date</span>
              <select className="select" value={month} onChange={(event) => changeMonth(event.target.value)} aria-label="Filter by month">
                <option value="all">All dates</option>
                {months.map((key) => <option key={key} value={key}>{monthLabelFromKey(key)}</option>)}
              </select>
            </label>
            <label className="field field-inline">
              <span className="label">Sort</span>
              <select className="select" value={sort} onChange={(event) => setSort(event.target.value as SortKey)} aria-label="Sort prayer record">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>
        </div>

        <div className="bulk-bar">
          <label className="bulk-check">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} disabled={visibleIds.length === 0} aria-label="Select all visible prayers" />
            <span>Select all ({visibleIds.length})</span>
          </label>
          <span className="tiny muted">{selected.size} selected</span>
          <div className="row-wrap" style={{ gap: 6 }}>
            <Button size="sm" variant="secondary" icon="check" disabled={!selected.size} onClick={() => applyBulk("ontime")}>On time</Button>
            <Button size="sm" variant="secondary" icon="prayer" disabled={!selected.size} onClick={() => applyBulk("jamaah")}>Congregation</Button>
            <Button size="sm" variant="secondary" icon="refresh" disabled={!selected.size} onClick={() => applyBulk("qada")}>Made up</Button>
            <Button size="sm" variant="secondary" icon="alert" disabled={!selected.size} onClick={() => applyBulk("missed")}>Missed</Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty" style={{ padding: "28px 16px" }}>
            <Icon name="calendar" size={28} />
            <h3>No prayers in this view</h3>
            <p>Try another filter or month. Today&apos;s prayers are listed when you choose All dates.</p>
            <Button size="sm" variant="secondary" icon="refresh" onClick={() => { changeFilter("all"); changeMonth("all"); }}>Clear filters</Button>
          </div>
        ) : (
          <div className="stack-sm">
            {grouped.map((group) => {
              const date = parseDateKey(group.date);
              const dayAll = PRAYERS.filter((prayer) => {
                const status = prayers[group.date]?.[prayer.key];
                return status === "ontime" || status === "jamaah" || status === "qada";
              }).length;
              const dayReview = group.entries.filter((entry) => entry.autoMissed).length;
              return (
                <section key={group.date} className="prayer-day">
                  <header className="prayer-day-head">
                    <div className="grow">
                      <strong>{formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong>
                      <small>{relativeDay(group.date, todayKey)} · {dayAll} of 5 prayers completed</small>
                    </div>
                    {dayReview > 0 ? <Badge tone="gold" icon="alert">{dayReview} to review</Badge> : null}
                    {group.date === todayKey ? <Badge tone="green" icon="clock">Today</Badge> : null}
                  </header>
                  <div className="prayer-day-rows">
                    {group.entries.map((entry) => (
                      <div key={entry.id} className={cn("prayer-log-row", entry.autoMissed && "review", selected.has(entry.id) && "picked")}>
                        <input
                          type="checkbox"
                          checked={selected.has(entry.id)}
                          onChange={() => toggleSelected(entry.id)}
                          aria-label={`Select ${entry.name} on ${group.date}`}
                        />
                        <button
                          type="button"
                          className="prayer-log-main"
                          onClick={() => setModal({ date: entry.date, key: entry.key, name: entry.name, current: entry.status === "unlogged" ? null : entry.status })}
                        >
                          <span className={cn("prayer-dot", entry.status === "ontime" || entry.status === "jamaah" || entry.status === "qada" ? "next" : entry.status === "missed" ? "past" : "")} />
                          <span className="grow">
                            <strong>{entry.name}</strong>
                            <small>{entry.autoMissed ? "Auto-marked missed after the day ended. Tap to correct." : entry.status === "unlogged" ? "Not logged yet. Tap to log it." : "Tap to change this log."}</small>
                          </span>
                          {entry.autoMissed ? <Badge tone="gold">Needs review</Badge> : null}
                          <Badge tone={statusTone(entry.status)}>{statusLabel(entry.status)}</Badge>
                          <Icon name="chevronRight" size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </Card>

      <PrayerStatusModal
        open={Boolean(modal)}
        prayerName={modal?.name || ""}
        dateLabel={modal ? formatDate(parseDateKey(modal.date), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : ""}
        current={modal?.current || null}
        onSelect={(status) => { if (modal) saveSingle(modal.date, modal.key, modal.name, status); }}
        onClose={() => setModal(null)}
      />
      <Toast message={toast.message} />
    </div>
  );
}
