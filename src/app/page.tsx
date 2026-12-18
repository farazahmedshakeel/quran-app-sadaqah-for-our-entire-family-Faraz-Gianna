"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BrandLogo, GeometricBand, HeroPattern, Ornament } from "@/components/Brand";
import { Icon, type IconName } from "@/components/Icon";
import { PrayerStatusModal } from "@/components/PrayerStatusModal";
import { Badge, Button, Card, Modal, ProgressBar, SectionHead, Skeleton, Toggle, Tooltip } from "@/components/ui";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { useAppConfig } from "@/lib/config";
import { useNow } from "@/lib/hooks";
import { DASHBOARD_WIDGETS, PRAYER_STATUS_LABELS, PRAYERS } from "@/lib/constants";
import { currentDateKeyFor, formatPrayerDateTime, getNextPrayer, getPrayerDay, locationTimeZone } from "@/lib/prayer";
import { describeOfficialSource, useOfficialPrayerSync } from "@/lib/prayerSource";
import { getReviewCount } from "@/lib/prayerLog";
import { notificationsNative, requestNotificationPermission } from "@/lib/notifications";
import { prayerRewardKind, useReward } from "@/lib/rewards";
import { getHijriParts, daysUntil, nextIslamicEvent } from "@/lib/calendar";
import { LESSONS } from "@/content/learning";
import { addDaysKey, cn, formatDate, formatLongDate, formatTime, localDateKey, parseDateKey, pct, secondsToClock } from "@/lib/utils";
import type { PrayerKey, PrayerStatus } from "@/lib/types";

