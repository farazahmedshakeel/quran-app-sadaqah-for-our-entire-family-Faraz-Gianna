"use client";

import { useEffect, useState } from "react";
import { APP_RELEASE_DATE, APP_VERSION } from "./constants";
import { DEFAULT_DESIGN, normalizeDesign, type DesignConfig } from "./design";
import { isNativePlatform } from "./speech";

export const LIVE_CONFIG_URL = "https://deen.obiz.workers.dev/api/config";

function configEndpoint(): string {
  return typeof window !== "undefined" && isNativePlatform() ? LIVE_CONFIG_URL : "/app-config.json";
}

export interface AppConfig {
  updatedAt: string;
  announcement: { active: boolean; text: string; href: string; label: string };
  updateNotice: { active: boolean; version: string; message: string; href: string };
  design: DesignConfig;
  home: { heroTitle: string; heroLine: string; primaryCta: string; secondaryCta: string; featuredLessonId: string };
  features: Record<string, boolean>;
  download: {
    version: string;
    releaseDate: string;
    sizeBytes: number;
    minAndroid: string;
    apkUrl: string;
    sha256: string;
    notes: string[];
  };
}

export const DEFAULT_FEATURES: Record<string, boolean> = {
  quran: true,
  salah: true,
  adhkar: true,
  hadith: true,
  learn: true,
  tajweed: true,
  memorize: true,
  calendar: true,
  hajj: true,
  library: true,
  quizzes: true,
};

export const DEFAULT_APP_CONFIG: AppConfig = {
  updatedAt: "",
  announcement: { active: false, text: "", href: "/download/", label: "Open" },
  updateNotice: { active: false, version: APP_VERSION, message: "", href: "/download/" },
  design: DEFAULT_DESIGN,
  home: {
    heroTitle: "Your daily deen, in one calm place.",
    heroLine: "Read, listen and remember, one calm step at a time.",
    primaryCta: "Open the Quran",
    secondaryCta: "Today's adhkar",
    featuredLessonId: "aqeedah-foundations",
  },
  features: DEFAULT_FEATURES,
  download: {
    version: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    sizeBytes: 0,
    minAndroid: "Android 7.0 (API 24) or newer",
    apkUrl: `/downloads/deen-${APP_VERSION}.apk`,
    sha256: "",
    notes: ["First public release of Deen.", "Full Quran with English transliteration and translation.", "Prayer times, qibla, adhkar player and hadith library."],
  },
};

const PREVIEW_KEY = "deen-studio-preview-v1";
let cached: AppConfig | null = null;
let inflight: Promise<AppConfig> | null = null;
const listeners = new Set<(config: AppConfig) => void>();

function mergeConfig(raw: Partial<AppConfig> | null | undefined): AppConfig {
  return {
    ...DEFAULT_APP_CONFIG,
    ...raw,
    announcement: { ...DEFAULT_APP_CONFIG.announcement, ...(raw?.announcement || {}) },
    updateNotice: { ...DEFAULT_APP_CONFIG.updateNotice, ...(raw?.updateNotice || {}) },
    design: normalizeDesign(raw?.design),
    home: { ...DEFAULT_APP_CONFIG.home, ...(raw?.home || {}) },
    features: { ...DEFAULT_FEATURES, ...(raw?.features || {}) },
    download: { ...DEFAULT_APP_CONFIG.download, ...(raw?.download || {}), notes: raw?.download?.notes || DEFAULT_APP_CONFIG.download.notes },
  };
}

export function getPreviewConfig(): AppConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREVIEW_KEY);
    return raw ? mergeConfig(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function setPreviewConfig(config: AppConfig | null): void {
  if (typeof window === "undefined") return;
  if (config) window.localStorage.setItem(PREVIEW_KEY, JSON.stringify(config));
  else window.localStorage.removeItem(PREVIEW_KEY);
  cached = config || null;
  inflight = null;
  listeners.forEach((listener) => listener(config || DEFAULT_APP_CONFIG));
  if (!config) void fetchAppConfig().then((next) => listeners.forEach((listener) => listener(next)));
}

export async function fetchAppConfig(force = false): Promise<AppConfig> {
  if (typeof window !== "undefined") {
    const preview = getPreviewConfig();
    if (preview && !force) return preview;
  }
  if (cached && !force) return cached;
  if (inflight) return inflight;
  inflight = fetch(configEndpoint(), { cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) throw new Error("Config not available");
      return mergeConfig((await response.json()) as Partial<AppConfig>);
    })
    .catch(() => DEFAULT_APP_CONFIG)
    .then((config) => {
      cached = config;
      inflight = null;
      listeners.forEach((listener) => listener(config));
      return config;
    });
  return inflight;
}

export function useAppConfig(): AppConfig {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  useEffect(() => {
    let active = true;
    fetchAppConfig().then((next) => {
      if (active) setConfig(next);
    });
    const listener = (next: AppConfig) => {
      if (active) setConfig(next);
    };
    listeners.add(listener);
    return () => {
      active = false;
      listeners.delete(listener);
    };
  }, []);
  return config;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "Calculating";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}
