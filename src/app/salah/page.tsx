"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { PrayerStatusModal } from "@/components/PrayerStatusModal";
import { QiblaCompass } from "@/components/QiblaCompass";
import { useI18n } from "@/lib/i18n";
import { Badge, Button, Card, PageHeader, SectionHead, Segmented, Skeleton, Toast, Toggle, Tooltip, useToast } from "@/components/ui";
import { PrayerGuide } from "@/components/PrayerGuide";
import { PrayerRecord } from "@/components/PrayerRecord";
import { CALC_METHOD_BY_ID, CALC_METHOD_GROUPS, CALC_METHODS, CALC_REGION_GUIDANCE, CITIES, POPULAR_CITIES, PRAYER_STATUS_LABELS, PRAYERS, recommendedMethodForCountry, type CityOption } from "@/lib/constants";
import { useNow } from "@/lib/hooks";
import { exactAlarmPermission, notificationPermission, notificationsNative, openExactAlarmSettings, requestNotificationPermission, sendTestNotification } from "@/lib/notifications";
import { compassPoint, currentDateKeyFor, deviceTimeZone, formatPrayerDateTime, getCityLocation, getCurrentPrayerWindow, getNextPrayer, getPrayerDay, getQiblaDirection, locationTimeZone, magneticToTrueHeading, nearestCity, shiftDateKey } from "@/lib/prayer";
import { getReviewCount, getUnloggedCount } from "@/lib/prayerLog";
import { useAppStore, useHydrated } from "@/lib/store";
import { prayerRewardKind, useReward } from "@/lib/rewards";
import { describeOfficialSource, refreshOfficialTimes, useOfficialPrayerSync } from "@/lib/prayerSource";
import type { PrayerKey, PrayerStatus } from "@/lib/types";
import { cn, formatDate, parseDateKey, secondsToClock } from "@/lib/utils";

type TimeKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

const TIME_ROWS: { key: TimeKey; name: string; arabic: string; kind: TimeKey }[] = [
  { key: "fajr", name: "Fajr", arabic: "الفجر", kind: "fajr" },
  { key: "sunrise", name: "Sunrise", arabic: "الشروق", kind: "sunrise" },
  { key: "dhuhr", name: "Dhuhr", arabic: "الظهر", kind: "dhuhr" },
  { key: "asr", name: "Asr", arabic: "العصر", kind: "asr" },
  { key: "maghrib", name: "Maghrib", arabic: "المغرب", kind: "maghrib" },
  { key: "isha", name: "Isha", arabic: "العشاء", kind: "isha" },
];

function TimeGlyph({ kind }: { kind: TimeKey }) {
  const rays = [-90, -60, -30, 0, 30, 60, 90];
  const crescent = "M20.5 9.5a7.2 7.2 0 1 0 3.6 12.5 6 6 0 0 1-3.6-12.5z";
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" className="time-glyph">
      <line x1="3" y1="22" x2="29" y2="22" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" strokeLinecap="round" />
      {kind === "isha" || kind === "fajr" ? (
        <>
          <path d={crescent} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" transform={kind === "fajr" ? "translate(-2 -3) scale(0.92)" : undefined} />
          {kind === "fajr" ? <path d="M22 8.5 22.8 10.2 24.5 11 22.8 11.8 22 13.5 21.2 11.8 19.5 11 21.2 10.2Z" fill="currentColor" /> : null}
        </>
      ) : null}
      {kind === "sunrise" || kind === "maghrib" ? (
        <g>
          <path d="M10.5 22a5.5 5.5 0 0 1 11 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          {[-60, -30, 0, 30, 60].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return <line key={deg} x1={16 + 7.6 * Math.cos(rad)} y1={22 + 7.6 * Math.sin(rad)} x2={16 + 10.4 * Math.cos(rad)} y2={22 + 10.4 * Math.sin(rad)} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />;
          })}
          {kind === "sunrise" ? <path d="M16 13v-3M10 14.5l-1.6-1.6M22 14.5l1.6-1.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /> : null}
        </g>
      ) : null}
      {kind === "dhuhr" || kind === "asr" ? (
        <g>
          <circle cx={kind === "asr" ? 19 : 16} cy={kind === "asr" ? 16 : 14} r="4.8" fill="none" stroke="currentColor" strokeWidth="1.7" />
          {(kind === "asr" ? rays.slice(0, 6) : rays).map((deg) => {
            const cx = kind === "asr" ? 19 : 16;
            const cy = kind === "asr" ? 16 : 14;
            const rad = ((deg - 90) * Math.PI) / 180;
            return <line key={deg} x1={cx + 7.4 * Math.cos(rad)} y1={cy + 7.4 * Math.sin(rad)} x2={cx + 9.7 * Math.cos(rad)} y2={cy + 9.7 * Math.sin(rad)} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />;
          })}
        </g>
      ) : null}
    </svg>
  );
}

function isPrayerKey(key: TimeKey): key is PrayerKey {
  return key !== "sunrise";
}

