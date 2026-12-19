"use client";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { AppState, Settings } from "./types";
import { PRAYER_ORDER, dateKeyInTimeZone, formatPrayerDateTime, getPrayerDay, locationTimeZone, shiftDateKey, zonedWallTimeToInstant } from "./prayer";
import { getIslamicEvents } from "./calendar";
import { formatDate, localDateKey, parseDateKey } from "./utils";
import { getReviewCount, getUnloggedCount } from "./prayerLog";

const GROUP_PRAYER = "prayer";
const GROUP_ADHKAR = "adhkar";
const GROUP_FAST = "fasting";
const CHANNEL_PRAYER = "prayers_v3";
const CHANNEL_ADHKAR = "adhkar_v3";
const CHANNEL_FASTING = "fasting_v3";
export const CHANNEL_UPDATES = "updates_v1";
const CHIME_SOUND = "deen_chime.wav";
const PRAYER_REMINDER_DAYS = 14;
const ADHKAR_REMINDER_DAYS = 14;

export function notificationPrefix(settings: Pick<Settings, "name" | "notifyName">): string {
  const name = settings.name.trim();
  return settings.notifyName && name ? `${name}, ` : "";
}

function minutesInZone(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === "hour")?.value || 0);
    const minute = Number(parts.find((part) => part.type === "minute")?.value || 0);
    return hour * 60 + minute;
  } catch {
    return date.getHours() * 60 + date.getMinutes();
  }
}

function parseClock(value: string, fallback: number): number {
  const [hour, minute] = value.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return fallback;
  return Math.max(0, Math.min(1439, hour * 60 + minute));
}

export function isQuietTime(settings: Pick<Settings, "quietHours" | "quietStart" | "quietEnd">, date: Date, timeZone: string): boolean {
  if (!settings.quietHours) return false;
  const start = parseClock(settings.quietStart || "22:00", 22 * 60);
  const end = parseClock(settings.quietEnd || "06:00", 6 * 60);
  if (start === end) return false;
  const current = minutesInZone(date, timeZone);
  if (start < end) return current >= start && current < end;
  return current >= start || current < end;
}

export function notificationsNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function exactAlarmPermission(): Promise<"granted" | "denied" | "prompt" | "unsupported"> {
  if (!notificationsNative()) return "unsupported";
  try {
    const status = await LocalNotifications.checkExactNotificationSetting();
    return status.exact_alarm === "granted" ? "granted" : status.exact_alarm === "denied" ? "denied" : "prompt";
  } catch {
    return "unsupported";
  }
}

export async function openExactAlarmSettings(): Promise<"granted" | "denied" | "prompt" | "unsupported"> {
  if (!notificationsNative()) return "unsupported";
  try {
    const status = await LocalNotifications.changeExactNotificationSetting();
    return status.exact_alarm === "granted" ? "granted" : status.exact_alarm === "denied" ? "denied" : "prompt";
  } catch {
    return "unsupported";
  }
}

