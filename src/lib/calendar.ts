import { addDaysKey, localDateKey, parseDateKey } from "./utils";

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Ula",
  "Jumada al-Akhirah",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhul Qa'dah",
  "Dhul Hijjah",
];

const HIJRI_FORMATTER = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export interface HijriParts {
  day: number;
  month: number;
  year: number;
  monthName: string;
  formatted: string;
}

export function getHijriParts(dateOrKey: Date | string, offset = 0): HijriParts {
  const date =
    typeof dateOrKey === "string"
      ? parseDateKey(dateOrKey)
      : new Date(dateOrKey.getFullYear(), dateOrKey.getMonth(), dateOrKey.getDate());
  const shifted = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12));
  const parts = HIJRI_FORMATTER.formatToParts(shifted);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value || 0);
  const day = get("day");
  const month = Math.max(1, Math.min(12, get("month")));
  const year = get("year");
  return {
    day,
    month,
    year,
    monthName: HIJRI_MONTHS[month - 1],
    formatted: `${day} ${HIJRI_MONTHS[month - 1]} ${year} AH`,
  };
}

export function formatHijri(parts: HijriParts): string {
  return `${parts.day} ${parts.monthName} ${parts.year} AH`;
}

const HIJRI_LOOKUP = new Map<string, Map<string, string>>();

/** Build a Gregorian to Hijri lookup table covering about 4 years around a date. */
export function getHijriLookup(offset = 0, fromKey: string = localDateKey()): Map<string, string> {
  const cacheKey = `${offset}|${fromKey}`;
  const cached = HIJRI_LOOKUP.get(cacheKey);
  if (cached) return cached;
  const map = new Map<string, string>();
  const start = addDaysKey(fromKey, -500);
  for (let i = 0; i <= 1500; i += 1) {
    const key = addDaysKey(start, i);
    const h = getHijriParts(key, offset);
    map.set(`${h.year}-${h.month}-${h.day}`, key);
  }
  if (HIJRI_LOOKUP.size > 6) HIJRI_LOOKUP.clear();
  HIJRI_LOOKUP.set(cacheKey, map);
  return map;
}

/** Approximate Gregorian date for a Hijri date using the arithmetic Islamic calendar. */
function estimateHijriDate(year: number, month: number, day: number): Date {
  const julianDay = day + Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + Math.floor((3 + 11 * year) / 30) + 1948439.5 - 1;
  return new Date(Math.round((julianDay - 2440587.5) * 86400000));
}

export function hijriDateByScan(
  target: { year: number; month: number; day: number },
  offset = 0,
  fromDate: Date = new Date(),
): string | null {
  const fromKey = localDateKey(fromDate);
  const map = getHijriLookup(offset, fromKey);
  const found = map.get(`${target.year}-${target.month}-${target.day}`);
  if (found) return found;
  // Dates outside the cached window: estimate the Gregorian date, then scan around it
  // so any difference between the estimate and the Umm al-Qura calendar is covered.
  const guess = estimateHijriDate(target.year, target.month, target.day);
  const cursor = new Date(guess.getUTCFullYear(), guess.getUTCMonth(), guess.getUTCDate() - 45);
  for (let i = 0; i <= 90; i += 1) {
    const date = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + i);
    const key = localDateKey(date);
    const h = getHijriParts(key, offset);
    if (h.year === target.year && h.month === target.month && h.day === target.day) return key;
  }
  return null;
}

export interface CalendarCell {
  dateKey: string;
  hijriDay: number;
  gregorianDay: number;
  inMonth: boolean;
  isToday: boolean;
  fasting: boolean;
}

