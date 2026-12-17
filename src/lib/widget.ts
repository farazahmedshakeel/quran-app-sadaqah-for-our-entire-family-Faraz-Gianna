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
  event: { title: string; desc: string; date: string } | null;
  template: string;
  updatedAt: number;
}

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
}

/** Widget templates mirror the Deen app palettes. Native drawables use the same colors. */
export const WIDGET_TEMPLATES: WidgetTemplate[] = [
  { id: "emerald", name: "Emerald", note: "Deep green with warm gold.", bg: "#0C352C", bg2: "#08231D", border: "#2F6B59", accent: "#E2BC7C", title: "#F6EFE2", sub: "#BFD1C9" },
  { id: "cream", name: "Cream", note: "Light paper with green ink.", bg: "#FFFDF7", bg2: "#F0E8D7", border: "#E2D6BF", accent: "#8A6224", title: "#15261F", sub: "#4E5E56" },
  { id: "midnight", name: "Midnight", note: "Deep blue with soft gold.", bg: "#16304F", bg2: "#081426", border: "#315178", accent: "#D9B96A", title: "#F2F5FA", sub: "#B3C2D6" },
  { id: "sand", name: "Sand", note: "Warm earth with sand gold.", bg: "#4A3424", bg2: "#241811", border: "#6A4C35", accent: "#E0B87A", title: "#FBF3E6", sub: "#D9C4AC" },
  { id: "rose", name: "Rose", note: "Soft rose with copper.", bg: "#5E2637", bg2: "#2C121B", border: "#7A4054", accent: "#E2A987", title: "#FCF1F3", sub: "#E3C8CF" },
  { id: "ocean", name: "Ocean", note: "Calm teal with pale gold.", bg: "#124B5A", bg2: "#082A33", border: "#2E6D7D", accent: "#E1C27F", title: "#F0F8FA", sub: "#BED6DC" },
];

interface DeenWidgetPlugin {
  sync(options: { payload: string }): Promise<void>;
  pin(options?: { type?: string }): Promise<{ pinned?: boolean }>;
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

export async function pinHomeWidget(type: "auto" | "manual" = "auto"): Promise<boolean> {
  if (!widgetNative()) return false;
  try {
    const result = await DeenWidget.pin({ type });
    return Boolean(result?.pinned);
  } catch {
    return false;
  }
}
