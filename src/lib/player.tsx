"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Button, Tooltip } from "@/components/ui";
import { useAppStore } from "./store";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

export interface PlayerTrack {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  kind: "quran" | "adhkar" | "tajweed";
  meta?: {
    markReadGlobal?: number;
    surahId?: number;
    ayahNo?: number;
  };
}

interface PlayerContextValue {
  track: PlayerTrack | null;
  status: PlayerStatus;
  queue: PlayerTrack[];
  index: number;
  continuous: boolean;
  hidden: boolean;
  playQueue: (tracks: PlayerTrack[], startIndex?: number, options?: { continuous?: boolean }) => void;
  togglePlay: () => void;
  pause: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  toggleContinuous: () => void;
  hideBar: () => void;
  showBar: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("usePlayer must be used inside PlayerProvider");
  return value;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [track, setTrack] = useState<PlayerTrack | null>(null);
  const [status, setStatusState] = useState<PlayerStatus>("idle");
  const [queue, setQueueState] = useState<PlayerTrack[]>([]);
  const [index, setIndexState] = useState(0);
  const [continuous, setContinuousState] = useState(true);
  const [hidden, setHidden] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const statusRef = useRef<PlayerStatus>("idle");
  const trackRef = useRef<PlayerTrack | null>(null);
  const queueRef = useRef<PlayerTrack[]>([]);
  const indexRef = useRef(0);
  const continuousRef = useRef(true);
  const tokenRef = useRef(0);

