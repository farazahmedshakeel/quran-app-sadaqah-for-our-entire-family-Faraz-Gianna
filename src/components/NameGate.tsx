"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useAppStore, useHydrated } from "@/lib/store";

/** Asks for the user's name on first launch and keeps it on this device. */
export function NameGate() {
  const hydrated = useHydrated();
  const pathname = usePathname() || "/";
  const name = useAppStore((state) => state.settings.name);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setOnboarded = useAppStore((state) => state.setOnboarded);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const hiddenRoute = pathname.replace(/\/+$/, "") === "/admin" || pathname.startsWith("/auth");
  const open = hydrated && !hiddenRoute && !(name || "").trim();

  useEffect(() => {
    if (!open) {
      setError("");
      setValue("");
    }
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const save = (event: FormEvent) => {
    event.preventDefault();
    const clean = value.trim().replace(/\s+/g, " ").slice(0, 40);
    if (clean.length < 1) {
      setError("Enter your name.");
      return;
    }
    updateSettings({ name: clean });
    setOnboarded(true);
    setError("");
  };

  return createPortal(
    <div className="modal-backdrop name-gate-backdrop">
      <div className="modal name-gate" role="dialog" aria-modal="true" aria-labelledby="name-gate-title">
        <h2 id="name-gate-title" className="name-gate-title">What should Deen call you?</h2>
        <form onSubmit={save} className="stack-sm">
          <input
            className="input"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError("");
            }}
            placeholder="Your name"
            aria-label="Your name"
            maxLength={40}
            autoComplete="given-name"
            autoFocus
          />
          {error ? <div className="notice rose" role="alert"><span>{error}</span></div> : null}
          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 4 }}>
            Continue
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
