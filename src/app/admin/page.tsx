"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminPhonePreview } from "@/components/AdminPhonePreview";
import { BrandLogo, Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, SectionHead, Skeleton, Toast, Toggle, Tooltip, useToast } from "@/components/ui";
import { DEFAULT_APP_CONFIG, fetchAppConfig, formatBytes, getPreviewConfig, setPreviewConfig, useAppConfig, type AppConfig } from "@/lib/config";
import { LESSONS } from "@/content/learning";
import { DEFAULT_DESIGN, DESIGN_PALETTES, HOME_WIDGETS, normalizeDesign } from "@/lib/design";
import { cn } from "@/lib/utils";

const STUDIO_KEY_STORAGE = "deen-studio-key";

async function checkAdminKey(key: string): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/verify", { method: "POST", headers: { Authorization: `Bearer ${key}` } });
    return response.ok;
  } catch {
    return false;
  }
}

const FEATURE_LABELS: { key: string; label: string; note: string }[] = [
  { key: "quran", label: "Quran reader", note: "Full mushaf, transliteration, translation, tafsir and audio." },
  { key: "salah", label: "Salah and qibla", note: "Prayer times, qibla and prayer reminders." },
  { key: "adhkar", label: "Adhkar and duas", note: "Remembrance library with counters and audio." },
  { key: "hadith", label: "Hadith library", note: "Authentic narrations with search and gradings." },
  { key: "learn", label: "Islamic Learning", note: "Thirteen subjects with lessons and evidence." },
  { key: "tajweed", label: "Tajweed", note: "Eight recitation lessons with Quran examples." },
  { key: "memorize", label: "Memorization", note: "Hifz plans, self testing and spaced review." },
  { key: "calendar", label: "Islamic calendar", note: "Hijri dates, fasting days and reminders." },
  { key: "hajj", label: "Hajj and Umrah", note: "Step by step guides with checklists." },
  { key: "library", label: "Personal Library", note: "Saved items, folders and notes." },
  { key: "quizzes", label: "Quizzes", note: "Self checking quizzes with explanations." },
];

interface PublishResult {
  ok?: boolean;
  updatedAt?: string;
  stale?: boolean;
  commit?: string | null;
  commitUrl?: string | null;
  deployTriggered?: boolean;
  deployNote?: string;
  message?: string;
  error?: string;
}

function validateForm(form: AppConfig): string | null {
  if (form.announcement.active && form.announcement.text.trim().length < 2) return "Add announcement text before turning the announcement on.";
  if (!/^[0-9A-Za-z._-]+$/.test(form.updateNotice.version.trim())) return "Update notice version may only contain letters, numbers, dots, dashes and underscores.";
  if (form.updateNotice.active && form.updateNotice.message.trim().length < 2) return "Add an update notification message before sending it.";
  if (!form.design.brandName.trim()) return "The app name cannot be empty.";
  if (!form.home.heroTitle.trim()) return "The dashboard hero title cannot be empty.";
  if (!form.home.heroLine.trim()) return "The dashboard hero line cannot be empty.";
  if (!form.home.featuredLessonId) return "Choose a featured lesson for the dashboard.";
  if (!/^[0-9A-Za-z._-]+$/.test(form.download.version.trim())) return "Version may only contain letters, numbers, dots, dashes and underscores.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.download.releaseDate)) return "Choose a release date.";
  const apk = form.download.apkUrl.trim();
  if (!apk || !(apk.startsWith("/") || apk.startsWith("https://")) || !apk.toLowerCase().endsWith(".apk")) return "The APK link must be a site path starting with / or an https link, and it must end with .apk.";
  const sha = form.download.sha256.trim().toLowerCase();
  if (sha && !/^[a-f0-9]{64}$/.test(sha)) return "The SHA-256 fingerprint must be 64 hexadecimal characters, or left empty.";
  if (!Number.isFinite(form.download.sizeBytes) || form.download.sizeBytes < 0) return "APK size must be zero or a positive number of bytes.";
  if (!form.download.minAndroid.trim()) return "Add the minimum Android version.";
  return null;
}

