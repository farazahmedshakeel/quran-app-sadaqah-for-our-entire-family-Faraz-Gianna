"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Ornament } from "@/components/Brand";
import { useAppStore } from "@/lib/store";
import type { PrayerStatus } from "./types";

export type RewardKind =
  | "dhikr"
  | "prayer_ontime"
  | "prayer_jamaah"
  | "prayer_qada"
  | "prayer_missed"
  | "quran"
  | "quran_goal"
  | "learn"
  | "tajweed"
  | "memorize_learn"
  | "memorize_review"
  | "quiz"
  | "fasting"
  | "hajj";

export interface RewardExtra {
  item?: string;
  prayerName?: string;
  lessonName?: string;
  score?: number;
  total?: number;
  source?: string;
}

export interface Reward {
  kind: RewardKind;
  title: string;
  message: string;
  quote: string;
  reference: string;
  source?: string;
  id: number;
}

interface RewardProof {
  quote: string;
  reference: string;
}

/** Every proof below is copied from the authentic collections bundled in public/data/hadith. */
const PROOFS: Record<string, RewardProof> = {
  dhikr: {
    quote:
      "(The following are) two words (sentences or utterances) that are very easy for the tongue to say, and very heavy in the balance (of reward), and most beloved to the Gracious Almighty (And they are): Subhan Allahi wa bi-hamdihi; Subhan Allahi-l-'Adhim",
    reference: "Sahih al-Bukhari 6682",
  },
  prayerTime: {
    quote:
      'I asked the Prophet (صلى الله عليه وسلم) "Which deed is the dearest to Allah?" He replied, "To offer the prayers at their early stated fixed times."',
    reference: "Sahih al-Bukhari 527",
  },
  prayerJamaah: {
    quote: "Prayer along with the Imam is twenty-five times more excellent than prayer said by a single person.",
    reference: "Sahih Muslim 649e",
  },
  prayerQada: {
    quote:
      "If anyone forgets a prayer he should pray that prayer when he remembers it. There is no expiation except to pray the same.",
    reference: "Sahih al-Bukhari 597",
  },
  quranIntercessor: {
    quote: "Recite the Qur'an, for on the Day of Resurrection it will come as an intercessor for those who recite It.",
    reference: "Sahih Muslim 804a",
  },
  quranRecite: {
    quote:
      "Such a person as recites the Qur'an and masters it by heart, will be with the noble righteous scribes (in Heaven). And such a person exerts himself to learn the Qur'an by heart, and recites it with great difficulty, will have a double reward.",
    reference: "Sahih al-Bukhari 4937",
  },
  knowledge: {
    quote: "He who treads the path in search of knowledge, Allah would make that path easy, leading to Paradise for him.",
    reference: "Sahih Muslim 2699a",
  },
  memorize: {
    quote:
      "One who is proficient in the Qur'an is associated with the noble, upright, recording angels; and he who falters in it, and finds it difficult for him, will have two rewards.",
    reference: "Sahih Muslim 798a",
  },
  fasting: {
    quote:
      "Indeed, anyone who fasts for one day for Allah's Pleasure, Allah will keep his face away from the (Hell) fire for (a distance covered by a journey of) seventy years.",
    reference: "Sahih al-Bukhari 2840",
  },
  hajj: {
    quote:
      "Whoever performs Hajj for Allah's pleasure and does not have sexual relations with his wife, and does not do evil or sins then he will return (after Hajj free from all sins) as if he were born anew.",
    reference: "Sahih al-Bukhari 1521",
  },
};

export function prayerRewardKind(status: PrayerStatus): RewardKind {
  if (status === "jamaah") return "prayer_jamaah";
  if (status === "qada") return "prayer_qada";
  if (status === "missed") return "prayer_missed";
  return "prayer_ontime";
}

