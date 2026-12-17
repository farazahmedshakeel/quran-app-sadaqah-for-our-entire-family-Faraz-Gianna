"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react";
import { BrandLogo } from "./Brand";
import { Icon } from "./Icon";
import { Button, Segmented, Toggle } from "./ui";
import { DESIGN_PALETTES, HOME_WIDGETS, LOGO_PRESETS, resolveDesignVars } from "@/lib/design";
import type { AppConfig } from "@/lib/config";
import { PRAYERS } from "@/lib/constants";
import { LESSONS } from "@/content/learning";

type Zone = "logo" | "theme" | "hero" | "announcement" | "update" | "adhkar" | "modules" | `card:${string}`;

const PREVIEW_FEATURES: { key: string; label: string }[] = [
  { key: "quran", label: "Quran reader" },
  { key: "salah", label: "Salah and qibla" },
  { key: "adhkar", label: "Adhkar and duas" },
  { key: "hadith", label: "Hadith library" },
  { key: "learn", label: "Islamic Learning" },
  { key: "tajweed", label: "Tajweed" },
  { key: "memorize", label: "Memorization" },
  { key: "calendar", label: "Islamic calendar" },
  { key: "hajj", label: "Hajj and Umrah" },
  { key: "library", label: "Personal Library" },
  { key: "quizzes", label: "Quizzes" },
];

function PhoneZone({
  zone,
  selected,
  onSelect,
  className,
  label,
  children,
}: {
  zone: Zone;
  selected: Zone | null;
  onSelect: (zone: Zone) => void;
  className: string;
  label: string;
  children: ReactNode;
}) {
  const activate = () => onSelect(zone);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected === zone}
      className={className + " phone-zone" + (selected === zone ? " active" : "")}
      onClick={activate}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}

