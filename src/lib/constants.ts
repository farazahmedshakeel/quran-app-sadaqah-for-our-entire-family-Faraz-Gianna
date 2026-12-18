import type { PrayerKey } from "./types";

export const APP_NAME = "Deen";
export const APP_TAGLINE = "Your daily deen, in one calm place.";
export const APP_VERSION = "1.0.10";
export const APP_RELEASE_DATE = "2026-12-18";
export const APP_ID = "com.deen.app";

export const PRAYERS: { key: PrayerKey; name: string; arabic: string; hint: string }[] = [
  { key: "fajr", name: "Fajr", arabic: "الفجر", hint: "Dawn" },
  { key: "dhuhr", name: "Dhuhr", arabic: "الظهر", hint: "Midday" },
  { key: "asr", name: "Asr", arabic: "العصر", hint: "Afternoon" },
  { key: "maghrib", name: "Maghrib", arabic: "المغرب", hint: "Sunset" },
  { key: "isha", name: "Isha", arabic: "العشاء", hint: "Night" },
];

export const PRAYER_STATUS_LABELS: Record<string, string> = {
  ontime: "On time",
  jamaah: "In congregation",
  qada: "Made up",
  missed: "Missed",
};

export const CALC_METHODS: { id: string; name: string; note: string }[] = [
  { id: "MuslimWorldLeague", name: "Muslim World League", note: "Widely used in Europe and many communities worldwide." },
  { id: "NorthAmerica", name: "ISNA (North America)", note: "Islamic Society of North America." },
  { id: "Egyptian", name: "Egyptian General Authority", note: "Common in Egypt, Africa, and parts of the Middle East." },
  { id: "Karachi", name: "University of Islamic Sciences, Karachi", note: "Common in South Asia." },
  { id: "UmmAlQura", name: "Umm al-Qura University, Makkah", note: "Used in Saudi Arabia. Fajr is 18.5 degrees below the horizon." },
  { id: "Dubai", name: "Dubai", note: "Used in the United Arab Emirates." },
  { id: "Kuwait", name: "Kuwait", note: "Used in Kuwait." },
  { id: "Qatar", name: "Qatar", note: "Used in Qatar." },
  { id: "Singapore", name: "Singapore", note: "Used in Singapore." },
  { id: "Turkey", name: "Diyanet, Turkey", note: "Used by the Turkish Directorate of Religious Affairs." },
  { id: "Tehran", name: "Institute of Geophysics, Tehran", note: "Used in Iran." },
  { id: "MoonsightingCommittee", name: "Moonsighting Committee", note: "Relying on moon sighting calculations." },
];

export { CITIES, POPULAR_CITIES, type CityOption } from "./cities";

export const DASHBOARD_WIDGETS: { id: string; name: string; description: string }[] = [
  { id: "prayer", name: "Next prayer", description: "Countdown and prayer times for today." },
  { id: "routine", name: "Daily rhythm", description: "Prayer log, Quran goal, adhkar, and memorization." },
  { id: "activity", name: "Activity", description: "Your last twelve weeks of worship activity." },
  { id: "calendar", name: "Hijri date and fasting", description: "Today in the Hijri calendar and the next blessed day." },
  { id: "library", name: "Saved content", description: "Recent bookmarks from your personal library." },
  { id: "continue", name: "Continue reading", description: "Jump back into your last Quran reading position." },
  { id: "learning", name: "Learning path", description: "A suggested lesson from Islamic Learning." },
];

export const ADHKAR_SESSION_CATEGORIES = ["morning", "evening"] as const;