export function buildReward(kind: RewardKind, rawName: string, extra: RewardExtra = {}): Reward {
  const name = rawName.trim() || "friend";
  const item = extra.item?.trim();
  const prayer = extra.prayerName?.trim() || "this prayer";
  const lesson = extra.lessonName?.trim() || "this lesson";
  let proof = PROOFS.dhikr;
  let title = `MashaAllah, ${name}!`;
  let message = "Keep going. Every small step of worship counts.";

  switch (kind) {
    case "dhikr":
      proof = PROOFS.dhikr;
      title = `MashaAllah, ${name}!`;
      message = `You reached your dhikr target${item ? ` for ${item}` : ""}. The words you said are beloved to Allah and heavy on the scale. Keep your daily adhkar close.`;
      break;
    case "prayer_ontime":
      proof = PROOFS.prayerTime;
      title = `MashaAllah, ${name}!`;
      message = `You prayed ${prayer} on time. Prayer at its proper time is a deed dearest to Allah. May Allah accept it from you.`;
      break;
    case "prayer_jamaah":
      proof = PROOFS.prayerJamaah;
      title = `MashaAllah, ${name}!`;
      message = `You prayed ${prayer} in congregation. That prayer carries a reward twenty-five times greater. May Allah accept it from you.`;
      break;
    case "prayer_qada":
      proof = PROOFS.prayerQada;
      title = `Alhamdulillah, ${name}.`;
      message = `You marked ${prayer} as made up. Returning to prayer is a mercy. Keep going and do not carry guilt.`;
      break;
    case "prayer_missed":
      proof = PROOFS.prayerTime;
      title = `${name}, every prayer matters.`;
      message = `You marked ${prayer} as missed. Do not lose hope. Make it up soon and return to the next prayer with a fresh start.`;
      break;
    case "quran":
      proof = PROOFS.quranIntercessor;
      title = `MashaAllah, ${name}!`;
      message = "You marked a new ayah as read. The Quran will come as an intercessor for those who recite it. Keep reading a little every day.";
      break;
    case "quran_goal":
      proof = PROOFS.quranIntercessor;
      title = `Well done, ${name}!`;
      message = `You reached your Quran reading goal for today. That daily habit is what Allah loves most. Keep it steady.`;
      break;
    case "learn":
      proof = PROOFS.knowledge;
      title = `MashaAllah, ${name}!`;
      message = `You completed ${lesson}. Seeking knowledge is a path that leads to Paradise. Keep learning and sharing what you know.`;
      break;
    case "tajweed":
      proof = PROOFS.knowledge;
      title = `MashaAllah, ${name}!`;
      message = `You completed ${lesson}. Every rule you learn helps you recite the Quran with care. Keep practicing with a teacher.`;
      break;
    case "memorize_learn":
      proof = PROOFS.memorize;
      title = `MashaAllah, ${name}!`;
      message = "You marked an ayah as memorized. If you find it hard, you receive a double reward. Keep going at your own pace.";
      break;
    case "memorize_review":
      proof = PROOFS.memorize;
      title = `Well done, ${name}!`;
      message = "You remembered your review. Consistency is beloved to Allah, even when the amount is small. Keep it steady.";
      break;
    case "quiz":
      proof = PROOFS.knowledge;
      title = `MashaAllah, ${name}!`;
      message = `You finished a quiz${typeof extra.score === "number" && typeof extra.total === "number" ? ` with ${extra.score} of ${extra.total}` : ""}. Reviewing answers helps your knowledge grow. Keep going.`;
      break;
    case "fasting":
      proof = PROOFS.fasting;
      title = `MashaAllah, ${name}!`;
      message = "You recorded a voluntary fast. Fasting for Allah carries great reward and brings you closer to Him.";
      break;
    case "hajj":
      proof = PROOFS.hajj;
      title = `${name}, may Allah accept your preparation.`;
      message = "You marked a Hajj checklist item as done. Keep preparing with a sincere heart and ask Allah to accept your journey.";
      break;
  }

  return { kind, title, message, quote: proof.quote, reference: proof.reference, source: extra.source || undefined, id: Date.now() };
}

interface RewardContextValue {
  celebrate: (kind: RewardKind, extra?: RewardExtra) => void;
}

const RewardContext = createContext<RewardContextValue>({ celebrate: () => undefined });

export function useReward(): RewardContextValue {
  return useContext(RewardContext);
}

export function RewardProvider({ children }: { children: ReactNode }) {
  const profileName = useAppStore((state) => state.settings.name);
  const [reward, setReward] = useState<Reward | null>(null);
  const timerRef = useRef<number | null>(null);

  const close = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setReward(null);
  }, []);

  const celebrate = useCallback(
    (kind: RewardKind, extra?: RewardExtra) => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setReward(buildReward(kind, profileName || "friend", extra));
      timerRef.current = window.setTimeout(() => {
        setReward(null);
        timerRef.current = null;
      }, 14000);
    },
    [profileName],
  );

  useEffect(() => {
    if (!reward) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [reward, close]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const value = useMemo(() => ({ celebrate }), [celebrate]);

  const popup = reward ? (
    <div className="reward-popup" role="status" aria-live="polite" aria-atomic="true">
      <div className="reward-popup-head">
        <span className="reward-popup-icon"><Icon name="sparkle" size={18} /></span>
        <strong>{reward.title}</strong>
        <button type="button" onClick={close} aria-label="Close reward message"><Icon name="close" size={15} /></button>
      </div>
      <p className="reward-popup-message">{reward.message}</p>
      <blockquote className="reward-proof">
        <Ornament size={20} />
        <span>
          <span className="reward-quote">&ldquo;{reward.quote}&rdquo;</span>
          <span className="reward-reference">{reward.reference}</span>
          {reward.source ? <span className="reward-source">Dhikr source: {reward.source}</span> : null}
        </span>
      </blockquote>
    </div>
  ) : null;

  return (
    <RewardContext.Provider value={value}>
      {children}
      {typeof document !== "undefined" && popup ? createPortal(popup, document.body) : null}
    </RewardContext.Provider>
  );
}
