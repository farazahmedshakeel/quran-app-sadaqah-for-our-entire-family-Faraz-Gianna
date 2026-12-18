"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Card, SectionHead } from "@/components/ui";
import { PRAYER_GUIDE_CATEGORIES, PRAYER_GUIDES, type PrayerGuideCategory } from "@/content/prayer";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS = {
  fard: "prayer",
  sunnah: "sparkle",
  night: "moon",
  ramadan: "moon",
  istikhara: "compass",
  nafl: "sun",
  reverts: "lamp",
} as const;

export function PrayerGuide() {
  const [category, setCategory] = useState<PrayerGuideCategory>("fard");
  const guides = useMemo(() => PRAYER_GUIDES.filter((guide) => guide.category === category), [category]);
  const [selectedId, setSelectedId] = useState(PRAYER_GUIDES[0].id);
  const activeGuide = guides.find((guide) => guide.id === selectedId) || guides[0];

  const chooseCategory = (next: PrayerGuideCategory) => {
    setCategory(next);
    const first = PRAYER_GUIDES.find((guide) => guide.category === next);
    if (first) setSelectedId(first.id);
  };

  return (
    <div className="prayer-guide">
      <div className="notice" style={{ marginBottom: 16 }}>
        <Icon name="info" />
        <span>
          These guides summarise the prayer as taught in the authentic Sunnah and in the fatawa of Shaykh Ibn Baz, with every hadith and source listed. For a ruling on your own situation, ask a qualified scholar. A new Muslim can also use the New Muslims and madhabs section. Want to check your times first? Open the Quran and prayer pages from the menu.{" "}
          <Link href="/salah/" className="link small" onClick={() => setCategory("fard")}>Prayer times tab</Link>
        </span>
      </div>

      <div className="guide-layout">
        <aside className="guide-categories" aria-label="Prayer guide categories">
          {PRAYER_GUIDE_CATEGORIES.map((item) => {
            const count = PRAYER_GUIDES.filter((guide) => guide.category === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                className={cn("guide-cat", category === item.id && "active")}
                onClick={() => chooseCategory(item.id)}
                aria-pressed={category === item.id}
              >
                <span className="cat-icon"><Icon name={CATEGORY_ICONS[item.id]} /></span>
                <span className="grow">
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </span>
                <span className="pill">{count}</span>
              </button>
            );
          })}
        </aside>

        <div className="stack">
          {guides.length > 1 ? (
            <div className="guide-picker" role="tablist" aria-label="Guides in this category">
              {guides.map((guide) => (
                <button
                  key={guide.id}
                  type="button"
                  role="tab"
                  aria-selected={activeGuide?.id === guide.id}
                  className={cn("chip", activeGuide?.id === guide.id && "active")}
                  onClick={() => setSelectedId(guide.id)}
                >
                  {guide.title}
                </button>
              ))}
            </div>
          ) : null}

          {activeGuide ? (
            <Card className="guide-card">
              <div className="guide-head">
                <div className="grow">
                  <div className="row-wrap" style={{ marginBottom: 8 }}>
                    <Badge tone="green" icon="prayer">Prayer guide</Badge>
                    <Badge tone="gold" icon="shield">Sources listed</Badge>
                  </div>
                  <h2>{activeGuide.title}</h2>
                  {activeGuide.arabicTitle ? <div className="guide-ar" lang="ar" dir="rtl">{activeGuide.arabicTitle}</div> : null}
                </div>
              </div>

              <p className="guide-summary">{activeGuide.summary}</p>

              <div className="guide-facts">
                <div className="guide-fact">
                  <span className="tiny uppercase muted">How many rak&apos;ahs</span>
                  <p>{activeGuide.rakahs}</p>
                </div>
                <div className="guide-fact">
                  <span className="tiny uppercase muted">When to pray it</span>
                  <p>{activeGuide.time}</p>
                </div>
              </div>

              <SectionHead title="How to pray it, step by step" />
              <ol className="guide-steps">
                {activeGuide.steps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>
                    <p>{step.body}</p>
                  </li>
                ))}
              </ol>

              <SectionHead title="Evidence from the Quran and Sunnah" description="Every narration is listed with its collection and reference number so you can check it." />
              <div className="stack-sm">
                {activeGuide.evidences.map((item) => (
                  <blockquote key={`${item.reference}-${item.text.slice(0, 40)}`} className="guide-evidence">
                    <p>{item.text}</p>
                    <cite>{item.reference}</cite>
                  </blockquote>
                ))}
              </div>

              {activeGuide.notes.length ? (
                <>
                  <SectionHead title="Helpful notes" />
                  <ul className="guide-notes">
                    {activeGuide.notes.map((note) => (
                      <li key={note}><Icon name="check" size={15} /><span>{note}</span></li>
                    ))}
                  </ul>
                </>
              ) : null}

              <SectionHead title="Sources and where each point comes from" description="Open any source to read the original text." />
              <div className="guide-sources">
                {activeGuide.sources.map((source) => (
                  <div key={source.title} className="guide-source">
                    <span className="guide-source-icon"><Icon name="book" size={16} /></span>
                    <div className="grow">
                      <strong>{source.title}</strong>
                      <p>{source.detail}</p>
                    </div>
                    {source.url ? (
                      <a href={source.url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                        Open source <Icon name="external" size={13} />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>

              <p className="tiny muted" style={{ marginTop: 14 }}>
                Hadith references follow the standard numbering used on sunnah.com. Ibn Baz fatawa are taken from the official binbaz.org.sa site and from the English translations of Majmu&apos; Fatawa wa Maqalat Mutanawwi&apos;ah. The full texts remain in the cited books.
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
