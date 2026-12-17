"use client";

import { useState, type CSSProperties } from "react";
import { BrandMark } from "./Brand";
import { Icon } from "./Icon";
import { Segmented } from "./ui";
import { HOME_WIDGETS, resolveDesignVars } from "@/lib/design";
import type { AppConfig } from "@/lib/config";
import { PRAYERS } from "@/lib/constants";

/** A live Android home screen preview that follows the Studio form as it is edited. */
export function AdminPhonePreview({ config }: { config: AppConfig }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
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
              <span className="phone-brand"><BrandMark size={22} /> Deen</span>
              <span className="row" style={{ gap: 4 }}>
                <span className="phone-icon-btn"><Icon name="search" size={12} /></span>
                <span className="phone-icon-btn"><Icon name="info" size={12} /></span>
              </span>
            </div>
            {config.announcement.active && config.announcement.text ? <div className="phone-banner">{config.announcement.text}</div> : null}
            {config.updateNotice.active && config.updateNotice.message ? (
              <div className="phone-banner"><strong>Deen {config.updateNotice.version}</strong> {config.updateNotice.message}</div>
            ) : null}
            <div className="phone-hero">
              <div className="greet">Good morning</div>
              <h4>Your daily deen, in one calm place.</h4>
              <p>{config.home.heroLine || "Read, listen and remember, one calm step at a time."}</p>
              <div className="phone-cta"><span>Open the Quran</span><span className="ghost">Today&apos;s adhkar</span></div>
            </div>
            <div className="phone-quick"><span>Qibla</span><span>Hadith</span><span>Learn</span><span>Calendar</span></div>
            <div className="phone-dhikr">
              {["SubhanAllah", "Alhamdulillah", "Allahu Akbar", "Astaghfirullah"].map((name) => (
                <div key={name}><strong>{name}</strong><span>0 / 33</span></div>
              ))}
            </div>
            {ordered.map((widget) => (
              <div className="phone-card" key={widget.id}>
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
              </div>
            ))}
            {ordered.length === 0 ? <div className="phone-card"><p>All cards are hidden. Turn a card on to show it here.</p></div> : null}
          </div>
          <div className="phone-bottom">
            <span className="active"><Icon name="home" size={12} />Home</span>
            <span><Icon name="book" size={12} />Quran</span>
            <span><Icon name="prayer" size={12} />Salah</span>
            <span><Icon name="beads" size={12} />Adhkar</span>
          </div>
        </div>
      </div>
      <p className="phone-note">This screen changes as you edit. Publish to send it to the app.</p>
    </div>
  );
}
