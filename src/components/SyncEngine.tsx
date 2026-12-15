"use client";

import { useEffect, useRef } from "react";
import type { User } from "@supabase/supabase-js";
import { isCloudConfigured, supabase, getProfile } from "@/lib/supabase";
import { useAppStore, useHydrated } from "@/lib/store";
import { autoPush, syncOnLogin, syncOnResume } from "@/lib/sync";

/** Keeps the signed in account in sync. It stays idle on guest devices and when cloud keys are absent. */
export function SyncEngine() {
  const hydrated = useHydrated();
  const updatedAt = useAppStore((state) => state.updatedAt);
  const userId = useAppStore((state) => state.cloud.userId);
  const ownerId = useAppStore((state) => state.cloud.ownerId);
  const pushTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!hydrated || !isCloudConfigured || !supabase) return;
    let active = true;
    const handleUser = async (user: User | null) => {
      if (!active) return;
      if (!user) {
        const store = useAppStore.getState();
        if (store.cloud.userId) {
          store.setCloud({ userId: null, email: null, name: null, role: "guest", ownerId: null, lastSyncAt: null, syncStatus: "off", syncError: null });
        }
        return;
      }
      try {
        const profile = await getProfile(user);
        const store = useAppStore.getState();
        if (store.cloud.userId === user.id && store.cloud.ownerId === user.id) {
          store.setCloud({ name: profile?.display_name || store.cloud.name, role: profile?.role === "admin" ? "admin" : "user" });
          await syncOnResume(user);
        } else {
          await syncOnLogin(user, profile);
        }
      } catch {
        /* auth or profile errors are shown on the account page */
      }
    };

    void supabase.auth.getSession().then(({ data }) => handleUser(data.session?.user || null));
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        const store = useAppStore.getState();
        store.setCloud({ userId: null, email: null, name: null, role: "guest", ownerId: null, lastSyncAt: null, syncStatus: "off", syncError: null });
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        window.setTimeout(() => void handleUser(session?.user || null), 0);
      }
    });

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void supabase?.auth.getUser().then(({ data }) => {
        if (data.user) void syncOnResume(data.user);
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || !isCloudConfigured || !supabase || !userId || ownerId !== userId) return;
    if (pushTimer.current) window.clearTimeout(pushTimer.current);
    pushTimer.current = window.setTimeout(async () => {
      const { data } = await supabase!.auth.getUser();
      if (data.user && useAppStore.getState().cloud.ownerId === data.user.id) await autoPush(data.user);
    }, 1700);
    return () => {
      if (pushTimer.current) window.clearTimeout(pushTimer.current);
    };
  }, [hydrated, updatedAt, userId, ownerId]);

  return null;
}
