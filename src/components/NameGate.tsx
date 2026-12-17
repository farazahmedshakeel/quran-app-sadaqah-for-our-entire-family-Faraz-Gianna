"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { BrandLogo, Ornament } from "./Brand";
import { Button } from "./ui";
import { useAppStore, useHydrated } from "@/lib/store";

/** Asks for the user's name on first launch and keeps it only on this device. */
export function NameGate() {
  const hydrated = useHydrated();
  const pathname = usePathname() || "/";
  const name = useAppStore((state) => state.settings.name);
  const onboarded = useAppStore((state) => state.onboarded);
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
      setError("Please enter your name.");
      return;
    }
    updateSettings({ name: clean });
    setOnboarded(true);
    setError("");
  };

  return createPortal(
    <div className="modal-backdrop name-gate-backdrop">
      <div className="modal name-gate" role="dialog" aria-modal="true" aria-labelledby="name-gate-title">
        <div className="name-gate-mark"><BrandLogo size={58} /></div>
        <Ornament size={22} style={{ color: "var(--gold)", margin: "2px auto 6px", display: "block" }} />
        <h2 id="name-gate-title" style={{ textAlign: "center", fontSize: "1.65rem" }}>
          {onboarded ? "Welcome back" : "Assalamu alaikum"}
        </h2>
        <p className="small muted" style={{ textAlign: "center", marginTop: 8, marginBottom: 16 }}>
          {onboarded
            ? "Tell us what to call you so your reward messages feel personal."
            : "What should Deen call you? Your name is used in your reward messages and stays on this device."}
        </p>
        <form onSubmit={save} className="stack-sm">
          <label className="field">
            <span className="label">Your name</span>
            <input
              className="input"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError("");
              }}
              placeholder="For example: Ahmad"
              maxLength={40}
              autoComplete="given-name"
              autoFocus
            />
          </label>
          {error ? <div className="notice rose" role="alert"><span>{error}</span></div> : null}
          <Button type="submit" variant="primary" icon="check" className="btn-block" style={{ marginTop: 4 }}>
            {onboarded ? "Save my name" : "Continue"}
          </Button>
        </form>
        <p className="tiny muted" style={{ textAlign: "center", marginTop: 14 }}>Deen has no accounts. Your name never leaves this device.</p>
      </div>
    </div>,
    document.body,
  );
}