export function AdminPhonePreview({
  config,
  onChangeAnnouncement,
  onChangeUpdateNotice,
  onChangeHome,
  onChangeDesign,
  onChangeFeature,
  onMoveWidget,
  onToggleHiddenWidget,
  onSaveDraft,
  onPublish,
  publishing = false,
  hasPreview = false,
}: {
  config: AppConfig;
  onChangeAnnouncement: (patch: Partial<AppConfig["announcement"]>) => void;
  onChangeUpdateNotice: (patch: Partial<AppConfig["updateNotice"]>) => void;
  onChangeHome: (patch: Partial<AppConfig["home"]>) => void;
  onChangeDesign: (patch: Partial<AppConfig["design"]>) => void;
  onChangeFeature: (key: string, value: boolean) => void;
  onMoveWidget: (id: string, direction: number) => void;
  onToggleHiddenWidget: (id: string) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  publishing?: boolean;
  hasPreview?: boolean;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [selected, setSelected] = useState<Zone | null>("logo");
  const [logoError, setLogoError] = useState("");
  const vars = resolveDesignVars(config.design, theme) as CSSProperties;
  const hidden = new Set(config.design.homeHidden);
  const ordered = config.design.homeOrder
    .map((id) => HOME_WIDGETS.find((widget) => widget.id === id))
    .filter((widget): widget is (typeof HOME_WIDGETS)[number] => Boolean(widget))
    .filter((widget) => !hidden.has(widget.id))
    .filter((widget) => {
      if (widget.id === "continue") return config.features.quran !== false;
      if (widget.id === "learning") return config.features.learn !== false;
      return true;
    });

  const cardId = selected && selected.startsWith("card:") ? selected.slice(5) : "";
  const cardWidget = HOME_WIDGETS.find((widget) => widget.id === cardId);
  const cardHidden = cardId ? config.design.homeHidden.includes(cardId) : false;
  const brandName = config.design.brandName || "Deen";

  const editorTitle = selected === "logo"
    ? "Logo and app name"
    : selected === "theme"
      ? "Colors and shape"
      : selected === "hero"
        ? "Hero and buttons"
        : selected === "announcement"
          ? "Announcement bar"
          : selected === "update"
            ? "Update notification"
            : selected === "adhkar"
              ? "Quick dhikr counter"
              : selected === "modules"
                ? "App sections"
                : cardWidget
                  ? cardWidget.name
                  : "Edit";

  const uploadLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLogoError("");
    const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
    const allowed = isSvg || /^image\/(png|jpeg|webp)$/.test(file.type);
    if (!allowed) {
      setLogoError("Choose a PNG, JPG, WebP or SVG image.");
      return;
    }
    if (file.size > 150 * 1024) {
      setLogoError("Keep the logo image under 150 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.startsWith("data:image/")) {
        onChangeDesign({ logo: reader.result });
      } else {
        setLogoError("Could not read that image. Try another file.");
      }
    };
    reader.onerror = () => setLogoError("Could not read that image. Try another file.");
    reader.readAsDataURL(file);
  };

  return (
    <div className="phone-wrap">
      <div className="row-between" style={{ width: "100%" }}>
        <span className="tiny muted">Android home preview</span>
        <Segmented value={theme} onChange={setTheme} label="Preview theme" options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
      </div>
      <div className="phone-frame">
        <div className="phone-screen" style={vars} data-theme={theme}>
          <div className="phone-status">
            <span>9:41</span>
            <span className="dots"><span /><span /><span /></span>
          </div>
          <div className="phone-body">
            <div className="phone-head">
              <PhoneZone zone="logo" selected={selected} onSelect={setSelected} className="phone-brand-zone" label="Edit logo and app name">
                <span className="phone-brand"><BrandLogo size={24} logo={config.design.logo} /> {brandName}</span>
              </PhoneZone>
              <PhoneZone zone="theme" selected={selected} onSelect={setSelected} className="row phone-head-actions" label="Edit colors and shape">
                <span className="phone-icon-btn"><Icon name="search" size={12} /></span>
                <span className="phone-icon-btn"><Icon name="info" size={12} /></span>
              </PhoneZone>
            </div>
            {config.announcement.active && config.announcement.text ? (
              <PhoneZone zone="announcement" selected={selected} onSelect={setSelected} className="phone-banner" label="Edit announcement">
                {config.announcement.text}
              </PhoneZone>
            ) : null}
            {config.updateNotice.active && config.updateNotice.message ? (
              <PhoneZone zone="update" selected={selected} onSelect={setSelected} className="phone-banner" label="Edit update notice">
                <strong>{brandName} {config.updateNotice.version}</strong> {config.updateNotice.message}
              </PhoneZone>
            ) : null}
            <PhoneZone zone="hero" selected={selected} onSelect={setSelected} className="phone-hero" label="Edit hero text and buttons">
              <div className="greet">Good morning</div>
              <h4>{config.home.heroTitle || "Your daily deen, in one calm place."}</h4>
              <p>{config.home.heroLine || "Read, listen and remember, one calm step at a time."}</p>
              <div className="phone-cta"><span>{config.home.primaryCta || "Open the Quran"}</span><span className="ghost">{config.home.secondaryCta || "Today's adhkar"}</span></div>
            </PhoneZone>
            <PhoneZone zone="modules" selected={selected} onSelect={setSelected} className="phone-quick" label="Edit app sections">
              <span>Qibla</span><span>Hadith</span><span>Learn</span><span>Calendar</span>
            </PhoneZone>
            <PhoneZone zone="adhkar" selected={selected} onSelect={setSelected} className="phone-dhikr" label="Quick dhikr counter">
              {["SubhanAllah", "Alhamdulillah", "Allahu Akbar", "Astaghfirullah"].map((name) => (
                <div key={name}><strong>{name}</strong><span>0 / 33</span></div>
              ))}
            </PhoneZone>
            {ordered.map((widget) => (
              <PhoneZone
                key={widget.id}
                zone={`card:${widget.id}`}
                selected={selected}
                onSelect={setSelected}
                className="phone-card"
                label={`Edit ${widget.name} card`}
              >
                <div className="phone-card-head"><strong>{widget.name}</strong><span>Open</span></div>
                {widget.id === "prayer" ? (
                  <div>
                    {PRAYERS.slice(0, 3).map((prayer) => (
                      <div className="phone-prayer-row" key={prayer.key}><span>{prayer.name}</span><span>--:--</span></div>
                    ))}
                  </div>
                ) : widget.id === "routine" ? (
                  <><p>Prayers 0/5 · Quran 0/5 ayahs</p><div className="phone-progress"><span style={{ width: "35%" }} /></div></>
                ) : widget.id === "activity" ? (
                  <><p>Each square is one day of worship.</p><div className="phone-progress"><span style={{ width: "70%" }} /></div></>
                ) : widget.id === "calendar" ? (
                  <p>Next blessed day and fasting reminders appear here.</p>
                ) : widget.id === "continue" ? (
                  <p>Continue from your last Quran reading position.</p>
                ) : widget.id === "learning" ? (
                  <p>A short lesson with Quran and hadith evidence.</p>
                ) : (
                  <p>Your recent saved ayahs, duas and lessons.</p>
                )}
              </PhoneZone>
            ))}
            {ordered.length === 0 ? <div className="phone-card"><p>All cards are hidden. Turn a card on to show it here.</p></div> : null}
          </div>
          <PhoneZone zone="modules" selected={selected} onSelect={setSelected} className="phone-bottom" label="Edit app sections">
            <span className="active"><Icon name="home" size={12} />Home</span>
            <span><Icon name="book" size={12} />Quran</span>
            <span><Icon name="prayer" size={12} />Salah</span>
            <span><Icon name="beads" size={12} />Adhkar</span>
          </PhoneZone>
        </div>
      </div>

      {selected ? (
        <div className="phone-editor">
          <div className="phone-editor-head">
            <strong>{editorTitle}</strong>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close editor">
              <Icon name="close" size={14} />
            </button>
          </div>

          {selected === "logo" ? (
            <>
              <div className="logo-presets">
                {LOGO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={"logo-preset" + (config.design.logo === preset.id ? " active" : "")}
                    onClick={() => { setLogoError(""); onChangeDesign({ logo: preset.id }); }}
                    aria-pressed={config.design.logo === preset.id}
                    title={preset.note}
                  >
                    <BrandLogo size={34} logo={preset.id} />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
              <label className="field">
                <span className="label">Upload your own logo</span>
                <input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" onChange={uploadLogo} />
                <span className="tiny muted">PNG, JPG, WebP or SVG, up to 150 KB. It is stored in the app config.</span>
              </label>
              {logoError ? <div className="notice rose" role="alert"><Icon name="alert" /><span>{logoError}</span></div> : null}
              <div className="row-wrap">
                <Button variant="ghost" size="sm" icon="refresh" onClick={() => { setLogoError(""); onChangeDesign({ logo: "deen" }); }}>Use Deen mark</Button>
              </div>
              <label className="field">
                <span className="label">App name</span>
                <input className="input" value={config.design.brandName} onChange={(event) => onChangeDesign({ brandName: event.target.value })} maxLength={28} placeholder="Deen" />
              </label>
              <label className="field">
                <span className="label">Sidebar tagline</span>
                <input className="input" value={config.design.brandTagline} onChange={(event) => onChangeDesign({ brandTagline: event.target.value })} maxLength={60} placeholder="Worship, with meaning" />
              </label>
              <p className="tiny muted">The logo and name appear across the app, in the header, sidebar, footer and preview. Publish to send them live to installed apps.</p>
            </>
          ) : null}

          {selected === "theme" ? (
            <>
              <div className="design-palettes phone-palettes">
                {DESIGN_PALETTES.map((palette) => (
                  <button
                    key={palette.id}
                    type="button"
                    className={"design-palette" + (config.design.palette === palette.id ? " active" : "")}
                    onClick={() => onChangeDesign({ palette: palette.id, brand: palette.brand, gold: palette.gold })}
                    aria-pressed={config.design.palette === palette.id}
                  >
                    <span className="design-swatches"><span style={{ background: palette.brand }} /><span style={{ background: palette.gold }} /><span style={{ background: "#f4efe4" }} /></span>
                    <strong>{palette.name}</strong>
                  </button>
                ))}
              </div>
              <div className="design-colors">
                <label className="design-color">
                  <input type="color" value={config.design.brand} onChange={(event) => onChangeDesign({ palette: "custom", brand: event.target.value })} aria-label="Brand color" />
                  <span>Brand<small>{config.design.brand}</small></span>
                </label>
                <label className="design-color">
                  <input type="color" value={config.design.gold} onChange={(event) => onChangeDesign({ palette: "custom", gold: event.target.value })} aria-label="Accent color" />
                  <span>Accent<small>{config.design.gold}</small></span>
                </label>
              </div>
              <label className="field">
                <span className="label">Corner roundness: {config.design.radius}px</span>
                <input type="range" min={12} max={28} step={1} value={config.design.radius} onChange={(event) => onChangeDesign({ radius: Number(event.target.value) })} style={{ accentColor: "var(--brand-2)" }} />
              </label>
            </>
          ) : null}

          {selected === "hero" ? (
            <>
              <label className="field">
                <span className="label">Hero title</span>
                <input className="input" value={config.home.heroTitle} onChange={(event) => onChangeHome({ heroTitle: event.target.value })} maxLength={100} placeholder="Your daily deen, in one calm place." />
              </label>
              <label className="field">
                <span className="label">Hero line</span>
                <input className="input" value={config.home.heroLine} onChange={(event) => onChangeHome({ heroLine: event.target.value })} maxLength={160} placeholder="Read, listen and remember, one calm step at a time." />
              </label>
              <div className="grid grid-2" style={{ gap: 8 }}>
                <label className="field">
                  <span className="label">Main button</span>
                  <input className="input" value={config.home.primaryCta} onChange={(event) => onChangeHome({ primaryCta: event.target.value })} maxLength={30} placeholder="Open the Quran" />
                </label>
                <label className="field">
                  <span className="label">Second button</span>
                  <input className="input" value={config.home.secondaryCta} onChange={(event) => onChangeHome({ secondaryCta: event.target.value })} maxLength={30} placeholder="Today's adhkar" />
                </label>
              </div>
              <label className="field">
                <span className="label">Featured lesson</span>
                <select className="select" value={config.home.featuredLessonId} onChange={(event) => onChangeHome({ featuredLessonId: event.target.value })}>
                  {LESSONS.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
                </select>
              </label>
            </>
          ) : null}

          {selected === "announcement" ? (
            <>
              <div className="phone-editor-row">
                <strong>Show announcement</strong>
                <Toggle checked={config.announcement.active} onChange={(checked) => onChangeAnnouncement({ active: checked })} label="Show announcement" />
              </div>
              <label className="field">
                <span className="label">Message</span>
                <input className="input" value={config.announcement.text} onChange={(event) => onChangeAnnouncement({ text: event.target.value })} maxLength={200} disabled={!config.announcement.active} placeholder="Short message at the top of every page" />
                <span className="tiny muted">Publishing sends this text as a live pop up card to online users now.</span>
              </label>
              <label className="field">
                <span className="label">Link</span>
                <input className="input" value={config.announcement.href} onChange={(event) => onChangeAnnouncement({ href: event.target.value })} maxLength={400} disabled={!config.announcement.active} placeholder="/download/" />
              </label>
              <label className="field">
                <span className="label">Button label</span>
                <input className="input" value={config.announcement.label} onChange={(event) => onChangeAnnouncement({ label: event.target.value })} maxLength={28} disabled={!config.announcement.active} placeholder="Open" />
              </label>
            </>
          ) : null}

          {selected === "update" ? (
            <>
              <div className="phone-editor-row">
                <strong>Send update notice</strong>
                <Toggle checked={config.updateNotice.active} onChange={(checked) => onChangeUpdateNotice({ active: checked })} label="Update notice on" />
              </div>
              <div className="grid grid-2" style={{ gap: 8 }}>
                <label className="field">
                  <span className="label">Version</span>
                  <input className="input" value={config.updateNotice.version} onChange={(event) => onChangeUpdateNotice({ version: event.target.value })} maxLength={24} disabled={!config.updateNotice.active} />
                </label>
                <label className="field">
                  <span className="label">Link</span>
                  <input className="input" value={config.updateNotice.href} onChange={(event) => onChangeUpdateNotice({ href: event.target.value })} maxLength={400} disabled={!config.updateNotice.active} />
                </label>
              </div>
              <label className="field">
                <span className="label">Message</span>
                <input className="input" value={config.updateNotice.message} onChange={(event) => onChangeUpdateNotice({ message: event.target.value })} maxLength={240} disabled={!config.updateNotice.active} placeholder="A new version is ready." />
              </label>
            </>
          ) : null}

          {selected === "adhkar" ? (
            <>
              <p className="tiny muted">The quick counter is for fast taps on one dhikr. The full adhkar collection is a separate section in the app.</p>
              <div className="phone-editor-actions">
                <Link href="/adhkar/" className="btn btn-secondary btn-sm" target="_blank">Open full adhkar <Icon name="arrowRight" size={13} /></Link>
              </div>
            </>
          ) : null}

          {selected === "modules" ? (
            <div className="phone-editor-list">
              {PREVIEW_FEATURES.map((feature) => (
                <div className="phone-editor-row" key={feature.key}>
                  <strong>{feature.label}</strong>
                  <Toggle checked={config.features[feature.key] !== false} onChange={(checked) => onChangeFeature(feature.key, checked)} label={feature.label} />
                </div>
              ))}
            </div>
          ) : null}

          {cardWidget ? (
            <>
              <p className="tiny muted">{cardWidget.note}</p>
              <div className="phone-editor-actions">
                <Button size="sm" variant="secondary" icon="chevronUp" onClick={() => onMoveWidget(cardWidget.id, -1)}>Move up</Button>
                <Button size="sm" variant="secondary" icon="chevronDown" onClick={() => onMoveWidget(cardWidget.id, 1)}>Move down</Button>
                <Button size="sm" variant="ghost" icon={cardHidden ? "eye" : "eyeOff"} onClick={() => onToggleHiddenWidget(cardWidget.id)}>{cardHidden ? "Show card" : "Hide card"}</Button>
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <p className="phone-hint">Click any part of the phone screen to edit it.</p>
      )}
      <div className="row-wrap" style={{ width: "100%", justifyContent: "center" }}>
        <Button variant="secondary" size="sm" icon="save" onClick={onSaveDraft}>Save changes</Button>
        <Button variant="primary" size="sm" icon="rocket" loading={publishing} onClick={onPublish}>Publish live</Button>
      </div>
      <p className="phone-note">{hasPreview ? "Draft changes are saved in this browser. Publish to send them to the app." : "This screen changes as you edit. Save sends it to this browser. Publish sends it to the app."}</p>
    </div>
  );
}
