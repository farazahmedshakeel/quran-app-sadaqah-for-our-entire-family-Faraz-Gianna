"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useAppStore, useHydrated } from "@/lib/store";
import { useOnline } from "@/lib/hooks";
import { useAppConfig } from "@/lib/config";
import { resolveDesignVars } from "@/lib/design";
import { getHijriParts } from "@/lib/calendar";
import { formatDate, cn } from "@/lib/utils";
import { BrandLogo } from "./Brand";
import { Icon, type IconName } from "./Icon";
import { HomeWidgetSync } from "./HomeWidgetSync";
import { NameGate } from "./NameGate";
import { AnnouncementLive } from "./AnnouncementLive";
import { ReminderEngine } from "./ReminderEngine";
import { RewardProvider } from "@/lib/rewards";
import { UpdateNotifier } from "./UpdateNotifier";
import { useOfficialPrayerSync } from "@/lib/prayerSource";
import { MiniPlayer, PlayerProvider } from "@/lib/player";
import { Button, Tooltip } from "./ui";
import { isNativePlatform } from "@/lib/speech";
import { useI18n, type MessageKey } from "@/lib/i18n";

interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: IconName;
  feature?: string;
  group: "Worship" | "Learn" | "Personal" | "More";
}

const NAV: NavItem[] = [
  { href: "/", labelKey: "nav.dashboard", icon: "home", group: "Worship" },
  { href: "/quran/", labelKey: "nav.quran", icon: "book", feature: "quran", group: "Worship" },
  { href: "/salah/", labelKey: "nav.salah", icon: "prayer", feature: "salah", group: "Worship" },
  { href: "/adhkar/", labelKey: "nav.adhkar", icon: "beads", feature: "adhkar", group: "Worship" },
  { href: "/hadith/", labelKey: "nav.hadith", icon: "scroll", feature: "hadith", group: "Worship" },
  { href: "/learn/", labelKey: "nav.learn", icon: "lamp", feature: "learn", group: "Learn" },
  { href: "/tajweed/", labelKey: "nav.tajweed", icon: "wave", feature: "tajweed", group: "Learn" },
  { href: "/memorize/", labelKey: "nav.memorize", icon: "memorize", feature: "memorize", group: "Learn" },
  { href: "/calendar/", labelKey: "nav.calendar", icon: "calendar", feature: "calendar", group: "Learn" },
  { href: "/hajj/", labelKey: "nav.hajj", icon: "kaaba", feature: "hajj", group: "Learn" },
  { href: "/period/", labelKey: "nav.period", icon: "heart", feature: "period", group: "Personal" },
  { href: "/library/", labelKey: "nav.library", icon: "bookmark", feature: "library", group: "Personal" },
  { href: "/quizzes/", labelKey: "nav.quizzes", icon: "quiz", feature: "quizzes", group: "Personal" },
  { href: "/search/", labelKey: "nav.search", icon: "search", group: "Personal" },
  { href: "/settings/", labelKey: "nav.settings", icon: "sliders", group: "Personal" },
  { href: "/download/", labelKey: "nav.download", icon: "download", group: "More" },
];

const BOTTOM: { href: string; labelKey: MessageKey; icon: IconName; feature?: string }[] = [
  { href: "/", labelKey: "nav.home", icon: "home" },
  { href: "/quran/", labelKey: "nav.quran", icon: "book", feature: "quran" },
  { href: "/salah/", labelKey: "nav.salahShort", icon: "prayer", feature: "salah" },
  { href: "/adhkar/", labelKey: "nav.adhkarShort", icon: "beads", feature: "adhkar" },
];

const GROUP_KEYS: Record<NavItem["group"], MessageKey> = {
  Worship: "group.worship",
  Learn: "group.learn",
  Personal: "group.personal",
  More: "group.more",
};