export function buildHijriMonth(
  year: number,
  month: number,
  offset = 0,
  fastingLog: Record<string, boolean> = {},
): CalendarCell[][] {
  const todayKey = localDateKey();
  const firstKey = hijriDateByScan({ year, month, day: 1 }, offset);
  if (!firstKey) return [];
  const firstHijri = getHijriParts(firstKey, offset);
  const firstDate = parseDateKey(firstKey);
  const gridStart = addDaysKey(firstKey, -firstDate.getDay());
  const weeks: CalendarCell[][] = [];
  for (let week = 0; week < 6; week += 1) {
    const row: CalendarCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const key = addDaysKey(gridStart, week * 7 + day);
      const d = parseDateKey(key);
      const h = getHijriParts(key, offset);
      const inMonth = h.month === firstHijri.month && h.year === firstHijri.year;
      row.push({
        dateKey: key,
        hijriDay: inMonth ? h.day : 0,
        gregorianDay: d.getDate(),
        inMonth,
        isToday: key === todayKey,
        fasting: Boolean(fastingLog[key]),
      });
    }
    weeks.push(row);
    const last = getHijriParts(row[6].dateKey, offset);
    if (week >= 4 && !(last.year === firstHijri.year && last.month === firstHijri.month)) break;
  }
  return weeks;
}

export interface IslamicEvent {
  id: string;
  title: string;
  arabic?: string;
  startDate: string;
  endDate?: string;
  hijriLabel: string;
  description: string;
  type: "ramadan" | "eid" | "fasting" | "blessed" | "newyear";
  isFasting: boolean;
  canRemind: boolean;
}

