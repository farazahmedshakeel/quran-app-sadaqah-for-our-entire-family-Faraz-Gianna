import type { IconName } from "@/components/Icon";

export interface DesignConfig {
  palette: string;
  brand: string;
  gold: string;
  radius: number;
  logo: string;
  brandName: string;
  brandTagline: string;
  homeOrder: string[];
  homeHidden: string[];
}

export const LOGO_PRESETS: { id: string; name: string; note: string }[] = [
  { id: "deen", name: "Star and book", note: "The original Deen mark with a mihrab arch and open book." },
  { id: "crescent", name: "Crescent", note: "A crescent moon with an eight point star." },
  { id: "arch", name: "Mihrab", note: "A mihrab arch with a small lamp." },
  { id: "book", name: "Open book", note: "An open book under a star." },
];

export const LOGO_MAX_LENGTH = 240000;

export function normalizeLogo(value: unknown): string {
  if (typeof value !== "string") return "deen";
  const text = value.trim();
  if (LOGO_PRESETS.some((item) => item.id === text)) return text;
  if (text.length <= LOGO_MAX_LENGTH && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(text)) return text;
  return "deen";
}

export const HOME_WIDGETS: { id: string; name: string; icon: IconName; note: string }[] = [
  { id: "prayer", name: "Today's prayers", icon: "prayer", note: "Prayer times and status." },
  { id: "routine", name: "Daily rhythm", icon: "beads", note: "Prayer, Quran, adhkar and hifz goals." },
  { id: "activity", name: "Your last twelve weeks", icon: "flame", note: "Worship activity heatmap." },
  { id: "calendar", name: "Coming up", icon: "calendar", note: "Next Hijri event and fasting day." },
  { id: "continue", name: "Continue reading", icon: "book", note: "Last Quran reading position." },
  { id: "learning", name: "A lesson for today", icon: "lamp", note: "Featured Islamic Learning lesson." },
  { id: "library", name: "From your library", icon: "bookmark", note: "Recent saved items." },
];

export const HOME_WIDGET_IDS = HOME_WIDGETS.map((item) => item.id);

export const DESIGN_PALETTES: { id: string; name: string; brand: string; gold: string; note: string }[] = [
  { id: "emerald", name: "Emerald", brand: "#104a3d", gold: "#b48336", note: "The original Deen look." },
  { id: "midnight", name: "Midnight", brand: "#1e3a5f", gold: "#c9a24b", note: "Deep blue with warm gold." },
  { id: "sand", name: "Sand", brand: "#7a4a2b", gold: "#b07a2a", note: "Warm earth tones." },
  { id: "rose", name: "Rose", brand: "#7a2e45", gold: "#c08a4a", note: "Soft rose with copper." },
  { id: "ocean", name: "Ocean", brand: "#0f5a6b", gold: "#c49a4a", note: "Calm teal with gold." },
  { id: "custom", name: "Custom", brand: "#104a3d", gold: "#b48336", note: "Pick your own two colors." },
];

export const DEFAULT_DESIGN: DesignConfig = {
  palette: "emerald",
  brand: "#104a3d",
  gold: "#b48336",
  radius: 24,
  logo: "deen",
  brandName: "Deen",
  brandTagline: "Worship, with meaning",
  homeOrder: HOME_WIDGET_IDS,
  homeHidden: [],
};

export function normalizeHex(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())) return value.trim().toLowerCase();
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex, "#104a3d").slice(1);
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`;
}

export function mixHex(a: string, b: string, weight: number): string {
  const first = hexToRgb(a);
  const second = hexToRgb(b);
  const t = Math.max(0, Math.min(1, weight));
  return rgbToHex([first[0] + (second[0] - first[0]) * t, first[1] + (second[1] - first[1]) * t, first[2] + (second[2] - first[2]) * t]);
}

export function normalizeDesign(raw: Partial<DesignConfig> | null | undefined): DesignConfig {
  const palette = DESIGN_PALETTES.some((item) => item.id === raw?.palette) ? String(raw?.palette) : DEFAULT_DESIGN.palette;
  const preset = DESIGN_PALETTES.find((item) => item.id === palette) || DESIGN_PALETTES[0];
  const order = Array.isArray(raw?.homeOrder) ? raw.homeOrder.filter((id): id is string => typeof id === "string" && HOME_WIDGET_IDS.includes(id)) : [];
  const hidden = Array.isArray(raw?.homeHidden) ? raw.homeHidden.filter((id): id is string => typeof id === "string" && HOME_WIDGET_IDS.includes(id)) : [];
  const radius = Number(raw?.radius);
  const brandName = typeof raw?.brandName === "string" && raw.brandName.trim() ? raw.brandName.trim().slice(0, 28) : DEFAULT_DESIGN.brandName;
  const brandTagline = typeof raw?.brandTagline === "string" ? raw.brandTagline.trim().slice(0, 60) : DEFAULT_DESIGN.brandTagline;
  return {
    palette,
    brand: normalizeHex(raw?.brand, preset.brand),
    gold: normalizeHex(raw?.gold, preset.gold),
    radius: Number.isFinite(radius) ? Math.max(12, Math.min(28, Math.round(radius))) : DEFAULT_DESIGN.radius,
    logo: normalizeLogo(raw?.logo),
    brandName,
    brandTagline: brandTagline || DEFAULT_DESIGN.brandTagline,
    homeOrder: [...new Set([...order, ...HOME_WIDGET_IDS])],
    homeHidden: [...new Set(hidden)],
  };
}

/** Returns the CSS variables for the chosen palette in the current light or dark theme. */
export function resolveDesignVars(design: Partial<DesignConfig> | null | undefined, theme: "light" | "dark"): Record<string, string> {
  const normalized = normalizeDesign(design);
  const preset = DESIGN_PALETTES.find((item) => item.id === normalized.palette) || DESIGN_PALETTES[0];
  const brand = normalized.palette === "custom" ? normalized.brand : preset.brand;
  const gold = normalized.palette === "custom" ? normalized.gold : preset.gold;
  const radius = normalized.radius;
  const sizes = {
    "--radius": `${radius}px`,
    "--radius-md": `${Math.max(8, radius - 6)}px`,
    "--radius-sm": `${Math.max(6, radius - 11)}px`,
  };
  if (theme === "dark") {
    return {
      ...sizes,
      "--brand": mixHex(brand, "#ffffff", 0.58),
      "--brand-2": mixHex(brand, "#ffffff", 0.72),
      "--brand-3": mixHex(brand, "#ffffff", 0.48),
      "--brand-soft": mixHex(brand, "#0a1613", 0.72),
      "--gold": mixHex(gold, "#ffffff", 0.38),
      "--gold-strong": mixHex(gold, "#ffffff", 0.55),
      "--gold-soft": mixHex(gold, "#0a1613", 0.72),
      "--sidebar": mixHex(brand, "#000000", 0.78),
      "--sidebar-2": mixHex(brand, "#000000", 0.62),
    };
  }
  return {
    ...sizes,
    "--brand": brand,
    "--brand-2": mixHex(brand, "#ffffff", 0.16),
    "--brand-3": mixHex(brand, "#ffffff", 0.32),
    "--brand-soft": mixHex(brand, "#ffffff", 0.86),
    "--gold": gold,
    "--gold-strong": mixHex(gold, "#000000", 0.22),
    "--gold-soft": mixHex(gold, "#ffffff", 0.82),
    "--sidebar": mixHex(brand, "#000000", 0.42),
    "--sidebar-2": mixHex(brand, "#000000", 0.22),
  };
}
