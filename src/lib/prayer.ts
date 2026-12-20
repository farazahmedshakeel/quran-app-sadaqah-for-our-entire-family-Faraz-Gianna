import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Rounding, type CalculationParameters } from "adhan";
import * as geomagnetism from "geomagnetism";
import type { GeoLocation, Madhab as MadhabName, PrayerKey } from "./types";
import { CITIES, type CityOption } from "./cities";
import { localDateKey } from "./utils";
import { getOfficialPrayerDay } from "./prayerSource";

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

type CustomMethodBuilder = (params: CalculationParameters) => void;

const CUSTOM_METHODS: Record<string, CustomMethodBuilder> = {
  UmmAlQura: (params) => {
    params.fajrAngle = 18.5;
    params.ishaInterval = 90;
    params.rounding = Rounding.Up;
    params.methodAdjustments = { ...params.methodAdjustments, sunrise: -1 };
  },
  Dubai: (params) => {
    params.fajrAngle = 18.2;
    params.ishaAngle = 18.2;
    params.methodAdjustments = { ...params.methodAdjustments, sunrise: -4, dhuhr: 3, asr: 1, maghrib: 4 };
  },
  Qatar: (params) => {
    params.fajrAngle = 18;
    params.ishaInterval = 90;
    params.methodAdjustments = { ...params.methodAdjustments, fajr: -1, maghrib: 2, isha: 2 };
  },
  Egyptian: (params) => {
    params.fajrAngle = 19.5;
    params.ishaAngle = 17.5;
    params.methodAdjustments = { ...params.methodAdjustments, dhuhr: -1, asr: -1 };
  },
  FCNACanada: (params) => {
    params.fajrAngle = 13;
    params.ishaAngle = 13;
  },
  Morocco: (params) => {
    params.fajrAngle = 19;
    params.ishaAngle = 17;
    params.methodAdjustments = { ...params.methodAdjustments, sunrise: -3, dhuhr: 5, maghrib: 5 };
  },
  Algeria: (params) => {
    params.fajrAngle = 18;
    params.ishaAngle = 17;
    params.methodAdjustments = { ...params.methodAdjustments, fajr: 1, dhuhr: 1, maghrib: 3 };
  },
  Tunisia: (params) => {
    params.fajrAngle = 18;
    params.ishaAngle = 18;
    params.methodAdjustments = { ...params.methodAdjustments, sunrise: 1, dhuhr: 7, maghrib: 3, isha: 1 };
  },
  Singapore: (params) => {
    params.fajrAngle = 20;
    params.ishaAngle = 18;
    params.rounding = Rounding.Up;
    params.methodAdjustments = { ...params.methodAdjustments, fajr: 1, sunrise: 1, dhuhr: 1, maghrib: 1, isha: 1 };
  },
  JAKIM: (params) => {
    params.fajrAngle = 18;
    params.ishaAngle = 18;
    params.rounding = Rounding.Up;
    params.methodAdjustments = { ...params.methodAdjustments, fajr: 3, sunrise: -1, dhuhr: 2, asr: 1, maghrib: 1, isha: 1 };
  },
  Kemenag: (params) => {
    params.fajrAngle = 20;
    params.ishaAngle = 18;
    params.rounding = Rounding.Up;
    params.methodAdjustments = { ...params.methodAdjustments, fajr: 2, sunrise: -4, dhuhr: 3, asr: 2, maghrib: 2, isha: 2 };
  },
  Russia: (params) => {
    params.fajrAngle = 18;
    params.ishaAngle = 15;
    params.methodAdjustments = { ...params.methodAdjustments, sunrise: -5, dhuhr: 5, maghrib: 5 };
  },
  UOIF: (params) => {
    params.fajrAngle = 12;
    params.ishaAngle = 12;
  },
};

export function getCalculationParams(method: string, madhab: MadhabName): CalculationParameters {
  const methods = CalculationMethod as unknown as Record<string, (() => CalculationParameters) | undefined>;
  const custom = CUSTOM_METHODS[method] as CustomMethodBuilder | undefined;
  const params = custom ? CalculationMethod.Other() : methods[method]?.() || CalculationMethod.MuslimWorldLeague();
  if (custom) custom(params);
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

export function getPrayerDay(location: GeoLocation, dateKey: string, method: string, madhab: MadhabName): PrayerDay {
  // Use the fetched official timetable when it is cached for this date.
  // Calculation remains the fallback when offline or where no official table exists.
  const official = getOfficialPrayerDay(location, dateKey);
  if (official) return official;
  const timeZone = locationTimeZone(location);
  const [y, m, d] = dateKey.split("-").map(Number);
  // Noon on the requested calendar date. Adhan returns the correct UTC instants for the coordinates.
  const date = new Date(y, m - 1, d, 12, 0, 0);
  const coordinates = new Coordinates(location.lat, location.lng);
  const times = new PrayerTimes(coordinates, date, getCalculationParams(method, madhab));
  return {
    dateKey,
    timeZone,
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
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

export function getNextPrayer(location: GeoLocation, now: Date, method: string, madhab: MadhabName): NextPrayer {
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

export function getCurrentPrayerWindow(location: GeoLocation, now: Date, method: string, madhab: MadhabName): PrayerKey | null {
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

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

/** Great-circle initial bearing from a point to the Kaaba, clockwise from true north. */
export function getQiblaDirection(lat: number, lng: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const deltaLng = toRad(KAABA_LNG - lng);
  const y = Math.sin(deltaLng) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLng);
  const degrees = (Math.atan2(y, x) * 180) / Math.PI;
  return ((degrees % 360) + 360) % 360;
}

/** Magnetic declination at a location in degrees, positive east. Uses the NOAA World Magnetic Model. */
export function getMagneticDeclination(lat: number, lng: number, date: Date = new Date()): number {
  try {
    const point = geomagnetism.model(date, { allowOutOfBoundsModel: true }).point([lat, lng]);
    return Number.isFinite(point.decl) ? point.decl : 0;
  } catch {
    return 0;
  }
}

/** Convert a magnetic compass heading to a true north heading for the given location. */
export function magneticToTrueHeading(magneticHeading: number, lat: number, lng: number, date: Date = new Date()): number {
  const magnetic = ((magneticHeading % 360) + 360) % 360;
  const trueHeading = magnetic + getMagneticDeclination(lat, lng, date);
  return ((trueHeading % 360) + 360) % 360;
}

export function compassPoint(degrees: number): string {
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}

export function getCityLocation(city: Pick<CityOption, "name" | "country" | "lat" | "lng" | "label" | "timeZone">): GeoLocation {
  return {
    lat: city.lat,
    lng: city.lng,
    label: city.label,
    city: city.name,
    country: city.country,
    timeZone: city.timeZone || CITY_TIMEZONES[city.name] || deviceTimeZone(),
  };
}

/** Closest known city to a coordinate. Used to label a device location without sending it anywhere. */
export function nearestCity(lat: number, lng: number): { city: CityOption; distanceKm: number } {
  const toRad = (value: number) => (value * Math.PI) / 180;
  let best: { city: CityOption; distanceKm: number } | null = null;
  for (const city of CITIES) {
    const dLat = toRad(city.lat - lat);
    const dLng = toRad(city.lng - lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(city.lat)) * Math.sin(dLng / 2) ** 2;
    const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (!best || distanceKm < best.distanceKm) best = { city, distanceKm };
  }
  return best as { city: CityOption; distanceKm: number };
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
