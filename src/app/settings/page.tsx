"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, SectionHead, Segmented, Skeleton, Toast, Toggle, Tooltip, useToast } from "@/components/ui";
import { APP_VERSION, CALC_METHOD_BY_ID, CALC_METHOD_GROUPS, CALC_METHODS } from "@/lib/constants";
import { getHadithIndex, getQuranIndex } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { exactAlarmPermission, notificationPermission, notificationsNative, openExactAlarmSettings, requestNotificationPermission, scheduleAllReminders, sendTestNotification } from "@/lib/notifications";
import { currentDateKeyFor, deviceTimeZone, getPrayerDay } from "@/lib/prayer";
import { describeOfficialSource, useOfficialPrayerSync } from "@/lib/prayerSource";
import { isNativePlatform } from "@/lib/speech";
import { getSyncableData, useAppStore, useHydrated } from "@/lib/store";
import { pinHomeWidget, WIDGET_TEMPLATES } from "@/lib/widget";
import { cn, downloadText, formatDate, timeAgo } from "@/lib/utils";

type SectionId = "profile" | "appearance" | "quran" | "prayers" | "adhkar" | "offline" | "data" | "about";

const SECTIONS: { id: SectionId; label: string; icon: IconName }[] = [
  { id: "profile", label: "Your profile", icon: "user" },
  { id: "appearance", label: "Appearance", icon: "sun" },
  { id: "quran", label: "Quran reading", icon: "book" },
  { id: "prayers", label: "Prayer", icon: "prayer" },
  { id: "adhkar", label: "Notifications", icon: "bell" },
  { id: "offline", label: "Offline content", icon: "download" },
  { id: "data", label: "Your data", icon: "shield" },
  { id: "about", label: "About Deen", icon: "info" },
];

const OFFLINE_KEY = "deen-offline-info-v1";

interface OfflineInfo {
  at: string;
  count: number;
}