  const setStatus = useCallback((next: PlayerStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  const stopInternal = useCallback(() => {
    tokenRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      try {
        audio.load();
      } catch {
        /* the element may already be reset */
      }
    }
    trackRef.current = null;
    queueRef.current = [];
    indexRef.current = 0;
    setTrack(null);
    setQueueState([]);
    setIndexState(0);
    setHidden(false);
    setStatus("idle");
  }, [setStatus]);

  const startAt = useCallback(
    (tracks: PlayerTrack[], nextIndex: number, keepHidden: boolean, nextContinuous?: boolean) => {
      const audio = audioRef.current;
      const item = tracks[nextIndex];
      if (!audio || !item) return;
      const token = ++tokenRef.current;
      queueRef.current = tracks;
      indexRef.current = nextIndex;
      trackRef.current = item;
      if (typeof nextContinuous === "boolean") {
        continuousRef.current = nextContinuous;
        setContinuousState(nextContinuous);
      }
      setQueueState(tracks);
      setIndexState(nextIndex);
      setTrack(item);
      if (!keepHidden) setHidden(false);
      setStatus("loading");
      audio.pause();
      audio.src = item.url;
      try {
        audio.load();
      } catch {
        /* loading starts when play is called */
      }
      void audio
        .play()
        .then(() => {
          if (token !== tokenRef.current) return;
          setStatus("playing");
        })
        .catch((error: unknown) => {
          if (token !== tokenRef.current) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          if (statusRef.current === "paused" || statusRef.current === "idle") return;
          setStatus("error");
        });
    },
    [setStatus],
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;

    const onEnded = () => {
      const current = trackRef.current;
      if (current?.kind === "quran" && typeof current.meta?.markReadGlobal === "number") {
        useAppStore.getState().markAyahRead(current.meta.markReadGlobal);
      }
      if (continuousRef.current && indexRef.current + 1 < queueRef.current.length) {
        startAt(queueRef.current, indexRef.current + 1, true);
      } else {
        stopInternal();
      }
    };
    const onError = () => {
      if (!audio.getAttribute("src")) return;
      if (audio.error && audio.error.code === 1) return;
      if (statusRef.current === "loading" || statusRef.current === "playing") setStatus("error");
    };

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      tokenRef.current += 1;
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.removeAttribute("src");
      audioRef.current = null;
    };
  }, [setStatus, startAt, stopInternal]);

  const playQueue = useCallback(
    (tracks: PlayerTrack[], startIndex = 0, options?: { continuous?: boolean }) => {
      if (!tracks.length) {
        stopInternal();
        return;
      }
      const safeIndex = Math.min(Math.max(0, startIndex), tracks.length - 1);
      startAt(tracks, safeIndex, false, options?.continuous ?? true);
    },
    [startAt, stopInternal],
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !trackRef.current) return;
    audio.pause();
    if (statusRef.current === "playing" || statusRef.current === "loading") setStatus("paused");
  }, [setStatus]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !trackRef.current) return;
    if (statusRef.current === "playing" || statusRef.current === "loading") {
      pause();
      return;
    }
    if (statusRef.current === "paused") {
      const token = ++tokenRef.current;
      setStatus("loading");
      void audio
        .play()
        .then(() => {
          if (token === tokenRef.current) setStatus("playing");
        })
        .catch(() => {
          if (token === tokenRef.current) setStatus("error");
        });
      return;
    }
    if (statusRef.current === "error") {
      startAt(queueRef.current, indexRef.current, false);
    }
  }, [pause, setStatus, startAt]);

  const next = useCallback(() => {
    if (indexRef.current + 1 < queueRef.current.length) {
      startAt(queueRef.current, indexRef.current + 1, false);
    }
  }, [startAt]);

  const prev = useCallback(() => {
    if (indexRef.current > 0) {
      startAt(queueRef.current, indexRef.current - 1, false);
    }
  }, [startAt]);

  const toggleContinuous = useCallback(() => {
    const value = !continuousRef.current;
    continuousRef.current = value;
    setContinuousState(value);
  }, []);

  const hideBar = useCallback(() => setHidden(true), []);
  const showBar = useCallback(() => setHidden(false), []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      track,
      status,
      queue,
      index,
      continuous,
      hidden,
      playQueue,
      togglePlay,
      pause,
      stop: stopInternal,
      next,
      prev,
      toggleContinuous,
      hideBar,
      showBar,
    }),
    [track, status, queue, index, continuous, hidden, playQueue, togglePlay, pause, stopInternal, next, prev, toggleContinuous, hideBar, showBar],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function MiniPlayer() {
  const { track, status, queue, index, continuous, hidden, togglePlay, stop, next, prev, toggleContinuous, hideBar, showBar } = usePlayer();
  const visible = Boolean(track);

  useEffect(() => {
    document.body.classList.toggle("has-player", visible && !hidden);
    return () => document.body.classList.remove("has-player");
  }, [visible, hidden]);

  if (!track) return null;

  if (hidden) {
    return (
      <Tooltip label="Show player" className="mini-restore-tip">
        <button type="button" className="mini-player-restore" onClick={showBar} aria-label="Show audio player">
          <Icon name={status === "playing" ? "volume" : "play"} size={18} />
          {status === "playing" ? <span className="playing-dot" aria-hidden="true" /> : null}
        </button>
      </Tooltip>
    );
  }

  const playing = status === "playing";
  const loading = status === "loading";
  const statusText =
    status === "error"
      ? "Recitation did not load. Tap play to retry."
      : status === "loading"
        ? "Loading recitation"
        : status === "paused"
          ? "Paused"
          : track.subtitle || "Playing";

  return (
    <div className="mini-player-wrap" role="region" aria-label="Audio player">
      <div className="mini-player">
        <Button
          variant="primary"
          size="icon"
          className="btn-circle mini-player-main"
          aria-label={playing || loading ? "Pause" : status === "paused" ? "Resume" : "Play"}
          loading={loading}
          onClick={togglePlay}
        >
          <Icon name={playing || loading ? "pause" : "play"} size={16} />
        </Button>
        <div className="now">
          <strong>{track.title}</strong>
          <small>{statusText}</small>
        </div>
        <div className="mini-player-actions">
          {queue.length > 1 ? (
            <>
              <Tooltip label="Previous">
                <Button variant="ghost" size="icon-sm" aria-label="Previous" disabled={index <= 0} onClick={prev}>
                  <Icon name="chevronLeft" size={16} />
                </Button>
              </Tooltip>
              <Tooltip label="Next">
                <Button variant="ghost" size="icon-sm" aria-label="Next" disabled={index >= queue.length - 1} onClick={next}>
                  <Icon name="chevronRight" size={16} />
                </Button>
              </Tooltip>
            </>
          ) : null}
          {track.kind === "quran" && queue.length > 1 ? (
            <Tooltip label={continuous ? "Continuous play is on" : "Continuous play is off"}>
              <Button
                variant={continuous ? "secondary" : "ghost"}
                size="icon-sm"
                aria-label="Toggle continuous play"
                onClick={toggleContinuous}
              >
                <Icon name="refresh" size={15} />
              </Button>
            </Tooltip>
          ) : null}
          <Tooltip label="Hide player bar">
            <Button variant="ghost" size="icon-sm" aria-label="Hide player bar" onClick={hideBar}>
              <Icon name="chevronDown" size={17} />
            </Button>
          </Tooltip>
          <Tooltip label={status === "paused" ? "Stop and close player" : "Stop audio"}>
            <Button variant="ghost" size="icon-sm" aria-label="Stop audio" onClick={stop}>
              <Icon name="stop" size={15} />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
