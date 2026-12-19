"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AppState,
  GeoLocation,
  LibraryFolder,
  Madhab,
  MemPlan,
  PeriodFlow,
  PrayerKey,
  PrayerStatus,
  QuizAttempt,
  SavedItem,
  Settings,
} from "./types";
import { addDaysKey, localDateKey, uid } from "./utils";
import { useEffect, useState } from "react";

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  language: "en",
  sex: "",
  theme: "light",
  translit: true,
  translation: true,
  arabicFontSize: 32,
  reciterId: "alafasy",
  location: null,
  method: "MuslimWorldLeague",
  madhab: "shafi",
  prayerReminders: false,
  prayerLogReminders: false,
  prayerLogTime: "23:00",
  preMinutes: 10,
  adhkarReminders: false,
  morningTime: "06:30",
  eveningTime: "18:30",
  calendarReminders: true,
  notifyName: true,
  quietHours: false,
  quietStart: "22:00",
  quietEnd: "06:00",
  dashboardWidgets: ["prayer", "routine", "activity", "calendar", "library", "continue", "learning"],
  hijriOffset: 0,
  reduceMotion: false,
  widgetTemplate: "emerald",
};

export const INITIAL_STATE: AppState = {
  updatedAt: 0,
  settings: DEFAULT_SETTINGS,
  prayers: {},
  prayerTracking: { since: "", autoMissed: {} },
  quran: { lastRead: null, readAyahs: [], dailyGoal: 5, logs: {} },
  memorize: { plans: [], history: [], notes: {} },
  adhkar: { counts: {}, done: {} },
  learning: { completed: [], history: [] },
  library: { saved: [], folders: [] },
  quizzes: { attempts: [] },
  calendar: { fastingLog: {}, reminders: [] },
  period: { days: {}, cycleLength: 28, periodLength: 5 },
  hajj: { checklist: {} },
  cloud: {
    userId: null,
    email: null,
    name: null,
    role: "guest",
    ownerId: null,
    lastSyncAt: null,
    syncStatus: "off",
    syncError: null,
    updatedAt: 0,
  },
  onboarded: false,
};

type SyncableData = Omit<AppState, "cloud" | "updatedAt">;

interface AppActions {
  setOnboarded: (value: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setLocation: (location: GeoLocation) => void;
  logPrayer: (date: string, prayer: PrayerKey, status: PrayerStatus | null) => void;
  logPrayerBulk: (entries: { date: string; key: PrayerKey }[], status: PrayerStatus) => void;
  reconcilePrayers: (todayKey: string) => void;
  recordQuranOpen: (surah: number, ayah: number, global: number) => void;
  markAyahRead: (global: number) => void;
  setQuranGoal: (goal: number) => void;
  toggleSaved: (item: Omit<SavedItem, "addedAt">) => void;
  removeSaved: (id: string) => void;
  createFolder: (name: string, color: string) => string;
  deleteFolder: (id: string) => void;
  toggleFolderItem: (folderId: string, savedId: string) => void;
  incrementAdhkar: (itemId: string) => void;
  resetAdhkarCount: (itemId: string) => void;
  toggleAdhkarDone: (categoryId: string) => void;
  toggleLessonComplete: (id: string, kind?: string) => void;
  createMemPlan: (input: { title?: string; surahId: number; fromAyah: number; toAyah: number; dailyTarget: number }) => string;
  deleteMemPlan: (id: string) => void;
  markMemorized: (planId: string, global: number) => void;
  reviewMem: (planId: string, global: number, remembered: boolean) => void;
  setMemNote: (global: number, note: string) => void;
  recordQuizAttempt: (attempt: QuizAttempt) => void;
  toggleFast: (date: string) => void;
  toggleCalendarReminder: (eventId: string) => void;
  setPeriodDay: (date: string, flow: PeriodFlow | null) => void;
  updatePeriodSettings: (patch: Partial<{ cycleLength: number; periodLength: number }>) => void;
  toggleHajjCheck: (key: string) => void;
  setCloud: (patch: Partial<AppState["cloud"]>) => void;
  replaceSyncableData: (remote: Partial<SyncableData> & { updatedAt?: number }) => void;
  resetAll: () => void;
}

const touch = () => Date.now();

export type AppStore = AppState & AppActions;

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      setOnboarded: (value) => set({ onboarded: value }),

      updateSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch }, updatedAt: touch() })),

      setLocation: (location) => set((state) => ({ settings: { ...state.settings, location }, updatedAt: touch() })),

      logPrayer: (date, prayer, status) =>
        set((state) => {
          const day = { ...(state.prayers[date] || {}) };
          if (status) day[prayer] = status;
          else delete day[prayer];
          const auto = { ...state.prayerTracking.autoMissed };
          const remaining = (auto[date] || []).filter((key) => key !== prayer);
          if (remaining.length) auto[date] = remaining;
          else delete auto[date];
          return {
            prayers: { ...state.prayers, [date]: day },
            prayerTracking: { ...state.prayerTracking, autoMissed: auto },
            updatedAt: touch(),
          };
        }),

      logPrayerBulk: (entries, status) =>
        set((state) => {
          if (!entries.length) return state;
          const prayers = { ...state.prayers };
          const auto = { ...state.prayerTracking.autoMissed };
          for (const entry of entries) {
            const day = { ...(prayers[entry.date] || {}) };
            day[entry.key] = status;
            prayers[entry.date] = day;
            const remaining = (auto[entry.date] || []).filter((key) => key !== entry.key);
            if (remaining.length) auto[entry.date] = remaining;
            else delete auto[entry.date];
          }
          return {
            prayers,
            prayerTracking: { ...state.prayerTracking, autoMissed: auto },
            updatedAt: touch(),
          };
        }),

      reconcilePrayers: (todayKey) =>
        set((state) => {
          const keys: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
          const loggedDates = Object.keys(state.prayers).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
          const since = state.prayerTracking.since && /^\d{4}-\d{2}-\d{2}$/.test(state.prayerTracking.since)
            ? state.prayerTracking.since
            : loggedDates[0] || todayKey;
          const yesterday = addDaysKey(todayKey, -1);
          if (since > yesterday) {
            if (state.prayerTracking.since === since) return state;
            return { prayerTracking: { ...state.prayerTracking, since }, updatedAt: touch() };
          }
          const prayers = { ...state.prayers };
          const auto = { ...state.prayerTracking.autoMissed };
          let changed = false;
          let date = since;
          let guard = 0;
          while (date <= yesterday && guard < 4000) {
            const existing = prayers[date] || {};
            const day = { ...existing };
            let dayChanged = false;
            const autoSet = new Set(auto[date] || []);
            for (const key of keys) {
              if (!day[key]) {
                day[key] = "missed";
                autoSet.add(key);
                dayChanged = true;
              }
            }
            if (dayChanged) {
              prayers[date] = day;
              auto[date] = Array.from(autoSet);
              changed = true;
            }
            date = addDaysKey(date, 1);
            guard += 1;
          }
          if (!changed && state.prayerTracking.since === since) return state;
          return {
            prayers,
            prayerTracking: { since, autoMissed: auto },
            updatedAt: changed ? touch() : state.updatedAt,
          };
        }),

      recordQuranOpen: (surah, ayah, global) =>
        set((state) => ({
          quran: {
            ...state.quran,
            lastRead: { surah, ayah, global, at: new Date().toISOString() },
          },
          updatedAt: touch(),
        })),

      markAyahRead: (global) =>
        set((state) => {
          if (state.quran.readAyahs.includes(global)) return state;
          const today = localDateKey();
          return {
            quran: {
              ...state.quran,
              readAyahs: [...state.quran.readAyahs, global],
              logs: { ...state.quran.logs, [today]: (state.quran.logs[today] || 0) + 1 },
            },
            updatedAt: touch(),
          };
        }),

      setQuranGoal: (goal) =>
        set((state) => ({ quran: { ...state.quran, dailyGoal: Math.max(1, Math.min(100, goal)) }, updatedAt: touch() })),

      toggleSaved: (item) =>
        set((state) => {
          const exists = state.library.saved.some((entry) => entry.id === item.id);
          if (exists) {
            return {
              library: {
                ...state.library,
                saved: state.library.saved.filter((entry) => entry.id !== item.id),
                folders: state.library.folders.map((folder) => ({
                  ...folder,
                  itemIds: folder.itemIds.filter((sid) => sid !== item.id),
                })),
              },
              updatedAt: touch(),
            };
          }
          const saved: SavedItem = { ...item, addedAt: new Date().toISOString() };
          return {
            library: { ...state.library, saved: [saved, ...state.library.saved] },
            updatedAt: touch(),
          };
        }),

      removeSaved: (id) =>
        set((state) => ({
          library: {
            ...state.library,
            saved: state.library.saved.filter((entry) => entry.id !== id),
            folders: state.library.folders.map((folder) => ({
              ...folder,
              itemIds: folder.itemIds.filter((sid) => sid !== id),
            })),
          },
          updatedAt: touch(),
        })),

      createFolder: (name, color) => {
        const id = uid("folder");
        const folder: LibraryFolder = {
          id,
          name: name.trim() || "New folder",
          color,
          itemIds: [],
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          library: { ...state.library, folders: [...state.library.folders, folder] },
          updatedAt: touch(),
        }));
        return id;
      },

      deleteFolder: (id) =>
        set((state) => ({
          library: { ...state.library, folders: state.library.folders.filter((folder) => folder.id !== id) },
          updatedAt: touch(),
        })),

      toggleFolderItem: (folderId, savedId) =>
        set((state) => ({
          library: {
            ...state.library,
            folders: state.library.folders.map((folder) =>
              folder.id === folderId
                ? {
                    ...folder,
                    itemIds: folder.itemIds.includes(savedId)
                      ? folder.itemIds.filter((sid) => sid !== savedId)
                      : [...folder.itemIds, savedId],
                  }
                : folder,
            ),
          },
          updatedAt: touch(),
        })),

      incrementAdhkar: (itemId) =>
        set((state) => {
          const today = localDateKey();
          const day = state.adhkar.counts[today] || {};
          return {
            adhkar: {
              ...state.adhkar,
              counts: { ...state.adhkar.counts, [today]: { ...day, [itemId]: (day[itemId] || 0) + 1 } },
            },
            updatedAt: touch(),
          };
        }),

      resetAdhkarCount: (itemId) =>
        set((state) => {
          const today = localDateKey();
          const day = { ...(state.adhkar.counts[today] || {}) };
          delete day[itemId];
          return {
            adhkar: { ...state.adhkar, counts: { ...state.adhkar.counts, [today]: day } },
            updatedAt: touch(),
          };
        }),

      toggleAdhkarDone: (categoryId) =>
        set((state) => {
          const today = localDateKey();
          const done = state.adhkar.done[today] || [];
          const next = done.includes(categoryId) ? done.filter((id) => id !== categoryId) : [...done, categoryId];
          return {
            adhkar: { ...state.adhkar, done: { ...state.adhkar.done, [today]: next } },
            updatedAt: touch(),
          };
        }),

      toggleLessonComplete: (id, kind = "lesson") =>
        set((state) => {
          if (state.learning.completed.includes(id)) {
            return {
              learning: { ...state.learning, completed: state.learning.completed.filter((item) => item !== id) },
              updatedAt: touch(),
            };
          }
          return {
            learning: {
              completed: [...state.learning.completed, id],
              history: [{ id, kind, at: new Date().toISOString() }, ...state.learning.history].slice(0, 200),
            },
            updatedAt: touch(),
          };
        }),

      createMemPlan: (input) => {
        const id = uid("plan");
        const plan: MemPlan = {
          id,
          title: input.title?.trim() || `Surah plan`,
          surahId: input.surahId,
          fromAyah: input.fromAyah,
          toAyah: input.toAyah,
          dailyTarget: Math.max(1, input.dailyTarget),
          createdAt: new Date().toISOString(),
          completed: [],
          revision: {},
        };
        set((state) => ({
          memorize: {
            ...state.memorize,
            plans: [plan, ...state.memorize.plans],
            history: [
              { id: uid("evt"), type: "plan" as const, planId: id, at: new Date().toISOString() },
              ...state.memorize.history,
            ].slice(0, 400),
          },
          updatedAt: touch(),
        }));
        return id;
      },

      deleteMemPlan: (id) =>
        set((state) => ({
          memorize: { ...state.memorize, plans: state.memorize.plans.filter((plan) => plan.id !== id) },
          updatedAt: touch(),
        })),

      markMemorized: (planId, global) =>
        set((state) => {
          const now = new Date().toISOString();
          const today = localDateKey();
          return {
            memorize: {
              ...state.memorize,
              plans: state.memorize.plans.map((plan) => {
                if (plan.id !== planId || plan.completed.includes(global)) return plan;
                return {
                  ...plan,
                  completed: [...plan.completed, global],
                  revision: {
                    ...plan.revision,
                    [String(global)]: { due: addDaysKey(today, 1), interval: 1, streak: 0 },
                  },
                };
              }),
              history: [
                { id: uid("evt"), type: "memorize" as const, planId, global, at: now },
                ...state.memorize.history,
              ].slice(0, 400),
            },
            updatedAt: touch(),
          };
        }),

      reviewMem: (planId, global, remembered) =>
        set((state) => {
          const now = new Date().toISOString();
          const today = localDateKey();
          return {
            memorize: {
              ...state.memorize,
              plans: state.memorize.plans.map((plan) => {
                if (plan.id !== planId) return plan;
                const current = plan.revision[String(global)] || { due: today, interval: 0, streak: 0 };
                const nextInterval = remembered ? Math.min(60, current.interval <= 0 ? 2 : current.interval * 2) : 1;
                return {
                  ...plan,
                  revision: {
                    ...plan.revision,
                    [String(global)]: {
                      due: addDaysKey(today, nextInterval),
                      interval: nextInterval,
                      streak: remembered ? current.streak + 1 : 0,
                    },
                  },
                };
              }),
              history: [
                { id: uid("evt"), type: "review" as const, planId, global, remembered, at: now },
                ...state.memorize.history,
              ].slice(0, 400),
            },
            updatedAt: touch(),
          };
        }),

      setMemNote: (global, note) =>
        set((state) => {
          const notes = { ...state.memorize.notes };
          if (note.trim()) notes[String(global)] = note;
          else delete notes[String(global)];
          return { memorize: { ...state.memorize, notes }, updatedAt: touch() };
        }),

      recordQuizAttempt: (attempt) =>
        set((state) => ({
          quizzes: { attempts: [attempt, ...state.quizzes.attempts].slice(0, 100) },
          updatedAt: touch(),
        })),

      toggleFast: (date) =>
        set((state) => {
          const next = { ...state.calendar.fastingLog };
          if (next[date]) delete next[date];
          else next[date] = true;
          return { calendar: { ...state.calendar, fastingLog: next }, updatedAt: touch() };
        }),

      toggleCalendarReminder: (eventId) =>
        set((state) => {
          const has = state.calendar.reminders.includes(eventId);
          return {
            calendar: {
              ...state.calendar,
              reminders: has
                ? state.calendar.reminders.filter((id) => id !== eventId)
                : [...state.calendar.reminders, eventId],
            },
            updatedAt: touch(),
          };
        }),

      setPeriodDay: (date, flow) =>
        set((state) => {
          const days = { ...state.period.days };
          if (flow) days[date] = flow;
          else delete days[date];
          return { period: { ...state.period, days }, updatedAt: touch() };
        }),

      updatePeriodSettings: (patch) =>
        set((state) => ({ period: { ...state.period, ...patch }, updatedAt: touch() })),

      toggleHajjCheck: (key) =>
        set((state) => {
          const next = { ...state.hajj.checklist };
          if (next[key]) delete next[key];
          else next[key] = true;
          return { hajj: { checklist: next }, updatedAt: touch() };
        }),

      setCloud: (patch) => set((state) => ({ cloud: { ...state.cloud, ...patch } })),

      replaceSyncableData: (remote) =>
        set((state) => ({
          settings: { ...DEFAULT_SETTINGS, ...(remote.settings || {}) },
          prayers: remote.prayers || {},
          prayerTracking: { ...INITIAL_STATE.prayerTracking, ...(remote.prayerTracking || {}) },
          quran: { ...INITIAL_STATE.quran, ...(remote.quran || {}) },
          memorize: { ...INITIAL_STATE.memorize, ...(remote.memorize || {}) },
          adhkar: { ...INITIAL_STATE.adhkar, ...(remote.adhkar || {}) },
          learning: { ...INITIAL_STATE.learning, ...(remote.learning || {}) },
          library: { ...INITIAL_STATE.library, ...(remote.library || {}) },
          quizzes: { ...INITIAL_STATE.quizzes, ...(remote.quizzes || {}) },
          calendar: { ...INITIAL_STATE.calendar, ...(remote.calendar || {}) },
          period: { ...INITIAL_STATE.period, ...(remote.period || {}) },
          hajj: { ...INITIAL_STATE.hajj, ...(remote.hajj || {}) },
          onboarded: remote.onboarded ?? state.onboarded,
          updatedAt: remote.updatedAt || touch(),
        })),

      resetAll: () =>
        set({
          ...INITIAL_STATE,
          settings: DEFAULT_SETTINGS,
          cloud: { ...INITIAL_STATE.cloud, syncStatus: "off" },
          updatedAt: touch(),
        }),
    }),
    {
      name: "deen-state-v1",
      version: 6,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      migrate: (persisted: unknown, version: number) => {
        const state = (persisted || {}) as Partial<AppStore>;
        if (!state.settings) return state as AppStore;
        const settings = { ...DEFAULT_SETTINGS, ...state.settings };
        if (version < 3) {
          settings.name = typeof state.settings.name === "string" ? state.settings.name : "";
          settings.dashboardWidgets = Array.isArray(state.settings.dashboardWidgets)
            ? state.settings.dashboardWidgets.filter((id) => id !== "slideshow")
            : DEFAULT_SETTINGS.dashboardWidgets;
          settings.widgetTemplate = "emerald";
        }
        if (version < 4) {
          settings.widgetTemplate = typeof state.settings.widgetTemplate === "string" ? state.settings.widgetTemplate : "emerald";
        }
        const madhabs: Madhab[] = ["shafi", "hanafi", "maliki", "hanbali"];
        if (!madhabs.includes(settings.madhab as Madhab)) settings.madhab = "shafi";
        if (settings.sex !== "male" && settings.sex !== "female") settings.sex = "";
        if (!["en", "ur", "ar", "es", "hi", "fr", "it", "bn"].includes(settings.language)) settings.language = "en";
        if (typeof settings.prayerLogReminders !== "boolean") settings.prayerLogReminders = DEFAULT_SETTINGS.prayerLogReminders;
        if (typeof settings.prayerLogTime !== "string" || !/^\d{2}:\d{2}$/.test(settings.prayerLogTime)) settings.prayerLogTime = DEFAULT_SETTINGS.prayerLogTime;
        const loggedDates = Object.keys(state.prayers || {}).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
        const tracking = state.prayerTracking && typeof state.prayerTracking === "object"
          ? state.prayerTracking
          : { since: loggedDates[0] || localDateKey(), autoMissed: {} };
        return {
          ...state,
          settings,
          prayerTracking: {
            since: typeof tracking.since === "string" && tracking.since ? tracking.since : loggedDates[0] || localDateKey(),
            autoMissed: tracking.autoMissed && typeof tracking.autoMissed === "object" ? tracking.autoMissed : {},
          },
          period: { ...INITIAL_STATE.period, ...(state.period || {}) },
        } as AppStore;
      },
    },
  ),
);

export function getSyncableData(): SyncableData {
  const state = useAppStore.getState();
  return {
    settings: state.settings,
    prayers: state.prayers,
    prayerTracking: state.prayerTracking,
    quran: state.quran,
    memorize: state.memorize,
    adhkar: state.adhkar,
    learning: state.learning,
    library: state.library,
    quizzes: state.quizzes,
    calendar: state.calendar,
    period: state.period,
    hajj: state.hajj,
    onboarded: state.onboarded,
  };
}

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let active = true;
    const done = () => {
      if (active) setHydrated(true);
    };
    if (useAppStore.persist.hasHydrated()) done();
    const unsubscribe = useAppStore.persist.onFinishHydration(done);
    void useAppStore.persist.rehydrate();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  return hydrated;
}

export function useTodayKey(): string {
  const [today, setToday] = useState(() => localDateKey());
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDateKey()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return today;
}
