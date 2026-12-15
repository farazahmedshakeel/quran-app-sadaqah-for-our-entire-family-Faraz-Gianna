"use client";

import { Capacitor } from "@capacitor/core";

export type SpeechStatus = "idle" | "playing" | "error";

export interface SpeechHooks {
  onStatus?: (status: SpeechStatus) => void;
  onIndex?: (index: number) => void;
  onError?: (message: string) => void;
}

export interface SpeechOptions {
  lang?: "ar-SA" | "en-US";
  rate?: number;
}

function cleanText(text: string, lang: string): string {
  let value = text
    .replace(/ﷺ/g, lang.startsWith("ar") ? "صلى الله عليه وسلم" : "peace be upon him")
    .replace(/۞|۩|ۖ|ۗ|ۘ|ۙ|ۚ|ۛ|ۜ|۟|۠|ۡ|ۢ|ۣ|ۤ|ۥ|ۦ|ۧ|ۨ|۪|۫|۬|ۭ/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (lang.startsWith("ar")) {
    value = value.replace(/[^\u0600-\u06FF\s،.؟!:؛()0-9]/g, " ");
    value = value.replace(/\s+/g, " ").trim();
  }
  return value;
}

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function cancelRaw(): Promise<void> {
  try {
    if (isNativePlatform()) {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      await TextToSpeech.stop();
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch {
    /* ignore cancel errors */
  }
}

async function speakRaw(text: string, options: SpeechOptions = {}): Promise<void> {
  const lang = options.lang || "ar-SA";
  const rate = options.rate ?? (lang.startsWith("ar") ? 0.8 : 0.95);
  const cleaned = cleanText(text, lang);
  if (!cleaned) return;

  if (isNativePlatform()) {
    const { TextToSpeech, QueueStrategy } = await import("@capacitor-community/text-to-speech");
    await TextToSpeech.speak({
      text: cleaned,
      lang,
      rate,
      pitch: 1,
      volume: 1,
      category: "playback",
      queueStrategy: QueueStrategy.Flush,
    });
    return;
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    throw new Error("Speech is not available in this browser.");
  }

  await new Promise<void>((resolve, reject) => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    const prefix = lang.slice(0, 2).toLowerCase();
    const voices = synth.getVoices();
    const voice =
      voices.find((item) => item.lang.toLowerCase().replace("_", "-") === lang.toLowerCase()) ||
      voices.find((item) => item.lang.toLowerCase().startsWith(prefix));
    if (voice) utterance.voice = voice;
    utterance.onend = () => resolve();
    utterance.onerror = (event) => {
      const code = (event as SpeechSynthesisErrorEvent).error;
      if (code === "canceled" || code === "interrupted") resolve();
      else reject(new Error(code === "not-allowed" ? "Audio permission was blocked." : "Speech could not be played."));
    };
    synth.speak(utterance);
  });
}

/**
 * Plays a list of texts in order. One player can be reused for a whole reading session.
 * Native builds use the Android / iOS text to speech engine. The web build uses the
 * browser speech engine.
 */
export class SpeechPlayer {
  private token = 0;
  private hooks: SpeechHooks;
  private options: SpeechOptions;

  constructor(hooks: SpeechHooks = {}, options: SpeechOptions = {}) {
    this.hooks = hooks;
    this.options = options;
  }

  setOptions(options: SpeechOptions): void {
    this.options = { ...this.options, ...options };
  }

  setHooks(hooks: SpeechHooks): void {
    this.hooks = hooks;
  }

  async playQueue(texts: string[], startIndex = 0): Promise<void> {
    const myToken = ++this.token;
    await cancelRaw();
    if (myToken !== this.token) return;
    this.hooks.onStatus?.("playing");
    for (let i = Math.max(0, startIndex); i < texts.length; i += 1) {
      if (myToken !== this.token) return;
      this.hooks.onIndex?.(i);
      try {
        await speakRaw(texts[i], this.options);
      } catch (error) {
        if (myToken !== this.token) return;
        const message =
          this.options.lang?.startsWith("en")
            ? "Speech could not be played. Check that text to speech is available on this device."
            : "Arabic speech could not be played. Install an Arabic text to speech voice in your device settings, or use the written transliteration.";
        this.hooks.onStatus?.("error");
        this.hooks.onError?.(error instanceof Error && error.message ? `${message} (${error.message})` : message);
        return;
      }
    }
    if (myToken === this.token) {
      this.hooks.onIndex?.(-1);
      this.hooks.onStatus?.("idle");
    }
  }

  async playOne(text: string): Promise<void> {
    await this.playQueue([text], 0);
  }

  stop(): void {
    this.token += 1;
    void cancelRaw();
    this.hooks.onStatus?.("idle");
    this.hooks.onIndex?.(-1);
  }
}

export async function stopAllSpeech(): Promise<void> {
  await cancelRaw();
}

export async function checkSpeechAvailability(): Promise<{ native: boolean; arabic: boolean }> {
  const native = isNativePlatform();
  if (native) {
    try {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      const result = await TextToSpeech.isLanguageSupported({ lang: "ar-SA" });
      return { native, arabic: result.supported };
    } catch {
      return { native, arabic: false };
    }
  }
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return { native, arabic: false };
  const voices = window.speechSynthesis.getVoices();
  return { native, arabic: voices.length === 0 || voices.some((voice) => voice.lang.toLowerCase().startsWith("ar")) };
}
