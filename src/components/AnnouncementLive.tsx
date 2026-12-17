"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { LIVE_CONFIG_URL } from "@/lib/config";
import { isNativePlatform } from "@/lib/speech";

interface LiveAnnouncement {
  id: string;
  active: boolean;
  text: string;
  href: string;
  label: string;
}

const DISMISS_KEY = "deen-live-announcement-seen-v1";

function realtimeUrl(): string {
  if (isNativePlatform()) return LIVE_CONFIG_URL.replace(/\/api\/config$/, "/api/realtime");
  return "/api/realtime";
}

/** Receives live announcements from the Worker and shows them as a card while the user is online. */
export function AnnouncementLive() {
  const pathname = usePathname() || "/";
  const [popup, setPopup] = useState<LiveAnnouncement | null>(null);
  const hidden = pathname.replace(/\/+$/, "") === "/admin" || pathname.startsWith("/auth");

  useEffect(() => {
    if (hidden || typeof window === "undefined" || typeof EventSource === "undefined") return;
    let source: EventSource | null = null;
    let stopped = false;

    const handle = (item: LiveAnnouncement) => {
      if (!item || !item.id) return;
      if (!item.active || !item.text) {
        setPopup((current) => (current && current.id === item.id ? null : current));
        return;
      }
      let seen = "";
      try {
        seen = window.localStorage.getItem(DISMISS_KEY) || "";
      } catch {
        /* storage may be blocked */
      }
      if (seen === item.id) return;
      setPopup(item);
    };

    const connect = () => {
      if (stopped) return;
      try {
        source = new EventSource(realtimeUrl());
      } catch {
        return;
      }
      source.addEventListener("announcement", (event) => {
        try {
          handle(JSON.parse((event as MessageEvent).data) as LiveAnnouncement);
        } catch {
          /* ignore malformed event */
        }
      });
    };

    connect();
    const onVisible = () => {
      if (document.visibilityState === "visible" && source && source.readyState === EventSource.CLOSED) {
        source.close();
        connect();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      source?.close();
    };
  }, [hidden]);

  if (!popup || hidden || typeof document === "undefined") return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, popup.id);
    } catch {
      /* storage may be blocked */
    }
    setPopup(null);
  };

  const href = popup.href || "";
  const external = /^https:\/\//i.test(href);
  const action = href ? (
    external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm" onClick={dismiss}>
        {popup.label || "Open"} <Icon name="arrowRight" size={14} />
      </a>
    ) : (
      <Link href={href} className="btn btn-primary btn-sm" onClick={dismiss}>
        {popup.label || "Open"} <Icon name="arrowRight" size={14} />
      </Link>
    )
  ) : null;

  return createPortal(
    <div className="modal-backdrop announce-live-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="modal announce-live-card" role="dialog" aria-modal="true" aria-labelledby="announce-live-title">
        <div className="announce-live-head">
          <span className="announce-live-icon"><Icon name="sparkle" size={18} /></span>
          <strong id="announce-live-title">Announcement</strong>
          <button type="button" className="announce-live-close" aria-label="Close announcement" onClick={dismiss}>
            <Icon name="close" size={15} />
          </button>
        </div>
        <p className="announce-live-text">{popup.text}</p>
        {action ? <div className="announce-live-actions">{action}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
