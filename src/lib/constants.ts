import type { PrayerKey } from "./types";

export const APP_NAME = "Deen";
export const APP_TAGLINE = "Your daily deen, in one calm place.";
export const APP_VERSION = "1.0.11";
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

export type CalcMethodGroup =
  | "Global"
  | "North America"
  | "North Africa"
  | "Middle East"
  | "Europe"
  | "South Asia"
  | "Southeast Asia"
  | "Russia and Central Asia";

export interface CalcMethod {
  id: string;
  name: string;
  note: string;
  group: CalcMethodGroup;
  params: string;
  source: string;
  sourceUrl: string;
}

export const CALC_METHOD_GROUPS: CalcMethodGroup[] = [
  "Global",
  "North America",
  "North Africa",
  "Middle East",
  "Europe",
  "South Asia",
  "Southeast Asia",
  "Russia and Central Asia",
];

export const CALC_METHODS: CalcMethod[] = [
  {
    id: "MuslimWorldLeague",
    name: "Muslim World League (MWL)",
    note: "Widely used in Europe, Australia, South Africa and many communities worldwide. A safe default when no local method is known.",
    group: "Global",
    params: "Fajr 18°, Isha 17°",
    source: "Muslim World League parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "MoonsightingCommittee",
    name: "Moonsighting Committee (seasonal)",
    note: "Seasonal Fajr and Isha calculation based on observations by Moonsighting Committee Worldwide. Widely used in the UK and parts of North America. Local mosques vary.",
    group: "Global",
    params: "Seasonal around 18°, with seasonal adjustments",
    source: "Moonsighting Committee Worldwide",
    sourceUrl: "https://www.moonsighting.com/how-we.html",
  },
  {
    id: "NorthAmerica",
    name: "ISNA (USA and Canada, 15°)",
    note: "Islamic Society of North America, commonly used across North America. The Fiqh Council of North America suggests 15° for the USA and 13° for Canada. Follow your local mosque when it differs.",
    group: "North America",
    params: "Fajr 15°, Isha 15°",
    source: "Fiqh Council of North America calculation guidance",
    sourceUrl: "https://fiqhcouncil.org/the-suggested-calculation-method-for-fajr-and-isha",
  },
  {
    id: "FCNACanada",
    name: "FCNA Canada (13°)",
    note: "The Fiqh Council of North America suggests 13° for both Fajr and Isha throughout Canada. Local mosques may follow another timetable.",
    group: "North America",
    params: "Fajr 13°, Isha 13°",
    source: "Fiqh Council of North America calculation guidance",
    sourceUrl: "https://fiqhcouncil.org/the-suggested-calculation-method-for-fajr-and-isha",
  },
  {
    id: "Egyptian",
    name: "Egyptian General Authority",
    note: "Used in Egypt and widely followed in North Africa, Syria, Iraq, Lebanon and parts of the Middle East. Local timetables may add precaution minutes.",
    group: "North Africa",
    params: "Fajr 19.5°, Isha 17.5°",
    source: "Egyptian General Authority of Survey parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Morocco",
    name: "Morocco (Ministry of Habous)",
    note: "Based on the angles used for the official Habous timetable, with Dhuhr and Maghrib precaution minutes. The ministry's city timetable remains the official reference.",
    group: "North Africa",
    params: "Fajr 19°, Isha 17°, Dhuhr +5 min, Maghrib +5 min",
    source: "Ministry of Habous and Islamic Affairs, Morocco",
    sourceUrl: "https://www.habous.gov.ma/prieres/index.html",
  },
  {
    id: "Algeria",
    name: "Algeria (Religious Affairs)",
    note: "Angles reported for the Algerian ministry timetable. The official local timetable may add a small Maghrib safety margin.",
    group: "North Africa",
    params: "Fajr 18°, Isha 17°",
    source: "Algerian method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Tunisia",
    name: "Tunisia (Religious Affairs)",
    note: "Angles reported for the Tunisian national timetable. The official local timetable may add a few precaution minutes.",
    group: "North Africa",
    params: "Fajr 18°, Isha 18°",
    source: "Tunisian method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "UmmAlQura",
    name: "Umm al-Qura, Makkah",
    note: "Used in Saudi Arabia and the Arabian Peninsula. Isha is 90 minutes after Maghrib, and some timetables add 30 minutes in Ramadan.",
    group: "Middle East",
    params: "Fajr 18.5°, Isha 90 minutes after Maghrib",
    source: "Umm al-Qura University, Makkah",
    sourceUrl: "https://www.ummulqura.org.sa/",
  },
  {
    id: "Dubai",
    name: "Dubai, UAE",
    note: "Used in the United Arab Emirates, with small offsets for sunrise, Dhuhr, Asr and Maghrib. Official UAE timetables may vary slightly by city.",
    group: "Middle East",
    params: "Fajr 18.2°, Isha 18.2°, sunrise -3 min, Dhuhr/Asr/Maghrib +3 min",
    source: "UAE method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Kuwait",
    name: "Kuwait",
    note: "Used in Kuwait. Local mosque timetables may add precaution minutes.",
    group: "Middle East",
    params: "Fajr 18°, Isha 17.5°",
    source: "Kuwait method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Qatar",
    name: "Qatar",
    note: "Used in Qatar. Isha is 90 minutes after Maghrib.",
    group: "Middle East",
    params: "Fajr 18°, Isha 90 minutes after Maghrib",
    source: "Qatar method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Tehran",
    name: "Institute of Geophysics, Tehran",
    note: "Used in Iran and by some Shia communities. Maghrib is calculated at 4.5° below the horizon.",
    group: "Middle East",
    params: "Fajr 17.7°, Isha 14°, Maghrib 4.5°",
    source: "University of Tehran method parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Turkey",
    name: "Diyanet, Turkey",
    note: "Approximation of the Turkish Diyanet method, including its published precaution minutes. Official Diyanet timetables may differ slightly outside Turkey.",
    group: "Europe",
    params: "Fajr 18°, Isha 17°, sunrise -7 min, Dhuhr +5 min, Asr +4 min, Maghrib +7 min",
    source: "Diyanet İşleri Başkanlığı, Turkey",
    sourceUrl: "https://namazvakitleri.diyanet.gov.tr/en-US",
  },
  {
    id: "UOIF",
    name: "UOIF, France (12°)",
    note: "Union des Organisations Islamiques de France. Some French mosques use this method, while others use higher angles. Follow your local mosque.",
    group: "Europe",
    params: "Fajr 12°, Isha 12°",
    source: "UOIF parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Karachi",
    name: "University of Islamic Sciences, Karachi",
    note: "Widely used in Pakistan, India, Bangladesh, Afghanistan and South Asia. Most Hanafi communities also use the later Hanafi Asr.",
    group: "South Asia",
    params: "Fajr 18°, Isha 18°",
    source: "University of Islamic Sciences, Karachi parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Singapore",
    name: "MUIS, Singapore",
    note: "Majlis Ugama Islam Singapura. Singapore uses Fajr 20° and Isha 18°.",
    group: "Southeast Asia",
    params: "Fajr 20°, Isha 18°",
    source: "Majlis Ugama Islam Singapura (MUIS) parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "JAKIM",
    name: "JAKIM, Malaysia",
    note: "Malaysia's national authority adopted Fajr 18° in 2019, effective from 2020. Official JAKIM timetables add small precaution minutes and vary by zone.",
    group: "Southeast Asia",
    params: "Fajr 18°, Isha 18°",
    source: "Jabatan Kemajuan Islam Malaysia (JAKIM), e-Solat",
    sourceUrl: "https://www.e-solat.gov.my/",
  },
  {
    id: "Kemenag",
    name: "Kemenag, Indonesia",
    note: "Kementerian Agama Republik Indonesia. Official timetables add small safety minutes and vary by city.",
    group: "Southeast Asia",
    params: "Fajr 20°, Isha 18°",
    source: "Kementerian Agama Republik Indonesia (Kemenag) parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
  {
    id: "Russia",
    name: "Spiritual Administration of Muslims of Russia",
    note: "Used by the Spiritual Administration of Muslims of Russia. Elsewhere in Central Asia, follow your local mosque or use MWL.",
    group: "Russia and Central Asia",
    params: "Fajr 16°, Isha 15°",
    source: "Spiritual Administration of Muslims of Russia parameters, listed in the AlAdhan method reference",
    sourceUrl: "https://aladhan.com/calculation-methods",
  },
];

export const CALC_METHOD_BY_ID: Record<string, CalcMethod> = Object.fromEntries(
  CALC_METHODS.map((method) => [method.id, method]),
);

export const COUNTRY_METHOD: Record<string, string> = {
  "United States": "NorthAmerica",
  Canada: "FCNACanada",
  "Saudi Arabia": "UmmAlQura",
  "United Arab Emirates": "Dubai",
  Kuwait: "Kuwait",
  Qatar: "Qatar",
  Egypt: "Egyptian",
  Morocco: "Morocco",
  Algeria: "Algeria",
  Tunisia: "Tunisia",
  Pakistan: "Karachi",
  India: "Karachi",
  Bangladesh: "Karachi",
  Afghanistan: "Karachi",
  Nepal: "Karachi",
  "Sri Lanka": "Karachi",
  Singapore: "Singapore",
  Malaysia: "JAKIM",
  Indonesia: "Kemenag",
  Turkey: "Turkey",
  "Türkiye": "Turkey",
  Iran: "Tehran",
  "United Kingdom": "MoonsightingCommittee",
  Russia: "Russia",
  "South Africa": "MuslimWorldLeague",
  Australia: "MuslimWorldLeague",
  "New Zealand": "MuslimWorldLeague",
};

export const COUNTRY_METHOD_NOTE: Record<string, string> = {
  "United States": "The Fiqh Council of North America suggests 15° for the USA.",
  Canada: "The Fiqh Council of North America suggests 13° for Canada.",
  "United Kingdom": "Moonsighting Committee is widely used in the UK, but local mosques vary.",
  "South Africa": "MWL is used by SANHA and many South African ulama bodies. Hanafi congregations may follow Karachi with Hanafi Asr. Follow your local masjid.",
  Australia: "No single national method is prescribed. MWL is widely used, and local mosques vary.",
  "New Zealand": "No single national method is prescribed. MWL is widely used, and local mosques vary.",
};

export function recommendedMethodForCountry(country?: string): { methodId: string; note: string } {
  const name = (country || "").trim();
  const mapped = name ? COUNTRY_METHOD[name] : undefined;
  if (mapped) {
    const method = CALC_METHOD_BY_ID[mapped];
    const note = COUNTRY_METHOD_NOTE[name] || (method ? `${method.name}: ${method.params}. ${method.note}` : "Follow your local mosque when it differs.");
    return { methodId: mapped, note };
  }
  return {
    methodId: "MuslimWorldLeague",
    note: name
      ? `No single national method is listed for ${name}. MWL is a common default, so follow your local mosque when it differs.`
      : "MWL is a common default. Set your city and follow your local mosque when it differs.",
  };
}

export interface RegionGuidance {
  region: string;
  text: string;
}

export const CALC_REGION_GUIDANCE: RegionGuidance[] = [
  {
    region: "North America",
    text: "The Fiqh Council of North America suggests 15° for the USA and 13° for Canada. ISNA (15°) and Moonsighting Committee are also widely followed.",
  },
  {
    region: "Europe",
    text: "MWL (18° / 17°) and Moonsighting Committee are widely used. Diyanet is common in Turkish communities and UOIF in France. Local mosques vary, especially at high latitudes.",
  },
  {
    region: "Middle East",
    text: "Saudi Arabia uses Umm al-Qura, the UAE uses Dubai, Kuwait and Qatar have their own parameters, and Iran uses Tehran. Follow your local authority.",
  },
  {
    region: "North Africa",
    text: "Egypt uses the Egyptian General Authority (19.5° / 17.5°). Morocco, Algeria and Tunisia have national timetable parameters. The official city timetables remain the reference.",
  },
  {
    region: "South Asia",
    text: "Karachi (18° / 18°) is widely used in Pakistan, India, Bangladesh and Afghanistan. Most Hanafi communities also use the later Hanafi Asr.",
  },
  {
    region: "Southeast Asia",
    text: "Singapore uses MUIS (20° / 18°), Malaysia uses JAKIM (18° / 18° since 2020), and Indonesia uses Kemenag (20° / 18°).",
  },
  {
    region: "Africa",
    text: "In South Africa, MWL is used by SANHA and many ulama bodies. Hanafi congregations may follow Karachi with Hanafi Asr and a small Maghrib safety margin. Elsewhere, follow your local mosque.",
  },
  {
    region: "Oceania",
    text: "Australia and New Zealand have no single national method. MWL is widely used, and local mosques may follow another method.",
  },
  {
    region: "Latin America",
    text: "No single method is prescribed. MWL and ISNA are both used; follow your local mosque.",
  },
  {
    region: "Russia and Central Asia",
    text: "Russia's Spiritual Administration uses 16° / 15°. Elsewhere in Central Asia, MWL or the local mosque is common.",
  },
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
