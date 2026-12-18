import type { PeriodFlow, PeriodState } from "./types";
import { addDaysKey, daysBetweenKeys, parseDateKey } from "./utils";

export interface PeriodRange {
  start: string;
  end: string;
  length: number;
  gapFromPrevious: number | null;
}

export interface PeriodStats {
  ranges: PeriodRange[];
  starts: string[];
  lastStart: string | null;
  averageCycle: number;
  predictedStart: string | null;
  predictedEnd: string | null;
  daysToNext: number | null;
  currentDay: number | null;
  periodDays: Set<string>;
  spottingDays: Set<string>;
  predictedDays: Set<string>;
}

export function getPeriodStats(period: PeriodState, todayKey: string): PeriodStats {
  const periodDays = new Set<string>();
  const spottingDays = new Set<string>();
  for (const [key, flow] of Object.entries(period.days || {})) {
    if (flow === "period") periodDays.add(key);
    else if (flow === "spotting") spottingDays.add(key);
  }
  const sorted = Array.from(periodDays).sort();
  const ranges: PeriodRange[] = [];
  let current: string[] = [];
  for (const key of sorted) {
    if (!current.length) {
      current = [key];
      continue;
    }
    const previous = current[current.length - 1];
    if (daysBetweenKeys(previous, key) === 1) current.push(key);
    else {
      ranges.push({ start: current[0], end: previous, length: current.length, gapFromPrevious: null });
      current = [key];
    }
  }
  if (current.length) ranges.push({ start: current[0], end: current[current.length - 1], length: current.length, gapFromPrevious: null });

  const starts = ranges.map((range) => range.start);
  const gaps: number[] = [];
  for (let i = 1; i < ranges.length; i += 1) {
    const gap = daysBetweenKeys(ranges[i - 1].start, ranges[i].start);
    ranges[i].gapFromPrevious = gap;
    if (gap >= 15 && gap <= 60) gaps.push(gap);
  }
  const averageCycle = gaps.length
    ? Math.round(gaps.reduce((sum, value) => sum + value, 0) / gaps.length)
    : Math.max(21, Math.min(45, period.cycleLength || 28));
  const lastStart = starts.length ? starts[starts.length - 1] : null;
  const periodLength = Math.max(1, Math.min(12, period.periodLength || 5));

  let predictedStart: string | null = null;
  if (lastStart) {
    predictedStart = addDaysKey(lastStart, averageCycle);
    let guard = 0;
    while (predictedStart < todayKey && guard < 24) {
      predictedStart = addDaysKey(predictedStart, averageCycle);
      guard += 1;
    }
  }
  const predictedEnd = predictedStart ? addDaysKey(predictedStart, periodLength - 1) : null;
  const predictedDays = new Set<string>();
  if (predictedStart) {
    for (let i = 0; i < periodLength; i += 1) predictedDays.add(addDaysKey(predictedStart, i));
  }
  const daysToNext = predictedStart ? daysBetweenKeys(todayKey, predictedStart) : null;

  let currentDay: number | null = null;
  if (periodDays.has(todayKey)) {
    const active = ranges.find((range) => todayKey >= range.start && todayKey <= range.end);
    if (active) currentDay = daysBetweenKeys(active.start, todayKey) + 1;
  }

  return {
    ranges: ranges.reverse(),
    starts,
    lastStart,
    averageCycle,
    predictedStart,
    predictedEnd,
    daysToNext,
    currentDay,
    periodDays,
    spottingDays,
    predictedDays,
  };
}

export interface MonthCell {
  dateKey: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Build a Monday-first calendar grid for a Gregorian month. */
export function buildGregorianMonth(year: number, monthIndex: number, todayKey: string): MonthCell[][] {
  const first = new Date(year, monthIndex, 1);
  const offset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - offset);
  const weeks: MonthCell[][] = [];
  for (let week = 0; week < 6; week += 1) {
    const row: MonthCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + week * 7 + day);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      row.push({
        dateKey,
        day: date.getDate(),
        inMonth: date.getMonth() === monthIndex,
        isToday: dateKey === todayKey,
      });
    }
    weeks.push(row);
  }
  return weeks;
}

export function monthLabel(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(year, monthIndex, 1));
}

export function dayLabel(dateKey: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(parseDateKey(dateKey));
}

export function flowFor(day: string, periodDays: Set<string>, spottingDays: Set<string>, predictedDays: Set<string>): PeriodFlow | "predicted" | null {
  if (periodDays.has(day)) return "period";
  if (spottingDays.has(day)) return "spotting";
  if (predictedDays.has(day)) return "predicted";
  return null;
}
