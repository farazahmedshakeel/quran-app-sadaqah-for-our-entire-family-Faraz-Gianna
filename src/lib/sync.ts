"use client";

import type { User } from "@supabase/supabase-js";
import { getSyncableData, useAppStore, type AppStore } from "./store";
import { isCloudConfigured, supabase, type Profile } from "./supabase";
import type { LibraryFolder, MemEvent, MemPlan, SavedItem } from "./types";

export type SyncableData = ReturnType<typeof getSyncableData>;
export type SyncPayload = SyncableData & { updatedAt: number };

function union<T>(a: T[], b: T[], key: (item: T) => string): T[] {
  const map = new Map<string, T>();
  for (const item of [...a, ...b]) map.set(key(item), item);
  return Array.from(map.values());
}

function maxMap(a: Record<string, number> = {}, b: Record<string, number> = {}): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] || 0, value);
  return out;
}

/** Merge guest progress on this device with existing cloud data on first sign in. */
export function mergeForFirstLogin(local: SyncableData, remote: SyncPayload): SyncPayload {
  const saved = union<SavedItem>(local.library.saved, remote.library.saved || [], (item) => item.id);
  const foldersMap = new Map<string, LibraryFolder>();
  for (const folder of [...(remote.library.folders || []), ...local.library.folders]) {
    const existing = foldersMap.get(folder.id);
    if (existing) {
      foldersMap.set(folder.id, { ...existing, ...folder, itemIds: Array.from(new Set([...existing.itemIds, ...folder.itemIds])) });
    } else {
      foldersMap.set(folder.id, folder);
    }
  }

  const prayers: SyncableData["prayers"] = { ...(remote.prayers || {}) };
  for (const [date, log] of Object.entries(local.prayers)) {
    prayers[date] = { ...(prayers[date] || {}), ...log };
  }

  const lastReadCandidates = [local.quran.lastRead, remote.quran?.lastRead].filter(Boolean) as NonNullable<SyncableData["quran"]["lastRead"]>[];
  const lastRead = lastReadCandidates.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())[0] || null;

  const adhkarCounts: SyncableData["adhkar"]["counts"] = {};
  for (const source of [remote.adhkar?.counts || {}, local.adhkar.counts]) {
    for (const [date, day] of Object.entries(source)) {
      adhkarCounts[date] = { ...maxMap(adhkarCounts[date], day) };
    }
  }
  const adhkarDone: SyncableData["adhkar"]["done"] = {};
  for (const source of [remote.adhkar?.done || {}, local.adhkar.done]) {
    for (const [date, ids] of Object.entries(source)) {
      adhkarDone[date] = Array.from(new Set([...(adhkarDone[date] || []), ...ids]));
    }
  }

  const plansMap = new Map<string, MemPlan>();
  for (const plan of [...(remote.memorize?.plans || []), ...local.memorize.plans]) {
    const existing = plansMap.get(plan.id);
    if (!existing) plansMap.set(plan.id, plan);
    else {
      const completed = Array.from(new Set([...existing.completed, ...plan.completed]));
      const revision = { ...existing.revision, ...plan.revision };
      plansMap.set(plan.id, { ...existing, ...plan, completed, revision });
    }
  }

  const plans = Array.from(plansMap.values());
  const merged: SyncPayload = {
    settings: { ...(remote.settings || {}), ...local.settings },
    prayers,
    quran: {
      lastRead,
      readAyahs: Array.from(new Set([...(remote.quran?.readAyahs || []), ...local.quran.readAyahs])),
      dailyGoal: local.quran.dailyGoal || remote.quran?.dailyGoal || 5,
      logs: (() => {
        const logs = { ...(remote.quran?.logs || {}) };
        for (const [date, count] of Object.entries(local.quran.logs)) logs[date] = Math.max(logs[date] || 0, count);
        return logs;
      })(),
    },
    memorize: {
      plans,
      history: union<MemEvent>(local.memorize.history, remote.memorize?.history || [], (item) => item.id).sort((a, b) => b.at.localeCompare(a.at)),
      notes: { ...(remote.memorize?.notes || {}), ...local.memorize.notes },
    },
    adhkar: { counts: adhkarCounts, done: adhkarDone },
    learning: {
      completed: Array.from(new Set([...(remote.learning?.completed || []), ...local.learning.completed])),
      history: union(local.learning.history, remote.learning?.history || [], (item) => item.id).sort((a, b) => b.at.localeCompare(a.at)),
    },
    library: { saved, folders: Array.from(foldersMap.values()) },
    quizzes: {
      attempts: union(local.quizzes.attempts, remote.quizzes?.attempts || [], (item) => `${item.quizId}|${item.at}`).sort((a, b) => b.at.localeCompare(a.at)),
    },
    calendar: {
      fastingLog: { ...(remote.calendar?.fastingLog || {}), ...local.calendar.fastingLog },
      reminders: Array.from(new Set([...(remote.calendar?.reminders || []), ...local.calendar.reminders])),
    },
    hajj: { checklist: { ...(remote.hajj?.checklist || {}), ...local.hajj.checklist } },
    onboarded: Boolean(local.onboarded || remote.onboarded),
    updatedAt: Date.now(),
  };
  return merged;
}

function requireClient() {
  if (!supabase || !isCloudConfigured) throw new Error("Cloud sync is not configured for this build.");
  return supabase;
}

