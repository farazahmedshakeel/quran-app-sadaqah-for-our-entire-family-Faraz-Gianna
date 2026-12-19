"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, SectionHead, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { HIJRI_MONTHS, buildHijriMonth, daysUntil, eventLength, getHijriParts, getIslamicEvents, type IslamicEvent } from "@/lib/calendar";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { requestNotificationPermission } from "@/lib/notifications";
import { useReward } from "@/lib/rewards";
import { cn, formatDate, formatLongDate, localDateKey, parseDateKey } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function eventTone(type: IslamicEvent["type"]): "green" | "gold" | "blue" | "violet" | "rose" | "muted" {
  if (type === "ramadan") return "green";
  if (type === "eid") return "gold";
  if (type === "fasting") return "blue";
  if (type === "blessed") return "violet";
  if (type === "newyear") return "rose";
  return "muted";
}

function eventTypeLabel(type: IslamicEvent["type"]): string {
  if (type === "ramadan") return "Month of fasting";
  if (type === "eid") return "Festival";
  if (type === "fasting") return "Fasting day";
  if (type === "blessed") return "Blessed days";
  if (type === "newyear") return "New year";
  return "Event";
}

export default function CalendarPage() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const today = useTodayKey();
  const toast = useToast();
  const { celebrate } = useReward();
  const offset = useAppStore((state) => state.settings.hijriOffset);
  const calendarReminders = useAppStore((state) => state.settings.calendarReminders);
  const fastingLog = useAppStore((state) => state.calendar.fastingLog);
  const reminders = useAppStore((state) => state.calendar.reminders);
  const toggleFast = useAppStore((state) => state.toggleFast);
  const toggleCalendarReminder = useAppStore((state) => state.toggleCalendarReminder);
  const updateSettings = useAppStore((state) => state.updateSettings);

  const todayParts = useMemo(() => getHijriParts(today, offset), [today, offset]);
  const [view, setView] = useState({ year: 0, month: 0 });
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAllEvents, setShowAllEvents] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    setView({ year: todayParts.year, month: todayParts.month });
    setSelectedDate(today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    setSelectedDate(today);
  }, [today]);

  const activeView = view.year ? view : { year: todayParts.year, month: todayParts.month };
  const weeks = useMemo(
    () => (hydrated ? buildHijriMonth(activeView.year, activeView.month, offset, fastingLog) : []),
    [hydrated, activeView.year, activeView.month, offset, fastingLog],
  );
  const events = useMemo(() => (hydrated ? getIslamicEvents(offset, today) : []), [hydrated, offset, today]);
  const fastingUpcoming = useMemo(() => events.filter((event) => event.isFasting), [events]);
  const visibleEvents = showAllEvents ? events : events.slice(0, 10);

  const selectedHijri = useMemo(() => getHijriParts(selectedDate, offset), [selectedDate, offset]);
  const selectedEvents = useMemo(() => events.filter((event) => selectedDate >= event.startDate && selectedDate <= (event.endDate || event.startDate)), [events, selectedDate]);
  const selectedFasted = Boolean(fastingLog[selectedDate]);

  const setEventReminder = (event: IslamicEvent) => {
    const has = reminders.includes(event.id);
    if (has) {
      toggleCalendarReminder(event.id);
      toast.show("Reminder removed.");
      return;
    }
    void requestNotificationPermission().then((allowed) => {
      if (!allowed) {
        toast.show("Allow notifications in your device or browser settings to get calendar reminders.");
        return;
      }
      toggleCalendarReminder(event.id);
      if (!calendarReminders) updateSettings({ calendarReminders: true });
      toast.show("Reminder set for the evening before.");
    });
  };

  const moveMonth = (delta: number) => {
    setView((current) => {
      const base = current.year ? current : activeView;
      let month = base.month + delta;
      let year = base.year;
      if (month < 1) {
        month = 12;
        year -= 1;
      } else if (month > 12) {
        month = 1;
        year += 1;
      }
      return { year, month };
    });
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading calendar">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="grid">
          <Skeleton className="col-7 skeleton-card" style={{ height: 430 }} />
          <div className="col-5 stack">
            <Skeleton className="skeleton-card" style={{ height: 220 }} />
            <Skeleton className="skeleton-card" style={{ height: 160 }} />
          </div>
        </div>
      </div>
    );
  }

  const isCurrentMonth = activeView.year === todayParts.year && activeView.month === todayParts.month;

  return (
    <div>
      <PageHeader
        eyebrow={t("page.calendar.eyebrow")}
        icon="calendar"
        title={t("page.calendar.title")}
        description="Follow the Islamic months, see the blessed days and fasts ahead, and keep a private record of the days you fasted. Dates use the Umm al-Qura calendar and can be adjusted by a day to match your local authority."
        actions={<Link href="/salah/" className="btn btn-secondary btn-sm"><Icon name="clock" size={15} /> Prayer times</Link>}
      />

      <div className="notice gold" style={{ marginBottom: 18 }}>
        <Icon name="moon" />
        <span><strong>Moon sighting matters.</strong> Islamic dates begin with the sighting of the new moon or the calendar of your local authority. The dates here are a helpful calculation. Follow your local mosque or authority for Ramadan, the two Eids and the day of Arafah. You can shift all dates by one day in the card on the right if your local calendar differs.</span>
      </div>

      <div className="grid">
        <div className="col-7 stack">
          <Card>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <div className="eyebrow" style={{ marginBottom: 4 }}>Hijri month</div>
                <h2>{HIJRI_MONTHS[activeView.month - 1]} {activeView.year} AH</h2>
                <p className="small muted" style={{ marginTop: 3 }}>{isCurrentMonth ? `Today is ${todayParts.formatted}.` : `Viewing ${HIJRI_MONTHS[activeView.month - 1]} ${activeView.year} AH.`}</p>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <Tooltip label="Previous month"><Button variant="secondary" size="icon-sm" aria-label="Previous month" onClick={() => moveMonth(-1)}><Icon name="chevronLeft" size={16} /></Button></Tooltip>
                <Button variant="secondary" size="sm" disabled={isCurrentMonth} onClick={() => { setView({ year: todayParts.year, month: todayParts.month }); setSelectedDate(today); }}>Today</Button>
                <Tooltip label="Next month"><Button variant="secondary" size="icon-sm" aria-label="Next month" onClick={() => moveMonth(1)}><Icon name="chevronRight" size={16} /></Button></Tooltip>
              </div>
            </div>

            <div className="cal-grid" role="grid" aria-label={`${HIJRI_MONTHS[activeView.month - 1]} ${activeView.year} AH`}>
              {WEEKDAYS.map((day) => <div key={day} className="cal-dow" role="columnheader">{day}</div>)}
              {weeks.flat().map((cell) => {
                const cellEvents = events.filter((event) => cell.dateKey >= event.startDate && cell.dateKey <= (event.endDate || event.startDate));
                const isSelected = selectedDate === cell.dateKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    role="gridcell"
                    className={cn("cal-cell", cell.inMonth && "in", cell.isToday && "today")}
                    style={isSelected ? { outline: "2px solid var(--gold)", outlineOffset: 1 } : undefined}
                    disabled={!cell.inMonth}
                    onClick={() => setSelectedDate(cell.dateKey)}
                    aria-label={`${cell.inMonth ? `${cell.hijriDay} ${HIJRI_MONTHS[activeView.month - 1]}, ` : ""}${formatDate(parseDateKey(cell.dateKey), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${cellEvents.length ? `, ${cellEvents.map((event) => event.title).join(", ")}` : ""}`}
                    aria-pressed={isSelected}
                  >
                    {cell.inMonth ? (
                      <>
                        <span className="hday">{cell.hijriDay}</span>
                        <span className="gday">{cell.gregorianDay}</span>
                        {cellEvents.length ? <span className="fast-dot" style={{ background: cellEvents.some((event) => event.isFasting) ? "var(--brand-2)" : "var(--gold)" }} /> : null}
                      </>
                    ) : <span className="gday" style={{ marginTop: 8 }}>{cell.gregorianDay}</span>}
                  </button>
                );
              })}
            </div>

            <div className="row-wrap tiny muted" style={{ marginTop: 12, gap: 16 }}>
              <span className="row" style={{ gap: 6 }}><span className="fast-dot" /> Fasting day or blessed day</span>
              <span className="row" style={{ gap: 6 }}><span className="fast-dot" style={{ background: "var(--gold)" }} /> Festival or new year</span>
              <span>Small numbers show the Gregorian date.</span>
            </div>
          </Card>

          <Card>
            <SectionHead title="Upcoming fasts" description="Voluntary fasts mentioned in the Sunnah, in date order. Follow your local calendar for the exact day." />
            {fastingUpcoming.length === 0 ? (
              <p className="small muted">No upcoming fasting days were found in the calendar window.</p>
            ) : (
              <div>
                {fastingUpcoming.slice(0, 8).map((event) => {
                  const until = daysUntil(event.startDate, today);
                  return (
                    <div key={`fast-${event.id}`} className="event-row">
                      <div className="event-date"><strong>{parseDateKey(event.startDate).getDate()}</strong><span>{parseDateKey(event.startDate).toLocaleDateString("en-GB", { month: "short" })}</span></div>
                      <div className="grow">
                        <strong style={{ fontSize: "0.9rem" }}>{event.title} {event.arabic ? <span className="arabic-ui" style={{ fontWeight: 500, color: "var(--muted)", fontSize: "0.86rem" }}>{event.arabic}</span> : null}</strong>
                        <p className="tiny muted">{formatDate(parseDateKey(event.startDate), { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · {event.hijriLabel} · {until === 0 ? "Today" : until === 1 ? "Tomorrow" : `In ${until} days`}{eventLength(event) > 1 ? ` · ${eventLength(event)} days` : ""}</p>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={reminders.includes(event.id) ? `Remove reminder for ${event.title}` : `Remind me about ${event.title}`} onClick={() => setEventReminder(event)}>
                        <Icon name={reminders.includes(event.id) ? "bell" : "calendar"} size={16} style={reminders.includes(event.id) ? { color: "var(--gold-strong)" } : undefined} />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="col-5 stack">
          <Card>
            <SectionHead title="Selected day" description="Tap any day in the calendar to see its dates and mark a fast." />
            <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
              <div className="event-date" style={{ width: 62, padding: "10px 6px" }}>
                <strong style={{ fontSize: "1.5rem" }}>{selectedHijri.day}</strong>
                <span>{HIJRI_MONTHS[selectedHijri.month - 1].slice(0, 6)}</span>
              </div>
              <div className="grow">
                <h3>{formatDate(parseDateKey(selectedDate), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
                <p className="small muted" style={{ marginTop: 3 }}>{selectedHijri.formatted}{selectedDate === today ? " · Today" : ""}</p>
                <div className="row-wrap" style={{ marginTop: 9 }}>
                  {selectedFasted ? <Badge tone="green" icon="checkCircle">Fast recorded</Badge> : <Badge icon="moon">No fast recorded</Badge>}
                  {selectedEvents.map((event) => <Badge key={event.id} tone={eventTone(event.type)}>{event.title}</Badge>)}
                </div>
              </div>
            </div>
            <div className="row-wrap" style={{ marginTop: 14 }}>
              <Button variant={selectedFasted ? "primary" : "secondary"} icon={selectedFasted ? "checkCircle" : "plus"} onClick={() => { if (!selectedFasted) celebrate("fasting"); toggleFast(selectedDate); toast.show(selectedFasted ? "Fast removed from your record." : "Fast recorded. May Allah accept it."); }}>
                {selectedFasted ? "Fasted, recorded" : "Record that I fasted"}
              </Button>
            </div>
            {selectedEvents.length ? (
              <div style={{ marginTop: 14 }}>
                {selectedEvents.map((event) => (
                  <div key={event.id} className="notice" style={{ marginBottom: 8 }}>
                    <Icon name="sparkle" />
                    <span><strong>{event.title}.</strong> {event.description}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>

          <Card>
            <SectionHead title="Calendar adjustment" description="Shift Hijri dates if your local authority is a day ahead or behind." />
            <div className="setting-row">
              <div className="meta"><strong>Date offset</strong><small>Currently {offset === 0 ? "no adjustment" : `${offset > 0 ? "+" : ""}${offset} ${Math.abs(offset) === 1 ? "day" : "days"}`}.</small></div>
              <div className="row" style={{ gap: 5 }}>
                <Tooltip label="One day earlier"><Button variant="secondary" size="icon-sm" aria-label="One day earlier" onClick={() => updateSettings({ hijriOffset: Math.max(-2, offset - 1) })}><Icon name="minus" size={15} /></Button></Tooltip>
                <span className="pill" style={{ minWidth: 46, justifyContent: "center" }}>{offset > 0 ? `+${offset}` : offset}</span>
                <Tooltip label="One day later"><Button variant="secondary" size="icon-sm" aria-label="One day later" onClick={() => updateSettings({ hijriOffset: Math.min(2, offset + 1) })}><Icon name="plus" size={15} /></Button></Tooltip>
              </div>
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>Today: {formatLongDate(parseDateKey(today))} · {todayParts.formatted}. Changing the offset updates the calendar, events and dashboard immediately.</p>
          </Card>

          <Card>
            <SectionHead title="Reminders" description={`${reminders.length} calendar ${reminders.length === 1 ? "reminder" : "reminders"} set. ${calendarReminders ? "Calendar reminders are on." : "Calendar reminders are paused in Notifications settings."}`} />
            <p className="small muted">Calendar reminders arrive on the evening before the event in the Android app and in your phone notification bar. On the website they appear while a Deen tab is open. The bell adds a reminder and turns calendar reminders on. Manage your name, quiet hours and every reminder in Settings.</p>
            <div className="row-wrap" style={{ marginTop: 10 }}>
              <Link href="/settings/#settings-adhkar" className="btn btn-secondary btn-sm"><Icon name="bell" size={15} /> Notification settings</Link>
              <Link href="/salah/" className="btn btn-secondary btn-sm"><Icon name="prayer" size={15} /> Salah and prayer guides</Link>
            </div>
          </Card>
        </div>
      </div>

      <section style={{ marginTop: 24 }}>
        <SectionHead title="Blessed days and events" description="Ramadan, the two Eids, Ashura, Arafah, the white days and more, in the order they come." action={events.length > 10 ? <Button variant="ghost" size="sm" icon={showAllEvents ? "chevronDown" : "list"} onClick={() => setShowAllEvents((value) => !value)}>{showAllEvents ? "Show fewer" : `Show all ${events.length}`}</Button> : undefined} />
        <div className="stack">
          {visibleEvents.map((event) => {
            const until = daysUntil(event.startDate, today);
            const hasReminder = reminders.includes(event.id);
            const length = eventLength(event);
            return (
              <article key={event.id} className="hadith-card" style={{ padding: 20 }}>
                <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
                  <div className="event-date"><strong>{parseDateKey(event.startDate).getDate()}</strong><span>{parseDateKey(event.startDate).toLocaleDateString("en-GB", { month: "short" })}</span></div>
                  <div className="grow">
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <div>
                        <h3>{event.title} {event.arabic ? <span className="arabic-ui" style={{ fontWeight: 500, color: "var(--muted)", fontSize: "0.95rem" }}>{event.arabic}</span> : null}</h3>
                        <p className="small muted" style={{ marginTop: 3 }}>{event.hijriLabel} · {formatDate(parseDateKey(event.startDate), { day: "numeric", month: "long", year: "numeric" })}{length > 1 ? ` to ${formatDate(parseDateKey(event.endDate || event.startDate), { day: "numeric", month: "long", year: "numeric" })}` : ""}</p>
                      </div>
                      {event.canRemind ? (
                        <Tooltip label={hasReminder ? "Remove reminder" : "Remind me the evening before"}>
                          <Button variant={hasReminder ? "primary" : "secondary"} size="sm" icon="bell" onClick={() => setEventReminder(event)} aria-pressed={hasReminder}>{hasReminder ? "Reminder on" : "Remind me"}</Button>
                        </Tooltip>
                      ) : null}
                    </div>
                    <div className="row-wrap" style={{ margin: "9px 0" }}>
                      <Badge tone={eventTone(event.type)}>{eventTypeLabel(event.type)}</Badge>
                      <Badge tone={until === 0 ? "gold" : "muted"} icon="calendar">{until === 0 ? "Today" : until === 1 ? "Tomorrow" : `In ${until} days`}</Badge>
                      {event.isFasting ? <Badge tone="green" icon="moon">Encouraged fast</Badge> : null}
                      {length > 1 ? <Badge icon="clock">{length} days</Badge> : null}
                    </div>
                    <p className="small muted" style={{ lineHeight: 1.7 }}>{event.description}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <Toast message={toast.message} />
    </div>
  );
}