function greeting(hour: number): string {
  if (hour < 5) return "Peaceful night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function CountdownCell({ value, label }: { value: string; label: string }) {
  return (
    <div className="count-cell">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function SkeletonDashboard() {
  return (
    <div aria-label="Loading dashboard" role="status">
      <Skeleton style={{ height: 290, borderRadius: 28, marginBottom: 22 }} />
      <div className="widget-grid">
        <Skeleton className="col-4 skeleton-card" style={{ height: 260 }} />
        <Skeleton className="col-8 skeleton-card" style={{ height: 260 }} />
        <Skeleton className="col-7 skeleton-card" style={{ height: 220 }} />
        <Skeleton className="col-5 skeleton-card" style={{ height: 220 }} />
      </div>
    </div>
  );
}

const QUICK_ADHKAR: { id: string; ar: string; tr: string; meaning: string; target: number }[] = [
  { id: "quick-subhanallah", ar: "سُبْحَانَ اللَّهِ", tr: "SubhanAllah", meaning: "Glory be to Allah", target: 33 },
  { id: "quick-alhamdulillah", ar: "الْحَمْدُ لِلَّهِ", tr: "Alhamdulillah", meaning: "All praise is for Allah", target: 33 },
  { id: "quick-allahuakbar", ar: "اللَّهُ أَكْبَرُ", tr: "Allahu Akbar", meaning: "Allah is the Greatest", target: 33 },
  { id: "quick-astaghfirullah", ar: "أَسْتَغْفِرُ اللَّهَ", tr: "Astaghfirullah", meaning: "I seek Allah's forgiveness", target: 100 },
];

export default function DashboardPage() {
  const hydrated = useHydrated();
  const config = useAppConfig();
  const { celebrate } = useReward();
  const now = useNow(1000);
  const today = useTodayKey();
  const greetingKey = useTodayKey();
  const settings = useAppStore((state) => state.settings);
  const prayers = useAppStore((state) => state.prayers);
  const prayerTracking = useAppStore((state) => state.prayerTracking);
  const quran = useAppStore((state) => state.quran);
  const adhkar = useAppStore((state) => state.adhkar);
  const memorize = useAppStore((state) => state.memorize);
  const learning = useAppStore((state) => state.learning);
  const library = useAppStore((state) => state.library);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const logPrayer = useAppStore((state) => state.logPrayer);
  const incrementAdhkar = useAppStore((state) => state.incrementAdhkar);
  const resetAdhkarCount = useAppStore((state) => state.resetAdhkarCount);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [prayerModal, setPrayerModal] = useState<{ key: PrayerKey; name: string } | null>(null);
  const [quickIndex, setQuickIndex] = useState(0);
  const [reminderNote, setReminderNote] = useState("");

  const location = settings.location;
  const timeZone = location ? locationTimeZone(location) : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const prayerDateKey = location ? currentDateKeyFor(location, now) : today;
  const officialPrayer = useOfficialPrayerSync(location, prayerDateKey);
  const hijri = useMemo(() => getHijriParts(now, settings.hijriOffset), [now, settings.hijriOffset]);
  const next = useMemo(() => (location ? getNextPrayer(location, now, settings.method, settings.madhab) : null), [location, now, settings.method, settings.madhab, officialPrayer.version]);
  const todayTimes = useMemo(() => (location ? getPrayerDay(location, prayerDateKey, settings.method, settings.madhab) : null), [location, prayerDateKey, settings.method, settings.madhab, officialPrayer.version]);
  const nextEvent = useMemo(() => nextIslamicEvent(settings.hijriOffset, today), [settings.hijriOffset, today]);

  const dayPrayers = prayers[prayerDateKey] || {};
  const prayersDone = PRAYERS.filter((item) => dayPrayers[item.key]).length;
  const prayerReviewCount = useMemo(() => getReviewCount(prayers, prayerTracking), [prayers, prayerTracking]);
  const adhkarDone = (adhkar.done[today] || []).filter((id) => id === "morning" || id === "evening");
  const quranToday = quran.logs[today] || 0;
  const dueReviews = useMemo(() => {
    const ids = new Set<number>();
    for (const plan of memorize.plans) {
      for (const [key, revision] of Object.entries(plan.revision)) {
        if (revision.due <= today) ids.add(Number(key));
      }
    }
    return ids.size;
  }, [memorize.plans, today]);

  const heatmap = useMemo(() => {
    const cells: { key: string; level: number; count: number }[] = [];
    for (let i = 83; i >= 0; i -= 1) {
      const key = addDaysKey(today, -i);
      let count = PRAYERS.filter((item) => prayers[key]?.[item.key]).length;
      if (quran.logs[key]) count += 2;
      if ((adhkar.done[key] || []).length) count += 2;
      count += learning.history.filter((item) => localDateKey(new Date(item.at)) === key).length;
      count += memorize.history.filter((item) => localDateKey(new Date(item.at)) === key).length;
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
      cells.push({ key, level, count });
    }
    return cells;
  }, [today, prayers, quran.logs, adhkar.done, learning.history, memorize.history]);

  const featuredLesson = useMemo(() => {
    const configured = LESSONS.find((lesson) => lesson.id === config.home.featuredLessonId);
    if (configured) return configured;
    const dayIndex = Math.floor(new Date(greetingKey).getTime() / 86400000) % LESSONS.length;
    return LESSONS[dayIndex];
  }, [config.home.featuredLessonId, greetingKey]);

  const togglePrayerReminders = async (checked: boolean) => {
    if (!checked) {
      setReminderNote("");
      updateSettings({ prayerReminders: false });
      return;
    }
    const allowed = await requestNotificationPermission();
    if (!allowed) {
      setReminderNote(notificationsNative() ? "Allow notifications in your device settings to receive prayer reminders." : "Notifications are blocked in this browser. Allow them in site settings to receive prayer reminders.");
      return;
    }
    setReminderNote("");
    updateSettings({ prayerReminders: true });
  };

  const widgets = new Set(settings.dashboardWidgets);
  const hiddenWidgets = new Set(config.design.homeHidden);
  const showWidget = (id: string) => widgets.has(id) && !hiddenWidgets.has(id);
  const widgetOrder = (id: string) => {
    const index = config.design.homeOrder.indexOf(id);
    return index === -1 ? 99 : index;
  };
  const toggleWidget = (id: string) => {
    const nextWidgets = settings.dashboardWidgets.includes(id) ? settings.dashboardWidgets.filter((item) => item !== id) : [...settings.dashboardWidgets, id];
    updateSettings({ dashboardWidgets: nextWidgets });
  };

  const eventDays = nextEvent ? daysUntil(nextEvent.startDate, today) : 0;

  if (!hydrated) return <SkeletonDashboard />;

  const greetingText = greeting(now.getHours());
  const countdown = next ? Math.floor(next.remainingMs / 1000) : 0;
  const todayCounts = adhkar.counts[today] || {};

  return (
    <div className="stack" style={{ gap: 22 }}>
      <section className="hero page-enter">
        <HeroPattern />
        <div className="hero-content">
          <div className="greet">{greetingText}{settings.name ? `, ${settings.name}` : ""}</div>
          <h1>{nextEvent && eventDays === 0 ? `Today is ${nextEvent.title}` : config.home.heroTitle || "Your daily deen, in one calm place."}</h1>
          <p>{config.home.heroLine || "Read, listen and remember, one calm step at a time."} {hijri.formatted}.</p>
          <div className="hero-cta">
            <Link href={quran.lastRead ? `/quran/?surah=${quran.lastRead.surah}&ayah=${quran.lastRead.ayah}` : "/quran/"} className="btn btn-gold">
              <Icon name="book" size={16} /> {quran.lastRead ? "Continue reading" : config.home.primaryCta || "Open the Quran"}
            </Link>
            <Link href="/adhkar/" className="btn btn-secondary"><Icon name="beads" size={16} /> {config.home.secondaryCta || "Today's adhkar"}</Link>
            <Link href="/download/" className="btn btn-secondary hide-mobile"><Icon name="download" size={16} /> Android app</Link>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-count">
            {location && next ? (
              <>
                <div className="label">{next.isTomorrow ? "Next prayer, tomorrow" : "Next prayer"}</div>
                <div className="name">{next.name}</div>
                <div className="time">{formatPrayerDateTime(next.time, timeZone)} in {location.label}</div>
                <div className="count-grid" aria-live="off">
                  <CountdownCell value={String(Math.floor(countdown / 3600)).padStart(2, "0")} label="Hours" />
                  <CountdownCell value={String(Math.floor((countdown % 3600) / 60)).padStart(2, "0")} label="Minutes" />
                  <CountdownCell value={String(countdown % 60).padStart(2, "0")} label="Seconds" />
                  <CountdownCell value={String(prayersDone)} label="Prayed" />
                </div>
              </>
            ) : (
              <>
                <div className="label">Prayer times</div>
                <div className="name">Set your city</div>
                <p style={{ color: "#b9cdc6", fontSize: "0.86rem", margin: "6px 0 14px" }}>Add your location to see exact prayer times, the qibla direction and gentle reminders.</p>
                <Link href="/salah/" className="btn btn-gold btn-sm"><Icon name="pin" size={15} /> Choose location</Link>
              </>
            )}
          </div>
        </div>
        <GeometricBand className="hero-pattern" />
      </section>

      {!location ? (
        <div className="notice gold"><Icon name="pin" /><span><strong>Prayer times are waiting for your location.</strong> Open Salah and Qibla to use your current city or pick one from the list. You can change it any time.</span></div>
      ) : null}

      {prayerReviewCount > 0 ? (
        <div className="notice gold">
          <Icon name="alert" />
          <span><strong>You still have {prayerReviewCount} unlogged {prayerReviewCount === 1 ? "prayer" : "prayers"} from earlier days.</strong> Select them in the prayer record and log them as you actually prayed, or keep them as missed.</span>
          <Link href="/salah/?tab=record" className="btn btn-secondary btn-sm"><Icon name="list" size={15} /> Review prayers</Link>
        </div>
      ) : null}

      <div className="row-between">
        <div className="row-wrap">
          <Badge tone="gold" icon="calendar">{formatLongDate(now)}</Badge>
          <Badge icon="moon">{hijri.formatted}</Badge>
        </div>
        <Tooltip label="Choose which cards appear here">
          <Button size="sm" icon="grid" onClick={() => setCustomizeOpen(true)}>Customize dashboard</Button>
        </Tooltip>
      </div>

      <nav className="quick-links" aria-label="Quick links">
        <Link href="/salah/" className="quick-link"><Icon name="compass" size={15} /> Qibla</Link>
        <Link href="/hadith/" className="quick-link"><Icon name="scroll" size={15} /> Hadith</Link>
        <Link href="/learn/" className="quick-link"><Icon name="lamp" size={15} /> Learn</Link>
        <Link href="/calendar/" className="quick-link"><Icon name="calendar" size={15} /> Calendar</Link>
        {settings.sex === "female" ? <Link href="/period/" className="quick-link"><Icon name="heart" size={15} /> Period tracker</Link> : null}
        <Link href="/quizzes/" className="quick-link"><Icon name="quiz" size={15} /> Quizzes</Link>
        <Link href="/about/" className="quick-link"><Icon name="info" size={15} /> About</Link>
      </nav>

      <Card className="quick-dhikr-card">
        <SectionHead
          title="Quick dhikr counter"
          description="Tap the big button to count. Full adhkar live in their own Adhkar section."
          action={<Link href="/adhkar/" className="link small">Full adhkar <Icon name="arrowRight" size={13} /></Link>}
        />
        <div className="quick-counter">
          <div className="quick-counter-pills" role="tablist" aria-label="Choose a dhikr">
            {QUICK_ADHKAR.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={quickIndex === index}
                className={cn("quick-counter-pill", quickIndex === index && "active")}
                onClick={() => setQuickIndex(index)}
              >
                {item.tr}
              </button>
            ))}
          </div>
          {(() => {
            const item = QUICK_ADHKAR[quickIndex];
            const count = todayCounts[item.id] || 0;
            const done = count >= item.target;
            return (
              <>
                <button
                  type="button"
                  className={cn("quick-counter-btn", done && "done")}
                  onClick={() => {
                    const nextCount = count + 1;
                    incrementAdhkar(item.id);
                    if (nextCount === item.target) celebrate("dhikr", { item: item.tr });
                  }}
                  aria-label={`Count ${item.tr}, ${count} of ${item.target}`}
                >
                  <span className="quick-counter-ar" lang="ar" dir="rtl">{item.ar}</span>
                  <strong>{item.tr}</strong>
                  <small>{item.meaning}</small>
                  <span className="quick-counter-num">{count} <em>/ {item.target}</em></span>
                  <span className="quick-counter-progress"><span style={{ width: `${Math.min(100, (count / item.target) * 100)}%` }} /></span>
                  <small>Tap to count</small>
                </button>
                <div className="quick-counter-foot">
                  <span className="tiny muted">{done ? "Target reached. Keep going if you wish." : `${item.target - count} left to reach ${item.target}.`}</span>
                  <Button variant="ghost" size="sm" icon="refresh" onClick={() => resetAdhkarCount(item.id)} disabled={count === 0}>Reset</Button>
                </div>
              </>
            );
          })()}
        </div>
      </Card>

      <div className="widget-grid">
        {showWidget("prayer") ? (
          <Card className="col-4" style={{ order: widgetOrder("prayer") }}>
            <SectionHead title="Today's prayers" action={<Link href="/salah/" className="link small">Open <Icon name="arrowRight" size={13} /></Link>} />
            {location && todayTimes ? (
              <div>
                {PRAYERS.map((item) => {
                  const status = dayPrayers[item.key];
                  const isNext = next?.key === item.key && !next.isTomorrow;
                  const time = todayTimes[item.key];
                  const passed = time.getTime() < now.getTime();
                  return (
                    <div className="prayer-row" key={item.key}>
                      <span className={cn("prayer-dot", isNext && "next", passed && !isNext && "past")} />
                      <div className="prayer-name">{item.name}<small>{status ? PRAYER_STATUS_LABELS[status] : item.hint}</small></div>
                      <span className="prayer-time">{formatPrayerDateTime(time, timeZone)}</span>
                      <Tooltip label={status ? `${PRAYER_STATUS_LABELS[status]}. Tap to change.` : "Tap to log this prayer"}>
                        <button type="button" className={cn("status-chip", status && "logged", passed && !status && "soft")} onClick={() => setPrayerModal({ key: item.key, name: item.name })} aria-label={`Log ${item.name}`}>
                          {status ? <Icon name="checkCircle" size={14} /> : <Icon name="plus" size={14} />}
                          {status ? PRAYER_STATUS_LABELS[status] : "Log"}
                        </button>
                      </Tooltip>
                    </div>
                  );
                })}
                <div className="reminder-mini">
                  <span className="row" style={{ gap: 8 }}>
                    <span className="reminder-mini-icon"><Icon name="bell" size={14} /></span>
                    <span className="meta">
                      <strong>Prayer reminders</strong>
                      <small>{settings.prayerReminders ? (settings.preMinutes === 0 ? "On, at prayer time." : `On, ${settings.preMinutes} minutes before.`) : "Get a quiet nudge before each prayer."}</small>
                    </span>
                  </span>
                  <span className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                    {settings.prayerReminders ? (
                      <select className="select reminder-mini-select" value={settings.preMinutes} onChange={(event) => updateSettings({ preMinutes: Number(event.target.value) })} aria-label="Minutes before prayer">
                        {[0, 5, 10, 15, 20, 30].map((minutes) => <option key={minutes} value={minutes}>{minutes === 0 ? "At time" : `${minutes} min`}</option>)}
                      </select>
                    ) : null}
                    <Toggle checked={settings.prayerReminders} onChange={(checked) => void togglePrayerReminders(checked)} label="Prayer reminders" />
                  </span>
                </div>
                {reminderNote ? <p className="tiny muted" style={{ marginTop: 6 }}>{reminderNote}</p> : null}
                <p className="tiny muted" style={{ marginTop: 8 }}>
                  {officialPrayer.status?.state === "official" && officialPrayer.source
                    ? `Official timetable: ${describeOfficialSource(officialPrayer.source)}.`
                    : officialPrayer.status?.state === "loading" && !officialPrayer.source
                      ? `Fetching the closest official timetable for ${location.label}...`
                      : officialPrayer.source
                        ? `Source: ${describeOfficialSource(officialPrayer.source)}.`
                        : `Calculated times for ${location.label}.`}
                </p>
              </div>
            ) : (
              <div className="empty" style={{ padding: "28px 16px" }}>
                <Icon name="pin" size={28} />
                <h3>Add a location</h3>
                <p>Prayer times and the qibla need your city.</p>
                <Link href="/salah/" className="btn btn-primary btn-sm">Set location</Link>
              </div>
            )}
          </Card>
        ) : null}

        {showWidget("routine") ? (
          <Card className={showWidget("prayer") ? "col-8" : "col-12"} style={{ order: widgetOrder("routine") }}>
            <SectionHead title="Daily rhythm" description="Small acts, kept with consistency." action={<Link href="/settings/" className="link small">Goals <Icon name="arrowRight" size={13} /></Link>} />
            <div className="grid grid-2 keep-2" style={{ gap: 14 }}>
              <Link href="/salah/" className="card-soft card-link">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <span className="row small" style={{ fontWeight: 700 }}><Icon name="prayer" size={16} style={{ color: "var(--brand-2)" }} /> Prayers</span>
                  <strong className="small">{prayersDone}/5</strong>
                </div>
                <div className="progress" aria-hidden="true"><span style={{ width: `${pct(prayersDone, 5)}%` }} /></div>
                <p className="tiny muted" style={{ marginTop: 7 }}>{prayersDone === 5 ? "All five prayers logged today." : "Tap a prayer in the card to log it."}</p>
              </Link>
              <Link href="/quran/" className="card-soft card-link">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <span className="row small" style={{ fontWeight: 700 }}><Icon name="book" size={16} style={{ color: "var(--brand-2)" }} /> Quran</span>
                  <strong className="small">{quranToday}/{quran.dailyGoal} ayahs</strong>
                </div>
                <div className="progress"><span style={{ width: `${pct(quranToday, quran.dailyGoal)}%` }} /></div>
                <p className="tiny muted" style={{ marginTop: 7 }}>{quranToday >= quran.dailyGoal ? "Daily reading goal complete." : "Mark ayahs as read in the Quran reader."}</p>
              </Link>
              <Link href="/adhkar/" className="card-soft card-link">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <span className="row small" style={{ fontWeight: 700 }}><Icon name="beads" size={16} style={{ color: "var(--brand-2)" }} /> Adhkar</span>
                  <strong className="small">{adhkarDone.length}/2 sessions</strong>
                </div>
                <div className="progress gold"><span style={{ width: `${pct(adhkarDone.length, 2)}%` }} /></div>
                <p className="tiny muted" style={{ marginTop: 7 }}>{adhkarDone.length === 2 ? "Morning and evening adhkar complete." : adhkarDone.length === 1 ? "One session complete. Keep going." : "Morning and evening sessions are ready."}</p>
              </Link>
              <Link href="/memorize/" className="card-soft card-link">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <span className="row small" style={{ fontWeight: 700 }}><Icon name="memorize" size={16} style={{ color: "var(--brand-2)" }} /> Memorization</span>
                  <strong className="small">{dueReviews} due</strong>
                </div>
                <div className="progress gold"><span style={{ width: `${dueReviews ? 35 : 100}%` }} /></div>
                <p className="tiny muted" style={{ marginTop: 7 }}>{memorize.plans.length ? (dueReviews ? "Review due ayahs to keep them strong." : "No reviews due today.") : "Create your first hifz plan."}</p>
              </Link>
            </div>
          </Card>
        ) : null}

        {showWidget("activity") ? (
          <Card className="col-7" style={{ order: widgetOrder("activity") }}>
            <SectionHead title="Your last twelve weeks" description="Prayers, Quran, adhkar, learning and memorization in one view." />
            <div className="heatmap" role="img" aria-label="Activity heatmap for the last twelve weeks">
              {heatmap.map((cell) => <span key={cell.key} className={cn("heat-cell", cell.level > 0 && `l${cell.level}`)} title={`${cell.key}: ${cell.count} acts`} />)}
            </div>
            <div className="row-between" style={{ marginTop: 10 }}>
              <span className="tiny muted">Each square is one day. Darker means more acts logged.</span>
              <span className="row tiny muted"><span className="heat-cell" /> Less <span className="heat-cell l2" /> <span className="heat-cell l4" /> More</span>
            </div>
          </Card>
        ) : null}

        {showWidget("calendar") && nextEvent ? (
          <Card className="col-5" style={{ order: widgetOrder("calendar") }}>
            <SectionHead title="Coming up" action={<Link href="/calendar/" className="link small">Calendar <Icon name="arrowRight" size={13} /></Link>} />
            <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
              <div className="event-date"><strong>{new Date(`${nextEvent.startDate}T12:00:00`).getDate()}</strong><span>{new Date(`${nextEvent.startDate}T12:00:00`).toLocaleDateString("en-GB", { month: "short" })}</span></div>
              <div className="grow">
                <h3>{nextEvent.title} {nextEvent.arabic ? <span className="arabic-ui" style={{ fontWeight: 500, color: "var(--muted)", fontSize: "0.95rem" }}>{nextEvent.arabic}</span> : null}</h3>
                <p className="small muted" style={{ margin: "4px 0 8px" }}>{nextEvent.hijriLabel} · {formatDate(parseDateKey(nextEvent.startDate), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                <div className="row-wrap"><Badge tone="gold">{eventDays === 0 ? "Today" : eventDays === 1 ? "Tomorrow" : `In ${eventDays} days`}</Badge>{nextEvent.isFasting ? <Badge icon="moon">Fasting day</Badge> : null}</div>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>{nextEvent.description}</p>
          </Card>
        ) : null}

        {showWidget("continue") && config.features.quran !== false ? (
          <Card className="col-6" style={{ order: widgetOrder("continue") }}>
            <SectionHead title={quran.lastRead ? "Continue reading" : "Start your Quran journey"} action={<Link href="/quran/" className="link small">Quran <Icon name="arrowRight" size={13} /></Link>} />
            {quran.lastRead ? (
              <>
                <p className="small muted">You stopped at Surah {quran.lastRead.surah}, ayah {quran.lastRead.ayah}, on {formatDate(new Date(quran.lastRead.at), { weekday: "short", day: "numeric", month: "long", year: "numeric" })} at {formatTime(quran.lastRead.at)}.</p>
                <div className="row-wrap" style={{ marginTop: 12 }}>
                  <Link href={`/quran/?surah=${quran.lastRead.surah}&ayah=${quran.lastRead.ayah}`} className="btn btn-primary btn-sm"><Icon name="book" size={15} /> Resume reading</Link>
                  <Link href="/quran/?surah=1" className="btn btn-secondary btn-sm">Open Al-Fatihah</Link>
                </div>
                <div style={{ marginTop: 16 }}>
                  <div className="row-between small" style={{ marginBottom: 6 }}><span>Quran read so far</span><strong>{pct(quran.readAyahs.length, 6236)}%</strong></div>
                  <ProgressBar value={pct(quran.readAyahs.length, 6236)} label="Quran read progress" />
                  <p className="tiny muted" style={{ marginTop: 6 }}>{quran.readAyahs.length.toLocaleString("en")} of 6,236 ayahs marked as read.</p>
                </div>
              </>
            ) : (
              <>
                <p className="small muted">Begin with Al-Fatihah. Read the Arabic, follow the English transliteration and understand the meaning in plain English. Every ayah has audio and tafsir.</p>
                <div className="row-wrap" style={{ marginTop: 12 }}>
                  <Link href="/quran/?surah=1" className="btn btn-primary btn-sm"><Icon name="book" size={15} /> Read Al-Fatihah</Link>
                  <Link href="/quran/?surah=112" className="btn btn-secondary btn-sm">Read Al-Ikhlas</Link>
                </div>
              </>
            )}
          </Card>
        ) : null}

        {showWidget("learning") && config.features.learn !== false ? (
          <Card className="col-6" style={{ order: widgetOrder("learning") }}>
            <SectionHead title="A lesson for today" action={<Link href="/learn/" className="link small">All lessons <Icon name="arrowRight" size={13} /></Link>} />
            <div className="row" style={{ alignItems: "flex-start", gap: 13 }}>
              <span className="routine-icon"><Icon name="lamp" /></span>
              <div className="grow">
                <h3>{featuredLesson.title}</h3>
                <p className="small muted" style={{ margin: "5px 0 10px" }}>{featuredLesson.summary}</p>
                <div className="row-wrap" style={{ marginBottom: 12 }}><Badge>{featuredLesson.level}</Badge><Badge icon="clock">{featuredLesson.minutes} min</Badge>{learning.completed.includes(featuredLesson.id) ? <Badge tone="green" icon="check">Completed</Badge> : null}</div>
                <Link href={`/learn/?lesson=${featuredLesson.id}`} className="btn btn-secondary btn-sm">Open lesson <Icon name="arrowRight" size={15} /></Link>
              </div>
            </div>
            <p className="tiny muted" style={{ marginTop: 12 }}><Ornament size={16} style={{ verticalAlign: "middle", marginRight: 5, color: "var(--gold)" }} /> Study note pending qualified review. Source verses are shown inside the lesson.</p>
          </Card>
        ) : null}

        {showWidget("library") ? (
          <Card className="col-12" style={{ order: widgetOrder("library") }}>
            <SectionHead title="From your library" description={`${library.saved.length} saved ${library.saved.length === 1 ? "item" : "items"}, ${library.folders.length} ${library.folders.length === 1 ? "folder" : "folders"}.`} action={<Link href="/library/" className="link small">Open library <Icon name="arrowRight" size={13} /></Link>} />
            {library.saved.length === 0 ? (
              <div className="empty" style={{ padding: "24px 16px" }}>
                <Icon name="bookmark" size={28} />
                <h3>Your saved items will appear here</h3>
                <p>Use the bookmark icon on any ayah, hadith, dua or lesson. Group them into folders and keep them private on this device.</p>
              </div>
            ) : (
              <div className="grid grid-2 keep-2" style={{ gap: 10 }}>
                {library.saved.slice(0, 4).map((item) => (
                  <Link key={item.id} href={item.href || "/library/"} className="card-soft card-link" style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
                    <span className="routine-icon"><Icon name={item.type === "ayah" ? "book" : item.type === "hadith" ? "scroll" : item.type === "lesson" ? "lamp" : "bookmark"} /></span>
                    <span className="grow">
                      <strong style={{ display: "block", fontSize: "0.86rem", lineHeight: 1.35 }}>{item.title}</strong>
                      <span className="tiny muted" style={{ display: "block", marginTop: 3 }}>{item.subtitle ? `${item.subtitle} · ` : ""}Saved {formatDate(new Date(item.addedAt), { day: "numeric", month: "short", year: "numeric" })}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        ) : null}
      </div>

      <div className="row-wrap tiny muted" style={{ justifyContent: "center" }}>
        <span className="row"><BrandLogo size={18} /> {config.design.brandName || "Deen"} keeps your progress on this device.</span>
        <Link href="/about/" className="link">Built by Faraz and Gianna</Link>
      </div>

      <PrayerStatusModal
        open={Boolean(prayerModal)}
        prayerName={prayerModal?.name || ""}
        dateLabel={formatLongDate(now)}
        current={prayerModal ? dayPrayers[prayerModal.key] || null : null}
        onSelect={(status) => {
          if (!prayerModal) return;
          logPrayer(prayerDateKey, prayerModal.key, status);
          if (status) celebrate(prayerRewardKind(status), { prayerName: prayerModal.name });
        }}
        onClose={() => setPrayerModal(null)}
      />

      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize your dashboard" footer={<Button variant="primary" onClick={() => setCustomizeOpen(false)}>Done</Button>}>
        <p className="small muted" style={{ marginBottom: 12 }}>Choose the cards you want to see. The next prayer countdown always stays at the top.</p>
        <div className="stack-sm">
          {DASHBOARD_WIDGETS.map((widget) => (
            <div className="setting-row" key={widget.id}>
              <div className="meta"><strong>{widget.name}</strong><small>{widget.description}</small></div>
              <Toggle checked={settings.dashboardWidgets.includes(widget.id)} onChange={() => toggleWidget(widget.id)} label={widget.name} />
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
