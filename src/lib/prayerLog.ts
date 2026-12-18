import { PRAYERS, PRAYER_STATUS_LABELS } from "./constants";
import type { PrayerKey, PrayerStatus } from "./types";

export type PrayerDisplayStatus = PrayerStatus | "unlogged";

export interface PrayerHistoryEntry {
  id: string;
  date: string;
  key: PrayerKey;
  name: string;
  status: PrayerDisplayStatus;
  autoMissed: boolean;
}

export const PRAYER_KEYS: PrayerKey[] = PRAYERS.map((item) => item.key);
export const PRAYER_NAMES: Record<PrayerKey, string> = PRAYERS.reduce(
  (map, item) => ({ ...map, [item.key]: item.name }),
  {} as Record<PrayerKey, string>,
);

export function prayerEntryId(date: string, key: PrayerKey): string {
  return `${date}:${key}`;
}

export function statusLabel(status: PrayerDisplayStatus): string {
  if (status === "unlogged") return "Not logged";
  return PRAYER_STATUS_LABELS[status] || status;
}

export function collectPrayerHistory(
  prayers: Record<string, Partial<Record<PrayerKey, PrayerStatus>>>,
  tracking: { since: string; autoMissed: Record<string, PrayerKey[]> },
  todayKey: string,
): PrayerHistoryEntry[] {
  const dates = new Set<string>(Object.keys(prayers).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)));
  if (todayKey) dates.add(todayKey);
  const sortedDates = Array.from(dates).sort((a, b) => b.localeCompare(a));
  const entries: PrayerHistoryEntry[] = [];
  for (const date of sortedDates) {
    const day = prayers[date] || {};
    const auto = new Set(tracking.autoMissed[date] || []);
    for (const prayer of PRAYERS) {
      const raw = day[prayer.key];
      const status: PrayerDisplayStatus = raw || "unlogged";
      entries.push({
        id: prayerEntryId(date, prayer.key),
        date,
        key: prayer.key,
        name: prayer.name,
        status,
        autoMissed: status === "missed" && auto.has(prayer.key),
      });
    }
  }
  return entries;
}

export function summarizePrayerHistory(entries: PrayerHistoryEntry[]) {
  let logged = 0;
  let ontime = 0;
  let jamaah = 0;
  let missed = 0;
  let qada = 0;
  let unlogged = 0;
  let review = 0;
  for (const entry of entries) {
    if (entry.status === "ontime") {
      ontime += 1;
      logged += 1;
    } else if (entry.status === "jamaah") {
      jamaah += 1;
      logged += 1;
    } else if (entry.status === "qada") {
      qada += 1;
    } else if (entry.status === "missed") {
      missed += 1;
    } else {
      unlogged += 1;
    }
    if (entry.autoMissed) review += 1;
  }
  return { total: entries.length, logged, ontime, jamaah, missed, qada, unlogged, review };
}

export function getReviewCount(
  prayers: Record<string, Partial<Record<PrayerKey, PrayerStatus>>>,
  tracking: { since: string; autoMissed: Record<string, PrayerKey[]> },
): number {
  let count = 0;
  for (const [date, keys] of Object.entries(tracking.autoMissed)) {
    for (const key of keys) {
      if (prayers[date]?.[key] === "missed") count += 1;
    }
  }
  return count;
}

export function getUnloggedCount(prayers: Record<string, Partial<Record<PrayerKey, PrayerStatus>>>, dateKey: string): number {
  const day = prayers[dateKey] || {};
  return PRAYERS.filter((prayer) => !day[prayer.key]).length;
}

export function getUnloggedKeys(prayers: Record<string, Partial<Record<PrayerKey, PrayerStatus>>>, dateKey: string): PrayerKey[] {
  const day = prayers[dateKey] || {};
  return PRAYERS.filter((prayer) => !day[prayer.key]).map((prayer) => prayer.key);
}

export function monthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function monthLabelFromKey(key: string): string {
  const [year, month] = key.split("-").map(Number);
  if (!year || !month) return key;
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
}
