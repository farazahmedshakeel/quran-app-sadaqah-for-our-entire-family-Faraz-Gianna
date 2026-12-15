import type { PrayerKey } from "./types";

export const APP_NAME = "Deen";
export const APP_TAGLINE = "Your daily deen, in one calm place.";
export const APP_VERSION = "1.0.0";
export const APP_RELEASE_DATE = "2026-12-15";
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

export interface CityOption {
  name: string;
  country: string;
  lat: number;
  lng: number;
  label: string;
}

export const CITIES: CityOption[] = [
  { name: "Makkah", country: "Saudi Arabia", lat: 21.4225, lng: 39.8262, label: "Makkah, Saudi Arabia" },
  { name: "Madinah", country: "Saudi Arabia", lat: 24.4672, lng: 39.6111, label: "Madinah, Saudi Arabia" },
  { name: "Riyadh", country: "Saudi Arabia", lat: 24.7136, lng: 46.6753, label: "Riyadh, Saudi Arabia" },
  { name: "Jeddah", country: "Saudi Arabia", lat: 21.4858, lng: 39.1925, label: "Jeddah, Saudi Arabia" },
  { name: "Al Quds", country: "Palestine", lat: 31.7683, lng: 35.2137, label: "Al Quds, Palestine" },
  { name: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357, label: "Cairo, Egypt" },
  { name: "Istanbul", country: "Türkiye", lat: 41.0082, lng: 28.9784, label: "Istanbul, Türkiye" },
  { name: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708, label: "Dubai, UAE" },
  { name: "Doha", country: "Qatar", lat: 25.2854, lng: 51.531, label: "Doha, Qatar" },
  { name: "Kuwait City", country: "Kuwait", lat: 29.3759, lng: 47.9774, label: "Kuwait City, Kuwait" },
  { name: "Amman", country: "Jordan", lat: 31.9539, lng: 35.9106, label: "Amman, Jordan" },
  { name: "Baghdad", country: "Iraq", lat: 33.3152, lng: 44.3661, label: "Baghdad, Iraq" },
  { name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011, label: "Karachi, Pakistan" },
  { name: "Lahore", country: "Pakistan", lat: 31.5204, lng: 74.3587, label: "Lahore, Pakistan" },
  { name: "Delhi", country: "India", lat: 28.6139, lng: 77.209, label: "Delhi, India" },
  { name: "Dhaka", country: "Bangladesh", lat: 23.8103, lng: 90.4125, label: "Dhaka, Bangladesh" },
  { name: "Jakarta", country: "Indonesia", lat: -6.2088, lng: 106.8456, label: "Jakarta, Indonesia" },
  { name: "Kuala Lumpur", country: "Malaysia", lat: 3.139, lng: 101.6869, label: "Kuala Lumpur, Malaysia" },
  { name: "London", country: "United Kingdom", lat: 51.5072, lng: -0.1276, label: "London, United Kingdom" },
  { name: "Manchester", country: "United Kingdom", lat: 53.4808, lng: -2.2426, label: "Manchester, United Kingdom" },
  { name: "Paris", country: "France", lat: 48.8566, lng: 2.3522, label: "Paris, France" },
  { name: "Berlin", country: "Germany", lat: 52.52, lng: 13.405, label: "Berlin, Germany" },
  { name: "New York", country: "United States", lat: 40.7128, lng: -74.006, label: "New York, United States" },
  { name: "Chicago", country: "United States", lat: 41.8781, lng: -87.6298, label: "Chicago, United States" },
  { name: "Houston", country: "United States", lat: 29.7604, lng: -95.3698, label: "Houston, United States" },
  { name: "Los Angeles", country: "United States", lat: 34.0522, lng: -118.2437, label: "Los Angeles, United States" },
  { name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832, label: "Toronto, Canada" },
  { name: "Sydney", country: "Australia", lat: -33.8688, lng: 151.2093, label: "Sydney, Australia" },
  { name: "Johannesburg", country: "South Africa", lat: -26.2041, lng: 28.0473, label: "Johannesburg, South Africa" },
  { name: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792, label: "Lagos, Nigeria" },
  { name: "Nairobi", country: "Kenya", lat: -1.2921, lng: 36.8219, label: "Nairobi, Kenya" },
  { name: "Casablanca", country: "Morocco", lat: 33.5731, lng: -7.5898, label: "Casablanca, Morocco" },
];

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
