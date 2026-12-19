"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, SectionHead, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { buildGregorianMonth, dayLabel, flowFor, getPeriodStats, monthLabel, WEEKDAY_LABELS } from "@/lib/period";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { cn, daysBetweenKeys, formatDate, parseDateKey } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const FLOW_LABELS = {
  period: "Period day",
  spotting: "Spotting",
  predicted: "Predicted period day",
} as const;

export default function PeriodPage() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const today = useTodayKey();
  const toast = useToast();
  const sex = useAppStore((state) => state.settings.sex);
  const period = useAppStore((state) => state.period);
  const setPeriodDay = useAppStore((state) => state.setPeriodDay);
  const updatePeriodSettings = useAppStore((state) => state.updatePeriodSettings);

  const todayDate = parseDateKey(today);
  const [view, setView] = useState({ year: todayDate.getFullYear(), month: todayDate.getMonth() });
  const [selected, setSelected] = useState(today);

  useEffect(() => {
    const date = parseDateKey(today);
    setView({ year: date.getFullYear(), month: date.getMonth() });
    setSelected(today);
  }, [today]);

  const stats = useMemo(() => getPeriodStats(period, today), [period, today]);
  const weeks = useMemo(() => buildGregorianMonth(view.year, view.month, today), [view.year, view.month, today]);
  const selectedFlow = flowFor(selected, stats.periodDays, stats.spottingDays, stats.predictedDays);
  const isFutureSelected = daysBetweenKeys(today, selected) > 0;

  const moveMonth = (delta: number) => {
    setView((current) => {
      const date = new Date(current.year, current.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const logToday = () => {
    if (stats.periodDays.has(today)) {
      setPeriodDay(today, null);
      toast.show("Today is no longer marked as a period day.");
      return;
    }
    setPeriodDay(today, "period");
    toast.show("Today is logged as a period day.");
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading period tracker">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="grid">
          <Skeleton className="col-7 skeleton-card" style={{ height: 460 }} />
          <div className="col-5 stack">
            <Skeleton className="skeleton-card" style={{ height: 200 }} />
            <Skeleton className="skeleton-card" style={{ height: 200 }} />
          </div>
        </div>
      </div>
    );
  }

  if (sex !== "female") {
    return (
      <div>
        <PageHeader
          eyebrow={t("page.period.eyebrow")}
          icon="heart"
          title={t("page.period.title")}
          description="A private place to log period days and see a simple prediction. This section is available when your profile is set to female."
        />
        <div className="empty" style={{ padding: "42px 20px" }}>
          <Icon name="heart" size={34} />
          <h3>This section is for female users</h3>
          <p>Open Settings, go to Your profile and choose Female. The Period tracker then appears in your menu. Your data stays only on this device.</p>
          <Link href="/settings/#settings-profile" className="btn btn-primary btn-sm"><Icon name="sliders" size={15} /> Open profile settings</Link>
        </div>
        <div className="privacy-note" style={{ marginTop: 18 }}>
          <span className="privacy-note-icon"><Icon name="shield" size={19} /></span>
          <div>
            <strong>Your privacy is strictly protected</strong>
            <p>Your period data is never picked up by any ad tracker or third party. It is strictly stored on your device and is never sent to a server or shared.</p>
          </div>
        </div>
      </div>
    );
  }

  const statusTitle = stats.currentDay
    ? `Period day ${stats.currentDay}`
    : stats.daysToNext === 0
      ? "Predicted period starts today"
      : stats.daysToNext != null && stats.daysToNext > 0
        ? `Next period in ${stats.daysToNext} ${stats.daysToNext === 1 ? "day" : "days"}`
        : "Log your first period to see a prediction";

  const statusText = stats.currentDay
    ? "Today is marked as a period day. You can change it in the calendar below."
    : stats.predictedStart
      ? `Based on your logged days, the next period is expected around ${formatDate(parseDateKey(stats.predictedStart), { weekday: "long", day: "numeric", month: "long" })}. A prediction is only an estimate.`
      : "Tap a date in the calendar, then choose Period day or Spotting. Deen uses your logged starts to estimate the next period.";

  return (
    <div>
      <PageHeader
        eyebrow={t("page.period.eyebrow")}
        icon="heart"
        title="Your cycle, quietly tracked"
        description="Log your period days in one tap, see them marked on the calendar and get a simple prediction. Everything stays private on this device."
        actions={
          <Button variant="primary" icon={stats.periodDays.has(today) ? "checkCircle" : "plus"} onClick={logToday}>
            {stats.periodDays.has(today) ? "Today is logged" : "Log period today"}
          </Button>
        }
      />

      <div className="cycle-status">
        <div className="cycle-status-main">
          <span className="cycle-status-icon"><Icon name={stats.currentDay ? "heart" : "calendar"} /></span>
          <div>
            <span className="tiny uppercase muted">Current status</span>
            <h2>{statusTitle}</h2>
            <p className="small muted">{statusText}</p>
          </div>
        </div>
        <div className="cycle-stats">
          <div><strong>{stats.averageCycle}</strong><span>days average cycle</span></div>
          <div><strong>{period.periodLength}</strong><span>days usual period</span></div>
          <div><strong>{stats.lastStart ? formatDate(parseDateKey(stats.lastStart), { day: "numeric", month: "short" }) : "-"}</strong><span>last start date</span></div>
        </div>
      </div>

      <div className="notice gold" style={{ marginBottom: 18 }}>
        <Icon name="info" />
        <span>This tracker is a personal log, not medical advice. Cycles change with stress, travel, illness and medication. If your period is very late, very heavy or painful, speak to a doctor.</span>
      </div>

      <div className="grid">
        <div className="col-7 stack">
          <Card>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <div className="eyebrow" style={{ marginBottom: 4 }}>Cycle calendar</div>
                <h2>{monthLabel(view.year, view.month)}</h2>
                <p className="small muted" style={{ marginTop: 3 }}>{dayLabel(selected)}{selected === today ? " · Today" : ""}</p>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <Tooltip label="Previous month"><Button variant="secondary" size="icon-sm" aria-label="Previous month" onClick={() => moveMonth(-1)}><Icon name="chevronLeft" size={16} /></Button></Tooltip>
                <Button variant="secondary" size="sm" onClick={() => { setView({ year: todayDate.getFullYear(), month: todayDate.getMonth() }); setSelected(today); }}>Today</Button>
                <Tooltip label="Next month"><Button variant="secondary" size="icon-sm" aria-label="Next month" onClick={() => moveMonth(1)}><Icon name="chevronRight" size={16} /></Button></Tooltip>
              </div>
            </div>

            <div className="cycle-grid" role="grid" aria-label={`${monthLabel(view.year, view.month)} cycle calendar`}>
              {WEEKDAY_LABELS.map((day) => <div key={day} className="cycle-dow" role="columnheader">{day}</div>)}
              {weeks.flat().map((cell) => {
                const flow = flowFor(cell.dateKey, stats.periodDays, stats.spottingDays, stats.predictedDays);
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    role="gridcell"
                    className={cn(
                      "cycle-cell",
                      !cell.inMonth && "out",
                      cell.isToday && "today",
                      flow === "period" && "period",
                      flow === "spotting" && "spotting",
                      flow === "predicted" && "predicted",
                      selected === cell.dateKey && "selected",
                    )}
                    onClick={() => setSelected(cell.dateKey)}
                    aria-pressed={selected === cell.dateKey}
                    aria-label={`${dayLabel(cell.dateKey)}${flow ? `, ${FLOW_LABELS[flow]}` : ""}${cell.isToday ? ", today" : ""}`}
                  >
                    <span className="cycle-day-num">{cell.day}</span>
                    {flow === "period" ? <span className="cycle-mark">Period</span> : null}
                    {flow === "spotting" ? <span className="cycle-mark">Spot</span> : null}
                    {flow === "predicted" ? <span className="cycle-mark">Predicted</span> : null}
                  </button>
                );
              })}
            </div>

            <div className="row-wrap tiny muted" style={{ marginTop: 12, gap: 16 }}>
              <span className="row" style={{ gap: 6 }}><span className="cycle-legend period" /> Period day</span>
              <span className="row" style={{ gap: 6 }}><span className="cycle-legend spotting" /> Spotting</span>
              <span className="row" style={{ gap: 6 }}><span className="cycle-legend predicted" /> Predicted</span>
              <span className="row" style={{ gap: 6 }}><span className="cycle-legend today" /> Today</span>
            </div>
          </Card>

          <Card>
            <SectionHead title="Recent periods" description="Every logged period with its start and end date, so no entry is a day without a date." />
            {stats.ranges.length === 0 ? (
              <div className="empty" style={{ padding: "26px 16px" }}>
                <Icon name="calendar" size={28} />
                <h3>No period logged yet</h3>
                <p>Tap the date you started your period in the calendar, or use the Log period today button.</p>
              </div>
            ) : (
              <div className="stack-sm">
                {stats.ranges.slice(0, 8).map((range) => (
                  <div key={range.start} className="cycle-history-row">
                    <div className="event-date">
                      <strong>{parseDateKey(range.start).getDate()}</strong>
                      <span>{parseDateKey(range.start).toLocaleDateString("en-GB", { month: "short" })}</span>
                    </div>
                    <div className="grow">
                      <strong>{formatDate(parseDateKey(range.start), { weekday: "short", day: "numeric", month: "long", year: "numeric" })} to {formatDate(parseDateKey(range.end), { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</strong>
                      <p className="tiny muted">{range.length} {range.length === 1 ? "day" : "days"}{range.gapFromPrevious ? ` · ${range.gapFromPrevious} days since previous start` : ""}</p>
                    </div>
                    <Button variant="ghost" size="sm" icon="trash" onClick={() => {
                      for (let i = 0; i < range.length; i += 1) {
                        const date = new Date(parseDateKey(range.start));
                        date.setDate(date.getDate() + i);
                        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                        setPeriodDay(key, null);
                      }
                      toast.show("That period was removed from your log.");
                    }} aria-label={`Remove period starting ${range.start}`}>Remove</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="col-5 stack">
          <Card>
            <SectionHead title="Selected day" description="Tap a date in the calendar to see it here and log how you felt." />
            <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
              <div className="event-date" style={{ width: 62, padding: "10px 6px" }}>
                <strong style={{ fontSize: "1.5rem" }}>{parseDateKey(selected).getDate()}</strong>
                <span>{parseDateKey(selected).toLocaleDateString("en-GB", { month: "short" })}</span>
              </div>
              <div className="grow">
                <h3>{dayLabel(selected)}</h3>
                <p className="small muted" style={{ marginTop: 3 }}>{selected === today ? "Today" : isFutureSelected ? "A future date" : "A past date"}</p>
                <div className="row-wrap" style={{ marginTop: 9 }}>
                  {selectedFlow ? <Badge tone={selectedFlow === "period" ? "rose" : selectedFlow === "spotting" ? "gold" : "green"}>{FLOW_LABELS[selectedFlow]}</Badge> : <Badge icon="calendar">No period logged</Badge>}
                </div>
              </div>
            </div>
            <div className="cycle-actions">
              <Button
                variant={selectedFlow === "period" ? "primary" : "secondary"}
                icon="heart"
                size="sm"
                onClick={() => { setPeriodDay(selected, selectedFlow === "period" ? null : "period"); toast.show(selectedFlow === "period" ? "Period day removed." : "Period day saved."); }}
              >
                {selectedFlow === "period" ? "Period day saved" : "Mark as period day"}
              </Button>
              <Button
                variant={selectedFlow === "spotting" ? "primary" : "secondary"}
                icon="sparkle"
                size="sm"
                onClick={() => { setPeriodDay(selected, selectedFlow === "spotting" ? null : "spotting"); toast.show(selectedFlow === "spotting" ? "Spotting removed." : "Spotting saved."); }}
              >
                {selectedFlow === "spotting" ? "Spotting saved" : "Mark spotting"}
              </Button>
              {selectedFlow && selectedFlow !== "predicted" ? (
                <Button variant="ghost" size="sm" icon="trash" onClick={() => { setPeriodDay(selected, null); toast.show("Day cleared."); }}>Clear day</Button>
              ) : null}
            </div>
            {selectedFlow === "predicted" ? (
              <p className="tiny muted" style={{ marginTop: 10 }}>This is a predicted day, not a logged one. If your period starts, mark it as a period day so the prediction updates.</p>
            ) : null}
          </Card>

          <Card>
            <SectionHead title="Cycle settings" description="Used when you have not logged enough periods to calculate an average. Your own logged dates always update the average." />
            <div className="setting-row">
              <div className="meta"><strong>Cycle length</strong><small>Days from the first day of one period to the first day of the next.</small></div>
              <div className="row" style={{ gap: 6 }}>
                <Tooltip label="Shorter cycle"><Button variant="secondary" size="icon-sm" aria-label="Shorter cycle" onClick={() => updatePeriodSettings({ cycleLength: Math.max(21, (period.cycleLength || 28) - 1) })}><Icon name="minus" size={15} /></Button></Tooltip>
                <span className="pill" style={{ minWidth: 58, justifyContent: "center" }}>{period.cycleLength || 28} days</span>
                <Tooltip label="Longer cycle"><Button variant="secondary" size="icon-sm" aria-label="Longer cycle" onClick={() => updatePeriodSettings({ cycleLength: Math.min(45, (period.cycleLength || 28) + 1) })}><Icon name="plus" size={15} /></Button></Tooltip>
              </div>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Period length</strong><small>Used to show the predicted period days.</small></div>
              <div className="row" style={{ gap: 6 }}>
                <Tooltip label="Shorter period"><Button variant="secondary" size="icon-sm" aria-label="Shorter period" onClick={() => updatePeriodSettings({ periodLength: Math.max(1, (period.periodLength || 5) - 1) })}><Icon name="minus" size={15} /></Button></Tooltip>
                <span className="pill" style={{ minWidth: 58, justifyContent: "center" }}>{period.periodLength || 5} days</span>
                <Tooltip label="Longer period"><Button variant="secondary" size="icon-sm" aria-label="Longer period" onClick={() => updatePeriodSettings({ periodLength: Math.min(12, (period.periodLength || 5) + 1) })}><Icon name="plus" size={15} /></Button></Tooltip>
              </div>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>Your cycle information is stored only on this device and is never sent to a server or shared.</p>
          </Card>

          <Card>
            <SectionHead title="Related worship notes" description="Menstruation affects some acts of worship. Learn the ruling from a qualified scholar." />
            <p className="small muted" style={{ lineHeight: 1.7 }}>During menstruation, a woman does not pray the five daily prayers and does not fast, and she makes up the fasts later. She can still make dhikr, dua, seek forgiveness and listen to the Quran. For the details of ghusl and returning to prayer after her period, ask a trusted local scholar.</p>
            <div className="row-wrap" style={{ marginTop: 12 }}>
              <Link href="/salah/" className="btn btn-secondary btn-sm"><Icon name="prayer" size={15} /> Open Salah</Link>
              <Link href="/learn/" className="btn btn-secondary btn-sm"><Icon name="lamp" size={15} /> Learn</Link>
            </div>
          </Card>
        </div>
      </div>
      <div className="privacy-note" style={{ marginTop: 20 }}>
        <span className="privacy-note-icon"><Icon name="shield" size={19} /></span>
        <div>
          <strong>Your privacy is strictly protected</strong>
          <p>Your period data is never picked up by any ad tracker or third party. It is strictly stored on your device and is never sent to a server or shared.</p>
        </div>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
