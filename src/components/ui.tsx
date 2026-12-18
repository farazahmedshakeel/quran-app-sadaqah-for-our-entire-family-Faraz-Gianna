"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAppStore, useHydrated } from "@/lib/store";
import type { SavedItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./Icon";
import { LoadingMark, Ornament } from "./Brand";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger";
export function Button({
  children,
  variant = "secondary",
  size,
  icon,
  iconRight,
  className,
  loading,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "icon" | "icon-sm";
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "secondary" && "btn-secondary",
        variant === "ghost" && "btn-ghost",
        variant === "gold" && "btn-gold",
        variant === "danger" && "btn-danger",
        size === "sm" && "btn-sm",
        size === "icon" && "btn-icon",
        size === "icon-sm" && "btn-icon btn-sm",
        className,
      )}
      {...rest}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} /> : null}
    </button>
  );
}

export function Tooltip({ label, children, side = "top", className }: { label: string; children: ReactNode; side?: "top" | "right"; className?: string }) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: "top" | "bottom" } | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
  };

  const show = () => {
    setOpen(true);
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      setOpen(false);
    }, 3000);
  };

  const hide = () => {
    clearHideTimer();
    setOpen(false);
  };

  const update = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const bubble = bubbleRef.current;
    const width = bubble?.offsetWidth || Math.min(220, Math.max(90, label.length * 7 + 18));
    const height = bubble?.offsetHeight || 30;
    const gap = 9;
    let placement: "top" | "bottom" = "top";
    let top = rect.top - height - gap;
    if (top < 8) {
      placement = "bottom";
      top = rect.bottom + gap;
    }
    if (top + height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - height - 8);
    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    setCoords({ top, left, placement });
  };

  useIsomorphicLayoutEffect(() => {
    if (open) update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, label]);

  useEffect(() => () => clearHideTimer(), []);

  useEffect(() => {
    if (!open) return;
    const onMove = () => update();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, label]);

  return (
    <span
      ref={triggerRef}
      className={cn("tip", side === "right" && "right", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={show}
    >
      {children}
      {open && typeof document !== "undefined"
        ? createPortal(
            <span
              ref={bubbleRef}
              role="tooltip"
              className={cn("tip-bubble", coords?.placement || "top")}
              style={coords ? { top: coords.top, left: coords.left } : { top: -9999, left: -9999 }}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}

export function Badge({ children, tone = "muted", icon, className }: { children: ReactNode; tone?: "green" | "gold" | "rose" | "blue" | "violet" | "muted"; icon?: IconName; className?: string }) {
  return (
    <span className={cn("pill", tone !== "muted" && `pill-${tone}`, className)}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions, icon }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode; icon?: IconName }) {
  useEffect(() => {
    document.title = `${title} | Deen`;
  }, [title]);
  return (
    <header className="page-head page-enter">
      <div className="lead">
        {eyebrow ? (
          <div className="eyebrow">
            {icon ? <Icon name={icon} size={13} /> : null}
            {eyebrow}
          </div>
        ) : null}
        <h1>{title}</h1>
        {description ? <p className="page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function SectionHead({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className, style, flat, id }: { children: ReactNode; className?: string; style?: CSSProperties; flat?: boolean; id?: string }) {
  return (
    <section id={id} className={cn("card", flat && "card-flat", className)} style={style}>
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label?: string }) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" role="tab" aria-selected={value === option.value} className={value === option.value ? "active" : ""} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon?: IconName; count?: number }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {options.map((option) => (
        <button key={option.value} type="button" role="tab" aria-selected={value === option.value} className={cn("tab", value === option.value && "active")} onClick={() => onChange(option.value)}>
          {option.icon ? <Icon name={option.icon} size={15} /> : null}
          {option.label}
          {typeof option.count === "number" ? <span className="pill">{option.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="toggle" aria-label={label}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="toggle-track" />
    </label>
  );
}

export function ProgressBar({ value, tone = "green", label }: { value: number; tone?: "green" | "gold"; label?: string }) {
  return (
    <div className={cn("progress", tone === "gold" && "gold")} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} aria-label={label}>
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn("skeleton", className)} style={style} aria-hidden="true" />;
}

export function SkeletonLines({ lines = 3, title = true }: { lines?: number; title?: boolean }) {
  return (
    <div aria-hidden="true">
      {title ? <Skeleton className="skeleton-title" /> : null}
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className="skeleton-text" style={{ width: `${index === lines - 1 ? 62 : 94 - index * 4}%` }} />
      ))}
    </div>
  );
}

export function LoadingBlock({ label = "Opening your page", mark = true }: { label?: string; mark?: boolean }) {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      {mark ? <LoadingMark /> : <span className="spinner" />}
      <span>{label}</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="empty" role="alert">
      <Icon name="alert" size={34} />
      <h3>This part could not load</h3>
      <p>{message}</p>
      {onRetry ? <Button size="sm" icon="refresh" onClick={onRetry}>Try again</Button> : null}
    </div>
  );
}

export function EmptyState({ icon = "info", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} size={34} />
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

export function OrnamentRule() {
  return (
    <div className="ornament-divider" aria-hidden="true">
      <Ornament size={24} />
    </div>
  );
}

export function ReviewBadge({ status }: { status: "pending" | "approved" }) {
  return status === "approved" ? (
    <Badge tone="green" icon="checkCircle">Reviewed</Badge>
  ) : (
    <Badge tone="gold" icon="info">Study note, pending review</Badge>
  );
}

export function Modal({ open, onClose, title, children, footer, size }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: "lg" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  const content = (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={cn("modal", size === "lg" && "modal-lg")} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2 style={{ fontSize: "1.45rem" }}>{title}</h2>
          <Tooltip label="Close">
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close dialog">
              <Icon name="close" size={17} />
            </Button>
          </Tooltip>
        </div>
        {children}
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
  // Render in a portal so a transformed page wrapper cannot move the dialog off screen.
  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}

export function SaveButton({ item, compact = true, label }: { item: Omit<SavedItem, "addedAt">; compact?: boolean; label?: string }) {
  const hydrated = useHydrated();
  const saved = useAppStore((state) => state.library.saved.some((entry) => entry.id === item.id));
  const toggleSaved = useAppStore((state) => state.toggleSaved);
  const text = saved ? "Saved" : "Save";
  if (compact) {
    return (
      <Tooltip label={saved ? "Remove from library" : "Save to library"}>
        <Button variant="ghost" size="icon-sm" aria-label={text} aria-pressed={hydrated && saved} onClick={() => toggleSaved(item)}>
          <Icon name="bookmark" size={16} style={saved ? { fill: "currentColor", color: "var(--gold-strong)" } : undefined} />
        </Button>
      </Tooltip>
    );
  }
  return (
    <Button variant="secondary" size="sm" icon="bookmark" onClick={() => toggleSaved(item)} aria-pressed={hydrated && saved}>
      {label || text}
    </Button>
  );
}

export function BtnTooltip({ label, children }: { label: string; children: ReactNode }) {
  return <Tooltip label={label}>{children}</Tooltip>;
}

export function useToast(): { message: string | null; show: (message: string) => void } {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);
  return { message, show: setMessage };
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 92, transform: "translateX(-50%)", zIndex: 95, background: "var(--ink)", color: "var(--bg)", padding: "10px 16px", borderRadius: 13, fontSize: "0.83rem", fontWeight: 600, boxShadow: "var(--shadow)", maxWidth: "calc(100vw - 32px)", textAlign: "center" }}>
      {message}
    </div>
  );
}
