"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { GeoLocation } from "./types";
import type { PrayerDay } from "./prayer";

/**
 * Official prayer timetable lookup.
 *
 * The app resolves the device or chosen location to the closest published
 * authority timetable (zone) and fetches that month's times from a live data
 * source. Calculated times are only used when the source is unreachable, the
 * device is offline, or no official timetable exists for that country.
 *
 * Data source: https://simplesolat-data.netlify.app (static mirror of official
 * authority timetables). Boundaries and mappings are used only to find the
 * closest official zone; no timetable is bundled into the app.
 */

const DATA_BASE = "https://simplesolat-data.netlify.app";
const COUNTRIES_CACHE_KEY = "deen-prayer-countries-v1";
const SOURCE_CACHE_KEY = "deen-prayer-sources-v1";
const MONTH_CACHE_PREFIX = "deen-prayer-month-v1:";
const COUNTRIES_TTL = 30 * 24 * 60 * 60 * 1000;
const FAILURE_TTL = 10 * 60 * 1000;

/** Coarse country boxes, only to avoid downloading unrelated boundary files. */
const COUNTRY_BOXES: Record<string, [number, number, number, number]> = {
  SG: [1.1, 103.5, 1.55, 104.2],
  QA: [24.3, 50.6, 26.3, 51.8],
  BN: [3.9, 113.9, 5.2, 115.5],
  ME: [41.8, 18.3, 43.7, 20.5],
  AL: [39.5, 19.2, 42.8, 21.2],
  AE: [22.5, 51.5, 26.7, 56.6],
  BA: [42.4, 15.6, 45.4, 19.8],
  LK: [5.7, 79.4, 10.0, 82.1],
  OM: [16.5, 51.9, 26.6, 60.1],
  RS: [42.1, 18.7, 46.3, 23.2],
  TR: [35.7, 25.5, 42.3, 45.0],
  SA: [16.0, 34.4, 32.4, 55.8],
  MY: [0.7, 99.4, 7.6, 119.6],
  ID: [-11.2, 94.9, 6.3, 141.2],
};

const AUTHORITY_URLS: Record<string, string> = {
  MY: "https://www.e-solat.gov.my/",
  SG: "https://www.muis.gov.sg/",
  ID: "https://quran.kemenag.go.id/",
  BN: "https://www.mora.gov.bn/",
  LK: "https://www.acju.lk/",
  AE: "https://www.awqaf.gov.ae/",
  TR: "https://namazvakitleri.diyanet.gov.tr/",
  BA: "https://vaktija.ba/",
  RS: "https://vaktija.ba/",
  ME: "https://vaktija.ba/",
  AL: "https://kmsh.al/",
  SA: "https://ummulqura.org.sa/",
  QA: "https://www.islam.gov.qa/",
  OM: "https://www.mara.gov.om/",
};

export interface OfficialSource {
  country: string;
  countryName: string;
  zone: string;
  zoneName: string;
  state: string;
  timeZone: string;
  authority: string;
  authorityUrl: string;
  provider: string;
  dataUrl: string;
}

export interface OfficialStatus {
  state: "loading" | "official" | "calculated";
  source: OfficialSource | null;
  note: string;
}

interface OfficialStore {
  version: number;
  status: Record<string, OfficialStatus>;
}

export const useOfficialPrayerStore = create<OfficialStore>(() => ({ version: 0, status: {} }));

function publishStatus(key: string, status: OfficialStatus | null) {
  useOfficialPrayerStore.setState((current) => {
    const next = { ...current.status };
    if (status) next[key] = status;
    else delete next[key];
    return { version: current.version + 1, status: next };
  });
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage is optional */
  }
}

function locationKey(location: GeoLocation): string {
  return `${location.lat.toFixed(3)},${location.lng.toFixed(3)}`;
}

