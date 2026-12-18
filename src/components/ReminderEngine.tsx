"use client";

import { useEffect, useRef } from "react";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { dateKeyInTimeZone, getNextPrayer, locationTimeZone, shiftDateKey } from "@/lib/prayer";
import { getReviewCount, getUnloggedCount } from "@/lib/prayerLog";
import { getIslamicEvents } from "@/lib/calendar";
import { formatTime, localDateKey } from "@/lib/utils";
import { isQuietTime, notificationPrefix, notificationsNative, scheduleAllReminders, showWebNotification } from "@/lib/notifications";
import { useOfficialPrayerSync } from "@/lib/prayerSource";

const WEB_KEY = "deen-web-reminders-v1";

interface WebLog {
  date: string;
  morning?: boolean;
  evening?: boolean;
  fasting?: string[];
  prayers?: string[];
  prayerLog?: boolean;
}

function readLog(today: string): WebLog {
  try {
    const raw = JSON.parse(localStorage.getItem(WEB_KEY) || "null") as WebLog | null;
    if (raw && raw.date === today) return raw;
  } catch {
    /* ignore */
  }
  return { date: today };
}

function writeLog(log: WebLog): void {
  try {
    localStorage.setItem(WEB_KEY, JSON.stringify(log));
  } catch {
    /* ignore */
  }
}

