export type PrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
export type PrayerStatus = "ontime" | "jamaah" | "qada" | "missed";

export interface GeoLocation {
  lat: number;
  lng: number;
  label: string;
  city?: string;
  country?: string;
  timeZone?: string;
}

export type ThemeChoice = "light" | "dark" | "system";
export type Madhab = "shafi" | "hanafi" | "maliki" | "hanbali";
export type Sex = "male" | "female" | "";
export interface Settings {
  name: string;
  language: string;
  sex: Sex;
  theme: ThemeChoice;
  translit: boolean;
  translation: boolean;
  arabicFontSize: number;
  reciterId: string;
  location: GeoLocation | null;
  method: string;
  madhab: Madhab;
  prayerReminders: boolean;
  prayerLogReminders: boolean;
  prayerLogTime: string;
  preMinutes: number;
  adhkarReminders: boolean;
  morningTime: string;
  eveningTime: string;
  calendarReminders: boolean;
  notifyName: boolean;
  quietHours: boolean;
  quietStart: string;
  quietEnd: string;
  dashboardWidgets: string[];
  hijriOffset: number;
  reduceMotion: boolean;
  widgetTemplate: string;
}

export interface LastRead {
  surah: number;
  ayah: number;
  global: number;
  at: string;
}

export interface QuranState {
  lastRead: LastRead | null;
  readAyahs: number[];
  dailyGoal: number;
  logs: Record<string, number>;
}

export interface MemRevision {
  due: string;
  interval: number;
  streak: number;
}

export interface MemPlan {
  id: string;
  title: string;
  surahId: number;
  fromAyah: number;
  toAyah: number;
  dailyTarget: number;
  createdAt: string;
  completed: number[];
  revision: Record<string, MemRevision>;
}

export interface MemEvent {
  id: string;
  type: "memorize" | "review" | "plan";
  planId: string;
  global?: number;
  remembered?: boolean;
  at: string;
}

export interface MemorizeState {
  plans: MemPlan[];
  history: MemEvent[];
  notes: Record<string, string>;
}

export interface AdhkarState {
  counts: Record<string, Record<string, number>>;
  done: Record<string, string[]>;
}

export interface LearningState {
  completed: string[];
  history: { id: string; kind: string; at: string }[];
}

export type SavedType =
  | "ayah"
  | "word"
  | "hadith"
  | "dua"
  | "adhkar"
  | "lesson"
  | "book"
  | "audio"
  | "note"
  | "tajweed"
  | "hajj"
  | "terminology";

export interface SavedItem {
  id: string;
  type: SavedType;
  title: string;
  subtitle?: string;
  snippet?: string;
  href?: string;
  arabic?: string;
  audio?: boolean;
  addedAt: string;
}

export interface LibraryFolder {
  id: string;
  name: string;
  color: string;
  itemIds: string[];
  createdAt: string;
}

export interface LibraryState {
  saved: SavedItem[];
  folders: LibraryFolder[];
}

export interface QuizAttempt {
  quizId: string;
  score: number;
  total: number;
  at: string;
}

export interface CalendarState {
  fastingLog: Record<string, boolean>;
  reminders: string[];
}

export type PeriodFlow = "period" | "spotting";

export interface PeriodState {
  days: Record<string, PeriodFlow>;
  cycleLength: number;
  periodLength: number;
}

export interface CloudState {
  userId: string | null;
  email: string | null;
  name: string | null;
  role: "guest" | "user" | "admin";
  ownerId: string | null;
  lastSyncAt: string | null;
  syncStatus: "off" | "idle" | "syncing" | "error";
  syncError: string | null;
  updatedAt: number;
}

export interface AppState {
  updatedAt: number;
  settings: Settings;
  prayers: Record<string, Partial<Record<PrayerKey, PrayerStatus>>>;
  prayerTracking: { since: string; autoMissed: Record<string, PrayerKey[]> };
  quran: QuranState;
  memorize: MemorizeState;
  adhkar: AdhkarState;
  learning: LearningState;
  library: LibraryState;
  quizzes: { attempts: QuizAttempt[] };
  calendar: CalendarState;
  period: PeriodState;
  hajj: { checklist: Record<string, boolean> };
  cloud: CloudState;
  onboarded: boolean;
}

/* ---------- data shapes ---------- */

export interface QuranChapter {
  id: number;
  name: string;
  translitName: string;
  meaning: string;
  type: string;
  total: number;
  startGlobal: number;
  endGlobal: number;
}

export interface QuranVerse {
  n: number;
  global: number;
  ar: string;
  translit: string;
  en: string;
  footnotes?: string;
}

export interface QuranSurah extends Omit<QuranChapter, "startGlobal" | "endGlobal"> {
  startGlobal: number;
  endGlobal: number;
  basmala: string | null;
  verses: QuranVerse[];
}

/** [Arabic word, transliteration, English meaning] */
export type QuranWord = [ar: string, translit: string, meaning: string];