function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function dateKeyInZone(date: Date, timeZone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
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

function wallTimeToInstant(dateKey: string, hour: number, minute: number, timeZone: string): Date {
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

interface CountryMeta {
  code: string;
  name: string;
  source: string;
  geojson: string;
  mapping: string;
  shapeProperty: string;
  maps: { from: string; geojson: string; mapping: string }[];
}

function parseCountriesYaml(text: string): CountryMeta[] {
  const result: CountryMeta[] = [];
  const blocks = text.split(/\r?\n\s*- code:\s*/).slice(1);
  for (const block of blocks) {
    const code = (block.split(/\r?\n/)[0] || "").trim();
    const field = (name: string) => {
      const match = block.match(new RegExp(`^    ${name}:\\s*(.+?)\\s*$`, "m"));
      return match ? match[1].replace(/^["']|["']$/g, "") : "";
    };
    const geojson = field("geojson");
    const mapping = field("mapping");
    const shapeProperty = field("shape_property") || "shapeName";
    if (!code || !geojson || !mapping) continue;
    const maps: CountryMeta["maps"] = [];
    const mapRegex = /- from:\s*"?(\d{4}-\d{2}-\d{2})"?\s*\r?\n\s*geojson:\s*(\S+)\s*\r?\n\s*mapping:\s*(\S+)/g;
    for (const match of block.matchAll(mapRegex)) {
      maps.push({ from: match[1], geojson: match[2], mapping: match[3] });
    }
    result.push({
      code,
      name: field("name") || code,
      source: field("source") || "Official authority",
      geojson,
      mapping,
      shapeProperty,
      maps,
    });
  }
  return result;
}

let countriesPromise: Promise<CountryMeta[]> | null = null;

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.text();
}

async function getCountries(): Promise<CountryMeta[]> {
  if (countriesPromise) return countriesPromise;
  countriesPromise = (async () => {
    const cached = readJson<{ at: number; countries: CountryMeta[] } | null>(COUNTRIES_CACHE_KEY, null);
    if (cached && Array.isArray(cached.countries) && Date.now() - cached.at < COUNTRIES_TTL) return cached.countries;
    try {
      const text = await fetchText(`${DATA_BASE}/countries.yaml`);
      const countries = parseCountriesYaml(text);
      if (countries.length) writeJson(COUNTRIES_CACHE_KEY, { at: Date.now(), countries });
      return countries;
    } catch (error) {
      if (cached && Array.isArray(cached.countries)) return cached.countries;
      throw error;
    }
  })().catch((error) => {
    countriesPromise = null;
    throw error;
  });
  return countriesPromise;
}

function chooseMap(country: CountryMeta, dateKey: string): { geojson: string; mapping: string } {
  if (!country.maps.length) return { geojson: country.geojson, mapping: country.mapping };
  const applicable = country.maps.filter((entry) => entry.from <= dateKey).sort((a, b) => a.from.localeCompare(b.from));
  const chosen = applicable[applicable.length - 1] || country.maps[0];
  return { geojson: chosen.geojson, mapping: chosen.mapping };
}

type Ring = [number, number][];
type Polygon = Ring[];

interface PreparedFeature {
  value: string;
  polygons: Polygon[];
  bbox: [number, number, number, number];
}

const geometryCache = new Map<string, Promise<PreparedFeature[]>>();

function prepareFeatures(geojson: { features?: unknown[] }, shapeProperty: string): PreparedFeature[] {
  const features: PreparedFeature[] = [];
  for (const raw of geojson.features || []) {
    const feature = raw as { properties?: Record<string, unknown>; geometry?: { type?: string; coordinates?: unknown } };
    const value = feature.properties?.[shapeProperty];
    const geometry = feature.geometry;
    if (typeof value !== "string" || !geometry) continue;
    const polygons: Polygon[] = [];
    if (geometry.type === "Polygon" && Array.isArray(geometry.coordinates)) {
      polygons.push((geometry.coordinates as Ring[]).filter((ring) => Array.isArray(ring) && ring.length >= 3));
    } else if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
      for (const polygon of geometry.coordinates as Ring[][]) {
        if (Array.isArray(polygon)) polygons.push(polygon.filter((ring) => Array.isArray(ring) && ring.length >= 3));
      }
    }
    if (!polygons.length) continue;
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;
    for (const polygon of polygons) {
      for (const point of polygon[0] || []) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const lng = Number(point[0]);
        const lat = Number(point[1]);
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
    if (!Number.isFinite(minLng)) continue;
    features.push({ value, polygons, bbox: [minLng, minLat, maxLng, maxLat] });
  }
  return features;
}

async function getFeatures(url: string, shapeProperty: string): Promise<PreparedFeature[]> {
  let promise = geometryCache.get(url);
  if (!promise) {
    promise = fetchText(url)
      .then((text) => prepareFeatures(JSON.parse(text) as { features?: unknown[] }, shapeProperty))
      .catch((error) => {
        geometryCache.delete(url);
        throw error;
      });
    geometryCache.set(url, promise);
  }
  return promise;
}

function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = Number(ring[i][0]);
    const yi = Number(ring[i][1]);
    const xj = Number(ring[j][0]);
    const yj = Number(ring[j][1]);
    if (![xi, yi, xj, yj].every(Number.isFinite)) continue;
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, polygon: Polygon): boolean {
  if (!polygon.length || !pointInRing(lng, lat, polygon[0])) return false;
  for (let i = 1; i < polygon.length; i += 1) {
    if (pointInRing(lng, lat, polygon[i])) return false;
  }
  return true;
}

function distanceToRingSq(lng: number, lat: number, ring: Ring, scaleX: number): number {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const ax = Number(ring[j][0]) * scaleX;
    const ay = Number(ring[j][1]);
    const bx = Number(ring[i][0]) * scaleX;
    const by = Number(ring[i][1]);
    if (![ax, ay, bx, by].every(Number.isFinite)) continue;
    const px = lng * scaleX;
    const py = lat;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq)) : 0;
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const distSq = (px - cx) ** 2 + (py - cy) ** 2;
    if (distSq < best) best = distSq;
  }
  return best;
}

