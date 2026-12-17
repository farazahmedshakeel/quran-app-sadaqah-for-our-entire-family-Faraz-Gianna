"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "./Icon";
import { getAdhkar } from "@/lib/data";
import { PRAYERS } from "@/lib/constants";
import type { AdhkarItem, GeoLocation } from "@/lib/types";
import type { NextPrayer, PrayerDay } from "@/lib/prayer";
import type { IslamicEvent } from "@/lib/calendar";
import { formatPrayerDateTime } from "@/lib/prayer";
import { useAppStore, useTodayKey } from "@/lib/store";
import { cn } from "@/lib/utils";

interface DhikrEntry {
  item: AdhkarItem;
  category: string;
}

type SlideType = "nextPrayer" | "dhikr" | "prayerTimes" | "calendar";

function countdownText(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/** Rotating home card with random adhkar, next prayer, prayer times and the next Hijri event. */
export function HomeSlideshow({
  location,
  next,
  todayTimes,
  timeZone,
  hijriText,
  nextEvent,
  eventDays,
}: {
  location: GeoLocation | null;
  next: NextPrayer | null;
  todayTimes: PrayerDay | null;
  timeZone: string;
  hijriText: string;
  nextEvent: IslamicEvent | null;
  eventDays: number;
}) {
  const today = useTodayKey();
  const incrementAdhkar = useAppStore((state) => state.incrementAdhkar);
  const counts = useAppStore((state) => state.adhkar.counts);
  const [pool, setPool] = useState<DhikrEntry[]>([]);
  const [dhikrIndex, setDhikrIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    let active = true;
    void getAdhkar()
      .then((file) => {
        if (!active) return;
        const categories = new Map(file.categories.map((category) => [category.id, category.name]));
        const short = file.items.filter((item) => item.arabic && item.translation && item.arabic.length <= 420 && item.translation.length <= 300);
        const source = short.length >= 8 ? short : file.items;
        const entries = source.map((item) => ({ item, category: categories.get(item.categories[0]) || (item.kind === "dua" ? "Dua" : "Dhikr") }));
        if (!entries.length) return;
        setPool(entries);
        setDhikrIndex(Math.floor(Math.random() * entries.length));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const hasTimes = Boolean(location && todayTimes);
  const hasEvent = Boolean(nextEvent);
  const types = useMemo<SlideType[]>(() => {
    const list: SlideType[] = ["nextPrayer", "dhikr"];
    if (hasTimes) list.push("prayerTimes");
    if (hasEvent) list.push("calendar");
    return list;
  }, [hasTimes, hasEvent]);
  const key = types.join("|");
  const activeIndex = slideIndex % types.length;
  const currentType = types[activeIndex];

  useEffect(() => {
    setSlideIndex(0);
  }, [key]);

  useEffect(() => {
    if (!playing || types.length < 2) return;
    const timer = window.setInterval(() => setSlideIndex((value) => (value + 1) % types.length), 7000);
    return () => window.clearInterval(timer);
  }, [playing, types.length, key]);

  const pickRandom = () => {
    setDhikrIndex((previous) => {
      if (pool.length < 2) return previous;
      let nextIndex = Math.floor(Math.random() * pool.length);
      if (nextIndex === previous) nextIndex = (nextIndex + 1) % pool.length;
      return nextIndex;
    });
  };

  useEffect(() => {
    if (currentType !== "dhikr" || pool.length < 2) return;
    setDhikrIndex((previous) => {
      let nextIndex = Math.floor(Math.random() * pool.length);
      if (nextIndex === previous) nextIndex = (nextIndex + 1) % pool.length;
      return nextIndex;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, key, pool.length]);

  const go = (direction: number) => setSlideIndex((value) => (value + direction + types.length) % types.length);
  const entry = pool.length ? pool[dhikrIndex % pool.length] : null;
  const dhikrCount = entry ? counts[today]?.[entry.item.id] || 0 : 0;
  const dhikrTarget = entry ? Math.max(1, Math.min(100, entry.item.count || 1)) : 1;
  const countdown = next ? countdownText(next.remainingMs) : "";
  const labels: Record<SlideType, string> = {
    nextPrayer: "Next prayer",
    dhikr: "Random dhikr",
    prayerTimes: "Today's prayer times",
    calendar: "Coming up",
  };
  const icons: Record<SlideType, "prayer" | "beads" | "clock" | "calendar"> = {
    nextPrayer: "prayer",
    dhikr: "beads",
    prayerTimes: "clock",
    calendar: "calendar",
  };

  return (
    <section className="slideshow" aria-label="Home slideshow" aria-roledescription="carousel">
      <div className="slideshow-head">
        <span className="slideshow-label"><Icon name={icons[currentType]} size={14} /> {labels[currentType]}</span>
        <span className="slideshow-controls">
          <button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} title={playing ? "Pause slideshow" : "Play slideshow"}>
            <Icon name={playing ? "pause" : "play"} size={12} />
          </button>
          <button type="button" onClick={() => go(-1)} aria-label="Previous slide" title="Previous slide"><Icon name="chevronLeft" size={14} /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next slide" title="Next slide"><Icon name="chevronRight" size={14} /></button>
        </span>
      </div>

      <div className="slideshow-stage" role="group" aria-live={playing ? "off" : "polite"}>
        <div className="slideshow-slide" key={`${currentType}-${currentType === "dhikr" ? dhikrIndex : activeIndex}`}>
          {currentType === "nextPrayer" ? (
            location && next ? (
              <>
                <div className="slideshow-split">
                  <div>
                    <div className="slideshow-kicker">{next.isTomorrow ? "Tomorrow" : "Up next"}</div>
                    <div className="slideshow-prayer-name">{next.name}</div>
                    <div className="slideshow-prayer-time">{formatPrayerDateTime(next.time, timeZone)}</div>
                    <div className="tiny muted">{location.label}</div>
                  </div>
                  <div className="slideshow-count">
                    <strong>{countdown}</strong>
                    <small>remaining</small>
                  </div>
                </div>
                <Link href="/salah/" className="link small">Open Salah and Qibla <Icon name="arrowRight" size={13} /></Link>
              </>
            ) : (
              <>
                <div className="slideshow-prayer-name">Set your city</div>
                <p className="small muted" style={{ margin: "4px 0 10px" }}>Choose a location to see prayer times, the qibla and reminders.</p>
                <Link href="/salah/" className="btn btn-primary btn-sm"><Icon name="pin" size={14} /> Choose location</Link>
              </>
            )
          ) : null}

          {currentType === "dhikr" ? (
            entry ? (
              <>
                <div className="slideshow-dhikr-top">
                  <span className="pill">{entry.category}</span>
                  <span className="tiny muted">{entry.item.reference || entry.item.sourceGroup}</span>
                </div>
                <p className="slideshow-ar" lang="ar" dir="rtl">{entry.item.arabic}</p>
                {entry.item.transliteration ? <p className="slideshow-translit">{entry.item.transliteration}</p> : null}
                <p className="slideshow-trans">{entry.item.translation}</p>
                <div className="row-wrap" style={{ gap: 8 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => incrementAdhkar(entry.item.id)}>
                    <Icon name="plus" size={14} /> Count {dhikrCount}/{dhikrTarget}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={pickRandom}>
                    <Icon name="refresh" size={14} /> Another dhikr
                  </button>
                  <Link href="/adhkar/" className="btn btn-ghost btn-sm">Full adhkar <Icon name="arrowRight" size={13} /></Link>
                </div>
              </>
            ) : (
              <p className="small muted">Loading adhkar...</p>
            )
          ) : null}

          {currentType === "prayerTimes" && todayTimes ? (
            <>
              <div className="slideshow-times">
                {PRAYERS.map((prayer) => (
                  <div key={prayer.key} className={cn("slideshow-time-row", next && next.key === prayer.key && !next.isTomorrow && "next")}>
                    <span>{prayer.name}</span>
                    <strong>{formatPrayerDateTime(todayTimes[prayer.key], timeZone)}</strong>
                  </div>
                ))}
              </div>
              <Link href="/salah/" className="link small">Open Salah and Qibla <Icon name="arrowRight" size={13} /></Link>
            </>
          ) : null}

          {currentType === "calendar" ? (
            <>
              <div className="slideshow-kicker">{hijriText}</div>
              {nextEvent ? (
                <>
                  <div className="slideshow-prayer-name" style={{ fontSize: "1.35rem" }}>{nextEvent.title}</div>
                  <p className="small muted" style={{ margin: "4px 0 8px" }}>{nextEvent.description}</p>
                  <div className="row-wrap" style={{ marginBottom: 8 }}>
                    <span className="pill pill-gold">{eventDays === 0 ? "Today" : eventDays === 1 ? "Tomorrow" : `In ${eventDays} days`}</span>
                    {nextEvent.isFasting ? <span className="pill">Fasting day</span> : null}
                  </div>
                </>
              ) : (
                <p className="small muted" style={{ margin: "6px 0 8px" }}>Open the calendar to see fasting days and blessed nights.</p>
              )}
              <Link href="/calendar/" className="link small">Open calendar <Icon name="arrowRight" size={13} /></Link>
            </>
          ) : null}
        </div>
      </div>

      <div className="slideshow-dots" role="tablist" aria-label="Choose a slide">
        {types.map((type, index) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={index === activeIndex}
            aria-label={`Show ${labels[type]}`}
            className={cn("slideshow-dot", index === activeIndex && "active")}
            onClick={() => setSlideIndex(index)}
          />
        ))}
      </div>
    </section>
  );
}
