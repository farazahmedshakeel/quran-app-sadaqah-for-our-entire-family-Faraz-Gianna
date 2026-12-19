"use client";

import { useEffect, useState } from "react";
import { getHijriParts, nextIslamicEvent } from "@/lib/calendar";
import { getReviewCount, statusLabel } from "@/lib/prayerLog";
import { PRAYERS } from "@/lib/constants";
import { getAdhkar } from "@/lib/data";
import { dateKeyInTimeZone, formatPrayerDateTime, getPrayerDay, locationTimeZone, shiftDateKey } from "@/lib/prayer";
import { useAppStore, useHydrated, useTodayKey } from "@/lib/store";
import { localDateKey } from "@/lib/utils";
import { syncHomeWidget, widgetNative, type HomeWidgetData, type HomeWidgetDhikr } from "@/lib/widget";
import { useOfficialPrayerSync } from "@/lib/prayerSource";

/** Keeps the Android home screen widget data current without sending anything to a server. */
export function HomeWidgetSync() {
  const hydrated = useHydrated();
  const today = useTodayKey();
  const native = widgetNative();
  const location = useAppStore((state) => state.settings.location);
  const method = useAppStore((state) => state.settings.method);
  const madhab = useAppStore((state) => state.settings.madhab);
  const hijriOffset = useAppStore((state) => state.settings.hijriOffset);
  const widgetTemplate = useAppStore((state) => state.settings.widgetTemplate);
  const prayers = useAppStore((state) => state.prayers);
  const prayerTracking = useAppStore((state) => state.prayerTracking);
  const quran = useAppStore((state) => state.quran);
  const officialPrayer = useOfficialPrayerSync(location);
  const [adhkar, setAdhkar] = useState<HomeWidgetDhikr[]>([]);

  useEffect(() => {
    if (!hydrated || !native) return;
    let active = true;
    void getAdhkar()
      .then((file) => {
        if (!active) return;
        const items = file.items
          .filter((item) => !item.qpcHafs && item.arabic && item.translation && item.arabic.length <= 300 && item.translation.length <= 220)
          .map((item) => ({ ar: item.arabic, tr: item.translation, tl: item.transliteration || "" }));
        if (items.length > 120) {
          const step = items.length / 120;
          setAdhkar(Array.from({ length: 120 }, (_, index) => items[Math.floor(index * step)]));
        } else {
          setAdhkar(items);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [hydrated, native]);

  useEffect(() => {
    if (!hydrated || !native) return;

    const run = () => {
      const now = new Date();
      const localKey = localDateKey(now);
      const event = nextIslamicEvent(hijriOffset, localKey);
      const timeZone = location ? locationTimeZone(location) : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const dayKey = location ? dateKeyInTimeZone(now, timeZone) : localKey;
      const dayStatuses = prayers[dayKey] || {};
      const hijri = getHijriParts(now, hijriOffset);
      const payload: HomeWidgetData = {
        adhkar,
        day: [],
        upcoming: [],
        prayers: PRAYERS.map((prayer) => ({ name: prayer.name, status: statusLabel(dayStatuses[prayer.key] || "unlogged") })),
        hijri: hijri.formatted,
        quran: {
          today: quran.logs[localKey] || 0,
          goal: quran.dailyGoal,
          lastRead: quran.lastRead ? `Surah ${quran.lastRead.surah}, ayah ${quran.lastRead.ayah}` : "",
        },
        review: getReviewCount(prayers, prayerTracking),
        event: event ? { title: event.title, desc: event.description, date: event.startDate } : null,
        template: widgetTemplate || "emerald",
        updatedAt: now.getTime(),
      };
      if (location) {
        const todayTimes = getPrayerDay(location, dayKey, method, madhab);
        payload.day = PRAYERS.map((prayer) => ({
          name: prayer.name,
          time: formatPrayerDateTime(todayTimes[prayer.key], timeZone),
        }));
        const tomorrowTimes = getPrayerDay(location, shiftDateKey(dayKey, 1), method, madhab);
        const upcoming = PRAYERS.map((prayer) => ({
          name: prayer.name,
          at: todayTimes[prayer.key].getTime(),
          time: formatPrayerDateTime(todayTimes[prayer.key], timeZone),
          tomorrow: false,
        })).filter((item) => item.at > now.getTime());
        upcoming.push({
          name: "Fajr",
          at: tomorrowTimes.fajr.getTime(),
          time: formatPrayerDateTime(tomorrowTimes.fajr, timeZone),
          tomorrow: true,
        });
        payload.upcoming = upcoming;
      }
      void syncHomeWidget(payload);
    };

    run();
    const onFocus = () => run();
    const onVisibility = () => {
      if (document.visibilityState === "visible") run();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hydrated, native, adhkar, location, method, madhab, hijriOffset, today, widgetTemplate, prayers, prayerTracking, quran, officialPrayer.version]);

  return null;
}
