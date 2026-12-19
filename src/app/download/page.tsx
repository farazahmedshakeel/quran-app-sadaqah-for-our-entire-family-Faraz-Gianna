"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo, GeometricBand, Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, SectionHead, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { formatBytes, useAppConfig } from "@/lib/config";
import { useInstallPrompt } from "@/lib/hooks";
import { isNativePlatform } from "@/lib/speech";
import { copyText, formatDate } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const FEATURES = [
  { icon: "book" as const, title: "Full Quran", text: "114 surahs with Uthmani script, transliteration, English translation and tafsir." },
  { icon: "prayer" as const, title: "Prayer times and qibla", text: "Accurate times for your city, a calm qibla dial and reminders before each prayer." },
  { icon: "beads" as const, title: "Adhkar and duas", text: "Morning, evening and daily supplications with counters, references and audio." },
  { icon: "scroll" as const, title: "Hadith library", text: "Authentic narrations across eight collections with gradings and search." },
  { icon: "lamp" as const, title: "Learning and tajweed", text: "Thirteen subjects, eight tajweed lessons and quizzes with explanations." },
  { icon: "memorize" as const, title: "Memorization", text: "Hifz plans, self testing and spaced review to keep the Quran close." },
  { icon: "calendar" as const, title: "Hijri calendar", text: "Ramadan, the two Eids, Ashura, Arafah and the white days." },
  { icon: "shield" as const, title: "Private by design", text: "No ads, no trackers. Your worship record stays on your device." },
];