export async function fetchRemote(userId: string): Promise<{ data: SyncPayload | null; updatedAt: number } | null> {
  const client = requireClient();
  const { data, error } = await client.from("user_data").select("data, updated_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const payload = data.data as SyncPayload | null;
  const ms = payload?.updatedAt || (data.updated_at ? Date.parse(data.updated_at as string) : 0);
  return { data: payload, updatedAt: ms };
}

export async function pushRemote(userId: string, payload: SyncPayload): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("user_data").upsert(
    {
      user_id: userId,
      data: payload,
      updated_at: new Date(payload.updatedAt).toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
}

function nameFor(user: User, profile?: Profile | null): string {
  return profile?.display_name || (user.user_metadata?.display_name as string | undefined) || user.email?.split("@")[0] || "Friend";
}

export async function syncOnLogin(user: User, profile?: Profile | null): Promise<void> {
  const store = useAppStore.getState();
  store.setCloud({ syncStatus: "syncing", syncError: null, userId: user.id, email: user.email || null, name: nameFor(user, profile) });
  try {
    const remote = await fetchRemote(user.id);
    const local = useAppStore.getState();
    let payload: SyncPayload;
    if (remote?.data) {
      if (local.cloud.ownerId !== user.id) {
        // First sign in on this device. Merge local guest progress with the cloud account.
        payload = local.updatedAt > 0 ? mergeForFirstLogin(getSyncableData(), remote.data) : { ...remote.data, updatedAt: Date.now() };
        useAppStore.getState().replaceSyncableData(payload);
        await pushRemote(user.id, payload);
      } else if (local.updatedAt > remote.updatedAt) {
        payload = { ...getSyncableData(), updatedAt: local.updatedAt };
        await pushRemote(user.id, payload);
      } else {
        useAppStore.getState().replaceSyncableData(remote.data);
        payload = remote.data;
      }
    } else {
      payload = { ...getSyncableData(), updatedAt: Date.now() };
      await pushRemote(user.id, payload);
    }
    useAppStore.getState().setCloud({
      userId: user.id,
      email: user.email || null,
      name: nameFor(user, profile),
      role: profile?.role === "admin" ? "admin" : "user",
      ownerId: user.id,
      lastSyncAt: new Date().toISOString(),
      syncStatus: "idle",
      syncError: null,
    });
  } catch (error) {
    useAppStore.getState().setCloud({
      syncStatus: "error",
      syncError: error instanceof Error ? error.message : "Sync failed.",
    });
  }
}

export async function autoPush(user: User): Promise<void> {
  const state = useAppStore.getState();
  if (!state.cloud.userId || state.cloud.ownerId !== user.id || state.updatedAt <= 0) return;
  if (state.cloud.syncStatus === "syncing") return;
  state.setCloud({ syncStatus: "syncing", syncError: null });
  try {
    const payload: SyncPayload = { ...getSyncableData(), updatedAt: state.updatedAt };
    await pushRemote(user.id, payload);
    useAppStore.getState().setCloud({ syncStatus: "idle", lastSyncAt: new Date().toISOString(), syncError: null });
  } catch (error) {
    useAppStore.getState().setCloud({ syncStatus: "error", syncError: error instanceof Error ? error.message : "Sync failed." });
  }
}

export async function syncOnResume(user: User): Promise<void> {
  const state = useAppStore.getState();
  if (!state.cloud.userId || state.cloud.ownerId !== user.id) return;
  try {
    const remote = await fetchRemote(user.id);
    if (!remote?.data) {
      await autoPush(user);
      return;
    }
    if (remote.updatedAt > state.updatedAt) {
      state.replaceSyncableData(remote.data);
      useAppStore.getState().setCloud({ lastSyncAt: new Date().toISOString(), syncStatus: "idle", syncError: null });
    } else if (state.updatedAt > remote.updatedAt) {
      await autoPush(user);
    }
  } catch (error) {
    useAppStore.getState().setCloud({ syncStatus: "error", syncError: error instanceof Error ? error.message : "Sync failed." });
  }
}

export async function manualSync(user: User): Promise<{ ok: boolean; message: string }> {
  const state = useAppStore.getState();
  state.setCloud({ syncStatus: "syncing", syncError: null });
  try {
    const remote = await fetchRemote(user.id);
    if (!remote?.data) {
      await autoPush(user);
      return { ok: true, message: "Your data is now stored in your account." };
    }
    if (remote.updatedAt > state.updatedAt) {
      useAppStore.getState().replaceSyncableData(remote.data);
      useAppStore.getState().setCloud({ lastSyncAt: new Date().toISOString(), syncStatus: "idle" });
      return { ok: true, message: "Cloud changes were loaded on this device." };
    }
    await autoPush(user);
    return { ok: true, message: "This device is up to date. Changes were sent to your account." };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    useAppStore.getState().setCloud({ syncStatus: "error", syncError: message });
    return { ok: false, message };
  }
}

export async function signOutCloud(): Promise<void> {
  if (supabase) await supabase.auth.signOut().catch(() => undefined);
  useAppStore.getState().setCloud({
    userId: null,
    email: null,
    name: null,
    role: "guest",
    ownerId: null,
    lastSyncAt: null,
    syncStatus: "off",
    syncError: null,
  });
}

export async function loadProfileRecord(user: User): Promise<Profile | null> {
  const client = requireClient();
  const { data, error } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  return (data as Profile) || null;
}

export function exportAccountState(state: AppStore) {
  return {
    prayers: state.prayers,
    quran: { lastRead: state.quran.lastRead, readAyahsCount: state.quran.readAyahs.length, dailyGoal: state.quran.dailyGoal },
    memorizePlans: state.memorize.plans.length,
    adhkarDays: Object.keys(state.adhkar.done).length,
    savedItems: state.library.saved.length,
    quizAttempts: state.quizzes.attempts.length,
  };
}