export interface QuranWordsFile {
  surah: number;
  edition: string;
  verses: Record<string, QuranWord[]>;
}

export interface Reciter {
  id: string;
  name: string;
  style: string;
  url: string;
}

export interface QuranIndex {
  chapters: QuranChapter[];
  totalVerses: number;
  translation: { id: string; name: string; note: string };
  transliteration: { id: string; name: string; note: string };
  arabic: { id: string; name: string; note: string };
  tafsir: { id: string; name: string };
  reciters: Reciter[];
}

export interface TafsirFile {
  surah: number;
  edition: string;
  verses: { n: number; text: string }[];
}

export interface AdhkarCategory {
  id: string;
  name: string;
  description: string;
  count: number;
}

export interface AdhkarItem {
  id: string;
  sourceId: number;
  kind: "dhikr" | "dua";
  title: string;
  titleAr: string;
  arabic: string;
  transliteration: string;
  translation: string;
  reference: string;
  categories: string[];
  sourceGroup: string;
  qpcHafs?: boolean;
  topic?: string;
  count: number;
  countNote: string;
  when: string;
  grading: string;
  reviewStatus: string;
}

export interface AdhkarFile {
  total: number;
  categories: AdhkarCategory[];
  items: AdhkarItem[];
  source: { name: string; url: string; license: string; note: string };
}

export interface AdhkarAudioEntry {
  url: string;
  kind: "recitation" | "quran";
  label: string;
  source: string;
}

export interface AdhkarAudioFile {
  generatedAt: string;
  source: { name: string; url: string; licence: string; quranAudio: string; masnunUrl?: string; matching?: string };
  counts: { total: number; recitations: number; quran: number; deviceVoice: number; opendua?: number; masnun?: number };
  items: Record<string, AdhkarAudioEntry>;
}

export interface Hadith {
  id: string;
  seq: number;
  sourceId: number | string;
  collection: string;
  bookNo: string;
  book: string;
  bookLabel: string;
  chapter: string;
  chapterSource: string;
  reference: string;
  inBook: string;
  grade: string;
  arabic: string;
  english: string;
}

export interface HadithCollectionMeta {
  id: string;
  name: string;
  arabicName: string;
  description: string;
  count: number;
  bookCount: number;
  file: string;
}

export interface HadithIndex {
  total: number;
  collections: HadithCollectionMeta[];
  source: { name: string; url: string; note: string };
}

export interface HadithCollectionFile {
  id: string;
  name: string;
  arabicName: string;
  description: string;
  source: string;
  books: { name: string; count: number }[];
  hadiths: Hadith[];
}

/* ---------- authored content shapes ---------- */

export interface LessonSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface Lesson {
  id: string;
  categoryId: string;
  title: string;
  summary: string;
  level: "Foundation" | "Intermediate" | "Advanced";
  minutes: number;
  sections: LessonSection[];
  quranRefs: string[];
  references: string[];
  reviewStatus: "pending" | "approved";
  reviewer?: string;
}

export interface LearningCategory {
  id: string;
  name: string;
  arabicName: string;
  description: string;
  tint: string;
}

export interface TajweedExample {
  ref: string;
  note: string;
}

export interface TajweedLesson {
  id: string;
  order: number;
  title: string;
  arabicTitle: string;
  summary: string;
  minutes: number;
  level: "Foundation" | "Intermediate";
  sections: LessonSection[];
  examples: TajweedExample[];
  references: string[];
  reviewStatus: "pending" | "approved";
  reviewer?: string;
}

export interface GuideStep {
  id: string;
  title: string;
  arabicTitle?: string;
  day?: string;
  summary: string;
  body: string;
  checklist: string[];
  tips: string[];
  mistakes: string[];
  duas: { title: string; arabic: string; transliteration: string; translation: string; reference: string }[];
  mapX: number;
  mapY: number;
}

export interface PilgrimGuide {
  id: "hajj" | "umrah";
  title: string;
  arabicTitle: string;
  subtitle: string;
  overview: string;
  preparation: { title: string; items: string[] }[];
  steps: GuideStep[];
  references: string[];
  reviewStatus: "pending" | "approved";
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  reference?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  minutes: number;
  questions: QuizQuestion[];
  reviewStatus: "pending" | "approved";
}

export interface TermEntry {
  term: string;
  arabic: string;
  definition: string;
  category: string;
}

export interface BookEntry {
  id: string;
  title: string;
  arabicTitle: string;
  author: string;
  description: string;
  sourceType: "hadith" | "adhkar" | "custom";
  collectionId?: string;
  chapterLabel: string;
  note: string;
}

/* ---------- cloud overrides ---------- */

export interface ContentItemRow {
  id: string;
  kind: string;
  item_id: string;
  title: string;
  data: Record<string, unknown>;
  status: "draft" | "in_review" | "published" | "archived";
  review_note: string | null;
  reviewed_by: string | null;
  updated_by: string | null;
  updated_at: string;
}
