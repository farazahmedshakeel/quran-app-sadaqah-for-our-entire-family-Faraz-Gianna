"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./Brand";
import { Button } from "./ui";
import { useAppStore, useHydrated } from "@/lib/store";
import { useI18n } from "@/lib/i18n";

/** Asks for the user's name on first launch and keeps it on this device. */
export function NameGate() {
  const hydrated = useHydrated();
  const { t } = useI18n();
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
      setError(t("name.error"));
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
        <h2 id="name-gate-title" className="name-gate-title">{t("name.title")}</h2>
        <p className="name-gate-prompt">{t("name.prompt")}</p>
        <form onSubmit={save} className="stack-sm">
          <label className="field">
            <span className="label">{t("name.label")}</span>
            <input
              className="input"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError("");
              }}
              placeholder={t("name.placeholder")}
              maxLength={40}
              autoComplete="given-name"
              autoFocus
            />
          </label>
          {error ? <div className="notice rose" role="alert"><span>{error}</span></div> : null}
          <Button type="submit" variant="primary" icon="check" className="btn-block" style={{ marginTop: 4 }}>
            {t("name.submit")}
          </Button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