function findShape(features: PreparedFeature[], lng: number, lat: number): string | null {
  for (const feature of features) {
    const [minLng, minLat, maxLng, maxLat] = feature.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
    for (const polygon of feature.polygons) {
      if (pointInPolygon(lng, lat, polygon)) return feature.value;
    }
  }
  // Coastlines and small islands can fall a little outside the simplified outline.
  // Accept the nearest boundary within about 10 km.
  const scaleX = Math.cos((lat * Math.PI) / 180);
  const maxDistance = 0.1;
  let nearest: { value: string; distanceSq: number } | null = null;
  for (const feature of features) {
    const [minLng, minLat, maxLng, maxLat] = feature.bbox;
    if (lng < minLng - maxDistance || lng > maxLng + maxDistance || lat < minLat - maxDistance || lat > maxLat + maxDistance) continue;
    for (const polygon of feature.polygons) {
      const distanceSq = distanceToRingSq(lng, lat, polygon[0], scaleX);
      if (distanceSq <= maxDistance * maxDistance && (!nearest || distanceSq < nearest.distanceSq)) {
        nearest = { value: feature.value, distanceSq };
      }
    }
  }
  return nearest ? nearest.value : null;
}

function parseZoneMeta(yaml: string, zoneCode: string): { zoneName: string; state: string; timeZone: string } | null {
  const blocks = yaml.split(/\r?\n\s*- code:\s*/).slice(1);
  for (const block of blocks) {
    const code = (block.split(/\r?\n/)[0] || "").trim();
    if (code !== zoneCode) continue;
    const field = (name: string) => {
      const match = block.match(new RegExp(`^\\s+${name}:\\s*(.+?)\\s*$`, "m"));
      return match ? match[1].replace(/\s+#.*$/, "").replace(/^["']|["']$/g, "").trim() : "";
    };
    return {
      zoneName: field("location") || field("state") || zoneCode,
      state: field("state") || "",
      timeZone: field("timezone") || "",
    };
  }
  return null;
}

interface SourceCacheEntry {
  source: OfficialSource;
  at: number;
}

interface FailureCacheEntry {
  at: number;
  note: string;
}

type SourceCache = Record<string, SourceCacheEntry>;
type FailureCache = Record<string, FailureCacheEntry>;

function readSourceCache(): SourceCache {
  return readJson<SourceCache>(SOURCE_CACHE_KEY, {});
}

function getResolvedSource(location: GeoLocation): OfficialSource | null {
  const entry = readSourceCache()[locationKey(location)];
  return entry?.source || null;
}

function saveResolvedSource(location: GeoLocation, source: OfficialSource): void {
  const cache = readSourceCache();
  const key = locationKey(location);
  cache[key] = { source, at: Date.now() };
  const entries = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, 24);
  writeJson(SOURCE_CACHE_KEY, Object.fromEntries(entries));
}

function saveFailure(location: GeoLocation, note: string): void {
  const key = locationKey(location);
  const cache = readJson<FailureCache>("deen-prayer-failures-v1", {});
  cache[key] = { at: Date.now(), note };
  const entries = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, 24);
  writeJson("deen-prayer-failures-v1", Object.fromEntries(entries));
}

function readRecentFailure(location: GeoLocation): FailureCacheEntry | null {
  const entry = readJson<FailureCache>("deen-prayer-failures-v1", {})[locationKey(location)];
  if (entry && Date.now() - entry.at < FAILURE_TTL) return entry;
  return null;
}

function clearFailure(location: GeoLocation): void {
  const cache = readJson<FailureCache>("deen-prayer-failures-v1", {});
  delete cache[locationKey(location)];
  writeJson("deen-prayer-failures-v1", cache);
}

