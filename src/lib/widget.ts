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
  updatedAt: number;
}

interface DeenWidgetPlugin {
  sync(options: { payload: string }): Promise<void>;
  pin(): Promise<{ pinned?: boolean }>;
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

export async function pinHomeWidget(): Promise<boolean> {
  if (!widgetNative()) return false;
  try {
    const result = await DeenWidget.pin();
    return Boolean(result?.pinned);
  } catch {
    return false;
  }
}
