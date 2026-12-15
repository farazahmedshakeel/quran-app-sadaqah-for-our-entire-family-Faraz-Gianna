import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, type CalculationParameters } from "adhan";
import type { GeoLocation, PrayerKey } from "./types";
import { localDateKey } from "./utils";

export const PRAYER_ORDER: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export const CITY_TIMEZONES: Record<string, string> = {
  Makkah: "Asia/Riyadh",
  Madinah: "Asia/Riyadh",
  Riyadh: "Asia/Riyadh",
  Jeddah: "Asia/Riyadh",
  "Al Quds": "Asia/Hebron",
  Cairo: "Africa/Cairo",
  Istanbul: "Europe/Istanbul",
  Dubai: "Asia/Dubai",
  Doha: "Asia/Qatar",
  "Kuwait City": "Asia/Kuwait",
  Amman: "Asia/Amman",
  Baghdad: "Asia/Baghdad",
  Karachi: "Asia/Karachi",
  Lahore: "Asia/Karachi",
  Delhi: "Asia/Kolkata",
  Dhaka: "Asia/Dhaka",
  Jakarta: "Asia/Jakarta",
  "Kuala Lumpur": "Asia/Kuala_Lumpur",
  London: "Europe/London",
  Manchester: "Europe/London",
  Paris: "Europe/Paris",
  Berlin: "Europe/Berlin",
  "New York": "America/New_York",
  Chicago: "America/Chicago",
  Houston: "America/Chicago",
  "Los Angeles": "America/Los_Angeles",
  Toronto: "America/Toronto",
  Sydney: "Australia/Sydney",
  Johannesburg: "Africa/Johannesburg",
  Lagos: "Africa/Lagos",
  Nairobi: "Africa/Nairobi",
  Casablanca: "Africa/Casablanca",
};

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function locationTimeZone(location: GeoLocation | null | undefined): string {
  return location?.timeZone || deviceTimeZone();
}

function tzParts(date: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value || 0);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour") % 24, minute: get("minute"), second: get("second") };
}

export function dateKeyInTimeZone(date: Date, timeZone: string): string {
  const p = tzParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** Convert a wall clock time in an IANA time zone to the correct UTC instant. */
export function zonedWallTimeToInstant(dateKey: string, hour: number, minute: number, timeZone: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute, 0);
  let instant = guess;
  for (let i = 0; i < 3; i += 1) {
    const p = tzParts(new Date(instant), timeZone);
    const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const offset = asIfUtc - instant;
    const next = guess - offset;
    if (Math.abs(next - instant) < 1000) {
      instant = next;
      break;
    }
    instant = next;
  }
  return new Date(instant);
}

export function getCalculationParams(method: string, madhab: "shafi" | "hanafi"): CalculationParameters {
  const methods = CalculationMethod as unknown as Record<string, (() => CalculationParameters) | undefined>;
  const params = methods[method]?.() || CalculationMethod.MuslimWorldLeague();
  params.madhab = madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export interface PrayerDay {
  dateKey: string;
  timeZone: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export function getPrayerDay(location: GeoLocation, dateKey: string, method: string, madhab: "shafi" | "hanafi"): PrayerDay {
  const timeZone = locationTimeZone(location);
  const [y, m, d] = dateKey.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const date = new Date(y, m - 1, d, 12, 0, 0);
  const coordinates = new Coordinates(location.lat, location.lng);
  const times = new PrayerTimes(coordinates, date, getCalculationParams(method, madhab));
  const convert = (value: Date) => zonedWallTimeToInstant(dateKey, value.getHours(), value.getMinutes(), timeZone);
  void weekday;
  return {
    dateKey,
    timeZone,
    fajr: convert(times.fajr),
    sunrise: convert(times.sunrise),
    dhuhr: convert(times.dhuhr),
    asr: convert(times.asr),
    maghrib: convert(times.maghrib),
    isha: convert(times.isha),
  };
}

export interface NextPrayer {
  key: PrayerKey | "sunrise";
  name: string;
  time: Date;
  dateKey: string;
  isTomorrow: boolean;
  remainingMs: number;
}

const NEXT_LABELS: Record<PrayerKey | "sunrise", string> = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

export function getNextPrayer(location: GeoLocation, now: Date, method: string, madhab: "shafi" | "hanafi"): NextPrayer {
  const timeZone = locationTimeZone(location);
  const todayKey = dateKeyInTimeZone(now, timeZone);
  const today = getPrayerDay(location, todayKey, method, madhab);
  const candidates: { key: PrayerKey | "sunrise"; time: Date; dateKey: string; isTomorrow: boolean }[] = [
    { key: "fajr", time: today.fajr, dateKey: todayKey, isTomorrow: false },
    { key: "sunrise", time: today.sunrise, dateKey: todayKey, isTomorrow: false },
    { key: "dhuhr", time: today.dhuhr, dateKey: todayKey, isTomorrow: false },
    { key: "asr", time: today.asr, dateKey: todayKey, isTomorrow: false },
    { key: "maghrib", time: today.maghrib, dateKey: todayKey, isTomorrow: false },
    { key: "isha", time: today.isha, dateKey: todayKey, isTomorrow: false },
  ];
  for (const candidate of candidates) {
    if (candidate.time.getTime() > now.getTime()) {
      return {
        ...candidate,
        name: NEXT_LABELS[candidate.key],
        remainingMs: candidate.time.getTime() - now.getTime(),
      };
    }
  }
  const tomorrowKey = shiftDateKey(todayKey, 1);
  const tomorrow = getPrayerDay(location, tomorrowKey, method, madhab);
  return {
    key: "fajr",
    name: "Fajr",
    time: tomorrow.fajr,
    dateKey: tomorrowKey,
    isTomorrow: true,
    remainingMs: tomorrow.fajr.getTime() - now.getTime(),
  };
}

export function getCurrentPrayerWindow(location: GeoLocation, now: Date, method: string, madhab: "shafi" | "hanafi"): PrayerKey | null {
  const timeZone = locationTimeZone(location);
  const today = getPrayerDay(location, dateKeyInTimeZone(now, timeZone), method, madhab);
  const t = now.getTime();
  if (t >= today.fajr.getTime() && t < today.sunrise.getTime()) return "fajr";
  if (t >= today.dhuhr.getTime() && t < today.asr.getTime()) return "dhuhr";
  if (t >= today.asr.getTime() && t < today.maghrib.getTime()) return "asr";
  if (t >= today.maghrib.getTime() && t < today.isha.getTime()) return "maghrib";
  if (t >= today.isha.getTime() || t < today.fajr.getTime()) return "isha";
  return null;
}

export function getQiblaDirection(lat: number, lng: number): number {
  const direction = Qibla(new Coordinates(lat, lng));
  return ((direction % 360) + 360) % 360;
}

export function compassPoint(degrees: number): string {
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}

export function getCityLocation(city: { name: string; country: string; lat: number; lng: number; label: string }): GeoLocation {
  return {
    lat: city.lat,
    lng: city.lng,
    label: city.label,
    city: city.name,
    country: city.country,
    timeZone: CITY_TIMEZONES[city.name] || deviceTimeZone(),
  };
}

export function formatPrayerDateTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(date);
}

export function formatPrayerDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(date);
}

export function currentDateKeyFor(location: GeoLocation | null | undefined, now: Date = new Date()): string {
  if (!location) return localDateKey(now);
  return dateKeyInTimeZone(now, locationTimeZone(location));
}