interface TimetableRow {
  date: string;
  fajr?: string;
  syuruk?: string;
  sunrise?: string;
  dhuhr?: string;
  asr?: string;
  maghrib?: string;
  isha?: string;
}

const monthMemory = new Map<string, TimetableRow[]>();
const monthInflight = new Map<string, Promise<TimetableRow[]>>();

function storageMonthKey(source: Pick<OfficialSource, "country" | "zone">, monthKey: string): string {
  return `${MONTH_CACHE_PREFIX}${source.country}:${source.zone}:${monthKey}`;
}

function readMonthRows(source: Pick<OfficialSource, "country" | "zone">, monthKey: string): TimetableRow[] | null {
  const key = storageMonthKey(source, monthKey);
  const memory = monthMemory.get(key);
  if (memory) return memory;
  const stored = readJson<{ rows?: TimetableRow[] } | null>(key, null);
  if (stored && Array.isArray(stored.rows)) {
    monthMemory.set(key, stored.rows);
    return stored.rows;
  }
  return null;
}

async function fetchMonthRows(source: OfficialSource, monthKey: string): Promise<TimetableRow[]> {
  const cached = readMonthRows(source, monthKey);
  if (cached && cached.length) return cached;
  const key = storageMonthKey(source, monthKey);
  const existing = monthInflight.get(key);
  if (existing) return existing;
  const url = `${DATA_BASE}/prayer-times/${source.country}/${source.zone}/${monthKey}.json`;
  const promise = fetchText(url)
    .then((text) => {
      const rows = JSON.parse(text) as TimetableRow[];
      if (!Array.isArray(rows) || !rows.length) throw new Error("Timetable response is empty");
      monthMemory.set(key, rows);
      writeJson(key, { savedAt: Date.now(), rows });
      return rows;
    })
    .finally(() => {
      monthInflight.delete(key);
    });
  monthInflight.set(key, promise);
  return promise;
}

function rowToPrayerDay(row: TimetableRow, source: OfficialSource, dateKey: string): PrayerDay | null {
  const parse = (value: string | undefined) => {
    if (!value || !/^\d{1,2}:\d{2}/.test(value)) return null;
    const [hour, minute] = value.split(":").map(Number);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
    return wallTimeToInstant(dateKey, hour, minute, source.timeZone);
  };
  const fajr = parse(row.fajr);
  const sunrise = parse(row.syuruk ?? row.sunrise);
  const dhuhr = parse(row.dhuhr);
  const asr = parse(row.asr);
  const maghrib = parse(row.maghrib);
  const isha = parse(row.isha);
  if (!fajr || !sunrise || !dhuhr || !asr || !maghrib || !isha) return null;
  return { dateKey, timeZone: source.timeZone, fajr, sunrise, dhuhr, asr, maghrib, isha };
}

/** Synchronous lookup used by getPrayerDay. Returns null when no fetched official day is cached. */
export function getOfficialPrayerDay(location: GeoLocation, dateKey: string): PrayerDay | null {
  const source = getResolvedSource(location);
  if (!source) return null;
  const rows = readMonthRows(source, monthKeyOf(dateKey));
  if (!rows) return null;
  const row = rows.find((entry) => entry.date === dateKey);
  if (!row) return null;
  return rowToPrayerDay(row, source, dateKey);
}

export function getOfficialSource(location: GeoLocation | null | undefined): OfficialSource | null {
  if (!location) return null;
  return getResolvedSource(location);
}

async function resolveSource(location: GeoLocation, dateKey: string): Promise<OfficialSource | null> {
  const countries = await getCountries();
  const candidates = countries
    .map((country) => ({ country, box: COUNTRY_BOXES[country.code] }))
    .filter((entry): entry is { country: CountryMeta; box: [number, number, number, number] } => Boolean(entry.box))
    .filter(({ box }) => location.lat >= box[0] && location.lat <= box[2] && location.lng >= box[1] && location.lng <= box[3])
    .sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]));

  for (const { country } of candidates) {
    const map = chooseMap(country, dateKey);
    const features = await getFeatures(map.geojson, country.shapeProperty);
    const shape = findShape(features, location.lng, location.lat);
    if (!shape) continue;
    const mapping = await fetchText(map.mapping).then((text) => JSON.parse(text) as Record<string, unknown>);
    const mapped = mapping[shape];
    let zone = "";
    let state = "";
    if (typeof mapped === "string") zone = mapped;
    else if (mapped && typeof mapped === "object") {
      const record = mapped as { zone?: unknown; state?: unknown };
      zone = typeof record.zone === "string" ? record.zone : "";
      state = typeof record.state === "string" ? record.state : "";
    }
    if (!zone) continue;
    let zoneMeta: { zoneName: string; state: string; timeZone: string } | null = null;
    try {
      const zonesYaml = await fetchText(`${DATA_BASE}/zones/${country.code}.yaml`);
      zoneMeta = parseZoneMeta(zonesYaml, zone);
    } catch {
      zoneMeta = null;
    }
    const timeZone = zoneMeta?.timeZone || location.timeZone || "UTC";
    return {
      country: country.code,
      countryName: country.name,
      zone,
      zoneName: zoneMeta?.zoneName || state || zone,
      state: zoneMeta?.state || state,
      timeZone,
      authority: country.source,
      authorityUrl: AUTHORITY_URLS[country.code] || "",
      provider: "simplesolat-data.netlify.app",
      dataUrl: `${DATA_BASE}/prayer-times/${country.code}/${zone}`,
    };
  }
  return null;
}

