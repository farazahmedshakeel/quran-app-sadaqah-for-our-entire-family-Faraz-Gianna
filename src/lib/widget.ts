"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";

export interface HomeWidgetDhikr {
  ar: string;
  tl: string;
  tr: string;
}

export interface HomeWidgetTime {
  name: string;
  time: string;
}

export interface HomeWidgetUpcoming {
  name: string;
  at: number;
  time: string;
  tomorrow: boolean;
}

export interface HomeWidgetData {
  adhkar: HomeWidgetDhikr[];
  day: HomeWidgetTime[];
  upcoming: HomeWidgetUpcoming[];
  prayers: { name: string; status: string }[];
  hijri: string;
  quran: { today: number; goal: number; lastRead: string } | null;
  review: number;
  event: { title: string; desc: string; date: string } | null;
  template: string;
  updatedAt: number;
}

export type WidgetPattern = "none" | "stars" | "mosque" | "starsMosque" | "arch" | "archLight" | "mosqueLight";

export interface WidgetTemplate {
  id: string;
  name: string;
  note: string;
  bg: string;
  bg2: string;
  border: string;
  accent: string;
  title: string;
  sub: string;
  pattern: WidgetPattern;
}

/** Widget templates mirror the Deen app palettes. Native drawables use the same colors. */
export const WIDGET_TEMPLATES: WidgetTemplate[] = [
  { id: "emerald", name: "Emerald", note: "Deep green with warm gold.", bg: "#0C352C", bg2: "#08231D", border: "#2F6B59", accent: "#E2BC7C", title: "#F6EFE2", sub: "#BFD1C9", pattern: "none" },
  { id: "nightstars", name: "Night Stars", note: "Deep green night with gold stars.", bg: "#0A2E26", bg2: "#041512", border: "#285344", accent: "#E8C27A", title: "#F8F1E3", sub: "#B8CEC4", pattern: "stars" },
  { id: "mosquenight", name: "Mosque Night", note: "Dark navy with a gold mosque skyline.", bg: "#0D203C", bg2: "#050D1C", border: "#2A4166", accent: "#E3C07A", title: "#F3F6FB", sub: "#B7C6DB", pattern: "starsMosque" },
  { id: "emeraldarch", name: "Emerald Arch", note: "Emerald with a soft arch outline.", bg: "#0E3B2F", bg2: "#072018", border: "#316C58", accent: "#E5C283", title: "#F7F1E4", sub: "#C2D4CB", pattern: "arch" },
  { id: "midnight", name: "Midnight", note: "Deep blue with soft gold.", bg: "#16304F", bg2: "#081426", border: "#315178", accent: "#D9B96A", title: "#F2F5FA", sub: "#B3C2D6", pattern: "none" },
  { id: "cream", name: "Cream", note: "Light paper with green ink.", bg: "#FFFDF7", bg2: "#F0E8D7", border: "#E2D6BF", accent: "#8A6224", title: "#15261F", sub: "#4E5E56", pattern: "none" },
  { id: "pearlarch", name: "Pearl Arch", note: "Pearl white with a green arch line.", bg: "#FFFCF4", bg2: "#F1EADC", border: "#DDD2BD", accent: "#1B6B57", title: "#14251E", sub: "#52625A", pattern: "archLight" },
  { id: "sand", name: "Sand", note: "Warm earth with sand gold.", bg: "#4A3424", bg2: "#241811", border: "#6A4C35", accent: "#E0B87A", title: "#FBF3E6", sub: "#D9C4AC", pattern: "none" },
  { id: "amberdusk", name: "Amber Dusk", note: "Warm dusk with a mosque skyline.", bg: "#4E3119", bg2: "#24160B", border: "#704A29", accent: "#F0C37D", title: "#FFF5E6", sub: "#E0C7A9", pattern: "mosque" },
  { id: "rose", name: "Rose", note: "Soft rose with copper.", bg: "#5E2637", bg2: "#2C121B", border: "#7A4054", accent: "#E2A987", title: "#FCF1F3", sub: "#E3C8CF", pattern: "none" },
  { id: "ocean", name: "Ocean", note: "Calm teal with pale gold.", bg: "#124B5A", bg2: "#082A33", border: "#2E6D7D", accent: "#E1C27F", title: "#F0F8FA", sub: "#BED6DC", pattern: "none" },
  { id: "royalviolet", name: "Royal Violet", note: "Deep violet with stars and gold.", bg: "#2E1D4A", bg2: "#140C24", border: "#4B3770", accent: "#E4C17C", title: "#F7F2FB", sub: "#CABCE0", pattern: "stars" },
  { id: "blackgold", name: "Black Gold", note: "Jet black with fine gold stars.", bg: "#151515", bg2: "#050505", border: "#3B3221", accent: "#E2BC7C", title: "#FAF4E8", sub: "#C4BCAA", pattern: "stars" },
];

interface DeenWidgetPlugin {
  sync(options: { payload: string }): Promise<void>;
  pin(options?: { type?: string; template?: string }): Promise<{ pinned?: boolean }>;
}

const DeenWidget = registerPlugin<DeenWidgetPlugin>("DeenWidget");

export function widgetNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function syncHomeWidget(data: HomeWidgetData): Promise<void> {
  if (!widgetNative()) return;
  try {
    await DeenWidget.sync({ payload: JSON.stringify(data) });
  } catch {
    /* Older app builds do not include the widget plugin. */
  }
}

export async function pinHomeWidget(type: "auto" | "manual" = "auto", template = "emerald"): Promise<boolean> {
  if (!widgetNative()) return false;
  try {
    const result = await DeenWidget.pin({ type, template });
    return Boolean(result?.pinned);
  } catch {
    return false;
  }
}