export default function DownloadPage() {
  const { t } = useI18n();
  const config = useAppConfig();
  const toast = useToast();
  const install = useInstallPrompt();
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNativePlatform()), []);
  const download = config.download;
  const ready = Boolean(download.apkUrl && download.sha256 && download.sizeBytes > 0);

  const copySha = async () => {
    const copied = await copyText(download.sha256);
    toast.show(copied ? "SHA-256 fingerprint copied." : "Copying is not available in this browser.");
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("page.download.eyebrow")}
        icon="download"
        title={t("page.download.title")}
        description="Install Deen on your phone for reminders that work with the app closed, or add Deen to your home screen from the browser. The same calm design, the same authentic content."
      />

      <section className="card-dark" style={{ marginBottom: 22, overflow: "hidden" }}>
        <GeometricBand style={{ position: "absolute", right: -20, top: -4, width: 360, opacity: 0.25, color: "#f0d49a" }} />
        <div className="download-hero" style={{ position: "relative", zIndex: 1 }}>
          <div>
            <div className="row-wrap" style={{ marginBottom: 12 }}>
              <span className="row" style={{ gap: 10 }}>
                <BrandLogo size={46} />
                <span>
                  <span style={{ display: "block", fontFamily: "var(--font-display)", fontSize: "1.7rem", color: "#faf3e6", lineHeight: 1.05 }}>Deen</span>
                  <span className="tiny" style={{ color: "#d8b878", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700 }}>Android app</span>
                </span>
              </span>
            </div>
            <h2 style={{ fontSize: "clamp(1.8rem, 3.2vw, 2.6rem)", marginBottom: 10 }}>Your daily deen, in your pocket</h2>
            <p style={{ color: "#b9cdc6", lineHeight: 1.75, maxWidth: 520, marginBottom: 18 }}>{native ? "You are using the Deen Android app. Future updates install over the current version and keep your data. The release details below match this website." : "The direct APK for Android. Download, open the file once, allow installation from this source, and Deen will appear with its own icon and name. Future updates install over the current version and keep your data."}</p>
            <div className="row-wrap">
              {native ? (
                <span className="btn btn-gold" style={{ minHeight: 46, padding: "0 22px" }}>
                  <Icon name="checkCircle" size={17} /> Installed on this device
                </span>
              ) : ready ? (
                <a href={download.apkUrl} download className="btn btn-gold" style={{ minHeight: 46, padding: "0 22px" }}>
                  <Icon name="download" size={17} /> Download APK · {formatBytes(download.sizeBytes)}
                </a>
              ) : (
                <Tooltip label="The APK build is not registered yet">
                  <span className="btn btn-gold" aria-disabled="true" style={{ opacity: 0.65, cursor: "not-allowed" }}><Icon name="download" size={17} /> APK build in progress</span>
                </Tooltip>
              )}
              <Link href="/privacy/" className="btn btn-secondary" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.16)", color: "#f7f0e3" }}>Privacy and credits</Link>
            </div>
            <p className="tiny" style={{ color: "#a9bcb5", marginTop: 10 }}>Version {download.version} · Released {download.releaseDate ? formatDate(new Date(`${download.releaseDate}T12:00:00`), { day: "numeric", month: "long", year: "numeric" }) : "soon"} · {download.minAndroid}</p>
          </div>
          <div className="card" style={{ background: "var(--surface)", color: "var(--ink)", padding: 20 }}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <strong className="row" style={{ gap: 8 }}><Icon name="smartphone" size={17} style={{ color: "var(--brand-2)" }} /> Release details</strong>
              {ready ? <Badge tone="green" icon="checkCircle">Ready</Badge> : <Badge tone="gold" icon="clock">Building</Badge>}
            </div>
            <div className="spec-list">
              <div className="spec"><span>Version</span><strong>{download.version}</strong></div>
              <div className="spec"><span>Size</span><strong>{ready ? formatBytes(download.sizeBytes) : "Pending build"}</strong></div>
              <div className="spec"><span>App ID</span><strong>com.deen.app</strong></div>
              <div className="spec"><span>Requires</span><strong>{download.minAndroid}</strong></div>
            </div>
            <div style={{ marginTop: 12 }}>
              <div className="row-between" style={{ marginBottom: 5 }}>
                <span className="tiny muted uppercase" style={{ fontWeight: 700, letterSpacing: "0.08em" }}>SHA-256 fingerprint</span>
                {download.sha256 ? (
                  <Tooltip label="Copy fingerprint"><Button variant="ghost" size="icon-sm" aria-label="Copy SHA-256" onClick={() => void copySha()}><Icon name="copy" size={14} /></Button></Tooltip>
                ) : null}
              </div>
              <div className="code-box" style={{ maxHeight: 96, fontSize: "0.7rem" }}>{download.sha256 || "The fingerprint will appear here when the signed APK is built and registered."}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid" style={{ marginBottom: 22 }}>
        <Card className="col-5">
          <SectionHead title="Install on Android" description="Three short steps, about a minute." />
          <ol className="steps-list" style={{ padding: 0, margin: 0 }}>
            <li><span><strong>Download the APK</strong> using the gold button above. Use Chrome or your usual browser.</span></li>
            <li><span><strong>Open the downloaded file.</strong> Android may ask for permission to install apps from this browser. Allow it once for this file.</span></li>
            <li><span><strong>Tap Install, then Open.</strong> Deen appears on your home screen as an app. After it installs, delete older APK files to save storage.</span></li>
          </ol>
          <div className="notice" style={{ marginTop: 14 }}><Icon name="shield" /><span>Android Play Protect may show a gentle warning for apps installed outside the Play Store. Choose to continue only if you downloaded the file from this page. Check the SHA-256 fingerprint above if you want to verify the file.</span></div>
          <div className="row-wrap" style={{ marginTop: 12 }}>
            {native ? null : (
              <a href={download.apkUrl} download className={`btn btn-primary btn-sm ${ready ? "" : "feature-off"}`} aria-disabled={!ready} onClick={(event) => { if (!ready) { event.preventDefault(); toast.show("The APK is still being built. Try again soon."); } }}>
                <Icon name="download" size={15} /> Download again
              </a>
            )}
            <Link href="/settings/" className="btn btn-secondary btn-sm"><Icon name="bell" size={15} /> Reminder settings</Link>
          </div>
        </Card>

        <Card className="col-7">
          <SectionHead title="Or add Deen to your home screen" description="Deen is also a progressive web app. It installs from the browser in seconds and works offline." />
          {native ? (
            <div className="notice"><Icon name="checkCircle" /><span>You are already using the Deen Android app. The web install is for browsers and computers.</span></div>
          ) : install.installed ? (
            <div className="notice"><Icon name="checkCircle" /><span>Deen is already installed on this device. Open it from your home screen or app list.</span></div>
          ) : (
            <>
              {install.canInstall ? <Button variant="primary" icon="download" onClick={() => void install.promptInstall()}>Install the web app</Button> : null}
              <div className="grid grid-2" style={{ marginTop: install.canInstall ? 14 : 0, gap: 12 }}>
                <div className="card-soft">
                  <div className="row" style={{ marginBottom: 6 }}><span className="routine-icon"><Icon name="smartphone" /></span><strong>On Android, Chrome</strong></div>
                  <p className="small muted" style={{ lineHeight: 1.7 }}>Open the browser menu (three dots) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. Confirm, and Deen opens full screen from your home screen.</p>
                </div>
                <div className="card-soft">
                  <div className="row" style={{ marginBottom: 6 }}><span className="routine-icon"><Icon name="monitor" /></span><strong>On iPhone and iPad</strong></div>
                  <p className="small muted" style={{ lineHeight: 1.7 }}>Open Deen in Safari, tap the <strong>Share</strong> button, then choose <strong>Add to Home Screen</strong> and tap Add. Deen opens like an app with its own icon.</p>
                </div>
              </div>
              <p className="tiny muted" style={{ marginTop: 12 }}>The web app sends reminders only while a Deen tab stays open. For reminders when the app is closed, use the Android APK. Push notifications on iPhone need an installed app and are not enabled in this release.</p>
            </>
          )}
        </Card>
      </div>

      <section style={{ marginBottom: 22 }}>
        <SectionHead title="What is inside" description="Every section of Deen, designed as one calm experience." />
        <div className="learn-grid">
          {FEATURES.map((feature) => (
            <Card key={feature.title} flat>
              <span className="learn-icon" style={{ width: 40, height: 40, borderRadius: 13, background: "var(--surface-2)", border: "1px solid var(--line)", display: "grid", placeItems: "center", color: "var(--brand-2)", marginBottom: 10 }}><Icon name={feature.icon} /></span>
              <h3 style={{ fontSize: "1.08rem" }}>{feature.title}</h3>
              <p className="small muted" style={{ marginTop: 5, lineHeight: 1.65 }}>{feature.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid">
        <Card className="col-7">
          <SectionHead title={`What is new in ${download.version}`} description="Release notes, updated by the site owners." />
          <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8, color: "var(--ink-2)", fontSize: "0.9rem", lineHeight: 1.65 }}>
            {download.notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
          <div className="ornament-divider" style={{ margin: "16px 0 8px" }}><Ornament size={24} /></div>
          <p className="tiny muted">This page is updated by the site owners. The APK is built from the same code and content as this website. To check a download, compare the SHA-256 fingerprint shown above with the file on your device.</p>
          <p className="tiny muted" style={{ marginTop: 8 }}>Built by Faraz and Gianna.</p>
        </Card>
        <Card className="col-5">
          <SectionHead title="Before you install" description="A few honest notes." />
          <div className="stack-sm">
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">The APK is distributed directly, not through Google Play. Updates need a new download and install over the old version.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">Your local data stays when you install an update. Uninstalling removes the data on that phone.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">Quran recitation audio streams from the internet. Text, tafsir, adhkar and hadith are included offline.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">Authored lessons and guides are pending qualified scholarly review. Source texts keep their references.</span></div>
          </div>
        </Card>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}