export default function SalahPage() {
  const hydrated = useHydrated();
  const now = useNow(1000);
  const toast = useToast();
  const { t } = useI18n();
  const { celebrate } = useReward();
  const settings = useAppStore((state) => state.settings);
  const prayers = useAppStore((state) => state.prayers);
  const prayerTracking = useAppStore((state) => state.prayerTracking);
  const setLocation = useAppStore((state) => state.setLocation);
  const logPrayer = useAppStore((state) => state.logPrayer);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const [selectedDay, setSelectedDay] = useState("");
  const [locating, setLocating] = useState(false);
  const [permission, setPermission] = useState<string>("default");
  const [testing, setTesting] = useState(false);
  const [exactAlarm, setExactAlarm] = useState("unsupported");
  const [cityQuery, setCityQuery] = useState("");
  const [statusModal, setStatusModal] = useState<{ date: string; key: PrayerKey; name: string } | null>(null);
  const [pageTab, setPageTab] = useState<"times" | "record" | "guide">("times");
  const [heading, setHeading] = useState<number | null>(null);
  const [compassState, setCompassState] = useState<"idle" | "active" | "unsupported" | "denied">("idle");
  const compassHandler = useRef<((event: Event) => void) | null>(null);
  const compassTimer = useRef<number | null>(null);

  const recordPrayer = (date: string, prayer: PrayerKey, status: PrayerStatus | null) => {
    logPrayer(date, prayer, status);
    if (status) celebrate(prayerRewardKind(status), { prayerName: PRAYERS.find((item) => item.key === prayer)?.name || prayer });
  };

  const location = settings.location;
  const timeZone = location ? locationTimeZone(location) : deviceTimeZone();
  const todayKey = currentDateKeyFor(location, now);

  useEffect(() => {
    if (hydrated) setSelectedDay(currentDateKeyFor(location, new Date()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, location?.lat, location?.lng, location?.label]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "record") setPageTab("record");
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void notificationPermission().then(setPermission);
    if (notificationsNative()) void exactAlarmPermission().then(setExactAlarm);
  }, [hydrated]);

  const dayKey = selectedDay || todayKey;
  const officialPrayer = useOfficialPrayerSync(location, dayKey);
  const next = useMemo(() => (location ? getNextPrayer(location, now, settings.method, settings.madhab) : null), [location, now, settings.method, settings.madhab, officialPrayer.version]);
  const activeWindow = useMemo(() => (location ? getCurrentPrayerWindow(location, now, settings.method, settings.madhab) : null), [location, now, settings.method, settings.madhab, officialPrayer.version]);
  const dayTimes = useMemo(() => (location ? getPrayerDay(location, dayKey, settings.method, settings.madhab) : null), [location, dayKey, settings.method, settings.madhab, officialPrayer.version]);
  const qibla = useMemo(() => (location ? getQiblaDirection(location.lat, location.lng) : null), [location]);
  const dayLog = prayers[dayKey] || {};
  const isToday = dayKey === todayKey;
  const countdown = next ? Math.floor(next.remainingMs / 1000) : 0;

  const stopCompass = () => {
    if (compassHandler.current) {
      window.removeEventListener("deviceorientationabsolute", compassHandler.current, true);
      window.removeEventListener("deviceorientation", compassHandler.current, true);
      compassHandler.current = null;
    }
    if (compassTimer.current) window.clearTimeout(compassTimer.current);
    compassTimer.current = null;
    setHeading(null);
    setCompassState("idle");
  };

  useEffect(() => () => {
    if (compassHandler.current) {
      window.removeEventListener("deviceorientationabsolute", compassHandler.current, true);
      window.removeEventListener("deviceorientation", compassHandler.current, true);
    }
    if (compassTimer.current) window.clearTimeout(compassTimer.current);
  }, []);

  const startCompass = async () => {
    if (typeof window === "undefined") return;
    const Orientation = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> }) | undefined;
    if (!Orientation) {
      setCompassState("unsupported");
      return;
    }
    if (typeof Orientation.requestPermission === "function") {
      try {
        const result = await Orientation.requestPermission();
        if (result !== "granted") {
          setCompassState("denied");
          return;
        }
      } catch {
        setCompassState("denied");
        return;
      }
    }
    stopCompass();
    let gotReading = false;
    const lat = location?.lat;
    const lng = location?.lng;
    const handler = (event: Event) => {
      const orientation = event as DeviceOrientationEvent & { webkitCompassHeading?: number; absolute?: boolean };
      const webkit = orientation.webkitCompassHeading;
      let magnetic: number | null = null;
      if (typeof webkit === "number" && Number.isFinite(webkit) && webkit >= 0) {
        // iOS reports a compass heading measured from magnetic north.
        magnetic = webkit % 360;
      } else if (
        (event.type === "deviceorientationabsolute" || orientation.absolute === true) &&
        typeof orientation.alpha === "number" &&
        Number.isFinite(orientation.alpha)
      ) {
        // Only use headings tied to Earth's magnetic field, not the relative rotation of the phone.
        let alpha = orientation.alpha;
        const beta = orientation.beta;
        const gamma = orientation.gamma;
        if (typeof beta === "number" && Number.isFinite(beta) && typeof gamma === "number" && Number.isFinite(gamma)) {
          // Small tilt compensation so the heading stays steady when the phone is not perfectly flat.
          alpha += (beta * gamma) / 90;
        }
        magnetic = ((360 - (alpha % 360)) % 360 + 360) % 360;
      }
      if (magnetic == null) return;
      const value = lat != null && lng != null ? magneticToTrueHeading(magnetic, lat, lng) : magnetic;
      gotReading = true;
      if (compassTimer.current) window.clearTimeout(compassTimer.current);
      setHeading(value);
      setCompassState("active");
    };
    compassHandler.current = handler;
    window.addEventListener("deviceorientationabsolute", handler, true);
    window.addEventListener("deviceorientation", handler, true);
    compassTimer.current = window.setTimeout(() => {
      if (!gotReading) stopCompass();
      setCompassState((current) => (current === "active" ? current : "unsupported"));
    }, 2500);
  };

  const pickMethodForCountry = (country?: string): string => {
    const recommended = recommendedMethodForCountry(country);
    const oldRecommended = location?.country ? recommendedMethodForCountry(location.country).methodId : "MuslimWorldLeague";
    if (recommended.methodId !== settings.method && (settings.method === "MuslimWorldLeague" || settings.method === oldRecommended)) {
      updateSettings({ method: recommended.methodId });
      return recommended.methodId;
    }
    return settings.method;
  };

  const useMyLocation = () => {
    setLocating(true);
    const apply = (lat: number, lng: number, accuracy?: number) => {
      const roundedLat = Math.round(lat * 10000) / 10000;
      const roundedLng = Math.round(lng * 10000) / 10000;
      const near = nearestCity(roundedLat, roundedLng);
      const close = near.distanceKm <= 250;
      const label = close ? near.city.label : `My location (${roundedLat.toFixed(2)}, ${roundedLng.toFixed(2)})`;
      const country = close ? near.city.country : "";
      setLocation({
        lat: roundedLat,
        lng: roundedLng,
        label,
        city: close ? near.city.name : "Current location",
        country,
        timeZone: close ? near.city.timeZone : deviceTimeZone(),
      });
      const method = pickMethodForCountry(country);
      setLocating(false);
      const methodName = CALC_METHOD_BY_ID[method]?.name;
      toast.show(`${label} set for prayer times.${methodName ? ` Calculation method: ${methodName}.` : ""}${accuracy ? ` Accuracy about ${Math.round(accuracy)} metres.` : ""}`);
    };
    const fail = (message: string) => {
      setLocating(false);
      toast.show(message);
    };
    if (notificationsNative()) {
      void import("@capacitor/geolocation")
        .then(async ({ Geolocation }) => {
          try {
            let permission = await Geolocation.checkPermissions();
            if (permission.location !== "granted") permission = await Geolocation.requestPermissions();
            if (permission.location === "denied") {
              fail("Location permission is blocked. Allow location for Deen in your phone settings, or choose a city from the list.");
              return;
            }
            let position;
            try {
              position = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
            } catch {
              position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
            }
            apply(position.coords.latitude, position.coords.longitude, position.coords.accuracy);
          } catch {
            fail("Could not get your location. Check that Location is on, then try again or choose a city from the list.");
          }
        })
        .catch(() => fail("Location is not available on this device. Choose a city from the list."));
      return;
    }
    if (!window.isSecureContext) {
      fail("Location needs a secure connection. Open Deen on HTTPS, or choose a city from the list.");
      return;
    }
    if (!("geolocation" in navigator)) {
      fail("This browser does not support location. Choose a city from the list.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => apply(position.coords.latitude, position.coords.longitude, position.coords.accuracy),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) fail("Location permission was blocked. Allow it in your browser, or choose a city from the list.");
        else if (error.code === error.POSITION_UNAVAILABLE) fail("Your device could not find a location. Check that Location is on, then try again or choose a city.");
        else fail("Location took too long. Try again, or choose a city from the list.");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  };

  const chooseCity = (label: string) => {
    const city = CITIES.find((item) => item.label === label);
    if (!city) return;
    const method = pickMethodForCountry(city.country);
    setLocation(getCityLocation(city));
    if (method !== settings.method) {
      const methodName = CALC_METHOD_BY_ID[method]?.name || method;
      toast.show(`${city.label} set. ${methodName} selected for ${city.country}. You can change it under Calculation method.`);
    }
  };

  const missedEntries = useMemo(() => {
    const entries: { date: string; key: PrayerKey; auto: boolean }[] = [];
    for (const [date, day] of Object.entries(prayers)) {
      for (const key of Object.keys(day) as PrayerKey[]) {
        if (day[key] === "missed") entries.push({ date, key, auto: (prayerTracking.autoMissed[date] || []).includes(key) });
      }
    }
    return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  }, [prayers, prayerTracking.autoMissed]);
  const reviewCount = useMemo(() => getReviewCount(prayers, prayerTracking), [prayers, prayerTracking]);
  const todayUnlogged = useMemo(() => getUnloggedCount(prayers, todayKey), [prayers, todayKey]);

  const togglePrayerReminders = async (checked: boolean) => {
    if (checked) {
      if (!location) {
        toast.show("Choose a location first so reminders know your prayer times.");
        return;
      }
      const allowed = await requestNotificationPermission();
      void notificationPermission().then(setPermission);
      if (!allowed) {
        toast.show(notificationsNative() ? "Allow notifications in your device settings to receive reminders." : "Notifications are blocked in this browser. Allow them in site settings to receive reminders.");
      } else {
        toast.show(notificationsNative() ? "Prayer reminders are on. They are scheduled on this device." : "Prayer reminders are on while this tab stays open. Install the Android app for reminders when it is closed.");
      }
    }
    updateSettings({ prayerReminders: checked });
  };

  const togglePrayerLogReminders = async (checked: boolean) => {
    if (checked) {
      const allowed = await requestNotificationPermission();
      void notificationPermission().then(setPermission);
      if (!allowed) {
        toast.show(notificationsNative() ? "Allow notifications in your device settings to receive the unlogged prayer reminder." : "Notifications are blocked in this browser. Allow them in site settings to receive the unlogged prayer reminder.");
        return;
      }
      toast.show(notificationsNative() ? "Unlogged prayer reminder is on. It will arrive in your notification bar." : "Unlogged prayer reminder is on while this tab stays open.");
    }
    updateSettings({ prayerLogReminders: checked });
  };

  const allowExactAlarms = async () => {
    const status = await openExactAlarmSettings();
    setExactAlarm(status);
    toast.show(status === "granted" ? "Exact reminders are allowed." : "Allow Deen in Alarms and reminders so prayer alerts arrive on time.");
  };

  const runTest = async () => {
    setTesting(true);
    const result = await sendTestNotification().catch(() => ({ ok: false, message: "The test could not be sent on this device." }));
    void result;
    setTesting(false);
    toast.show(result.message);
  };

  const cityMatches = useMemo<CityOption[]>(() => {
    const query = cityQuery.trim().toLowerCase();
    if (!query) {
      return POPULAR_CITIES.map((label) => CITIES.find((city) => city.label === label)).filter((city): city is CityOption => Boolean(city));
    }
    return CITIES.filter((city) => `${city.name} ${city.country} ${city.label}`.toLowerCase().includes(query)).slice(0, 12);
  }, [cityQuery]);
  const selectedDate = parseDateKey(dayKey);
  const selectedMethod = CALC_METHOD_BY_ID[settings.method] || CALC_METHOD_BY_ID.MuslimWorldLeague;
  const recommendedMethod = recommendedMethodForCountry(location?.country);
  const recommendedMethodInfo = CALC_METHOD_BY_ID[recommendedMethod.methodId];

  return (
    <div>
      <PageHeader
        eyebrow="Salah and worship"
        icon="prayer"
        title="Prayer times, qibla and how to pray"
        description="Prayer times for your city, the direction of the qibla, quiet reminders, a dated prayer record for prayers you logged, missed or made up, and verified guides for Fard, Sunnah, Witr, Tahajjud, Taraweeh, Istikhara and Nafl prayers."
      />

      <div className="segmented" role="tablist" aria-label="Salah sections" style={{ marginBottom: 18 }}>
        <button type="button" role="tab" aria-selected={pageTab === "times"} className={pageTab === "times" ? "active" : ""} onClick={() => setPageTab("times")}>Prayer times and qibla</button>
        <button type="button" role="tab" aria-selected={pageTab === "record"} className={pageTab === "record" ? "active" : ""} onClick={() => setPageTab("record")}>Prayer record{reviewCount > 0 ? ` (${reviewCount})` : ""}</button>
        <button type="button" role="tab" aria-selected={pageTab === "guide"} className={pageTab === "guide" ? "active" : ""} onClick={() => setPageTab("guide")}>How to pray</button>
      </div>

      {pageTab === "guide" ? (
        <PrayerGuide />
      ) : pageTab === "record" ? (
        !hydrated ? (
          <div className="stack">
            <Skeleton className="skeleton-card" style={{ height: 120 }} />
            <Skeleton className="skeleton-card" style={{ height: 420 }} />
          </div>
        ) : (
          <PrayerRecord todayKey={todayKey} />
        )
      ) : !hydrated ? (
        <div className="grid">
          <Skeleton className="col-7 skeleton-card" style={{ height: 430 }} />
          <div className="col-5 stack">
            <Skeleton className="skeleton-card" style={{ height: 170 }} />
            <Skeleton className="skeleton-card" style={{ height: 270 }} />
          </div>
        </div>
      ) : (
        <div className="grid">
          <div className="col-7 stack">
            {reviewCount > 0 ? (
              <div className="notice gold">
                <Icon name="alert" />
                <span>
                  <strong>You still have {reviewCount} unlogged {reviewCount === 1 ? "prayer" : "prayers"} from earlier days.</strong> Deen marks unlogged prayers as missed after the day ends. Review them and log them as you actually prayed.
                </span>
                <Button size="sm" variant="secondary" icon="list" onClick={() => setPageTab("record")}>Review prayers</Button>
              </div>
            ) : null}
            <Card>
              <SectionHead
                title={isToday ? "Today's prayer times" : formatDate(selectedDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                description={location ? `${location.label} · ${formatPrayerDateTime(dayTimes?.fajr || now, timeZone)} to ${formatPrayerDateTime(dayTimes?.isha || now, timeZone)}` : "Choose a location to see your prayer times."}
                action={
                  <div className="row" style={{ gap: 5 }}>
                    <Tooltip label="Previous day"><Button variant="secondary" size="icon-sm" aria-label="Previous day" onClick={() => setSelectedDay(shiftDateKey(dayKey, -1))}><Icon name="chevronLeft" size={16} /></Button></Tooltip>
                    <Button variant="secondary" size="sm" onClick={() => setSelectedDay(todayKey)} disabled={isToday}>Today</Button>
                    <Tooltip label="Next day"><Button variant="secondary" size="icon-sm" aria-label="Next day" onClick={() => setSelectedDay(shiftDateKey(dayKey, 1))}><Icon name="chevronRight" size={16} /></Button></Tooltip>
                  </div>
                }
              />

              {location && next ? (
                <div className="next-banner">
                  <div>
                    <span className="tiny uppercase muted">{next.isTomorrow ? "Next prayer, tomorrow" : "Next prayer"}</span>
                    <strong>{next.name}</strong>
                    <small>{formatPrayerDateTime(next.time, timeZone)} · {Math.floor(countdown / 3600)}h {Math.floor((countdown % 3600) / 60)}m left</small>
                  </div>
                  {activeWindow ? <Badge tone="green" icon="clock">Current window: {PRAYERS.find((item) => item.key === activeWindow)?.name}</Badge> : <Badge icon="clock">Between prayers</Badge>}
                </div>
              ) : null}

              {location && dayTimes ? (
                <div className="times-list">
                  {TIME_ROWS.map((row) => {
                    const status = isPrayerKey(row.key) ? dayLog[row.key] : undefined;
                    const isNext = isToday && next && next.key === row.key && !next.isTomorrow;
                    const isSunrise = row.key === "sunrise";
                    const time = dayTimes[row.key];
                    const passed = isToday && time.getTime() < now.getTime();
                    return (
                      <div key={row.key} className={cn("time-row", isNext && "next", isSunrise && "sunrise")}>
                        <span className="time-glyph-wrap"><TimeGlyph kind={row.kind} /></span>
                        <div className="grow">
                          <strong>{row.name} {isNext ? <Badge tone="gold">Next</Badge> : null}</strong>
                          <small><span className="arabic-ui" lang="ar" dir="rtl">{row.arabic}</span> · {formatPrayerDateTime(time, timeZone)}</small>
                        </div>
                        {isPrayerKey(row.key) ? (
                          <Tooltip label={status ? `${PRAYER_STATUS_LABELS[status]}. Tap to change.` : "Tap to log this prayer"}>
                            <button type="button" className={cn("status-chip", status && "logged", passed && !status && "soft")} onClick={() => setStatusModal({ date: dayKey, key: row.key as PrayerKey, name: row.name })}>
                              {status ? <Icon name="checkCircle" size={14} /> : <Icon name="plus" size={14} />}
                              {status ? PRAYER_STATUS_LABELS[status] : "Log"}
                            </button>
                          </Tooltip>
                        ) : (
                          <span className="tiny muted">Not a prayer</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty" style={{ padding: "34px 16px" }}>
                  <Icon name="pin" size={32} />
                  <h3>Add your location first</h3>
                  <p>Prayer times depend on where you are. Use the location panel or pick a city near you.</p>
                  <Button variant="primary" size="sm" icon="pin" onClick={useMyLocation} loading={locating}>Use my current location</Button>
                </div>
              )}

              <p className="tiny muted" style={{ marginTop: 14 }}>
                {officialPrayer.status?.state === "loading" && !officialPrayer.source ? (
                  <>Finding the closest official timetable for {location?.label || "your location"}...</>
                ) : officialPrayer.status?.state === "official" && officialPrayer.source ? (
                  <>Times are fetched live from the {describeOfficialSource(officialPrayer.source)} for {location?.label || "your location"}. Local mosques may follow a slightly different timetable, so follow your mosque when it differs.</>
                ) : (
                  <>Times are calculated for {location?.label || "your location"} using the {selectedMethod.name} method and the {settings.madhab === "hanafi" ? "Hanafi" : settings.madhab === "maliki" ? "Maliki" : settings.madhab === "hanbali" ? "Hanbali" : "Shafi'i"} Asr calculation. {officialPrayer.status?.note || "Official timetable data is not available for this location yet."} Calculated times are the offline fallback. At high latitudes Deen applies the middle-of-the-night safety rule, while Moonsighting Committee uses its own seasonal rule.</>
                )}
              </p>
            </Card>

            <Card>
              <SectionHead
                title="Prayer log"
                description="A private record of the five daily prayers. Tap a prayer above to mark it as on time, in congregation, made up, or missed. Unlogged prayers become missed when the day ends, and you can correct them in the prayer record."
                action={<Badge tone={todayUnlogged ? "gold" : "green"} icon="checkCircle">{5 - todayUnlogged} of 5 logged today</Badge>}
              />
              <div className="row-wrap" style={{ gap: 8 }}>
                {PRAYERS.map((item) => {
                  const status = dayLog[item.key];
                  return (
                    <div key={item.key} className={cn("log-pill", status && "done")}>
                      <span className={cn("prayer-dot", status && "next")} />
                      {item.name}
                      <small>{status ? PRAYER_STATUS_LABELS[status] : "Not logged"}</small>
                    </div>
                  );
                })}
              </div>
              <div className="row-wrap" style={{ marginTop: 14 }}>
                <Button size="sm" variant="primary" icon="list" onClick={() => setPageTab("record")}>Open full prayer record</Button>
                <Link href="/settings/" className="btn btn-secondary btn-sm"><Icon name="shield" size={15} /> Prayer settings</Link>
              </div>
            </Card>

            {missedEntries.length ? (
              <Card>
                <SectionHead
                  title="Missed prayers to make up"
                  description="Prayers marked as missed, including prayers Deen marked missed after the day ended. Mark each one as made up, or correct it after you pray."
                  action={<Button size="sm" variant="secondary" icon="list" onClick={() => setPageTab("record")}>Open all</Button>}
                />
                <div className="stack-sm">
                  {missedEntries.map((entry) => {
                    const prayer = PRAYERS.find((item) => item.key === entry.key);
                    return (
                      <div key={`${entry.date}-${entry.key}`} className={cn("missed-row", entry.auto && "review")}>
                        <div className="meta">
                          <strong>{prayer?.name || entry.key} · {formatDate(parseDateKey(entry.date), { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</strong>
                          <small>{entry.auto ? "Auto-marked missed after the day ended. Tap an option to correct it." : "Marked as missed"}</small>
                        </div>
                        <div className="row-wrap" style={{ gap: 6 }}>
                          {entry.auto ? <Badge tone="gold">Needs review</Badge> : null}
                          <Button size="sm" variant="secondary" icon="refresh" onClick={() => recordPrayer(entry.date, entry.key, "qada")}>Made up</Button>
                          <Button size="sm" variant="ghost" icon="check" onClick={() => recordPrayer(entry.date, entry.key, "ontime")}>On time</Button>
                          <Button size="sm" variant="ghost" icon="prayer" onClick={() => recordPrayer(entry.date, entry.key, "jamaah")}>Congregation</Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ) : null}
          </div>

          <div className="col-5 stack">
            <Card>
              <SectionHead title="Your location" description="Used for prayer times, the qibla and reminders." />
              <div className="row-wrap" style={{ marginBottom: 10 }}>
                <Badge tone="green" icon="pin">{location ? location.label : "No location chosen"}</Badge>
                {location?.timeZone ? <Badge icon="globe">{location.timeZone}</Badge> : null}
              </div>
              <div className="stack-sm">
                <label className="field">
                  <span className="field-label">Find your city</span>
                  <input
                    className="input"
                    value={cityQuery}
                    onChange={(event) => setCityQuery(event.target.value)}
                    placeholder="Type a city or country, for example Miami"
                    aria-label="Search for your city"
                  />
                </label>
                <div className="city-list" role="listbox" aria-label="City results">
                  {cityMatches.map((city) => (
                    <button
                      key={city.label}
                      type="button"
                      role="option"
                      aria-selected={location?.label === city.label}
                      className={cn("city-option", location?.label === city.label && "active")}
                      onClick={() => chooseCity(city.label)}
                    >
                      <Icon name="pin" size={15} />
                      <span className="grow">
                        <strong>{city.name}</strong>
                        <small>{city.country}</small>
                      </span>
                      {location?.label === city.label ? <Icon name="checkCircle" size={15} /> : null}
                    </button>
                  ))}
                  {cityMatches.length === 0 ? <p className="small muted" style={{ padding: "8px 4px" }}>No city found. Type a nearby large city, or use your current location.</p> : null}
                </div>
                <p className="tiny muted">{cityQuery.trim() ? "Tap a matching city to set it." : "Popular cities. Type to search all cities."}</p>
                <Button icon="pin" onClick={useMyLocation} loading={locating}>Use my current location</Button>
                {location ? (
                  <Button variant="ghost" size="sm" icon="refresh" onClick={() => { if (location.city === "Current location" || location.label.startsWith("My location")) useMyLocation(); else { toast.show("Refreshing prayer times for your city."); void refreshOfficialTimes(location, dayKey).then(() => toast.show("Prayer times refreshed.")); } }}>Refresh prayer times</Button>
                ) : null}
              </div>
              <p className="tiny muted" style={{ marginTop: 10 }}>Your coordinates stay on this device. Deen sends only the matched timetable zone to fetch your official prayer times. If location is off, search for your city or a nearby city.</p>
            </Card>

            <Card>
              <SectionHead title={t("salah.qiblaTitle")} description={location ? t("salah.qiblaDesc") : t("salah.qiblaEmpty")} />
              {location && qibla != null ? (
                <>
                  <div className="qibla-wrap">
                    <QiblaCompass
                      angle={qibla}
                      heading={heading}
                      size={196}
                      ariaLabel={heading == null ? t("salah.qiblaDialTitle", { degree: Math.round(qibla) }) : t("salah.qiblaDialFacing", { degree: Math.round(qibla), heading: Math.round(heading) })}
                    />
                    <div>
                      <div className="qibla-angle">{Math.round(qibla)}°</div>
                      <div className="tiny muted">{t("salah.qiblaFromNorth", { point: compassPoint(qibla) })}</div>
                      {compassState === "active" ? (
                        <div className="row" style={{ marginTop: 8, gap: 6, flexWrap: "wrap" }}>
                          <Badge tone="green" icon="compass">{t("salah.qiblaLive")}</Badge>
                          <span className="tiny muted">{t("salah.qiblaPhoneFacing", { degree: heading == null ? "..." : Math.round(heading) })}</span>
                        </div>
                      ) : (
                        <p className="small muted" style={{ marginTop: 8 }}>{t("salah.qiblaHint", { degree: Math.round(qibla) })}</p>
                      )}
                    </div>
                  </div>
                  <div className="row-wrap" style={{ marginTop: 12 }}>
                    {compassState === "active" ? (
                      <Button variant="secondary" size="sm" icon="compass" onClick={stopCompass}>{t("salah.qiblaStop")}</Button>
                    ) : (
                      <Button variant="secondary" size="sm" icon="compass" onClick={() => void startCompass()}>{t("salah.qiblaStart")}</Button>
                    )}
                  </div>
                  {compassState === "active" ? (
                    <p className="tiny muted" style={{ marginTop: 10 }}>{t("salah.qiblaMagnetic")}</p>
                  ) : compassState === "denied" ? (
                    <p className="tiny muted" style={{ marginTop: 10 }}>{t("salah.qiblaDenied")}</p>
                  ) : compassState === "unsupported" ? (
                    <p className="tiny muted" style={{ marginTop: 10 }}>{t("salah.qiblaNoSensor", { degree: Math.round(qibla) })}</p>
                  ) : (
                    <p className="tiny muted" style={{ marginTop: 10 }}>{t("salah.qiblaStartHint", { degree: Math.round(qibla) })}</p>
                  )}
                </>
              ) : (
                <div className="empty" style={{ padding: "20px 12px" }}>
                  <Icon name="compass" size={30} />
                  <p>{t("salah.qiblaNoLocation")}</p>
                </div>
              )}
            </Card>

            <Card id="prayer-reminders">
              <SectionHead title="Reminders" description="A quiet nudge before each prayer enters." />
              <div className="setting-row">
                <div className="meta"><strong>Prayer reminders</strong><small>{notificationsNative() ? "Scheduled on this device by the app." : "On the website, reminders show while a Deen tab is open."}</small></div>
                <Toggle checked={settings.prayerReminders} onChange={(checked) => void togglePrayerReminders(checked)} label="Prayer reminders" />
              </div>
              <div className="setting-row">
                <div className="meta"><strong>Remind me before</strong><small>How early the reminder arrives.</small></div>
                <select className="select" style={{ width: 170 }} value={settings.preMinutes} onChange={(event) => updateSettings({ preMinutes: Number(event.target.value) })} aria-label="Minutes before prayer">
                  {[0, 5, 10, 15, 20, 30].map((minutes) => <option key={minutes} value={minutes}>{minutes === 0 ? "At prayer time" : `${minutes} minutes before`}</option>)}
                </select>
              </div>
              <div className="setting-row">
                <div className="meta"><strong>Unlogged prayer reminder</strong><small>If today&apos;s prayers are still not logged, Deen reminds you in the evening.</small></div>
                <Toggle checked={settings.prayerLogReminders} onChange={(checked) => void togglePrayerLogReminders(checked)} label="Unlogged prayer reminder" />
              </div>
              {settings.prayerLogReminders ? (
                <div className="setting-row">
                  <div className="meta"><strong>Reminder time</strong><small>When Deen asks you about unlogged prayers.</small></div>
                  <input className="input" type="time" style={{ width: 140 }} value={settings.prayerLogTime} onChange={(event) => updateSettings({ prayerLogTime: event.target.value })} aria-label="Unlogged prayer reminder time" />
                </div>
              ) : null}
              {notificationsNative() && exactAlarm !== "unsupported" && exactAlarm !== "granted" ? (
                <div className="setting-row">
                  <div className="meta"><strong>Exact reminders</strong><small>Android asks for this separately. Without it, reminders can arrive late.</small></div>
                  <Button size="sm" variant="secondary" icon="clock" onClick={() => void allowExactAlarms()}>Allow exact reminders</Button>
                </div>
              ) : null}
              <div className="setting-row">
                <div className="meta">
                  <strong>Calculation method</strong>
                  <small>{selectedMethod.params}. {selectedMethod.note}</small>
                </div>
                <select className="select" style={{ width: 240, maxWidth: "100%" }} value={settings.method} onChange={(event) => { updateSettings({ method: event.target.value }); const picked = CALC_METHOD_BY_ID[event.target.value]; if (picked) toast.show(`${picked.name} selected.`); }} aria-label="Calculation method">
                  {CALC_METHOD_GROUPS.map((group) => (
                    <optgroup key={group} label={group}>
                      {CALC_METHODS.filter((method) => method.group === group).map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <p className="tiny muted" style={{ marginTop: 8 }}>
                Source: <a className="link" href={selectedMethod.sourceUrl} target="_blank" rel="noreferrer">{selectedMethod.source} <Icon name="external" size={11} /></a>
              </p>
              {recommendedMethodInfo && recommendedMethod.methodId !== settings.method ? (
                <div className="row-wrap" style={{ marginTop: 10, gap: 10 }}>
                  <div className="meta grow" style={{ flex: "1 1 240px", minWidth: 0 }}>
                    <strong className="small">Commonly used for {location?.country || "your location"}: {recommendedMethodInfo.name}</strong>
                    <small className="tiny muted" style={{ display: "block", marginTop: 2 }}>{recommendedMethod.note}</small>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => { updateSettings({ method: recommendedMethod.methodId }); toast.show(`${recommendedMethodInfo.name} selected.`); }}>Use this method</Button>
                </div>
              ) : (
                <p className="tiny muted" style={{ marginTop: 8 }}>{recommendedMethod.note}</p>
              )}
              <div className="setting-row">
                <div className="meta"><strong>Asr calculation (madhab)</strong><small>Shafi&apos;i, Maliki and Hanbali use the earlier Asr time. Hanafi uses the later time. Local mosques follow their own timetable.</small></div>
                <select className="select" style={{ width: 190 }} value={settings.madhab} onChange={(event) => updateSettings({ madhab: event.target.value as typeof settings.madhab })} aria-label="Asr calculation">
                  <option value="shafi">Shafi&apos;i</option>
                  <option value="hanafi">Hanafi</option>
                  <option value="maliki">Maliki</option>
                  <option value="hanbali">Hanbali</option>
                </select>
              </div>
              <details className="faq-item" style={{ marginTop: 4, borderTop: "1px solid var(--line)" }}>
                <summary>Calculation methods by region and sources</summary>
                <div style={{ display: "grid", gap: 10, paddingBottom: 12 }}>
                  {CALC_REGION_GUIDANCE.map((item) => (
                    <div key={item.region}>
                      <strong className="small">{item.region}</strong>
                      <p className="tiny muted" style={{ lineHeight: 1.6, marginTop: 2 }}>{item.text}</p>
                    </div>
                  ))}
                  <p className="tiny muted" style={{ lineHeight: 1.6 }}>
                    Parameters follow the official bodies where published and the <a className="link" href="https://aladhan.com/calculation-methods" target="_blank" rel="noreferrer">AlAdhan method reference</a> for the rest. The Fiqh Council of North America guidance is at <a className="link" href="https://fiqhcouncil.org/the-suggested-calculation-method-for-fajr-and-isha" target="_blank" rel="noreferrer">fiqhcouncil.org</a> and Moonsighting Committee guidance is at <a className="link" href="https://www.moonsighting.com/how-we.html" target="_blank" rel="noreferrer">moonsighting.com</a>.
                  </p>
                </div>
              </details>
              <div className="row-wrap" style={{ marginTop: 10 }}>
                <Button size="sm" icon="bell" onClick={() => void runTest()} loading={testing}>Send a test notification</Button>
                <span className="tiny muted">Permission: {permission === "granted" ? "allowed" : permission === "denied" ? "blocked in settings" : permission === "unsupported" ? "not supported here" : "not asked yet"}</span>
              </div>
            </Card>
          </div>
        </div>
      )}
      <PrayerStatusModal
        open={Boolean(statusModal)}
        prayerName={statusModal?.name || ""}
        dateLabel={formatDate(parseDateKey(statusModal?.date || dayKey), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        current={statusModal ? prayers[statusModal.date]?.[statusModal.key] || null : null}
        onSelect={(status) => { if (statusModal) recordPrayer(statusModal.date, statusModal.key, status); }}
        onClose={() => setStatusModal(null)}
      />

      <Toast message={toast.message} />
    </div>
  );
}