function isActive(pathname: string, href: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (href === "/") return clean === "";
  return clean === href.replace(/\/+$/, "");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const hydrated = useHydrated();
  const online = useOnline();
  const config = useAppConfig();
  const settings = useAppStore((state) => state.settings);
  const { lang, dir, t } = useI18n();
  const quran = useAppStore((state) => state.quran);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState("");
  const [mounted, setMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const brandName = config.design.brandName || "Deen";
  const brandTagline = config.design.brandTagline || "Worship, with meaning";
  const visibleNav = useMemo(
    () =>
      NAV.filter((item) => {
        if (item.feature === "period") return settings.sex === "female";
        return !item.feature || config.features[item.feature] !== false;
      }),
    [config.features, settings.sex],
  );
  const hijri = useMemo(() => getHijriParts(new Date(), settings.hijriOffset), [settings.hijriOffset, mounted]);
  useOfficialPrayerSync(settings.location);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const effective = settings.theme === "system" ? (media.matches ? "dark" : "light") : settings.theme;
      root.dataset.theme = effective;
      root.style.colorScheme = effective;
      root.dataset.motion = settings.reduceMotion ? "reduced" : "";
      root.lang = lang;
      root.dir = dir;
      root.dataset.lang = lang;
      const vars = resolveDesignVars(config.design, effective);
      for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.theme, settings.reduceMotion, config.design, lang, dir]);

  useEffect(() => {
    setSheetOpen(false);
  }, [pathname]);

  // Measure the fixed bottom navigation so the player bar and popups sit exactly above it.
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".bottom-nav");
    if (!nav) return;
    const root = document.documentElement;
    const measure = () => {
      const height = nav.getBoundingClientRect().height;
      root.style.setProperty("--bottom-nav-h", `${Math.ceil(height)}px`);
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(nav);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [visibleNav.length]);

  useEffect(() => {
    if (sheetOpen) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previous;
      };
    }
  }, [sheetOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        if (window.innerWidth > 980) {
          event.preventDefault();
          searchRef.current?.focus();
        }
      }
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !isNativePlatform() && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!isNativePlatform()) return;
    let removed = false;
    let dispose: (() => void) | undefined;
    void import("@capacitor/local-notifications").then(async ({ LocalNotifications }) => {
      const handle = await LocalNotifications.addListener("localNotificationActionPerformed", (action) => {
        const href = (action.notification.extra as { href?: string } | undefined)?.href;
        if (href) router.push(href);
      });
      if (removed) handle.remove();
      else dispose = () => handle.remove();
    });
    return () => {
      removed = true;
      dispose?.();
    };
  }, [router]);

  useEffect(() => {
    if (!isNativePlatform()) return;
    let removed = false;
    let dispose: (() => void) | undefined;
    void import("@capacitor/app").then(async ({ App: CapacitorApp }) => {
      const handle = await CapacitorApp.addListener("backButton", ({ canGoBack }) => {
        if (sheetOpen) {
          setSheetOpen(false);
          return;
        }
        const clean = pathname.replace(/\/+$/, "") || "/";
        if (clean !== "/" && window.history.length > 1 && canGoBack) {
          router.back();
          return;
        }
        if (clean !== "/") {
          router.push("/");
          return;
        }
        void CapacitorApp.exitApp();
      });
      if (removed) handle.remove();
      else dispose = () => handle.remove();
    });
    return () => {
      removed = true;
      dispose?.();
    };
  }, [pathname, sheetOpen, router]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      router.push("/search/");
      return;
    }
    router.push(`/search/?q=${encodeURIComponent(value)}`);
  };

  const showAnnouncement = config.announcement.active && config.announcement.text && dismissedAnnouncement !== config.announcement.text;

  const groups: NavItem["group"][] = ["Worship", "Learn", "Personal", "More"];

  return (
    <RewardProvider>
    <PlayerProvider>
    <div className="app-shell">
      <a href="#main-content" className="sr-only">{t("shell.skip")}</a>
      <aside className="sidebar" aria-label={t("shell.mainNav")}>
        <Link href="/" className="brand" aria-label={`${brandName} home`}>
          <BrandLogo size={44} />
          <span>
            <span className="brand-name">{brandName}</span>
            <span className="brand-sub">{brandTagline}</span>
          </span>
        </Link>
        <nav className="side-nav" aria-label={t("shell.sections")}>
          {groups.slice(0, 3).map((group) => (
            <div key={group} className="stack-sm">
              <div className="side-label">{t(GROUP_KEYS[group])}</div>
              {visibleNav.filter((item) => item.group === group).map((item) => (
                <Link key={item.href} href={item.href} className={cn("side-link", isActive(pathname, item.href) && "active")} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
                  <Icon name={item.icon} />
                  {t(item.labelKey)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <div className="side-date">
            <strong>{hydrated ? hijri.formatted : "Hijri calendar"}</strong>
            <span>{hydrated ? formatDate(new Date(), { weekday: "long" }) : "Today"}</span>
          </div>
          <p className="side-credit">{t("shell.builtBy")}</p>
          <div className="stack-sm">
            <Link href="/download/" className={cn("side-link", isActive(pathname, "/download/") && "active")}>
              <Icon name="smartphone" /> {t("nav.download")}
            </Link>
            <Link href="/about/" className={cn("side-link", isActive(pathname, "/about/") && "active")}>
              <Icon name="info" /> {t("shell.about", { name: brandName })}
            </Link>
          </div>
          <Link href="/settings/#settings-data" className="side-user">
            <span className="avatar"><Icon name="lock" size={15} /></span>
            <span className="grow">
              <strong style={{ display: "block", fontSize: "0.82rem", fontWeight: 650 }}>{t("shell.privateDevice")}</strong>
              <span style={{ fontSize: "0.7rem", color: "var(--sidebar-muted)" }}>{t("shell.noAccount")}</span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="main-area">
        <div className="mobile-header">
          <Link href="/" className="brand" aria-label={`${brandName} home`}>
            <BrandLogo size={34} />
            <span className="brand-name">{brandName}</span>
          </Link>
          <div className="row" style={{ gap: 6 }}>
            <Tooltip label={t("shell.searchAll")}>
              <Link href="/search/" className="btn btn-secondary btn-icon btn-sm" aria-label={t("nav.search")}><Icon name="search" size={16} /></Link>
            </Tooltip>
            <Tooltip label={t("shell.about", { name: brandName })}>
              <Link href="/about/" className="btn btn-secondary btn-icon btn-sm" aria-label={t("shell.about", { name: brandName })}><Icon name="info" size={16} /></Link>
            </Tooltip>
          </div>
        </div>

        <header className="topbar hide-mobile">
          <form className="search-box" onSubmit={submitSearch} role="search">
            <Icon name="search" size={17} />
            <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("shell.searchPlaceholder")} aria-label={t("shell.searchAll")} />
            <kbd>/</kbd>
          </form>
          <div className="top-actions">
            {!online ? <span className="top-chip"><Icon name="wifiOff" size={15} /> {t("shell.offlineChip")}</span> : null}
            {hydrated && quran.lastRead ? (
              <Tooltip label={t("shell.continueReading")}>
                <Link href={`/quran/?surah=${quran.lastRead.surah}&ayah=${quran.lastRead.ayah}`} className="top-chip">
                  <Icon name="book" size={15} /> {quran.lastRead.surah}:{quran.lastRead.ayah}
                </Link>
              </Tooltip>
            ) : null}
            <Tooltip label={t("shell.about", { name: brandName })}>
              <Link href="/about/" className="btn btn-secondary btn-icon btn-sm" aria-label={t("shell.about", { name: brandName })}>
                <Icon name="info" size={16} />
              </Link>
            </Tooltip>
          </div>
        </header>

        {showAnnouncement ? (
          <div className="announce" role="status">
            <span className="row"><Icon name="sparkle" size={15} style={{ color: "var(--gold-strong)" }} /> {config.announcement.text}</span>
            <span className="row">
              {config.announcement.href ? <Link href={config.announcement.href} className="link">{config.announcement.label || "Open"} <Icon name="arrowRight" size={13} /></Link> : null}
              <Tooltip label={t("shell.hideNote")}>
                <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={t("shell.hideAnnouncement")} onClick={() => setDismissedAnnouncement(config.announcement.text)}><Icon name="close" size={15} /></button>
              </Tooltip>
            </span>
          </div>
        ) : null}

        <UpdateNotifier />

        <main id="main-content" className="content page-enter" key={pathname}>
          {children}
        </main>

        <footer className="app-footer">{brandName} · {t("shell.builtBy")}</footer>

        <nav className="bottom-nav" aria-label={t("shell.quickNav")}>
          {BOTTOM.filter((item) => (!item.feature || config.features[item.feature] !== false) && (!item.feature || config.features[item.feature] !== false)).map((item) => (
            <Link key={item.href} href={item.href} className={cn("bottom-link", isActive(pathname, item.href) && "active")} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
              <Icon name={item.icon} />
              {t(item.labelKey)}
            </Link>
          ))}
          <button type="button" className={cn("bottom-link", sheetOpen && "active")} onClick={() => setSheetOpen(true)} aria-haspopup="dialog" aria-expanded={sheetOpen}>
            <Icon name="menu" />
            {t("group.more")}
          </button>
        </nav>
      </div>

      {sheetOpen ? (
        <div className="sheet-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSheetOpen(false); }}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={t("shell.allSections")}>
            <div className="sheet-handle" />
            <div className="row-between" style={{ marginBottom: 12 }}>
              <div className="row"><BrandLogo size={32} /><strong style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>{t("shell.allSections")}</strong></div>
              <Button variant="ghost" size="icon-sm" onClick={() => setSheetOpen(false)} aria-label={t("shell.closeMenu")}><Icon name="close" size={17} /></Button>
            </div>
            <div className="sheet-grid">
              {visibleNav.map((item) => (
                <Link key={item.href} href={item.href} className={cn("sheet-link", isActive(pathname, item.href) && "active")} onClick={() => setSheetOpen(false)}>
                  <Icon name={item.icon} />
                  {t(item.labelKey)}
                </Link>
              ))}
              <Link href="/about/" className="sheet-link" onClick={() => setSheetOpen(false)}>
                <Icon name="info" /> {t("shell.about", { name: brandName })}
              </Link>
              <Link href="/download/" className="sheet-link" onClick={() => setSheetOpen(false)}>
                <Icon name="smartphone" /> {t("nav.download")}
              </Link>
              {!online ? <div className="notice" style={{ gridColumn: "1 / -1", marginTop: 8 }}><Icon name="wifiOff" /> {t("shell.offlineSheet")}</div> : null}
            </div>
            <p className="sheet-credit">{brandName} · {t("shell.builtBy")}</p>
          </div>
        </div>
      ) : null}
      <MiniPlayer />
      <ReminderEngine />
      <HomeWidgetSync />
      <NameGate />
      <AnnouncementLive />
    </div>
    </PlayerProvider>
    </RewardProvider>
  );
}