export async function notificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (notificationsNative()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      return status.display === "granted" ? "granted" : status.display === "denied" ? "denied" : "default";
    } catch {
      return "unsupported";
    }
  }
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (notificationsNative()) {
    try {
      const status = await LocalNotifications.requestPermissions();
      return status.display === "granted";
    } catch {
      return false;
    }
  }
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  try {
    return (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

export async function ensureChannels(): Promise<void> {
  if (!notificationsNative()) return;
  const channels = [
    { id: CHANNEL_PRAYER, name: "Prayer reminders", description: "Reminders before each prayer time. Plays Deen's chime.", importance: 5 as const, visibility: 1 as const, vibration: true, lights: true, lightColor: "#C4923F", sound: CHIME_SOUND },
    { id: CHANNEL_ADHKAR, name: "Morning and evening adhkar", description: "Daily reminders for your adhkar session. Plays Deen's chime.", importance: 4 as const, visibility: 1 as const, vibration: true, lights: true, lightColor: "#1C6B58", sound: CHIME_SOUND },
    { id: CHANNEL_FASTING, name: "Fasting reminders", description: "Reminders for voluntary fasts and Ramadan. Plays Deen's chime.", importance: 4 as const, visibility: 1 as const, vibration: true, lights: true, lightColor: "#1C6B58", sound: CHIME_SOUND },
    { id: CHANNEL_UPDATES, name: "App updates", description: "A notice when a new Deen version is ready. Plays Deen's chime.", importance: 3 as const, visibility: 1 as const, vibration: true, lights: false, sound: CHIME_SOUND },
  ];
  for (const channel of channels) {
    try {
      await LocalNotifications.createChannel(channel);
    } catch {
      /* channel may already exist */
    }
  }
}

export async function cancelAppNotifications(group?: string): Promise<void> {
  if (!notificationsNative()) return;
  try {
    const pending = await LocalNotifications.getPending();
    const ids = pending.notifications
      .filter((item) => !group || (item.extra as { group?: string } | undefined)?.group === group)
      .map((item) => item.id);
    if (ids.length) await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
  } catch {
    /* nothing to cancel */
  }
}

export interface ScheduleReport {
  ok: boolean;
  scheduled: number;
  message: string;
}

// Native scheduling cancels and re-adds alarms. Running one schedule at a time prevents
// two quick settings or prayer-log changes from cancelling each other's pending reminders.
let scheduleQueue: Promise<ScheduleReport> = Promise.resolve({ ok: true, scheduled: 0, message: "" });

export function scheduleAllReminders(state: AppState): Promise<ScheduleReport> {
  const run = scheduleQueue.catch(() => undefined).then(() => scheduleAllRemindersNow(state));
  scheduleQueue = run;
  return run;
}

async function scheduleAllRemindersNow(state: AppState): Promise<ScheduleReport> {
  if (!notificationsNative()) {
    return {
      ok: false,
      scheduled: 0,
      message: "On the website, reminders work while this tab stays open. Install the Android app for reminders when the app is closed.",
    };
  }
  const { settings } = state;
  const prefix = notificationPrefix(settings);
  const wantsAny = settings.prayerReminders || settings.prayerLogReminders || settings.adhkarReminders || (settings.calendarReminders && state.calendar.reminders.length > 0);
  if (!wantsAny) {
    await cancelAppNotifications();
    return { ok: true, scheduled: 0, message: "Reminders are off." };
  }
  const allowed = await requestNotificationPermission();
  if (!allowed) {
    return { ok: false, scheduled: 0, message: "Notification permission is not granted. Allow notifications in system settings to receive reminders." };
  }
  await ensureChannels();
  await cancelAppNotifications();
  const now = new Date();
  const notifications: Parameters<typeof LocalNotifications.schedule>[0]["notifications"] = [];
  const tz = settings.location ? locationTimeZone(settings.location) : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const todayKey = dateKeyInTimeZone(now, tz);

  if (settings.prayerReminders && settings.location) {
    for (let day = 0; day < PRAYER_REMINDER_DAYS; day += 1) {
      const dateKey = shiftDateKey(todayKey, day);
      const times = getPrayerDay(settings.location, dateKey, settings.method, settings.madhab);
      PRAYER_ORDER.forEach((key, index) => {
        const at = new Date(times[key].getTime() - settings.preMinutes * 60000);
        if (at.getTime() <= now.getTime() + 15000) return;
        const name = key.charAt(0).toUpperCase() + key.slice(1);
        notifications.push({
          id: 710000000 + day * 10 + index,
          title: `${prefix}${name} is coming`,
          body:
            settings.preMinutes > 0
              ? `${name} enters at ${formatPrayerDateTime(times[key], tz)}. That is in ${settings.preMinutes} minutes.`
              : `${name} enters now at ${formatPrayerDateTime(times[key], tz)}.`,
          schedule: { at, allowWhileIdle: true },
          channelId: CHANNEL_PRAYER,
          sound: CHIME_SOUND,
          foreground: true,
          isExactNotification: true,
          extra: { group: GROUP_PRAYER, href: "/salah/" },
        });
      });
    }
  }

  if (settings.prayerLogReminders) {
    const [hour, minute] = (settings.prayerLogTime || "23:00").split(":").map(Number);
    if (!Number.isNaN(hour) && !Number.isNaN(minute)) {
      const unloggedToday = getUnloggedCount(state.prayers, todayKey);
      const reviewCount = getReviewCount(state.prayers, state.prayerTracking);
      for (let day = 0; day < 4; day += 1) {
        const dateKey = shiftDateKey(todayKey, day);
        const at = zonedWallTimeToInstant(dateKey, hour, minute, tz);
        if (at.getTime() <= now.getTime() + 15000) continue;
        if (day === 0 && unloggedToday === 0 && reviewCount === 0) continue;
        const unlogged = day === 0 ? unloggedToday : 5;
        const body =
          unlogged > 0
            ? `You have ${unlogged} ${unlogged === 1 ? "prayer" : "prayers"} not logged today${day === 0 && reviewCount > 0 ? ` and ${reviewCount} from earlier days to review` : ""}. Open Salah to log them.`
            : `You have ${reviewCount} ${reviewCount === 1 ? "prayer" : "prayers"} from earlier days to review. Open Salah to log them.`;
        notifications.push({
          id: 740000000 + day,
          title: `${prefix}You still have unlogged prayers`,
          body,
          schedule: { at, allowWhileIdle: true },
          channelId: CHANNEL_PRAYER,
          sound: CHIME_SOUND,
          foreground: true,
          isExactNotification: true,
          extra: { group: GROUP_PRAYER, href: "/salah/?tab=record" },
        });
      }
    }
  }

  if (settings.adhkarReminders) {
    for (let day = 0; day < ADHKAR_REMINDER_DAYS; day += 1) {
      const dateKey = shiftDateKey(todayKey, day);
      const items = [
        { time: settings.morningTime, title: "Morning adhkar", body: "Start your day with the morning adhkar. Open Deen to listen and read.", id: 0 },
        { time: settings.eveningTime, title: "Evening adhkar", body: "Close your day with the evening adhkar. Open Deen to listen and read.", id: 1 },
      ];
      items.forEach((item) => {
        const [hour, minute] = item.time.split(":").map(Number);
        if (Number.isNaN(hour) || Number.isNaN(minute)) return;
        const at = zonedWallTimeToInstant(dateKey, hour, minute, tz);
        if (at.getTime() <= now.getTime() + 15000) return;
        if (isQuietTime(settings, at, tz)) return;
        notifications.push({
          id: 720000000 + day * 10 + item.id,
          title: `${prefix}${item.title}`,
          body: item.body,
          schedule: { at, allowWhileIdle: true },
          channelId: CHANNEL_ADHKAR,
          sound: CHIME_SOUND,
          foreground: true,
          isExactNotification: true,
          extra: { group: GROUP_ADHKAR, href: item.id === 0 ? "/adhkar/?category=morning" : "/adhkar/?category=evening" },
        });
      });
    }
  }

  if (settings.calendarReminders && state.calendar.reminders.length > 0) {
    const events = getIslamicEvents(settings.hijriOffset, localDateKey(now)).filter((event) => state.calendar.reminders.includes(event.id));
    let index = 0;
    for (const event of events) {
      const dayBefore = new Date(parseDateKey(event.startDate));
      dayBefore.setDate(dayBefore.getDate() - 1);
      const at = new Date(dayBefore.getFullYear(), dayBefore.getMonth(), dayBefore.getDate(), 20, 0, 0);
      if (at.getTime() <= now.getTime()) continue;
      if (isQuietTime(settings, at, tz)) continue;
      notifications.push({
        id: 730000000 + index,
        title: `${prefix}${event.isFasting ? `Fast tomorrow: ${event.title}` : `Tomorrow: ${event.title}`}`,
        body: event.isFasting
          ? `${event.title} is on ${formatDate(event.startDate)}. Remember the intention to fast.`
          : `${event.title} begins on ${formatDate(event.startDate)}.`,
        schedule: { at, allowWhileIdle: true },
        channelId: CHANNEL_FASTING,
        sound: CHIME_SOUND,
        foreground: true,
        isExactNotification: true,
        extra: { group: GROUP_FAST, href: "/calendar/" },
      });
      index += 1;
      if (index >= 40) break;
    }
  }

  notifications.sort((a, b) => (a.schedule?.at?.getTime() || 0) - (b.schedule?.at?.getTime() || 0));
  if (!notifications.length) return { ok: true, scheduled: 0, message: "No future reminders to schedule yet." };
  try {
    await LocalNotifications.schedule({ notifications });
    return { ok: true, scheduled: notifications.length, message: `${notifications.length} reminders scheduled on this device.` };
  } catch (error) {
    return {
      ok: false,
      scheduled: 0,
      message: `Could not schedule reminders on this device. Check notification and alarm permissions. ${error instanceof Error ? error.message : ""}`.trim(),
    };
  }
}

export async function sendTestNotification(settings?: Pick<Settings, "name" | "notifyName">): Promise<{ ok: boolean; message: string }> {
  const allowed = await requestNotificationPermission();
  if (!allowed) return { ok: false, message: "Notification permission was not granted." };
  const activeSettings = settings || (await import("./store")).useAppStore.getState().settings;
  const prefix = notificationPrefix(activeSettings);
  if (notificationsNative()) {
    await ensureChannels();
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 799999999,
            title: `${prefix}Deen reminders are working`,
            body: "This is a test notification. Your prayer and adhkar reminders will look like this.",
            schedule: { at: new Date(Date.now() + 4000), allowWhileIdle: true },
            channelId: CHANNEL_PRAYER,
            sound: CHIME_SOUND,
            foreground: true,
            isExactNotification: true,
            extra: { group: "test", href: "/settings/" },
          },
        ],
      });
      return { ok: true, message: "Test scheduled. It will appear in about 4 seconds." };
    } catch (error) {
      return { ok: false, message: `Test could not be scheduled. ${error instanceof Error ? error.message : ""}`.trim() };
    }
  }
  try {
    new Notification(`${prefix}Deen reminders are working`, {
      body: "This is a test notification. On the website, reminders show while this tab stays open.",
      icon: "/icons/icon-192.png",
    });
    return { ok: true, message: "Test notification sent." };
  } catch {
    return { ok: false, message: "This browser could not show the test notification." };
  }
}

export function showWebNotification(title: string, body: string, href = "/"): void {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const notification = new Notification(title, { body, icon: "/icons/icon-192.png", tag: href });
    notification.onclick = () => {
      window.focus();
      window.location.href = href;
      notification.close();
    };
  } catch {
    /* ignore */
  }
}
