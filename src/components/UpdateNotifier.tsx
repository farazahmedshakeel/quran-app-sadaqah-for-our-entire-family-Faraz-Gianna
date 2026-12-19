"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { fetchAppConfig } from "@/lib/config";
import { APP_VERSION } from "@/lib/constants";
import { CHANNEL_UPDATES, ensureChannels, notificationsNative } from "@/lib/notifications";
import { useI18n } from "@/lib/i18n";

const SEEN_KEY = "deen-update-notice-seen-v1";

interface Notice {
  version: string;
  message: string;
  href: string;
}

/** Checks the live config for an update notice and shows it in the app and as a device notification. */
export function UpdateNotifier() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    let active = true;
    const check = async () => {
      const config = await fetchAppConfig(true);
      const item = config.updateNotice;
      if (!item?.active || item.message.trim().length < 2) return;
      const key = `${item.version}|${item.message}`;
      try {
        if (window.localStorage.getItem(SEEN_KEY) === key) return;
        window.localStorage.setItem(SEEN_KEY, key);
      } catch {
        /* storage may be blocked */
      }
      if (!active) return;
      setNotice({ version: item.version || APP_VERSION, message: item.message, href: item.href || "/download/" });
      if (notificationsNative()) {
        try {
          const { LocalNotifications } = await import("@capacitor/local-notifications");
          const permission = await LocalNotifications.checkPermissions();
          if (permission.display === "granted") {
            await ensureChannels();
            await LocalNotifications.schedule({
              notifications: [
                {
                  id: 790000001,
                  title: t("update.available", { version: item.version || "update" }),
                  body: item.message,
                  schedule: { at: new Date(Date.now() + 1200) },
                  channelId: CHANNEL_UPDATES,
                  extra: { group: "update", href: item.href || "/download/" },
                },
              ],
            });
          }
        } catch {
          /* the in-app banner still shows */
        }
      }
    };
    void check();
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  if (!notice) return null;
  const versionPrefix = `Deen ${notice.version}`;
  const body = notice.message.startsWith(versionPrefix) ? notice.message.slice(versionPrefix.length).trim() : notice.message;
  return (
    <div className="update-banner" role="status">
      <span className="row">
        <Icon name="sparkle" size={15} style={{ color: "var(--gold-strong)" }} />
        <span><strong>{versionPrefix}</strong> {body}</span>
      </span>
      <span className="row">
        <Link href={notice.href} className="link" onClick={() => setNotice(null)}>{t("update.update")} <Icon name="arrowRight" size={13} /></Link>
        <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={t("update.hide")} onClick={() => setNotice(null)}>
          <Icon name="close" size={15} />
        </button>
      </span>
    </div>
  );
}
