"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, PageHeader, ReviewBadge, SaveButton, SectionHead, Segmented, Tooltip } from "@/components/ui";
import { PILGRIM_GUIDES } from "@/content/hajj";
import { useAppStore, useHydrated } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { GuideStep, PilgrimGuide } from "@/lib/types";
import { useI18n } from "@/lib/i18n";

function routePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}

/** Clean numbered route for the rites in order. Layout is schematic, not geographic. */
function RouteMap({ guide, active, onSelect }: { guide: PilgrimGuide; active: number; onSelect: (index: number) => void }) {
  const perRow = guide.steps.length <= 6 ? 3 : 5;
  const rows = Math.ceil(guide.steps.length / perRow);
  const rowGap = 34;
  const topY = rows === 1 ? 32 : (64 - rowGap * (rows - 1)) / 2;
  const points = guide.steps.map((_, index) => {
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const inRow = Math.min(perRow, guide.steps.length - row * perRow);
    const stepX = inRow === 1 ? 50 : 76 / (inRow - 1);
    const startX = inRow === 1 ? 50 : 12;
    const visualCol = row % 2 === 0 ? col : inRow - 1 - col;
    return { x: startX + visualCol * stepX, y: topY + row * rowGap };
  });
  return (
    <svg viewBox="0 0 100 64" className="pilgrim-map" role="img" aria-label={`Route map for ${guide.title}`}>
      <defs>
        <pattern id={`grid-${guide.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="var(--line)" strokeWidth="0.25" />
        </pattern>
        <linearGradient id={`route-${guide.id}`} x1="0" y1="0" x2="100" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--gold)" />
          <stop offset="1" stopColor="var(--brand-2)" />
        </linearGradient>
      </defs>
      <rect width="100" height="64" fill={`url(#grid-${guide.id})`} />
      <path d={routePath(points)} fill="none" stroke={`url(#route-${guide.id})`} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
      {guide.steps.map((step, index) => {
        const point = points[index];
        const isActive = index === active;
        const done = index < active;
        return (
          <g key={step.id} onClick={() => onSelect(index)} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label={`Step ${index + 1}: ${step.title}`} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(index); } }}>
            <title>{`Step ${index + 1}: ${step.title}`}</title>
            <circle cx={point.x} cy={point.y} r="6.4" fill="transparent" />
            {isActive ? <circle cx={point.x} cy={point.y} r="5.6" fill="color-mix(in srgb, var(--gold) 22%, transparent)" /> : null}
            <circle cx={point.x} cy={point.y} r={isActive ? 4.2 : 3.5} fill={isActive ? "var(--gold)" : done ? "var(--brand-2)" : "var(--surface)"} stroke={isActive ? "var(--surface)" : done ? "var(--brand-2)" : "var(--line-strong)"} strokeWidth="1.1" />
            <text x={point.x} y={point.y + 0.25} textAnchor="middle" dominantBaseline="central" fontSize={isActive ? 4 : 3.4} fontWeight="750" fill={isActive || done ? "#fffaf0" : "var(--ink-2)"} style={{ pointerEvents: "none", fontFamily: "var(--font-sans)" }}>{index + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

function GuideView({ guide, initialStep = 0 }: { guide: PilgrimGuide; initialStep?: number }) {
  const hydrated = useHydrated();
  const { celebrate } = useReward();
  const checklist = useAppStore((state) => state.hajj.checklist);
  const toggleHajjCheck = useAppStore((state) => state.toggleHajjCheck);
  const [active, setActive] = useState(Math.min(initialStep, guide.steps.length - 1));
  const detailRef = useRef<HTMLDivElement | null>(null);
  const step: GuideStep = guide.steps[active];

  useEffect(() => {
    setActive(0);
  }, [guide.id]);

  const select = (index: number) => {
    setActive(index);
    if (typeof window !== "undefined" && window.innerWidth < 1120) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const completedCount = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const item of guide.steps) {
      item.checklist.forEach((_, index) => {
        total += 1;
        if (checklist[`${guide.id}:${item.id}:${index}`]) done += 1;
      });
    }
    return { done, total };
  }, [guide, checklist]);

  const stepDone = step.checklist.filter((_, index) => checklist[`${guide.id}:${step.id}:${index}`]).length;

  return (
    <div className="stack" style={{ gap: 22 }}>
      <Card>
        <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 12 }}>
          <div className="grow" style={{ minWidth: 220 }}>
            <div className="row-wrap" style={{ marginBottom: 8 }}>
              <Badge tone="gold" icon="kaaba">{guide.steps.length} steps</Badge>
              <Badge icon="check">{completedCount.done} of {completedCount.total} checklist items done</Badge>
              <ReviewBadge status={guide.reviewStatus} />
            </div>
            <h2>{guide.title} <span className="arabic-ui" lang="ar" dir="rtl" style={{ fontWeight: 500, fontSize: "1.25rem", color: "var(--gold-strong)", marginLeft: 6 }}>{guide.arabicTitle}</span></h2>
            <p className="small muted" style={{ marginTop: 6, lineHeight: 1.7 }}>{guide.subtitle}</p>
          </div>
          <SaveButton compact={false} label="Save guide" item={{ id: `hajj:${guide.id}`, type: "hajj", title: guide.title, subtitle: "Hajj and Umrah guide", snippet: guide.overview.slice(0, 190), href: `/hajj/?guide=${guide.id}` }} />
        </div>
        <p style={{ color: "var(--ink-2)", lineHeight: 1.8, fontSize: "0.94rem" }}>{guide.overview}</p>
      </Card>

      <section>
        <SectionHead title="Before you go" description="Practical and worship preparation for the journey." />
        <div className="grid grid-3">
          {guide.preparation.map((group) => (
            <Card key={group.title}>
              <div className="row" style={{ marginBottom: 10 }}><span className="routine-icon"><Icon name="shield" /></span><h3 style={{ fontSize: "1.08rem" }}>{group.title}</h3></div>
              <ul className="check-list" style={{ margin: 0, padding: 0 }}>
                {group.items.map((item) => <li key={item} className="small" style={{ color: "var(--ink-2)", lineHeight: 1.65, listStyle: "none", paddingLeft: 18, position: "relative" }}><span style={{ position: "absolute", left: 0, top: 8, width: 6, height: 6, borderRadius: 2, background: "var(--gold)", display: "inline-block" }} />{item}</li>)}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <SectionHead title="Step by step" description="Tap a point on the route or choose a step. Your checklist is saved on this device as you go." />
        <div className="grid">
          <div className="col-5 stack" style={{ position: "relative" }}>
            <div style={{ position: "sticky", top: 86 }}>
              <Card>
                <RouteMap guide={guide} active={active} onSelect={select} />
                <div className="row-wrap" style={{ marginTop: 12, gap: 8 }}>
                  {guide.steps.map((item, index) => (
                    <button key={item.id} type="button" className={`chip ${index === active ? "active" : ""}`} onClick={() => select(index)} aria-current={index === active ? "step" : undefined} style={{ padding: "5px 9px", fontSize: "0.74rem" }}>
                      {index + 1}. {item.title.length > 22 ? `${item.title.slice(0, 21)}…` : item.title}
                    </button>
                  ))}
                </div>
                <p className="tiny muted" style={{ marginTop: 10 }}>The map is a simplified sketch of the order of rites, not a scale map. Distances and locations are approximate.</p>
              </Card>
            </div>
          </div>

          <div className="col-7" ref={detailRef} style={{ scrollMarginTop: 92 }}>
            <article className="guide-step current" aria-live="polite">
              <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 10 }}>
                <div className="row" style={{ alignItems: "flex-start", gap: 11 }}>
                  <span className="step-num" style={{ width: 36, height: 36, fontSize: "1.05rem" }}>{active + 1}</span>
                  <div>
                    {step.day ? <div className="eyebrow" style={{ marginBottom: 3 }}>{step.day}</div> : null}
                    <h3 style={{ fontSize: "1.35rem" }}>{step.title}</h3>
                    {step.arabicTitle ? <div className="arabic-ui" lang="ar" dir="rtl" style={{ textAlign: "left", color: "var(--gold-strong)", fontSize: "1.05rem", marginTop: 2 }}>{step.arabicTitle}</div> : null}
                  </div>
                </div>
                <Badge tone={stepDone === step.checklist.length ? "green" : "gold"} icon="check">{stepDone}/{step.checklist.length} done</Badge>
              </div>
              <p className="small" style={{ color: "var(--ink-2)", lineHeight: 1.8 }}>{step.body}</p>

              <div className="divider" />
              <h4 style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.86rem", marginBottom: 8 }}>Checklist</h4>
              <div className="check-list">
                {step.checklist.map((item, index) => {
                  const key = `${guide.id}:${step.id}:${index}`;
                  const checked = Boolean(checklist[key]);
                  return (
                    <label key={key} className="check" style={{ cursor: "pointer" }}>
                      <input type="checkbox" checked={hydrated && checked} onChange={() => { if (!checked) celebrate("hajj"); toggleHajjCheck(key); }} />
                      <span style={{ textDecoration: checked ? "line-through" : undefined, opacity: checked ? 0.7 : 1 }}>{item}</span>
                    </label>
                  );
                })}
              </div>

              {step.tips.length ? (
                <>
                  <div className="divider" />
                  <h4 style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.86rem", marginBottom: 8 }}>Helpful tips</h4>
                  <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, color: "var(--ink-2)", fontSize: "0.88rem", lineHeight: 1.65 }}>
                    {step.tips.map((tip) => <li key={tip}>{tip}</li>)}
                  </ul>
                </>
              ) : null}

              {step.mistakes.length ? (
                <>
                  <div className="divider" />
                  <h4 style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.86rem", marginBottom: 8 }}>Common mistakes to avoid</h4>
                  <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, color: "var(--ink-2)", fontSize: "0.88rem", lineHeight: 1.65 }}>
                    {step.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}
                  </ul>
                </>
              ) : null}

              {step.duas.length ? (
                <>
                  <div className="divider" />
                  <h4 style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.86rem", marginBottom: 8 }}>Duas and remembrances</h4>
                  <div className="stack">
                    {step.duas.map((dua) => (
                      <div key={dua.title} className="dua-box">
                        <div className="row-between" style={{ alignItems: "flex-start", gap: 8 }}>
                          <strong style={{ fontSize: "0.86rem" }}>{dua.title}</strong>
                          <SaveButton item={{ id: `hajj-dua:${guide.id}:${dua.title}`, type: "dua", title: dua.title, subtitle: dua.reference, snippet: dua.translation.slice(0, 190), arabic: dua.arabic, href: `/hajj/?guide=${guide.id}`, audio: true }} />
                        </div>
                        <p className="arabic" lang="ar" dir="rtl">{dua.arabic}</p>
                        <p className="small" style={{ fontWeight: 600, lineHeight: 1.7, marginBottom: 5 }}>{dua.transliteration}</p>
                        <p className="small muted" style={{ lineHeight: 1.7 }}>{dua.translation}</p>
                        <div style={{ marginTop: 8 }}><Badge icon="scroll">{dua.reference}</Badge></div>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}

              <div className="row-between" style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
                <Button variant="secondary" size="sm" icon="chevronLeft" disabled={active === 0} onClick={() => select(active - 1)}>Previous step</Button>
                <span className="tiny muted">Step {active + 1} of {guide.steps.length}</span>
                <Button variant="primary" size="sm" iconRight="chevronRight" disabled={active >= guide.steps.length - 1} onClick={() => select(active + 1)}>Next step</Button>
              </div>
            </article>

            <Card style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: "1.08rem" }}>References for this guide</h3>
              <div className="row-wrap" style={{ marginTop: 10 }}>{guide.references.map((ref) => <Badge key={ref} icon="scroll">{ref}</Badge>)}</div>
              <p className="tiny muted" style={{ marginTop: 12 }}>This guide is a study aid written for Deen and is pending review by a qualified scholar. Rites and details vary between schools of fiqh. Follow the instructions of your group, your local scholars and the official authorities in Saudi Arabia.</p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

function HajjContent() {
  const { t } = useI18n();
  const params = useSearchParams();
  const guideParam = params.get("guide");
  const [guideId, setGuideId] = useState<"hajj" | "umrah">(guideParam === "umrah" ? "umrah" : "hajj");

  useEffect(() => {
    if (guideParam === "umrah" || guideParam === "hajj") setGuideId(guideParam);
  }, [guideParam]);

  const guide = PILGRIM_GUIDES.find((item) => item.id === guideId) || PILGRIM_GUIDES[0];

  return (
    <div>
      <PageHeader
        eyebrow={t("page.hajj.eyebrow")}
        icon="kaaba"
        title={t("page.hajj.title")}
        description="A clear, step by step guide to Hajj and Umrah, with preparation checklists, the duas reported in the Sunnah and practical tips for the rites. Save your progress as you prepare."
        actions={
          <Segmented<"hajj" | "umrah">
            label="Choose a guide"
            value={guideId}
            onChange={setGuideId}
            options={[{ value: "hajj", label: `Hajj (${PILGRIM_GUIDES.find((g) => g.id === "hajj")?.steps.length || 0} steps)` }, { value: "umrah", label: `Umrah (${PILGRIM_GUIDES.find((g) => g.id === "umrah")?.steps.length || 0} steps)` }]}
          />
        }
      />

      <div className="notice gold" style={{ marginBottom: 18 }}>
        <Icon name="info" />
        <span><strong>Important.</strong> This guide is a study aid awaiting review by a qualified scholar. It does not replace learning the rites from a teacher or following an official Hajj or Umrah guide. Some details of the rites differ between the schools of fiqh, so follow the guidance of your scholars and the instructions of the authorities in Makkah.</span>
      </div>

      <GuideView key={guide.id} guide={guide} />
    </div>
  );
}

export default function HajjPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening the Hajj and Umrah guide</span></div>}>
      <HajjContent />
    </Suspense>
  );
}