export default function AdminPage() {
  const liveConfig = useAppConfig();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [keyChecked, setKeyChecked] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [lockError, setLockError] = useState("");
  const [form, setForm] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [notesText, setNotesText] = useState(DEFAULT_APP_CONFIG.download.notes.join("\n"));
  const [hasPreview, setHasPreview] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [deploy, setDeploy] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<PublishResult | null>(null);
  const [formError, setFormError] = useState("");
  const [releaseVersion, setReleaseVersion] = useState(DEFAULT_APP_CONFIG.download.version);
  const [releaseNotes, setReleaseNotes] = useState(DEFAULT_APP_CONFIG.download.notes.join("\n"));
  const [releaseNotify, setReleaseNotify] = useState("");
  const [building, setBuilding] = useState(false);
  const [releaseResult, setReleaseResult] = useState<PublishResult | null>(null);

  useEffect(() => {
    if (loaded) return;
    let active = true;
    const preview = getPreviewConfig();
    const request = preview ? Promise.resolve(preview) : fetchAppConfig(true);
    void request.then((config) => {
      if (!active) return;
      setForm(config);
      setNotesText(config.download.notes.join("\n"));
      setReleaseVersion(config.download.version);
      setReleaseNotes(config.download.notes.join("\n"));
      setHasPreview(Boolean(preview));
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [loaded]);

  useEffect(() => {
    if (keyChecked) return;
    const saved = typeof window !== "undefined" ? window.sessionStorage.getItem(STUDIO_KEY_STORAGE) : null;
    if (!saved) {
      setKeyChecked(true);
      return;
    }
    let active = true;
    void checkAdminKey(saved).then((ok) => {
      if (!active) return;
      if (ok) {
        setAdminKey(saved);
        setUnlocked(true);
      } else {
        window.sessionStorage.removeItem(STUDIO_KEY_STORAGE);
      }
      setKeyChecked(true);
    });
    return () => {
      active = false;
    };
  }, [keyChecked]);

  const unlock = async () => {
    const key = keyInput.trim();
    if (!key) {
      setLockError("Enter the Studio password.");
      return;
    }
    setUnlocking(true);
    setLockError("");
    const ok = await checkAdminKey(key);
    setUnlocking(false);
    if (!ok) {
      setLockError("The password is not correct. Try again.");
      return;
    }
    window.sessionStorage.setItem(STUDIO_KEY_STORAGE, key);
    setAdminKey(key);
    setKeyInput("");
    setUnlocked(true);
  };

  const lock = () => {
    window.sessionStorage.removeItem(STUDIO_KEY_STORAGE);
    setAdminKey("");
    setUnlocked(false);
    setResult(null);
    setLockError("");
  };

  const setAnnouncement = (patch: Partial<AppConfig["announcement"]>) => setForm((prev) => ({ ...prev, announcement: { ...prev.announcement, ...patch } }));
  const setUpdateNotice = (patch: Partial<AppConfig["updateNotice"]>) => setForm((prev) => ({ ...prev, updateNotice: { ...prev.updateNotice, ...patch } }));
  const setDesign = (patch: Partial<AppConfig["design"]>) => setForm((prev) => ({ ...prev, design: { ...prev.design, ...patch } }));
  const moveWidget = (index: number, direction: number) => {
    setForm((prev) => {
      const order = [...prev.design.homeOrder];
      const target = index + direction;
      if (target < 0 || target >= order.length) return prev;
      [order[index], order[target]] = [order[target], order[index]];
      return { ...prev, design: { ...prev.design, homeOrder: order } };
    });
  };
  const moveWidgetById = (id: string, direction: number) => {
    setForm((prev) => {
      const order = [...prev.design.homeOrder];
      const index = order.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= order.length) return prev;
      [order[index], order[target]] = [order[target], order[index]];
      return { ...prev, design: { ...prev.design, homeOrder: order } };
    });
  };
  const toggleHiddenWidget = (id: string) => {
    setForm((prev) => ({
      ...prev,
      design: {
        ...prev.design,
        homeHidden: prev.design.homeHidden.includes(id) ? prev.design.homeHidden.filter((item) => item !== id) : [...prev.design.homeHidden, id],
      },
    }));
  };
  const setHome = (patch: Partial<AppConfig["home"]>) => setForm((prev) => ({ ...prev, home: { ...prev.home, ...patch } }));
  const setDownload = (patch: Partial<AppConfig["download"]>) => setForm((prev) => ({ ...prev, download: { ...prev.download, ...patch } }));
  const setFeature = (key: string, value: boolean) => setForm((prev) => ({ ...prev, features: { ...prev.features, [key]: value } }));

  const buildPayload = (): AppConfig => ({
    ...form,
    updatedAt: new Date().toISOString(),
    announcement: { ...form.announcement, text: form.announcement.text.trim(), href: form.announcement.href.trim(), label: form.announcement.label.trim() || "Open" },
    updateNotice: { ...form.updateNotice, version: form.updateNotice.version.trim(), message: form.updateNotice.message.trim(), href: form.updateNotice.href.trim() || "/download/" },
    design: normalizeDesign(form.design),
    home: {
      ...form.home,
      heroTitle: form.home.heroTitle.trim(),
      heroLine: form.home.heroLine.trim(),
      primaryCta: form.home.primaryCta.trim() || "Open the Quran",
      secondaryCta: form.home.secondaryCta.trim() || "Today's adhkar",
    },
    download: {
      ...form.download,
      version: form.download.version.trim(),
      apkUrl: form.download.apkUrl.trim(),
      sha256: form.download.sha256.trim().toLowerCase(),
      minAndroid: form.download.minAndroid.trim(),
      sizeBytes: Math.max(0, Math.floor(Number(form.download.sizeBytes) || 0)),
      notes: notesText.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 10),
    },
  });

  const saveDraft = () => {
    const error = validateForm(buildPayload());
    if (error) {
      setFormError(error);
      toast.show(error);
      return;
    }
    setFormError("");
    const payload = buildPayload();
    setPreviewConfig(payload);
    setForm(payload);
    setHasPreview(true);
    toast.show("Draft saved for this browser. Open the app pages to preview it.");
  };

  const discardDraft = async () => {
    setPreviewConfig(null);
    setHasPreview(false);
    const live = await fetchAppConfig(true);
    setForm(live);
    setNotesText(live.download.notes.join("\n"));
    setResult(null);
    setFormError("");
    toast.show("Draft removed. The live config is loaded again.");
  };

  const publish = async (announcementPatch?: Partial<AppConfig["announcement"]>) => {
    const payload = buildPayload();
    if (announcementPatch) payload.announcement = { ...payload.announcement, ...announcementPatch };
    const error = validateForm(payload);
    if (error) {
      setFormError(error);
      toast.show(error);
      return;
    }
    if (!adminKey.trim()) {
      toast.show("Enter the Studio admin key to publish.");
      return;
    }
    setFormError("");
    setPublishing(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminKey.trim()}` },
        body: JSON.stringify({ config: payload, deploy, baseUpdatedAt: form.updatedAt || undefined }),
      });
      let data: PublishResult;
      try {
        data = (await response.json()) as PublishResult;
      } catch {
        data = { error: "The publishing service returned an unreadable response. Check the Worker logs." };
      }
      if (!response.ok) {
        setResult(data);
        toast.show(data.error || "Publishing did not complete.");
        if (response.status === 409) void discardDraft();
        return;
      }
      setResult(data);
      setPreviewConfig(null);
      setHasPreview(false);
      setForm({ ...payload, updatedAt: data.updatedAt || new Date().toISOString() });
      toast.show(data.deployTriggered ? "Published. Deploy workflow started." : "Published. The deploy workflow will pick it up from the commit.");
    } catch {
      const failure = { error: "The Studio service could not be reached. Check your connection and try again." };
      setResult(failure);
      toast.show(failure.error);
    } finally {
      setPublishing(false);
    }
  };

  const sendUpdateNotice = async () => {
    const payload = buildPayload();
    payload.updateNotice = { ...payload.updateNotice, active: true };
    const error = validateForm(payload);
    if (error) {
      setFormError(error);
      toast.show(error);
      return;
    }
    if (!adminKey.trim()) {
      toast.show("Enter the Studio admin key to send the notification.");
      return;
    }
    setFormError("");
    setPublishing(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminKey.trim()}` },
        body: JSON.stringify({ config: payload, deploy: true, baseUpdatedAt: form.updatedAt || undefined }),
      });
      let data: PublishResult;
      try {
        data = (await response.json()) as PublishResult;
      } catch {
        data = { error: "The publishing service returned an unreadable response. Check the Worker logs." };
      }
      if (!response.ok) {
        setResult(data);
        toast.show(data.error || "The update notification was not sent.");
        if (response.status === 409) void discardDraft();
        return;
      }
      setResult(data);
      setPreviewConfig(null);
      setHasPreview(false);
      setForm({ ...payload, updatedAt: data.updatedAt || new Date().toISOString() });
      toast.show("Update notification sent. Installed apps show it on next launch or resume.");
    } catch {
      const failure = { error: "The Studio service could not be reached. Check your connection and try again." };
      setResult(failure);
      toast.show(failure.error);
    } finally {
      setPublishing(false);
    }
  };

  const buildAndroid = async () => {
    const version = releaseVersion.trim();
    if (!/^[0-9A-Za-z._-]+$/.test(version)) {
      toast.show("Version may only contain letters, numbers, dots, dashes and underscores.");
      return;
    }
    if (!adminKey.trim()) {
      toast.show("Enter the Studio admin key to start the build.");
      return;
    }
    setBuilding(true);
    setReleaseResult(null);
    try {
      const response = await fetch("/api/admin/android-release", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminKey.trim()}` },
        body: JSON.stringify({ version, notes: releaseNotes, notifyMessage: releaseNotify.trim() }),
      });
      let data: PublishResult;
      try {
        data = (await response.json()) as PublishResult;
      } catch {
        data = { error: "The build service returned an unreadable response. Check the Worker logs." };
      }
      setReleaseResult(data);
      toast.show(data.error || data.message || "Android build started.");
    } catch {
      const failure = { error: "The Studio service could not be reached. Check your connection and try again." };
      setReleaseResult(failure);
      toast.show(failure.error);
    } finally {
      setBuilding(false);
    }
  };

  if (!keyChecked || !loaded) {
    return (
      <div role="status" aria-label="Loading Deen Studio">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="studio-grid">
          <div className="stack">{[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 190, borderRadius: 24 }} />)}</div>
          <Skeleton style={{ height: 420, borderRadius: 24 }} />
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div>
        <PageHeader
          eyebrow="Deen Studio"
          icon="lock"
          title="Deen Studio is private"
          description="This page is only for the site owners. Enter the Studio password to edit the app and release settings."
        />
        <div className="auth-wrap">
          <Card>
            <div className="auth-mark"><BrandLogo size={60} /></div>
            <h2 style={{ textAlign: "center" }}>Enter the Studio password</h2>
            <p className="small muted" style={{ textAlign: "center", marginTop: 8, marginBottom: 16 }}>
              The Cloudflare Worker checks the password. The browser tab keeps it until the tab closes.
            </p>
            <form onSubmit={(event) => { event.preventDefault(); void unlock(); }} className="stack-sm">
              <label className="field">
                <span className="label">Studio password</span>
                <input className="input" type="password" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} placeholder="Enter the password" autoComplete="current-password" maxLength={200} />
              </label>
              {lockError ? <div className="notice rose" role="alert"><Icon name="alert" /><span>{lockError}</span></div> : null}
              <Button type="submit" variant="primary" icon="lock" className="btn-block" loading={unlocking} style={{ marginTop: 6 }}>Unlock Studio</Button>
            </form>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 14 }}>The Studio is not listed in the app navigation. Open it only by typing /admin/ in the address bar.</p>
          </Card>
        </div>
        <Toast message={toast.message} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Deen Studio"
        icon="layers"
        title="Edit, preview, publish"
        description="Click anything in the phone preview to edit the logo, name, colors, hero, announcement, modules and cards. Save changes to preview them in this browser, then publish to send them live to the app and site."
        actions={
          <>
            {hasPreview ? <Badge tone="gold" icon="edit">Draft preview is on for this browser</Badge> : <Badge tone="green" icon="checkCircle">Showing the live config</Badge>}
            <Button variant="secondary" size="sm" icon="lock" onClick={lock}>Lock Studio</Button>
          </>
        }
      />

      <div className="studio-grid">
        <div className="stack" style={{ gap: 18 }}>
          <Card>
            <SectionHead title="Announcement" description="A short line at the top of every page. Publish to send it as a live pop up card to online users right away." />
            <div className="setting-row" style={{ paddingTop: 0 }}>
              <div className="meta"><strong>Show the announcement</strong><small>Visitors can dismiss it for their current visit.</small></div>
              <Toggle checked={form.announcement.active} onChange={(checked) => setAnnouncement({ active: checked })} label="Show announcement" />
            </div>
            <div className="stack-sm" style={{ marginTop: 10 }}>
              <label className="field">
                <span className="label">Message</span>
                <input className="input" value={form.announcement.text} onChange={(event) => setAnnouncement({ text: event.target.value })} placeholder="For example: Ramadan timetable is now available" maxLength={200} disabled={!form.announcement.active} />
              </label>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <label className="field">
                  <span className="label">Link inside Deen</span>
                  <input className="input" value={form.announcement.href} onChange={(event) => setAnnouncement({ href: event.target.value })} placeholder="/calendar/" maxLength={400} disabled={!form.announcement.active} />
                </label>
                <label className="field">
                  <span className="label">Button label</span>
                  <input className="input" value={form.announcement.label} onChange={(event) => setAnnouncement({ label: event.target.value })} placeholder="Open" maxLength={28} disabled={!form.announcement.active} />
                </label>
              </div>
              <p className="tiny muted">Use a path such as /download/ or /calendar/, or a full https link. Other links are rejected when publishing.</p>
              <div className="row-wrap" style={{ marginTop: 4 }}>
                <Button variant="primary" size="sm" icon="rocket" loading={publishing} onClick={() => void publish()}>Publish announcement</Button>
                {form.announcement.active ? <Button variant="ghost" size="sm" icon="close" loading={publishing} onClick={() => void publish({ active: false })}>Turn off announcement</Button> : null}
                <span className="tiny muted">{form.announcement.active ? "Online users see the pop up card now. The top bar appears after the deploy finishes." : "The announcement is off. Online users do not see a pop up card."}</span>
              </div>
            </div>
          </Card>

          <Card>
            <SectionHead
              title="Design and layout"
              description="Click a palette, pick colors, and move the dashboard cards. The phone preview changes as you edit."
              action={<Button variant="ghost" size="sm" icon="refresh" onClick={() => setDesign(DEFAULT_DESIGN)}>Reset</Button>}
            />
            <div className="stack-sm">
              <div>
                <span className="label">Color palette</span>
                <div className="design-palettes" style={{ marginTop: 6 }}>
                  {DESIGN_PALETTES.map((palette) => (
                    <button
                      key={palette.id}
                      type="button"
                      className={cn("design-palette", form.design.palette === palette.id && "active")}
                      onClick={() => setDesign({ palette: palette.id, brand: palette.brand, gold: palette.gold })}
                      aria-pressed={form.design.palette === palette.id}
                    >
                      <span className="design-swatches"><span style={{ background: palette.brand }} /><span style={{ background: palette.gold }} /><span style={{ background: "#f4efe4" }} /></span>
                      <strong>{palette.name}</strong>
                      <small>{palette.note}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="design-colors">
                <label className="design-color">
                  <input type="color" value={form.design.brand} onChange={(event) => setDesign({ palette: "custom", brand: event.target.value })} aria-label="Brand color" />
                  <span>Brand color<small>{form.design.brand}</small></span>
                </label>
                <label className="design-color">
                  <input type="color" value={form.design.gold} onChange={(event) => setDesign({ palette: "custom", gold: event.target.value })} aria-label="Accent color" />
                  <span>Accent color<small>{form.design.gold}</small></span>
                </label>
              </div>
              <label className="field">
                <span className="label">Corner roundness: {form.design.radius}px</span>
                <input type="range" min={12} max={28} step={1} value={form.design.radius} onChange={(event) => setDesign({ radius: Number(event.target.value) })} style={{ accentColor: "var(--brand-2)" }} />
              </label>
              <div>
                <span className="label">Dashboard cards, top to bottom</span>
                <div className="stack-sm" style={{ marginTop: 6 }}>
                  {form.design.homeOrder.map((id, index) => {
                    const widget = HOME_WIDGETS.find((item) => item.id === id);
                    if (!widget) return null;
                    const hidden = form.design.homeHidden.includes(id);
                    return (
                      <div key={id} className={cn("design-layout-row", hidden && "hidden")}>
                        <span className="prayer-status-icon" style={{ width: 30, height: 30, borderRadius: 9 }}><Icon name={widget.icon} size={15} /></span>
                        <span className="grow meta"><strong>{widget.name}</strong><small>{widget.note}</small></span>
                        <span className="design-move">
                          <button type="button" onClick={() => moveWidget(index, -1)} disabled={index === 0} aria-label={`Move ${widget.name} up`}><Icon name="chevronUp" size={14} /></button>
                          <button type="button" onClick={() => moveWidget(index, 1)} disabled={index === form.design.homeOrder.length - 1} aria-label={`Move ${widget.name} down`}><Icon name="chevronDown" size={14} /></button>
                        </span>
                        <button type="button" className="design-eye" onClick={() => toggleHiddenWidget(id)} aria-label={hidden ? `Show ${widget.name}` : `Hide ${widget.name}`} aria-pressed={!hidden}><Icon name={hidden ? "eyeOff" : "eye"} size={14} /></button>
                      </div>
                    );
                  })}
                </div>
                <p className="tiny muted" style={{ marginTop: 6 }}>Use the arrows to move a card. Use the eye to hide or show it for everyone. Visitors can still hide cards on their own device.</p>
              </div>
            </div>
          </Card>

          <Card>
            <SectionHead title="Update notification" description="Tell people with the Android app installed that a new version is ready. Installed apps check this on launch and resume, show a banner and send a device notification when allowed." />
            <div className="setting-row" style={{ paddingTop: 0 }}>
              <div className="meta"><strong>Send update notifications</strong><small>Each new message is shown once per device.</small></div>
              <Toggle checked={form.updateNotice.active} onChange={(checked) => setUpdateNotice({ active: checked })} label="Update notification on" />
            </div>
            <div className="stack-sm" style={{ marginTop: 10 }}>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <label className="field">
                  <span className="label">Version</span>
                  <input className="input" value={form.updateNotice.version} onChange={(event) => setUpdateNotice({ version: event.target.value })} placeholder="1.0.2" maxLength={24} disabled={!form.updateNotice.active} />
                </label>
                <label className="field">
                  <span className="label">Link</span>
                  <input className="input" value={form.updateNotice.href} onChange={(event) => setUpdateNotice({ href: event.target.value })} placeholder="/download/" maxLength={400} disabled={!form.updateNotice.active} />
                </label>
              </div>
              <label className="field">
                <span className="label">Message</span>
                <input className="input" value={form.updateNotice.message} onChange={(event) => setUpdateNotice({ message: event.target.value })} placeholder="For example: A new version is ready with faster prayer times and a smoother splash screen." maxLength={240} disabled={!form.updateNotice.active} />
              </label>
              <div className="row-wrap">
                <Button variant="primary" icon="bell" loading={publishing} onClick={() => void sendUpdateNotice()}>Send update notification</Button>
                <Button variant="ghost" icon="close" onClick={() => setUpdateNotice({ active: false })}>Turn off</Button>
              </div>
              <p className="tiny muted">Sending publishes the config and starts the deploy. Installed apps see the notice after the deploy finishes. Apps that are fully closed need to be opened once to check.</p>
            </div>
          </Card>

          <Card>
            <SectionHead title="Home page" description="The dashboard hero, buttons and featured lesson card." />
            <div className="stack-sm">
              <label className="field">
                <span className="label">Hero title</span>
                <input className="input" value={form.home.heroTitle} onChange={(event) => setHome({ heroTitle: event.target.value })} maxLength={100} placeholder="Your daily deen, in one calm place." />
              </label>
              <label className="field">
                <span className="label">Hero line</span>
                <input className="input" value={form.home.heroLine} onChange={(event) => setHome({ heroLine: event.target.value })} maxLength={160} placeholder="Read, listen and remember, one calm step at a time." />
              </label>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <label className="field">
                  <span className="label">Main button</span>
                  <input className="input" value={form.home.primaryCta} onChange={(event) => setHome({ primaryCta: event.target.value })} maxLength={30} placeholder="Open the Quran" />
                </label>
                <label className="field">
                  <span className="label">Second button</span>
                  <input className="input" value={form.home.secondaryCta} onChange={(event) => setHome({ secondaryCta: event.target.value })} maxLength={30} placeholder="Today's adhkar" />
                </label>
              </div>
              <label className="field">
                <span className="label">Featured lesson</span>
                <select className="select" value={form.home.featuredLessonId} onChange={(event) => setHome({ featuredLessonId: event.target.value })}>
                  {LESSONS.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
                </select>
              </label>
            </div>
          </Card>

          <Card>
            <SectionHead title="Modules" description="Turn a module off to hide it from navigation and the dashboard. Content files stay in the app." />
            <div>
              {FEATURE_LABELS.map((feature) => (
                <div className="setting-row" key={feature.key}>
                  <div className="meta"><strong>{feature.label}</strong><small>{feature.note}</small></div>
                  <Toggle checked={form.features[feature.key] !== false} onChange={(checked) => setFeature(feature.key, checked)} label={feature.label} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionHead title="Build and release Android app" description="Build a new signed APK on GitHub Actions from this page. No computer needed." />
            <div className="stack-sm">
              <div className="grid grid-2" style={{ gap: 10 }}>
                <label className="field">
                  <span className="label">New version</span>
                  <input className="input" value={releaseVersion} onChange={(event) => setReleaseVersion(event.target.value)} placeholder="1.0.2" maxLength={24} />
                </label>
                <label className="field">
                  <span className="label">Notification message (optional)</span>
                  <input className="input" value={releaseNotify} onChange={(event) => setReleaseNotify(event.target.value)} placeholder="A new version is ready." maxLength={240} />
                </label>
              </div>
              <label className="field">
                <span className="label">Release notes (one item per line)</span>
                <textarea className="textarea" value={releaseNotes} onChange={(event) => setReleaseNotes(event.target.value)} rows={4} />
              </label>
              <div className="row-wrap">
                <Button variant="primary" icon="rocket" loading={building} onClick={() => void buildAndroid()}>Build and release APK</Button>
              </div>
              <p className="tiny muted">The build runs on GitHub Actions and takes about 6 to 10 minutes. It bumps the app version, builds and signs the APK, updates the download page and release notes, then deploys the site. If you add a notification message, it is sent to installed apps after the deploy. The repository needs the Android signing secrets for the build to succeed.</p>
              {releaseResult ? (
                <div className={releaseResult.error ? "notice rose" : "notice"} role="status">
                  <Icon name={releaseResult.error ? "alert" : "checkCircle"} />
                  <span>{releaseResult.error ? <strong>{releaseResult.error}</strong> : <>{releaseResult.message}</>}</span>
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <SectionHead title="Android release details" description="These details power the download page, the SHA-256 fingerprint and the release notes. The cloud build updates them automatically." />
            <div className="grid grid-2" style={{ gap: 10 }}>
              <label className="field">
                <span className="label">Version</span>
                <input className="input" value={form.download.version} onChange={(event) => setDownload({ version: event.target.value })} placeholder="1.0.0" maxLength={24} />
              </label>
              <label className="field">
                <span className="label">Release date</span>
                <input className="input" type="date" value={form.download.releaseDate} onChange={(event) => setDownload({ releaseDate: event.target.value })} />
              </label>
              <label className="field">
                <span className="label">APK size (bytes)</span>
                <input className="input" type="number" min={0} value={form.download.sizeBytes} onChange={(event) => setDownload({ sizeBytes: Number(event.target.value) })} />
                <span className="tiny muted">Shown as {form.download.sizeBytes > 0 ? formatBytes(form.download.sizeBytes) : "Calculating"} on the download page.</span>
              </label>
              <label className="field">
                <span className="label">Minimum Android</span>
                <input className="input" value={form.download.minAndroid} onChange={(event) => setDownload({ minAndroid: event.target.value })} maxLength={80} />
              </label>
            </div>
            <div className="stack-sm" style={{ marginTop: 10 }}>
              <label className="field">
                <span className="label">APK link</span>
                <input className="input" value={form.download.apkUrl} onChange={(event) => setDownload({ apkUrl: event.target.value })} placeholder="/downloads/deen-1.0.0.apk" maxLength={400} />
              </label>
              <label className="field">
                <span className="label">SHA-256 fingerprint</span>
                <input className="input mono" value={form.download.sha256} onChange={(event) => setDownload({ sha256: event.target.value })} placeholder="64 hexadecimal characters" maxLength={64} spellCheck={false} />
              </label>
              <label className="field">
                <span className="label">Release notes (one item per line)</span>
                <textarea className="textarea" value={notesText} onChange={(event) => setNotesText(event.target.value)} rows={4} placeholder={"First public release of Deen.\nFull Quran with transliteration and translation."} />
              </label>
            </div>
          </Card>

          {formError ? <div className="notice rose" role="alert"><Icon name="alert" /><span>{formError}</span></div> : null}

          <div className="row-wrap">
            <Button variant="secondary" icon="save" onClick={saveDraft}>Save draft for this browser</Button>
            {hasPreview ? <Button variant="ghost" icon="refresh" onClick={() => void discardDraft()}>Discard draft</Button> : null}
            <Link href="/" className="btn btn-ghost btn-sm">Preview dashboard <Icon name="arrowRight" size={14} /></Link>
            <Link href="/download/" className="btn btn-ghost btn-sm">Preview download page <Icon name="arrowRight" size={14} /></Link>
          </div>
        </div>

        <aside className="stack sticky-side" style={{ gap: 16 }}>
          <Card className="studio-preview-card">
            <AdminPhonePreview
              config={form}
              onChangeAnnouncement={setAnnouncement}
              onChangeUpdateNotice={setUpdateNotice}
              onChangeHome={setHome}
              onChangeDesign={setDesign}
              onChangeFeature={setFeature}
              onMoveWidget={moveWidgetById}
              onToggleHiddenWidget={toggleHiddenWidget}
              onSaveDraft={saveDraft}
              onPublish={() => void publish()}
              publishing={publishing}
              hasPreview={hasPreview}
            />
          </Card>
          <Card>
            <div className="auth-mark" style={{ marginBottom: 8 }}><BrandLogo size={54} /></div>
            <h2 style={{ textAlign: "center", fontSize: "1.5rem" }}>Publish live</h2>
            <p className="small muted" style={{ textAlign: "center", marginTop: 5, marginBottom: 12 }}>Publishing saves this config to the repository and starts the deploy workflow. Live visitors see it after the deploy finishes.</p>
            <div className="notice" style={{ marginBottom: 12 }}><Icon name="lock" /><span className="small">Studio is unlocked for this browser tab.</span></div>
            <div className="row" style={{ margin: "12px 0" }}>
              <Toggle checked={deploy} onChange={setDeploy} label="Start deploy after publishing" />
              <span className="small">Start the deploy workflow after publishing</span>
            </div>
            <Tooltip label="Commit the config and start the deploy">
              <Button variant="primary" icon="rocket" className="btn-block" loading={publishing} onClick={() => void publish()}>Publish and deploy</Button>
            </Tooltip>
            <div className="ornament-divider" style={{ margin: "14px 0 10px" }}><Ornament size={22} /></div>
            <p className="tiny muted" style={{ textAlign: "center" }}>The Worker checks the Studio password. It is never saved in the repository.</p>

            {result ? (
              <div className={result.error ? "notice rose" : "notice"} style={{ marginTop: 12 }} role="status">
                <Icon name={result.error ? "alert" : "checkCircle"} />
                <span>
                  {result.error ? (
                    <strong>{result.error}</strong>
                  ) : (
                    <>
                      <strong style={{ display: "block" }}>Config saved{result.commit ? ` as commit ${String(result.commit).slice(0, 7)}` : ""}.</strong>
                      <span className="tiny" style={{ display: "block", marginTop: 3 }}>{result.deployNote}</span>
                      {result.commitUrl ? <a href={result.commitUrl} target="_blank" rel="noreferrer" className="link small" style={{ marginTop: 4 }}>View commit <Icon name="external" size={12} /></a> : null}
                    </>
                  )}
                </span>
              </div>
            ) : null}
          </Card>

          <Card>
            <h3>Current config</h3>
            <p className="small muted" style={{ marginTop: 5, marginBottom: 8 }}>What visitors receive from /app-config.json right now.</p>
            <div className="code-box">{JSON.stringify({ announcement: liveConfig.announcement, updateNotice: liveConfig.updateNotice, design: liveConfig.design, home: liveConfig.home, features: liveConfig.features, download: { ...liveConfig.download, notes: liveConfig.download.notes.length } }, null, 2)}</div>
          </Card>
        </aside>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