export default function SettingsPage() {
  const hydrated = useHydrated();
  const toast = useToast();
  const settings = useAppStore((state) => state.settings);
  const quran = useAppStore((state) => state.quran);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setQuranGoal = useAppStore((state) => state.setQuranGoal);
  const resetAll = useAppStore((state) => state.resetAll);
  const indexState = useAsync(getQuranIndex, []);

  const [active, setActive] = useState<SectionId>("appearance");
  const [permission, setPermission] = useState("default");
  const [exactAlarm, setExactAlarm] = useState("unsupported");
  const [testing, setTesting] = useState(false);
  const [widgetBusy, setWidgetBusy] = useState<"" | "auto" | "manual">("");
  const [nameInput, setNameInput] = useState("");
  const [offlineInfo, setOfflineInfo] = useState<OfflineInfo | null>(null);

  const toggleReminder = async (key: "prayerReminders" | "prayerLogReminders" | "adhkarReminders" | "calendarReminders", checked: boolean) => {
    if (checked) {
      const allowed = await requestNotificationPermission();
      void notificationPermission().then(setPermission);
      if (!allowed) {
        toast.show(notificationsNative() ? "Allow notifications in your device settings to receive reminders." : "Notifications are blocked in this browser. Allow them in site settings to receive reminders.");
        return;
      }
    }
    updateSettings({ [key]: checked });
    if (checked && notificationsNative()) {
      const status = await exactAlarmPermission();
      setExactAlarm(status);
      if (status !== "granted" && status !== "unsupported") {
        const updated = await openExactAlarmSettings();
        setExactAlarm(updated);
        toast.show(updated === "granted" ? "Reminder turned on. Exact alarms are allowed, so it will arrive on time." : "Reminder turned on. Allow Deen in Alarms and reminders so it is not delayed.");
        return;
      }
    }
    toast.show(checked ? "Reminder turned on." : "Reminder turned off.");
  };
  const [offlineProgress, setOfflineProgress] = useState<{ active: boolean; done: number; total: number; error: string | null }>({ active: false, done: 0, total: 0, error: null });
  const location = settings.location;
  const sampleDayKey = location ? currentDateKeyFor(location, new Date()) : "";
  const officialPrayer = useOfficialPrayerSync(location, sampleDayKey || undefined);

  useEffect(() => {
    if (!hydrated) return;
    setNameInput(settings.name || "");
    void notificationPermission().then(setPermission);
    if (notificationsNative()) void exactAlarmPermission().then(setExactAlarm);
    try {
      const raw = localStorage.getItem(OFFLINE_KEY);
      if (raw) setOfflineInfo(JSON.parse(raw) as OfflineInfo);
    } catch {
      /* ignore */
    }
  }, [hydrated]);

  const native = useMemo(() => isNativePlatform(), []);
  const canOfflineWeb = !native && typeof navigator !== "undefined" && "serviceWorker" in navigator;

  const jump = (id: SectionId) => {
    setActive(id);
    const element = document.getElementById(`settings-${id}`);
    if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const allowExactAlarms = async () => {
    const status = await openExactAlarmSettings();
    setExactAlarm(status);
    if (status === "granted") {
      const report = await scheduleAllReminders(useAppStore.getState());
      toast.show(report.message);
    } else {
      toast.show("Allow Deen in Alarms and reminders so prayer alerts arrive on time.");
    }
  };

  const runTest = async () => {
    setTesting(true);
    const result = await sendTestNotification().catch(() => ({ ok: false, message: "The test could not be sent on this device." }));
    setTesting(false);
    void notificationPermission().then(setPermission);
    toast.show(result.message);
  };

  const saveOffline = async () => {
    if (native) {
      toast.show("The Android app already keeps the Quran, hadith and adhkar on your device.");
      return;
    }
    if (!canOfflineWeb) {
      toast.show("Offline saving is not supported in this browser. Use the Android app or install Deen as an app.");
      return;
    }
    try {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        toast.show("Reload Deen once so offline saving can start, then tap again.");
        return;
      }
      const index = await getQuranIndex();
      const hadithIndex = await getHadithIndex();
      const urls: string[] = ["/data/quran/index.json", "/data/adhkar.json", "/data/hadith/index.json"];
      for (const chapter of index.chapters) {
        urls.push(`/data/quran/${chapter.id}.json`, `/data/words/${chapter.id}.json`, `/data/tafsir/${chapter.id}.json`);
      }
      for (const collection of hadithIndex.collections) urls.push(`/data/${collection.file}`);
      setOfflineProgress({ active: true, done: 0, total: urls.length, error: null });
      let done = 0;
      let cursor = 0;
      const worker = async () => {
        while (cursor < urls.length) {
          const url = urls[cursor];
          cursor += 1;
          try {
            const response = await fetch(url);
            if (!response.ok) throw new Error("load failed");
            await response.arrayBuffer();
          } catch {
            throw new Error("Some content could not be saved. Check your connection and try again.");
          }
          done += 1;
          setOfflineProgress({ active: true, done, total: urls.length, error: null });
        }
      };
      await Promise.all(Array.from({ length: 4 }, () => worker()));
      const info: OfflineInfo = { at: new Date().toISOString(), count: urls.length };
      localStorage.setItem(OFFLINE_KEY, JSON.stringify(info));
      setOfflineInfo(info);
      setOfflineProgress({ active: false, done: urls.length, total: urls.length, error: null });
      toast.show("All Quran, tafsir and hadith files are saved for offline use.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Offline saving did not finish. Try again.";
      setOfflineProgress((current) => ({ ...current, active: false, error: message }));
      toast.show(message);
    }
  };

  const exportData = () => {
    const data = { exportedAt: new Date().toISOString(), app: "Deen", version: APP_VERSION, data: getSyncableData() };
    downloadText(`deen-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json");
    toast.show("Backup file prepared. Check your downloads.");
  };

  const confirmReset = () => {
    if (window.confirm("Reset all Deen data on this device? This removes your saved items, prayer log, reading progress, memorization plans and settings. It cannot be undone.")) {
      resetAll();
      setOfflineInfo(null);
      localStorage.removeItem(OFFLINE_KEY);
      toast.show("Deen has been reset on this device.");
    }
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading settings">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="settings-layout">
          <Skeleton style={{ height: 260, borderRadius: 18 }} />
          <div className="stack">{[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 190, borderRadius: 24 }} />)}</div>
        </div>
      </div>
    );
  }

  const reciters = indexState.data?.reciters || [];
  const sampleTimes = location ? getPrayerDay(location, sampleDayKey, settings.method, settings.madhab) : null;
  const activeWidgetTemplate = WIDGET_TEMPLATES.find((template) => template.id === (settings.widgetTemplate || "emerald")) || WIDGET_TEMPLATES[0];

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        icon="sliders"
        title="Make Deen feel like yours"
        description="Reading preferences, prayer calculation, reminders, offline saving and your data, all in one place. Changes save immediately on this device."
      />

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => (
            <button key={section.id} type="button" className={active === section.id ? "active" : ""} onClick={() => jump(section.id)}>
              <Icon name={section.icon} /> {section.label}
            </button>
          ))}
        </nav>

        <div className="stack" style={{ gap: 20 }}>
          <Card id="settings-profile" className="settings-section">
            <SectionHead title="Your profile" description="Your name, your profile and the way you follow prayer. Stored only on this device." />
            <div className="setting-row">
              <div className="meta"><strong>Your name</strong><small>Stored only on this device.</small></div>
              <div className="row-wrap" style={{ gap: 6, justifyContent: "flex-end" }}>
                <input className="input" value={nameInput} onChange={(event) => setNameInput(event.target.value)} placeholder="Your name" maxLength={40} aria-label="Your name" style={{ width: 160, minHeight: 36, padding: "6px 10px", fontSize: "0.82rem" }} />
                <Button variant="secondary" size="sm" icon="save" disabled={!nameInput.trim() || nameInput.trim() === (settings.name || "")} onClick={() => { updateSettings({ name: nameInput.trim().replace(/\s+/g, " ").slice(0, 40) }); toast.show("Your name is saved."); }}>Save</Button>
              </div>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Profile</strong><small>Choosing Female adds a private Period tracker to your menu and dashboard links. You can change this any time.</small></div>
              <Segmented value={settings.sex || "unset"} onChange={(value) => updateSettings({ sex: value === "unset" ? "" : (value as "male" | "female") })} label="Profile" options={[{ value: "unset", label: "Not set" }, { value: "male", label: "Male" }, { value: "female", label: "Female" }]} />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Prayer school (madhab)</strong><small>Used for the Asr prayer time and to point you to the right study guide. Shafi, Maliki and Hanbali use the earlier Asr time. Hanafi uses the later time.</small></div>
              <select className="select" style={{ width: 220 }} value={settings.madhab} onChange={(event) => updateSettings({ madhab: event.target.value as typeof settings.madhab })} aria-label="Prayer school">
                <option value="shafi">Shafi&apos;i</option>
                <option value="hanafi">Hanafi</option>
                <option value="maliki">Maliki</option>
                <option value="hanbali">Hanbali</option>
              </select>
            </div>
            {settings.sex === "female" ? (
              <div className="row-wrap" style={{ marginTop: 12 }}>
                <Link href="/period/" className="btn btn-primary btn-sm"><Icon name="heart" size={15} /> Open Period tracker</Link>
                <span className="tiny muted">Log period days and see a simple private prediction.</span>
              </div>
            ) : null}
          </Card>

          <Card id="settings-appearance" className="settings-section">
            <SectionHead title="Appearance" description="Light, dark, or follow your device." />
            <div className="setting-row">
              <div className="meta"><strong>Theme</strong><small>Your choice applies across the whole app and is remembered on this device.</small></div>
              <Segmented value={settings.theme} onChange={(value) => updateSettings({ theme: value })} label="Theme" options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "Device" }]} />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Reduce motion</strong><small>Softens page transitions and animations. Your device setting is respected automatically too.</small></div>
              <Toggle checked={settings.reduceMotion} onChange={(checked) => updateSettings({ reduceMotion: checked })} label="Reduce motion" />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Dashboard cards</strong><small>Choose which cards appear on your dashboard.</small></div>
              <Link href="/" className="btn btn-secondary btn-sm"><Icon name="grid" size={15} /> Open dashboard</Link>
            </div>
          </Card>

          <Card id="settings-quran" className="settings-section">
            <SectionHead title="Quran reading" description="How the mushaf looks and sounds for you." />
            <div className="setting-row">
              <div className="meta"><strong>English transliteration</strong><small>Show the Latin letter pronunciation guide below each ayah.</small></div>
              <Toggle checked={settings.translit} onChange={(checked) => updateSettings({ translit: checked })} label="Transliteration" />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>English meaning</strong><small>Show the Saheeh International translation below each ayah.</small></div>
              <Toggle checked={settings.translation} onChange={(checked) => updateSettings({ translation: checked })} label="Translation" />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Arabic text size</strong><small>Current size: {settings.arabicFontSize} pixels. The Arabic uses the Scheherazade New typeface for duas and hadith, and the Uthmanic Hafs typeface for Quran ayahs and Quranic adhkar.</small></div>
              <div className="row" style={{ gap: 10, minWidth: 210 }}>
                <span className="tiny muted">A</span>
                <input type="range" min={24} max={48} step={2} value={settings.arabicFontSize} onChange={(event) => updateSettings({ arabicFontSize: Number(event.target.value) })} aria-label="Arabic text size" style={{ flex: 1, accentColor: "var(--brand-2)" }} />
                <span style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>A</span>
              </div>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Reciter</strong><small>The voice used for ayah audio. Audio streams from the Islamic Network CDN.</small></div>
              <select className="select" style={{ width: 280, maxWidth: "100%" }} value={settings.reciterId} onChange={(event) => updateSettings({ reciterId: event.target.value })} aria-label="Reciter" disabled={!reciters.length}>
                {reciters.length ? reciters.map((reciter) => <option key={reciter.id} value={reciter.id}>{reciter.name} · {reciter.style}</option>) : <option value={settings.reciterId}>Loading reciters</option>}
              </select>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Daily reading goal</strong><small>Number of ayahs you aim to read each day. Used on your dashboard and activity log.</small></div>
              <div className="row" style={{ gap: 6 }}>
                <Tooltip label="Decrease goal"><Button variant="secondary" size="icon-sm" aria-label="Decrease daily goal" onClick={() => setQuranGoal(Math.max(1, quran.dailyGoal - 1))}><Icon name="minus" size={15} /></Button></Tooltip>
                <span className="pill" style={{ minWidth: 62, justifyContent: "center" }}>{quran.dailyGoal} ayahs</span>
                <Tooltip label="Increase goal"><Button variant="secondary" size="icon-sm" aria-label="Increase daily goal" onClick={() => setQuranGoal(Math.min(100, quran.dailyGoal + 1))}><Icon name="plus" size={15} /></Button></Tooltip>
              </div>
            </div>
          </Card>

          <Card id="settings-prayers" className="settings-section">
            <SectionHead title="Prayer" description="Location, calculation and reminders for the five daily prayers." />
            <div className="setting-row">
              <div className="meta"><strong>Location</strong><small>{location ? `${location.label} · ${location.timeZone || deviceTimeZone()}` : "No location set yet. Prayer times need your city."}</small></div>
              <Link href="/salah/" className="btn btn-secondary btn-sm"><Icon name="pin" size={15} /> {location ? "Change location" : "Set location"}</Link>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Calculation method</strong><small>Choose the method used by your local mosque or authority when possible.</small></div>
              <select className="select" style={{ width: 260, maxWidth: "100%" }} value={settings.method} onChange={(event) => updateSettings({ method: event.target.value })} aria-label="Calculation method">
                {CALC_METHOD_GROUPS.map((group) => (
                  <optgroup key={group} label={group}>
                    {CALC_METHODS.filter((method) => method.group === group).map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              {CALC_METHOD_BY_ID[settings.method] ? `${CALC_METHOD_BY_ID[settings.method].params}. ` : null}
              <Link href="/salah/" className="link">See parameters, regions and sources</Link>
            </p>
            <div className="setting-row">
              <div className="meta"><strong>Prayer school (madhab)</strong><small>Shafi, Maliki and Hanbali use the earlier Asr time. Hanafi uses the later time. You can also change this in Your profile.</small></div>
              <select className="select" style={{ width: 220 }} value={settings.madhab} onChange={(event) => updateSettings({ madhab: event.target.value as typeof settings.madhab })} aria-label="Prayer school">
                <option value="shafi">Shafi&apos;i</option>
                <option value="hanafi">Hanafi</option>
                <option value="maliki">Maliki</option>
                <option value="hanbali">Hanbali</option>
              </select>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Prayer reminders</strong><small>{native ? "Scheduled on this device by the Android app, even when the app is closed. They appear in your phone notification bar with Deen's own soft chime." : "On the website, reminders appear while a Deen tab stays open. The Android app sends them when closed."}</small></div>
              <Toggle checked={settings.prayerReminders} onChange={(checked) => void toggleReminder("prayerReminders", checked)} label="Prayer reminders" />
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Unlogged prayer reminder</strong><small>If today&apos;s prayers are still not logged, Deen asks you in the evening and reminds you to log them. Unlogged prayers become missed when the day ends.</small></div>
              <Toggle checked={settings.prayerLogReminders} onChange={(checked) => void toggleReminder("prayerLogReminders", checked)} label="Unlogged prayer reminder" />
            </div>
            {settings.prayerLogReminders ? (
              <div className="setting-row">
                <div className="meta"><strong>Unlogged reminder time</strong><small>When Deen checks your unlogged prayers and reminds you.</small></div>
                <input className="input" type="time" style={{ width: 140 }} value={settings.prayerLogTime} onChange={(event) => updateSettings({ prayerLogTime: event.target.value })} aria-label="Unlogged prayer reminder time" />
              </div>
            ) : null}
            <div className="setting-row">
              <div className="meta"><strong>Remind me before prayer</strong><small>How early each reminder arrives.</small></div>
              <select className="select" style={{ width: 170 }} value={settings.preMinutes} onChange={(event) => updateSettings({ preMinutes: Number(event.target.value) })} aria-label="Minutes before prayer">
                {[0, 5, 10, 15, 20, 30].map((minutes) => <option key={minutes} value={minutes}>{minutes === 0 ? "At prayer time" : `${minutes} minutes before`}</option>)}
              </select>
            </div>
            {native && exactAlarm !== "unsupported" && exactAlarm !== "granted" ? (
              <div className="row-wrap" style={{ marginTop: 12, gap: 10 }}>
                <div className="meta grow"><strong>Exact alarm permission</strong><small>Android asks for this separately from notifications. Without it, reminders can arrive late.</small></div>
                <Button size="sm" icon="clock" onClick={() => void allowExactAlarms()}>Allow exact reminders</Button>
              </div>
            ) : null}
            <div className="setting-row">
              <div className="meta"><strong>Today&apos;s sample times</strong><small>{sampleTimes ? `Fajr ${new Intl.DateTimeFormat("en-GB", { timeZone: sampleTimes.timeZone, hour: "numeric", minute: "2-digit" }).format(sampleTimes.fajr)} · Dhuhr ${new Intl.DateTimeFormat("en-GB", { timeZone: sampleTimes.timeZone, hour: "numeric", minute: "2-digit" }).format(sampleTimes.dhuhr)} · Asr ${new Intl.DateTimeFormat("en-GB", { timeZone: sampleTimes.timeZone, hour: "numeric", minute: "2-digit" }).format(sampleTimes.asr)} · Maghrib ${new Intl.DateTimeFormat("en-GB", { timeZone: sampleTimes.timeZone, hour: "numeric", minute: "2-digit" }).format(sampleTimes.maghrib)} · Isha ${new Intl.DateTimeFormat("en-GB", { timeZone: sampleTimes.timeZone, hour: "numeric", minute: "2-digit" }).format(sampleTimes.isha)}` : "Set a location to see today's times here."} {location && officialPrayer.source ? `Source: ${describeOfficialSource(officialPrayer.source)}.` : location && officialPrayer.status?.state === "loading" ? "Fetching the closest official timetable..." : location ? "Calculated fallback." : ""}</small></div>
              <span className="pill">{location ? location.label.split(",")[0] : "No location"}</span>
            </div>
          </Card>

          <Card id="settings-adhkar" className="settings-section">
            <SectionHead title="Notifications" description="Choose what is sent, when it arrives and whether it uses your name. On Android, reminders arrive in your phone notification bar even when the app is closed." />
            <div className="setting-row">
              <div className="meta"><strong>Use my name in notifications</strong><small>{settings.name ? `Notifications start with "${settings.name}" so you know the reminder is for you.` : "Add your name in Your profile first. Until then notifications use a general greeting."}</small></div>
              <Toggle checked={settings.notifyName} onChange={(checked) => updateSettings({ notifyName: checked })} label="Use my name in notifications" />
            </div>

            <div className="notify-group">
              <div className="notify-group-head"><Icon name="prayer" size={16} /><strong>Prayer reminders</strong></div>
              <div className="setting-row">
                <div className="meta"><strong>Remind me before each prayer</strong><small>{native ? "Sent by the Android app to your phone notification bar." : "Shown while a Deen tab stays open."}</small></div>
                <Toggle checked={settings.prayerReminders} onChange={(checked) => void toggleReminder("prayerReminders", checked)} label="Prayer reminders" />
              </div>
              <div className="setting-row">
                <div className="meta"><strong>How early</strong><small>How early the reminder arrives before the prayer time.</small></div>
                <select className="select" style={{ width: 170 }} value={settings.preMinutes} onChange={(event) => updateSettings({ preMinutes: Number(event.target.value) })} aria-label="Minutes before prayer">
                  {[0, 5, 10, 15, 20, 30].map((minutes) => <option key={minutes} value={minutes}>{minutes === 0 ? "At prayer time" : `${minutes} minutes before`}</option>)}
                </select>
              </div>
            </div>

            <div className="notify-group">
              <div className="notify-group-head"><Icon name="beads" size={16} /><strong>Adhkar reminders</strong></div>
              <div className="setting-row">
                <div className="meta"><strong>Morning and evening adhkar</strong><small>Two short reminders each day at the times you choose below.</small></div>
                <Toggle checked={settings.adhkarReminders} onChange={(checked) => void toggleReminder("adhkarReminders", checked)} label="Adhkar reminders" />
              </div>
              <div className="grid grid-2" style={{ gap: 12, margin: "10px 0" }}>
                <label className="field">
                  <span className="label">Morning reminder time</span>
                  <input className="input" type="time" value={settings.morningTime} onChange={(event) => updateSettings({ morningTime: event.target.value })} />
                </label>
                <label className="field">
                  <span className="label">Evening reminder time</span>
                  <input className="input" type="time" value={settings.eveningTime} onChange={(event) => updateSettings({ eveningTime: event.target.value })} />
                </label>
              </div>
            </div>

            <div className="notify-group">
              <div className="notify-group-head"><Icon name="calendar" size={16} /><strong>Islamic calendar reminders</strong></div>
              <div className="setting-row">
                <div className="meta"><strong>Remind me the evening before</strong><small>For the blessed days you mark with the bell button on the Calendar page, such as Ramadan, Arafah and Ashura.</small></div>
                <Toggle checked={settings.calendarReminders} onChange={(checked) => void toggleReminder("calendarReminders", checked)} label="Calendar reminders" />
              </div>
            </div>

            <div className="notify-group">
              <div className="notify-group-head"><Icon name="moon" size={16} /><strong>Quiet hours</strong></div>
              <div className="setting-row">
                <div className="meta"><strong>Pause adhkar and calendar reminders</strong><small>Prayer reminders still arrive so you do not miss a prayer.</small></div>
                <Toggle checked={settings.quietHours} onChange={(checked) => updateSettings({ quietHours: checked })} label="Quiet hours" />
              </div>
              {settings.quietHours ? (
                <div className="grid grid-2" style={{ gap: 12, margin: "10px 0" }}>
                  <label className="field">
                    <span className="label">Quiet hours start</span>
                    <input className="input" type="time" value={settings.quietStart} onChange={(event) => updateSettings({ quietStart: event.target.value })} />
                  </label>
                  <label className="field">
                    <span className="label">Quiet hours end</span>
                    <input className="input" type="time" value={settings.quietEnd} onChange={(event) => updateSettings({ quietEnd: event.target.value })} />
                  </label>
                </div>
              ) : null}
            </div>

            <div className="row-wrap" style={{ marginTop: 10 }}>
              <Button size="sm" icon="bell" loading={testing} onClick={() => void runTest()}>Send a test notification</Button>
              <span className="tiny muted">Permission: {permission === "granted" ? "allowed" : permission === "denied" ? "blocked in settings" : permission === "unsupported" ? "not supported here" : "not asked yet"}. {native ? "The app asks when you first enable a reminder." : "The website asks when you send a test or turn on a reminder."}</span>
            </div>
            <div className="notice" style={{ marginTop: 12 }}><Icon name="info" /><span>Reminders are a helpful means, not a condition for worship. Prayer times remain valid even if a notification is delayed, and you remain responsible for praying on time.</span></div>
          </Card>

          <Card id="settings-offline" className="settings-section">
            <SectionHead title="Offline content" description="Save every file so the Quran, tafsir, adhkar and hadith work without internet." />
            {native ? (
              <div className="notice"><Icon name="checkCircle" /><span>The Android app includes the full Quran, tafsir, adhkar and hadith library inside the app. Reading and searching work without internet. Only audio streaming needs a connection.</span></div>
            ) : (
              <>
                <p className="small muted" style={{ marginBottom: 12 }}>Deen saves pages and content as you browse. Use this button to save the complete library in advance. The total download is about 60 to 75 MB and is stored in your browser.</p>
                {offlineProgress.error ? <div className="notice rose" style={{ marginBottom: 12 }}><Icon name="alert" /><span>{offlineProgress.error}</span></div> : null}
                {offlineProgress.active || (offlineProgress.total > 0 && offlineProgress.done === offlineProgress.total) ? (
                  <div style={{ marginBottom: 12 }}>
                    <div className="row-between small" style={{ marginBottom: 6 }}><span>{offlineProgress.active ? "Saving content for offline use" : "Offline content saved"}</span><strong>{offlineProgress.done} / {offlineProgress.total} files</strong></div>
                    <div className="progress gold"><span style={{ width: `${offlineProgress.total ? Math.round((offlineProgress.done / offlineProgress.total) * 100) : 0}%` }} /></div>
                  </div>
                ) : null}
                <div className="row-wrap">
                  <Button variant="primary" icon="download" loading={offlineProgress.active} onClick={() => void saveOffline()}>{offlineInfo ? "Update offline content" : "Save all content offline"}</Button>
                  {offlineInfo ? <span className="tiny muted">Last saved {timeAgo(offlineInfo.at)} · {offlineInfo.count} files</span> : <span className="tiny muted">{canOfflineWeb ? "Works in the installed web app and most modern browsers." : "Open Deen in a supported browser or install the app to use offline saving."}</span>}
                </div>
                <p className="tiny muted" style={{ marginTop: 10 }}>Audio recitation streams from the internet and is not included in this offline save. If you clear your browser data, run the save again.</p>
              </>
            )}
          </Card>

          {native ? (
            <Card id="settings-widget" className="settings-section">
              <SectionHead title="Home screen widget" description="Add one of the two Deen widgets to your Android home screen. Each widget now shows more: next prayer, adhkar with translation and transliteration, today&apos;s prayer times, today&apos;s prayer log, the Hijri date with your Quran goal, and the next blessed day. Choose from 13 designs with stars, mosque drawings and soft arches." />
              <div className="setting-row">
                <div className="meta"><strong>Deen Auto slideshow</strong><small>Changes by itself every 15 minutes between the next prayer, adhkar, today&apos;s prayer times, today&apos;s prayer log, the Hijri date with your Quran goal and the next blessed day. Tap Next to skip ahead.</small></div>
                <Button variant="secondary" size="sm" icon="plus" loading={widgetBusy === "auto"} onClick={async () => {
                  if (widgetBusy) return;
                  setWidgetBusy("auto");
                  const pinned = await pinHomeWidget("auto", settings.widgetTemplate || "emerald");
                  setWidgetBusy("");
                  toast.show(pinned ? "Look at your home screen and tap Add." : "Long press your home screen, open Widgets, then choose Deen Auto slideshow.");
                }}>Add auto widget</Button>
              </div>
              <div className="setting-row">
                <div className="meta"><strong>Deen Tap for next</strong><small>Stays on the same card until you tap Next. It never changes by itself.</small></div>
                <Button variant="secondary" size="sm" icon="plus" loading={widgetBusy === "manual"} onClick={async () => {
                  if (widgetBusy) return;
                  setWidgetBusy("manual");
                  const pinned = await pinHomeWidget("manual", settings.widgetTemplate || "emerald");
                  setWidgetBusy("");
                  toast.show(pinned ? "Look at your home screen and tap Add." : "Long press your home screen, open Widgets, then choose Deen Tap for next.");
                }}>Add tap widget</Button>
              </div>
              <div style={{ marginTop: 12 }}>
                <span className="label">Widget template and preview</span>
                <div
                  className={cn("widget-preview", `pattern-${activeWidgetTemplate.pattern}`)}
                  style={{ background: `linear-gradient(145deg, ${activeWidgetTemplate.bg}, ${activeWidgetTemplate.bg2})`, borderColor: activeWidgetTemplate.border, color: activeWidgetTemplate.title }}
                >
                  {activeWidgetTemplate.pattern === "mosque" || activeWidgetTemplate.pattern === "starsMosque" ? (
                    <svg className="widget-preview-mosque" viewBox="0 0 150 70" aria-hidden="true" style={{ color: activeWidgetTemplate.accent }}>
                      <path fill="currentColor" d="M75 8c12 10 17 18 17 27v7H58v-7c0-9 5-17 17-27z" />
                      <rect fill="currentColor" x="50" y="42" width="50" height="28" rx="2" />
                      <rect fill="currentColor" x="17" y="28" width="7" height="42" />
                      <rect fill="currentColor" x="12" y="21" width="17" height="8" rx="2" />
                      <path fill="currentColor" d="M20 21l4-12 4 12z" />
                      <rect fill="currentColor" x="126" y="28" width="7" height="42" />
                      <rect fill="currentColor" x="121" y="21" width="17" height="8" rx="2" />
                      <path fill="currentColor" d="M129 21l4-12 4 12z" />
                      <path fill="currentColor" d="M32 70V46c8 3 13 9 13 18v6H32zM118 70V46c-8 3-13 9-13 18v6h13z" />
                      <path fill="currentColor" d="M75 4l2-4 2 4-2 2z" />
                    </svg>
                  ) : null}
                  <div className="widget-preview-head">
                    <span style={{ color: activeWidgetTemplate.accent }}>DEEN · NEXT PRAYER</span>
                    <span>1 / 6</span>
                  </div>
                  <div className="widget-preview-line" style={{ background: activeWidgetTemplate.border }} />
                  <span className="widget-preview-kicker" style={{ color: activeWidgetTemplate.accent }}>Next prayer</span>
                  <strong>Maghrib</strong>
                  <p style={{ color: activeWidgetTemplate.sub }}>6:42 PM · in 1 h 12 min · 3 of 5 prayers logged</p>
                  <div className="widget-preview-foot">
                    <span>Open Deen</span>
                    <span className="widget-preview-pill" style={{ color: activeWidgetTemplate.accent, borderColor: activeWidgetTemplate.accent }}>Next ›</span>
                  </div>
                </div>
                <div className="design-palettes" style={{ marginTop: 6 }}>
                  {WIDGET_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      className={cn("design-palette", (settings.widgetTemplate || "emerald") === template.id && "active")}
                      onClick={() => { updateSettings({ widgetTemplate: template.id }); toast.show(`${template.name} saved for your next widget. Choose Add auto widget or Add tap widget to place it.`); }}
                      aria-pressed={(settings.widgetTemplate || "emerald") === template.id}
                    >
                      <span className="design-swatches"><span style={{ background: template.bg }} /><span style={{ background: template.accent }} /><span style={{ background: template.bg2 }} /></span>
                      <strong>{template.name}</strong>
                      <small>{template.note}</small>
                    </button>
                  ))}
                </div>
                <p className="tiny muted" style={{ marginTop: 8 }}>The design you pick here is used for the next widget you add, and each widget keeps its own design and its own slide. Add more widgets with different designs, or remove a widget and add it again to change its design. Widgets update the next time you open Deen on your Android phone. Update Deen to version {APP_VERSION} to see the new designs, the per-widget designs and the Next button that stays visible on every card.</p>
              </div>
            </Card>
          ) : null}

          <Card id="settings-data" className="settings-section">
            <SectionHead title="Your data" description="Your worship record stays yours. Export a backup or start fresh." />
            <div className="setting-row">
              <div className="meta"><strong>Stored on this device</strong><small>Deen has no accounts and no sign in. Your progress stays in this browser or app.</small></div>
              <Link href="/about/" className="btn btn-secondary btn-sm"><Icon name="info" size={15} /> About Deen</Link>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Export a backup</strong><small>Download a JSON file with your saved items, reading log, prayer log, memorization plans and settings. Keep it private.</small></div>
              <Button variant="secondary" size="sm" icon="download" onClick={exportData}>Export backup</Button>
            </div>
            <div className="setting-row">
              <div className="meta"><strong>Reset Deen on this device</strong><small>Removes everything stored locally. This cannot be undone. Export a backup first if you want to keep your record.</small></div>
              <Button variant="danger" size="sm" icon="trash" onClick={confirmReset}>Reset local data</Button>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>Deen does not sell or share your data. There are no ads and no tracking scripts.</p>
          </Card>

          <Card id="settings-about" className="settings-section">
            <SectionHead title="About Deen" description={`Version ${APP_VERSION} · built for calm, authentic daily worship.`} />
            <div className="row-wrap" style={{ marginBottom: 12 }}>
              <Badge tone="green" icon="shield">No ads</Badge>
              <Badge tone="gold" icon="book">Sources cited</Badge>
              <Badge icon="smartphone">Android and web</Badge>
              <Badge icon="lock">Private by default</Badge>
            </div>
            <p className="small muted" style={{ lineHeight: 1.75, marginBottom: 10 }}>
              Deen is made by Faraz and Gianna. It is a free daily worship companion for Muslims who want to read, pray, remember and learn in a calm place without ads, accounts or tracking.
            </p>
            <p className="small muted" style={{ lineHeight: 1.75, marginBottom: 12 }}>
              The Quran text, translation, transliteration and tafsir come from open, credited sources. Word by word meanings come from the Quran.com word by word translation. Hadith text and gradings come from the HadithsJSONFormat dataset of sunnah.com texts. Adhkar and duas come from the Daily Adhkar and Duas dataset, with weak entries removed. Adhkar audio comes from OpenDua and the Quran audio from the Islamic Network CDN.
            </p>
            <div className="row-wrap">
              <Link href="/about/" className="btn btn-primary btn-sm"><Icon name="info" size={15} /> Read about Deen</Link>
              <Link href="/download/" className="btn btn-secondary btn-sm"><Icon name="download" size={15} /> Get the Android app</Link>
              <Link href="/privacy/" className="btn btn-ghost btn-sm">Privacy and credits</Link>
            </div>
            <p className="tiny muted" style={{ marginTop: 12 }}>Authored lessons, tajweed notes, quizzes and Hajj guides are marked as pending qualified scholarly review. Scripture and cited narrations keep their original references. Built by Faraz and Gianna. Updated {formatDate(new Date())}.</p>
          </Card>
        </div>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