export function getIslamicEvents(offset = 0, fromKey: string = localDateKey()): IslamicEvent[] {
  const current = getHijriParts(fromKey, offset);
  const lookup = getHijriLookup(offset, fromKey);
  const at = (year: number, month: number, day: number): string | null =>
    lookup.get(`${year}-${month}-${day}`) || hijriDateByScan({ year, month, day }, offset);
  const years = [current.year, current.year + 1, current.year + 2];
  const raw: IslamicEvent[] = [];
  const add = (event: IslamicEvent | null) => {
    if (!event) return;
    const end = event.endDate || event.startDate;
    if (end >= fromKey) raw.push(event);
  };

  for (const y of years) {
    const newYear = at(y, 1, 1);
    if (newYear) {
      add({
        id: `newyear-${y}`,
        title: "Islamic New Year",
        arabic: "رأس السنة الهجرية",
        startDate: newYear,
        hijriLabel: `1 Muharram ${y} AH`,
        description: "The first day of Muharram begins a new Hijri year. It is a time to reflect on the passing of time and renew good habits.",
        type: "newyear",
        isFasting: false,
        canRemind: false,
      });
    }
    const ashura = at(y, 1, 10);
    if (ashura) {
      add({
        id: `ashura-${y}`,
        title: "Day of Ashura",
        arabic: "يوم عاشوراء",
        startDate: ashura,
        hijriLabel: `10 Muharram ${y} AH`,
        description: "The Prophet ﷺ fasted on Ashura and encouraged fasting the ninth day along with it (Sahih al-Bukhari 2004; Jami' at-Tirmidhi 754). Many scholars mention that this day commemorates the salvation of Musa and his people.",
        type: "fasting",
        isFasting: true,
        canRemind: true,
      });
    }
    for (let m = 1; m <= 12; m += 1) {
      const d13 = at(y, m, 13);
      if (d13) {
        add({
          id: `white-${d13}`,
          title: "White Days",
          arabic: "الأيام البيض",
          startDate: d13,
          endDate: addDaysKey(d13, 2),
          hijriLabel: `13 to 15 ${HIJRI_MONTHS[m - 1]} ${y} AH`,
          description: "The thirteenth, fourteenth and fifteenth of each Hijri month are known as the white days. Fasting on them is encouraged for those who are able.",
          type: "fasting",
          isFasting: true,
          canRemind: true,
        });
      }
    }
    const ramadanStart = at(y, 9, 1);
    if (ramadanStart) {
      const day30 = at(y, 9, 30);
      const ramadanEnd = day30 && day30 >= ramadanStart ? day30 : addDaysKey(ramadanStart, 29);
      add({
        id: `ramadan-${y}`,
        title: "Ramadan",
        arabic: "رمضان",
        startDate: ramadanStart,
        endDate: ramadanEnd,
        hijriLabel: `1 Ramadan ${y} AH`,
        description: "The month of fasting, Quran recitation and prayer. Suhoor ends at Fajr and iftar begins at Maghrib. The exact start depends on the local moon sighting or calendar authority.",
        type: "ramadan",
        isFasting: true,
        canRemind: true,
      });
      const qadr = at(y, 9, 27);
      if (qadr) {
        add({
          id: `qadr-${y}`,
          title: "27th Night of Ramadan",
          arabic: "ليلة السابع والعشرين",
          startDate: qadr,
          hijriLabel: `27 Ramadan ${y} AH`,
          description: "Many Muslims give special attention to the last ten nights and especially the odd nights, seeking Laylat al-Qadr. The Quran calls it better than a thousand months (Quran 97:3).",
          type: "blessed",
          isFasting: false,
          canRemind: false,
        });
      }
    }
    const eidFitr = at(y, 10, 1);
    if (eidFitr) {
      add({
        id: `eid-fitr-${y}`,
        title: "Eid al-Fitr",
        arabic: "عيد الفطر",
        startDate: eidFitr,
        hijriLabel: `1 Shawwal ${y} AH`,
        description: "The festival that follows Ramadan. It begins with the first day of Shawwal and is celebrated with the Eid prayer, family visits and charity.",
        type: "eid",
        isFasting: false,
        canRemind: false,
      });
    }
    const shawwalStart = at(y, 10, 2);
    if (shawwalStart) {
      add({
        id: `shawwal-${y}`,
        title: "Six Days of Shawwal",
        arabic: "ست من شوال",
        startDate: shawwalStart,
        endDate: addDaysKey(shawwalStart, 5),
        hijriLabel: `2 to 7 Shawwal ${y} AH`,
        description: "Fasting six days of Shawwal, after the fasts of Ramadan, is described in hadith as a reason for reward like fasting a whole year (Sahih Muslim 1164a). The days do not have to be consecutive.",
        type: "fasting",
        isFasting: true,
        canRemind: true,
      });
    }
    const firstTen = at(y, 12, 1);
    if (firstTen) {
      add({
        id: `dhulhijjah-ten-${y}`,
        title: "First Ten Days of Dhul Hijjah",
        arabic: "عشر ذي الحجة",
        startDate: firstTen,
        endDate: addDaysKey(firstTen, 9),
        hijriLabel: `1 to 10 Dhul Hijjah ${y} AH`,
        description: "The first ten days of Dhul Hijjah are described in the Quran as days of remembrance and in hadith as the best days for righteous deeds (Sahih al-Bukhari 969).",
        type: "blessed",
        isFasting: false,
        canRemind: false,
      });
    }
    const arafah = at(y, 12, 9);
    if (arafah) {
      add({
        id: `arafah-${y}`,
        title: "Day of Arafah",
        arabic: "يوم عرفة",
        startDate: arafah,
        hijriLabel: `9 Dhul Hijjah ${y} AH`,
        description: "The day the pilgrims stand at Arafah. For Muslims who are not pilgrims, fasting this day is highly encouraged and is mentioned as an expiation for two years of sins (Sahih Muslim 1162a).",
        type: "fasting",
        isFasting: true,
        canRemind: true,
      });
    }
    const eidAdha = at(y, 12, 10);
    if (eidAdha) {
      add({
        id: `eid-adha-${y}`,
        title: "Eid al-Adha",
        arabic: "عيد الأضحى",
        startDate: eidAdha,
        endDate: addDaysKey(eidAdha, 3),
        hijriLabel: `10 Dhul Hijjah ${y} AH`,
        description: "The festival of sacrifice, beginning on the tenth of Dhul Hijjah and continuing through the days of Tashriq. It coincides with the completion of the main rites of Hajj.",
        type: "eid",
        isFasting: false,
        canRemind: true,
      });
    }
  }

  const unique = new Map<string, IslamicEvent>();
  for (const event of raw) {
    if (!unique.has(event.id)) unique.set(event.id, event);
  }
  return Array.from(unique.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function nextIslamicEvent(offset = 0, fromKey: string = localDateKey()): IslamicEvent | null {
  return getIslamicEvents(offset, fromKey)[0] || null;
}

export function eventLength(event: IslamicEvent): number {
  if (!event.endDate) return 1;
  return Math.max(1, Math.round((parseDateKey(event.endDate).getTime() - parseDateKey(event.startDate).getTime()) / 86400000) + 1);
}

export function daysUntil(dateKey: string, fromKey: string = localDateKey()): number {
  return Math.round((parseDateKey(dateKey).getTime() - parseDateKey(fromKey).getTime()) / 86400000);
}