const inflight = new Map<string, Promise<void>>();

export async function refreshOfficialTimes(location: GeoLocation, dateKey?: string): Promise<void> {
  clearFailure(location);
  return ensureOfficialTimes(location, dateKey, true);
}

export async function ensureOfficialTimes(location: GeoLocation, dateKey?: string, force = false): Promise<void> {
  const key = locationKey(location);
  const existing = inflight.get(key);
  if (existing) return existing;
  const run = (async () => {
    const stored = getResolvedSource(location);
    const timeZone = stored?.timeZone || location.timeZone || "UTC";
    const todayKey = dateKeyInZone(new Date(), timeZone);
    const targetDate = dateKey || todayKey;
    const months = Array.from(new Set([
      monthKeyOf(targetDate),
      monthKeyOf(todayKey),
      shiftMonthKey(monthKeyOf(todayKey), 1),
    ]));
    if (!force && stored && months.every((month) => readMonthRows(stored, month))) {
      publishStatus(key, { state: "official", source: stored, note: "" });
      return;
    }
    if (!force && !stored) {
      const recentFailure = readRecentFailure(location);
      if (recentFailure) {
        publishStatus(key, { state: "calculated", source: null, note: recentFailure.note });
        return;
      }
    }
    publishStatus(key, { state: "loading", source: stored, note: "" });
    try {
      let source = stored;
      if (!source) {
        source = await resolveSource(location, todayKey);
        if (!source) {
          const note = "No official timetable is published for this location. Times are calculated with your selected method.";
          saveFailure(location, note);
          publishStatus(key, { state: "calculated", source: null, note });
          return;
        }
        saveResolvedSource(location, source);
      }
      const sourceTimeZone = source.timeZone || timeZone;
      const sourceTodayKey = dateKeyInZone(new Date(), sourceTimeZone);
      const needed = Array.from(new Set([
        monthKeyOf(targetDate),
        monthKeyOf(sourceTodayKey),
        shiftMonthKey(monthKeyOf(sourceTodayKey), 1),
      ]));
      await Promise.allSettled(needed.map((month) => fetchMonthRows(source, month).catch(() => null)));
      if (!readMonthRows(source, monthKeyOf(targetDate))) throw new Error("Timetable month unavailable");
      clearFailure(location);
      publishStatus(key, { state: "official", source, note: "" });
    } catch {
      const note = stored
        ? "Could not refresh the official timetable. Cached official times are used where available, with calculated times as fallback."
        : "Could not reach the official timetable. Times are calculated with your selected method until the next refresh.";
      saveFailure(location, note);
      publishStatus(key, { state: "calculated", source: stored, note });
    }
  })().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, run);
  return run;
}

/** Call from any screen that shows prayer times. It fetches the closest official timetable on demand. */
export function useOfficialPrayerSync(location: GeoLocation | null | undefined, dateKey?: string) {
  const version = useOfficialPrayerStore((state) => state.version);
  const key = location ? locationKey(location) : "";
  const status = useOfficialPrayerStore((state) => (key ? state.status[key] : undefined));
  const source = location ? getOfficialSource(location) : null;

  useEffect(() => {
    if (!location) return;
    void ensureOfficialTimes(location, dateKey);
    // Coordinates identify the zone. Label or city changes alone do not need a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.lat, location?.lng, dateKey]);

  return { version, status, source };
}

export function describeOfficialSource(source: OfficialSource): string {
  const place = [source.zoneName, source.state].filter((value, index, list) => value && list.indexOf(value) === index).join(", ");
  return `${source.authority} official timetable (${place || source.zone})`;
}