/** Schedules native reminders and runs web reminders while the browser tab stays open. */
export function ReminderEngine() {
  const hydrated = useHydrated();
  const today = useTodayKey();
  const settings = useAppStore((state) => state.settings);
  const calendar = useAppStore((state) => state.calendar);
  const prayers = useAppStore((state) => state.prayers);
  const prayerTracking = useAppStore((state) => state.prayerTracking);
  const nativeTimer = useRef<number | null>(null);
  const officialPrayer = useOfficialPrayerSync(settings.location);

  useEffect(() => {
    if (!hydrated) return;
    const now = new Date();
    const tz = settings.location ? locationTimeZone(settings.location) : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    useAppStore.getState().reconcilePrayers(dateKeyInTimeZone(now, tz));
  }, [hydrated, settings.location, today]);

  const logDateKey = settings.location ? dateKeyInTimeZone(new Date(), locationTimeZone(settings.location)) : localDateKey();
  const nativeDeps = JSON.stringify({
    loc: settings.location,
    method: settings.method,
    madhab: settings.madhab,
    prayerReminders: settings.prayerReminders,
    prayerLogReminders: settings.prayerLogReminders,
    prayerLogTime: settings.prayerLogTime,
    unlogged: getUnloggedCount(prayers, logDateKey),
    review: getReviewCount(prayers, prayerTracking),
    preMinutes: settings.preMinutes,
    adhkarReminders: settings.adhkarReminders,
    morningTime: settings.morningTime,
    eveningTime: settings.eveningTime,
    calendarReminders: settings.calendarReminders,
    notifyName: settings.notifyName,
    name: settings.name,
    quietHours: settings.quietHours,
    quietStart: settings.quietStart,
    quietEnd: settings.quietEnd,
    reminders: calendar.reminders,
    offset: settings.hijriOffset,
    official: officialPrayer.version,
  });

  useEffect(() => {
    if (!hydrated || !notificationsNative()) return;
    if (nativeTimer.current) window.clearTimeout(nativeTimer.current);
    nativeTimer.current = window.setTimeout(() => {
      void scheduleAllReminders(useAppStore.getState());
    }, 250);
    return () => {
      if (nativeTimer.current) window.clearTimeout(nativeTimer.current);
    };
  }, [hydrated, nativeDeps]);

  useEffect(() => {
    if (!hydrated || notificationsNative()) return;
    if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") return;
    let timer: number | null = null;

    const scheduleNextPrayer = () => {
      if (timer) window.clearTimeout(timer);
      if (!settings.prayerReminders || !settings.location) return;
      const now = new Date();
      const next = getNextPrayer(settings.location, now, settings.method, settings.madhab);
      const fireAt = next.time.getTime() - settings.preMinutes * 60000;
      const delay = fireAt - now.getTime();
      if (delay <= 0 || delay > 2147483000) return;
      const key = `${next.dateKey}-${next.key}`;
      timer = window.setTimeout(() => {
        const log = readLog(localDateKey());
        log.prayers = Array.from(new Set([...(log.prayers || []), key]));
        writeLog(log);
        const tz = locationTimeZone(settings.location);
        const body =
          settings.preMinutes > 0
            ? `${next.name} enters at ${new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(next.time)}. That is in ${settings.preMinutes} minutes.`
            : `${next.name} enters now.`;
        showWebNotification(`${notificationPrefix(settings)}${next.name} is coming`, body, "/salah/");
        scheduleNextPrayer();
      }, delay);
    };

    const checkDailyAndFasting = () => {
      const now = new Date();
      const today = localDateKey(now);
      const log = readLog(today);
      let changed = false;
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const tzNow = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const prefix = notificationPrefix(settings);
      if (settings.adhkarReminders && !isQuietTime(settings, now, tzNow)) {
        if (!log.morning && hhmm === settings.morningTime) {
          log.morning = true;
          changed = true;
          showWebNotification(`${prefix}Morning adhkar`, "Start your day with the morning adhkar. Open Deen to listen and read.", "/adhkar/?category=morning");
        }
        if (!log.evening && hhmm === settings.eveningTime) {
          log.evening = true;
          changed = true;
          showWebNotification(`${prefix}Evening adhkar`, "Close your day with the evening adhkar. Open Deen to listen and read.", "/adhkar/?category=evening");
        }
      }
      const logDayKey = settings.location ? dateKeyInTimeZone(now, locationTimeZone(settings.location)) : today;
      const unlogged = getUnloggedCount(prayers, logDayKey);
      const review = getReviewCount(prayers, prayerTracking);
      if (settings.prayerLogReminders && hhmm === settings.prayerLogTime && !log.prayerLog && (unlogged > 0 || review > 0)) {
        log.prayerLog = true;
        changed = true;
        const body =
          unlogged > 0
            ? `You have ${unlogged} ${unlogged === 1 ? "prayer" : "prayers"} not logged today${review > 0 ? ` and ${review} from earlier days to review` : ""}. Open Salah to log them.`
            : `You have ${review} ${review === 1 ? "prayer" : "prayers"} from earlier days to review. Open Salah to log them.`;
        showWebNotification(`${prefix}You still have unlogged prayers`, body, "/salah/?tab=record");
      }
      if (settings.calendarReminders && !isQuietTime(settings, now, tzNow)) {
        const events = getIslamicEvents(settings.hijriOffset, today).filter((event) => calendar.reminders.includes(event.id));
        for (const event of events) {
          const notifyAt = new Date(`${shiftDateKey(event.startDate, -1)}T20:00:00`);
          if (today === shiftDateKey(event.startDate, -1) && Math.abs(now.getTime() - notifyAt.getTime()) < 65000) {
            const fired = log.fasting || [];
            if (!fired.includes(event.id)) {
              log.fasting = [...fired, event.id];
              changed = true;
              showWebNotification(`${prefix}${event.isFasting ? `Fast tomorrow: ${event.title}` : `Tomorrow: ${event.title}`}`, `${event.title} is on ${formatTime(new Date(`${event.startDate}T12:00:00`))}.`, "/calendar/");
            }
          }
        }
      }
      if (changed) writeLog(log);
    };

    scheduleNextPrayer();
    checkDailyAndFasting();
    const interval = window.setInterval(() => {
      scheduleNextPrayer();
      checkDailyAndFasting();
    }, 20000);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [hydrated, settings.prayerReminders, settings.prayerLogReminders, settings.prayerLogTime, settings.location, settings.method, settings.madhab, settings.preMinutes, settings.adhkarReminders, settings.morningTime, settings.eveningTime, settings.calendarReminders, settings.notifyName, settings.name, settings.quietHours, settings.quietStart, settings.quietEnd, settings.hijriOffset, calendar.reminders, prayers, prayerTracking, today, officialPrayer.version]);

  return null;
}
