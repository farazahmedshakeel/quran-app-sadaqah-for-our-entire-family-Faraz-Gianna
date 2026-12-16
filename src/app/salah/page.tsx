"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { QiblaCompass } from "@/components/QiblaCompass";
import { Badge, Button, Card, PageHeader, SectionHead, Segmented, Skeleton, Toast, Toggle, Tooltip, useToast } from "@/components/ui";
import { CALC_METHODS, CITIES, PRAYER_STATUS_LABELS, PRAYERS } from "@/lib/constants";
import { useNow } from "@/lib/hooks";
import { notificationPermission, notificationsNative, requestNotificationPermission, sendTestNotification } from "@/lib/notifications";
import { compassPoint, currentDateKeyFor, deviceTimeZone, formatPrayerDateTime, getCityLocation, getCurrentPrayerWindow, getNextPrayer, getPrayerDay, getQiblaDirection, locationTimeZone, shiftDateKey } from "@/lib/prayer";
import { useAppStore, useHydrated } from "@/lib/store";
import type { PrayerKey, PrayerStatus } from "@/lib/types";
import { cn, formatDate, parseDateKey, secondsToClock } from "@/lib/utils";

const STATUS_CYCLE: (PrayerStatus | null)[] = [null, "ontime", "jamaah", "qada", "missed"];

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
  const rays = [-58, -29, 0, 29, 58];
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" className="time-glyph">
      <line x1="3" y1="22" x2="29" y2="22" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" strokeLinecap="round" />
      {kind === "isha" || kind === "fajr" ? (
        <path d="M20.5 9.5a7.2 7.2 0 1 0 3.6 12.5 6 6 0 0 1-3.6-12.5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" transform={kind === "fajr" ? "translate(-1 6)" : undefined} />
      ) : null}
      {kind === "sunrise" || kind === "dhuhr" || kind === "asr" || kind === "maghrib" ? (
        <g transform={kind === "sunrise" ? "translate(0 5)" : kind === "maghrib" ? "translate(0 10)" : kind === "asr" ? "translate(3 2)" : undefined}>
          <path d="M10.5 22a5.5 5.5 0 0 1 11 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          {rays.slice(kind === "asr" ? 0 : 1, kind === "asr" ? 5 : 4).map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            return <line key={deg} x1={16 + 7.6 * Math.cos(rad)} y1={22 + 7.6 * Math.sin(rad)} x2={16 + 10.4 * Math.cos(rad)} y2={22 + 10.4 * Math.sin(rad)} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />;
          })}
        </g>
      ) : null}
      {kind === "fajr" ? <line x1="7" y1="22" x2="25" y2="22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /> : null}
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
  const settings = useAppStore((state) => state.settings);
  const prayers = useAppStore((state) => state.prayers);
  const setLocation = useAppStore((state) => state.setLocation);
  const logPrayer = useAppStore((state) => state.logPrayer);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const [selectedDay, setSelectedDay] = useState("");
  const [locating, setLocating] = useState(false);
  const [permission, setPermission] = useState<string>("default");
  const [testing, setTesting] = useState(false);

  const location = settings.location;
  const timeZone = location ? locationTimeZone(location) : deviceTimeZone();
  const todayKey = currentDateKeyFor(location, now);

  useEffect(() => {
    if (hydrated) setSelectedDay(currentDateKeyFor(location, new Date()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, location?.lat, location?.lng, location?.label]);

  useEffect(() => {
    if (!hydrated) return;
    void notificationPermission().then(setPermission);
  }, [hydrated]);

  const next = useMemo(() => (location ? getNextPrayer(location, now, settings.method, settings.madhab) : null), [location, now, settings.method, settings.madhab]);
  const activeWindow = useMemo(() => (location ? getCurrentPrayerWindow(location, now, settings.method, settings.madhab) : null), [location, now, settings.method, settings.madhab]);
  const dayKey = selectedDay || todayKey;
  const dayTimes = useMemo(() => (location ? getPrayerDay(location, dayKey, settings.method, settings.madhab) : null), [location, dayKey, settings.method, settings.madhab]);
  const qibla = useMemo(() => (location ? getQiblaDirection(location.lat, location.lng) : null), [location]);
  const dayLog = prayers[dayKey] || {};
  const isToday = dayKey === todayKey;
  const countdown = next ? Math.floor(next.remainingMs / 1000) : 0;

  const useMyLocation = () => {
    setLocating(true);
    const apply = (lat: number, lng: number, accuracy?: number) => {
      const roundedLat = Math.round(lat * 10000) / 10000;
      const roundedLng = Math.round(lng * 10000) / 10000;
      setLocation({
        lat: roundedLat,
        lng: roundedLng,
        label: "My current location",
        city: "Current location",
        country: "",
        timeZone: deviceTimeZone(),
      });
      setLocating(false);
      toast.show(accuracy ? `Location set. Accuracy about ${Math.round(accuracy)} metres.` : "Location set to where you are now.");
    };
    const fail = (message: string) => {
      setLocating(false);
      toast.show(message);
    };
    if (notificationsNative()) {
      void import("@capacitor/geolocation")
        .then(async ({ Geolocation }) => {
          try {
            await Geolocation.requestPermissions();
            const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 12000 });
            apply(position.coords.latitude, position.coords.longitude, position.coords.accuracy);
          } catch {
            fail("Your device did not share its location. Allow location access in settings, or choose a city from the list.");
          }
        })
        .catch(() => fail("Location is not available on this device. Choose a city from the list."));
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
        else fail("Your location could not be found right now. Choose a city from the list.");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
    );
  };

  const chooseCity = (label: string) => {
    const city = CITIES.find((item) => item.label === label);
    if (!city) return;
    setLocation(getCityLocation(city));
  };

  const cycleStatus = (key: PrayerKey) => {
    const current = STATUS_CYCLE.indexOf(dayLog[key] || null);
    logPrayer(dayKey, key, STATUS_CYCLE[(current + 1) % STATUS_CYCLE.length]);
  };

  const togglePrayerReminders = async (checked: boolean) => {
    if (checked) {
      if (!location) {
        toast.show("Choose a location first so reminders know your prayer times.");
        return;
      }
      const allowed = await requestNotificationPermission();
      setPermission(allowed ? "granted" : "denied");
      if (!allowed) {
        toast.show(notificationsNative() ? "Allow notifications in your device settings to receive reminders." : "Notifications are blocked in this browser. Allow them in site settings to receive reminders.");
      }
    }
    updateSettings({ prayerReminders: checked });
  };

  const runTest = async () => {
    setTesting(true);
    const result = await sendTestNotification().catch(() => ({ ok: false, message: "The test could not be sent on this device." }));
    void result;
    setTesting(false);
    toast.show(result.message);
  };

  const selectedCityLabel = location && CITIES.some((item) => item.label === location.label) ? location.label : "";
  const selectedDate = parseDateKey(dayKey);

  return (
    <div>
      <PageHeader
        eyebrow="Salah and worship"
        icon="prayer"
        title="Prayer times, qibla and reminders"
        description="Accurate prayer times for your city, the direction of the qibla, a gentle reminder before each prayer and a private log of the prayers you have prayed."
      />

      {!hydrated ? (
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
            <Card>
              <SectionHead
                title={isToday ? "Today's prayer times" : formatDate(selectedDate, { weekday: "long", day: "numeric", month: "long" })}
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
                          <small>{row.arabic} · {formatPrayerDateTime(time, timeZone)}</small>
                        </div>
                        {isPrayerKey(row.key) ? (
                          <Tooltip label={status ? `${PRAYER_STATUS_LABELS[status]}. Tap to change.` : "Tap to log this prayer"}>
                            <button type="button" className={cn("status-chip", status && "logged", passed && !status && "soft")} onClick={() => cycleStatus(row.key as PrayerKey)}>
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
                Times are calculated for {location?.label || "your location"} using the {CALC_METHODS.find((item) => item.id === settings.method)?.name || "selected"} method and the {settings.madhab === "hanafi" ? "Hanafi" : "Shafi"} Asr calculation. Local mosques may follow a slightly different timetable, so follow your mosque when it differs.
              </p>
            </Card>

            <Card>
              <SectionHead title="Prayer log" description="A private record of the five daily prayers. Tap a prayer above to mark it as on time, in congregation, made up, or missed." />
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
                <Link href="/settings/" className="btn btn-secondary btn-sm"><Icon name="shield" size={15} /> Prayer settings</Link>
              </div>
            </Card>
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
                  <span className="field-label">Pick a city</span>
                  <select className="select" value={selectedCityLabel} onChange={(event) => chooseCity(event.target.value)} aria-label="Choose a city">
                    <option value="">Choose a city</option>
                    {CITIES.map((city) => <option key={city.label} value={city.label}>{city.label}</option>)}
                  </select>
                </label>
                <Button icon="pin" onClick={useMyLocation} loading={locating}>Use my current location</Button>
                {location ? (
                  <Button variant="ghost" size="sm" icon="refresh" onClick={() => setLocation({ ...location, label: location.label || "My current location" })}>Refresh prayer times</Button>
                ) : null}
              </div>
              <p className="tiny muted" style={{ marginTop: 10 }}>Your location stays on this device. It is only shared with your account if you choose to sync.</p>
            </Card>

            <Card>
              <SectionHead title="Qibla direction" description={location ? "The dial shows true north. The gold needle points to the Kaaba in Makkah." : "Choose a location to see the qibla."} />
              {location && qibla != null ? (
                <div className="qibla-wrap">
                  <QiblaCompass angle={qibla} size={196} />
                  <div>
                    <div className="qibla-angle">{Math.round(qibla)}°</div>
                    <div className="tiny muted">from true north · facing {compassPoint(qibla)}</div>
                    <p className="small muted" style={{ marginTop: 8 }}>Hold a compass flat, find north, then turn until you face {Math.round(qibla)} degrees clockwise from north.</p>
                  </div>
                </div>
              ) : (
                <div className="empty" style={{ padding: "20px 12px" }}>
                  <Icon name="compass" size={30} />
                  <p>Your qibla direction will appear here.</p>
                </div>
              )}
            </Card>

            <Card>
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
                <div className="meta"><strong>Calculation method</strong><small>Matches your local authority when possible.</small></div>
                <select className="select" style={{ width: 180 }} value={settings.method} onChange={(event) => updateSettings({ method: event.target.value })} aria-label="Calculation method">
                  {CALC_METHODS.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                </select>
              </div>
              <div className="setting-row">
                <div className="meta"><strong>Asr calculation</strong><small>Shafi and Hanafi differ on the start of Asr.</small></div>
                <Segmented value={settings.madhab} onChange={(value) => updateSettings({ madhab: value })} label="Asr calculation" options={[{ value: "shafi", label: "Shafi" }, { value: "hanafi", label: "Hanafi" }]} />
              </div>
              <div className="row-wrap" style={{ marginTop: 10 }}>
                <Button size="sm" icon="bell" onClick={() => void runTest()} loading={testing}>Send a test notification</Button>
                <span className="tiny muted">Permission: {permission === "granted" ? "allowed" : permission === "denied" ? "blocked in settings" : permission === "unsupported" ? "not supported here" : "not asked yet"}</span>
              </div>
            </Card>
          </div>
        </div>
      )}
      <Toast message={toast.message} />
    </div>
  );
}
