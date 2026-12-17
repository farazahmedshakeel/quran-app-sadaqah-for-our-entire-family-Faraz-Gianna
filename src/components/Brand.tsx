"use client";

import { useId, type CSSProperties } from "react";
import { useAppConfig } from "@/lib/config";
import { normalizeLogo } from "@/lib/design";
import { cn } from "@/lib/utils";

/** Original Deen mark: an eight point star, a mihrab arch and an open book. */
export function BrandMark({ size = 44, className, tone = "dark" }: { size?: number; className?: string; tone?: "dark" | "light" }) {
  const uid = useId().replace(/:/g, "");
  const gold = `gold-${uid}`;
  const bg = `bg-${uid}`;
  const plate = tone === "dark" ? "#0d3a30" : "#fbf5e8";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ width: size, height: size }} className={cn("brand-mark", className)} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gold} x1="12" y1="8" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f4ddaa" />
          <stop offset="1" stopColor="#c7984b" />
        </linearGradient>
        <radialGradient id={bg} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(18 12) rotate(48) scale(58)">
          <stop stopColor={tone === "dark" ? "#195445" : "#fffdf8"} />
          <stop offset="1" stopColor={plate} />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="19" fill={`url(#${bg})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="18.25" fill="none" stroke={`url(#${gold})`} strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M32 8.5 38.2 15 47 16.2 48.2 25 54.8 32 48.2 39 47 47.8 38.2 49 32 55.5 25.8 49 17 47.8 15.8 39 9.2 32 15.8 25 17 16.2 25.8 15Z" fill="none" stroke={`url(#${gold})`} strokeOpacity=".42" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M22.8 43.5V29.2c0-5.2 4-9.3 9.2-9.3s9.2 4.1 9.2 9.3v14.3" fill="none" stroke={`url(#${gold})`} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M17.8 43.2c4.9-1.9 9.8-1.5 14.2 1.1 4.4-2.6 9.3-3 14.2-1.1" fill="none" stroke={tone === "dark" ? "#fbf3e3" : "#104a3d"} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M32 44.3v6.9" stroke={tone === "dark" ? "#fbf3e3" : "#104a3d"} strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="32" cy="29.3" r="2.9" fill={`url(#${gold})`} />
      <path d="M28.6 34.8c1-1 2.2-1.5 3.4-1.5s2.4.5 3.4 1.5" fill="none" stroke={`url(#${gold})`} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Monogram D for launcher icons and avatars. */
export function DeenMonogram({ size = 512 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const gold = `mg-${uid}`;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gold} x1="96" y1="64" x2="420" y2="458" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fbf0d3" />
          <stop offset=".52" stopColor="#e6c27e" />
          <stop offset="1" stopColor="#b98633" />
        </linearGradient>
        <radialGradient id={`${gold}-bg`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(154 104) rotate(50) scale(520)">
          <stop stopColor="#1a5a49" />
          <stop offset=".55" stopColor="#0e3c32" />
          <stop offset="1" stopColor="#08231d" />
        </radialGradient>
      </defs>
      <rect width="512" height="512" rx="118" fill={`url(#${gold}-bg)`} />
      <path d="M256 52 312 98 384 108 394 180 440 236 394 292 384 364 312 374 256 420 200 374 128 364 118 292 72 236 118 180 128 108 200 98Z" fill="none" stroke={`url(#${gold})`} strokeOpacity=".22" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="256" cy="236" r="158" fill="none" stroke={`url(#${gold})`} strokeOpacity=".3" strokeWidth="3" />
      {/* The letter D is drawn as a custom path, with a mihrab curve inside. */}
      <path d="M182 126h48c86 0 148 46 148 128 0 76-58 132-144 132h-52V126zm52 48v164h6c52 0 86-30 86-86 0-52-34-78-86-78h-6z" fill={`url(#${gold})`} />
      <path d="M290 352c28-16 42-44 42-88 0-48-18-78-52-96" fill="none" stroke="#0b2d27" strokeOpacity=".55" strokeWidth="10" strokeLinecap="round" />
      <circle cx="196" cy="418" r="11" fill={`url(#${gold})`} />
      <path d="M148 418h-36M364 418h36" stroke={`url(#${gold})`} strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Small eight point star used beside references and in dividers. */
export function Ornament({ size = 26, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} style={{ width: size, height: size, ...style }} aria-hidden="true" focusable="false">
      <path d="M16 2.5 19.4 9.2 26.6 7.5 24.9 14.7 31.5 18.1 26.4 23 28 30 21 28.2 17.2 31.5 14.8 27.4 8.3 28.7 10.5 21.5 4.2 17.2 9.6 12.6 8.4 5.4 15.1 8.2Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" transform="translate(0.9 1.05) scale(0.96)" />
      <rect x="12.2" y="12.2" width="7.6" height="7.6" rx="1.4" transform="rotate(45 16 16)" fill="currentColor" opacity=".8" />
    </svg>
  );
}

export function DividerOrnament() {
  return (
    <div className="ornament-divider" aria-hidden="true">
      <Ornament size={26} />
    </div>
  );
}

/** Soft geometric hero background. Original drawing. */
export function HeroPattern({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg className={cn("hero-pattern", className)} viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`arches-${uid}`} width="110" height="110" patternUnits="userSpaceOnUse">
          <path d="M0 108V46a55 55 0 0 1 110 0v62" fill="none" stroke="#f0d49a" strokeOpacity=".16" strokeWidth="1.1" />
          <path d="M22 108V52a33 33 0 0 1 66 0v56" fill="none" stroke="#f0d49a" strokeOpacity=".11" strokeWidth="1" />
          <path d="M55 10 61 22 73 28 61 34 55 46 49 34 37 28 49 22Z" fill="#f0d49a" fillOpacity=".1" />
          <circle cx="0" cy="0" r="2.2" fill="#f0d49a" fillOpacity=".25" />
          <circle cx="110" cy="0" r="2.2" fill="#f0d49a" fillOpacity=".25" />
        </pattern>
        <radialGradient id={`glow-${uid}`} cx="0.82" cy="0.1" r="0.75">
          <stop stopColor="#e8bf76" stopOpacity=".35" />
          <stop offset=".55" stopColor="#e8bf76" stopOpacity=".06" />
          <stop offset="1" stopColor="#e8bf76" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="520" fill={`url(#arches-${uid})`} />
      <rect width="900" height="520" fill={`url(#glow-${uid})`} />
      <circle cx="790" cy="70" r="190" fill="none" stroke="#f0d49a" strokeOpacity=".13" strokeWidth="1" />
      <circle cx="790" cy="70" r="240" fill="none" stroke="#f0d49a" strokeOpacity=".08" strokeWidth="1" />
      <path d="M0 440c150-34 290-30 430 8s330 42 470 2v70H0z" fill="#08241e" fillOpacity=".38" />
    </svg>
  );
}

/** A reusable geometric band for section breaks. */
export function GeometricBand({ className, style }: { className?: string; style?: CSSProperties }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg className={cn("pattern-band", className)} style={style} viewBox="0 0 900 46" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`band-${uid}`} width="46" height="46" patternUnits="userSpaceOnUse">
          <path d="M23 3 43 23 23 43 3 23Z" fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1" />
          <path d="M23 13 33 23 23 33 13 23Z" fill="currentColor" fillOpacity=".35" />
        </pattern>
      </defs>
      <rect width="900" height="46" fill={`url(#band-${uid})`} />
    </svg>
  );
}

function PresetLogo({ preset, size, className, tone = "dark" }: { preset: string; size: number; className?: string; tone?: "dark" | "light" }) {
  const uid = useId().replace(/:/g, "");
  if (preset === "deen") return <BrandMark size={size} className={className} tone={tone} />;
  const gold = `pl-${uid}`;
  const plate = `pb-${uid}`;
  const plateColor = tone === "dark" ? "#0d3a30" : "#fbf5e8";
  const ink = tone === "dark" ? "#fbf3e3" : "#104a3d";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ width: size, height: size }} className={cn("brand-mark", className)} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gold} x1="12" y1="8" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f4ddaa" />
          <stop offset="1" stopColor="#c7984b" />
        </linearGradient>
        <radialGradient id={plate} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(18 12) rotate(48) scale(58)">
          <stop stopColor={tone === "dark" ? "#195445" : "#fffdf8"} />
          <stop offset="1" stopColor={plateColor} />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="19" fill={`url(#${plate})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="18.25" fill="none" stroke={`url(#${gold})`} strokeOpacity=".55" strokeWidth="1.5" />
      {preset === "crescent" ? (
        <>
          <path d="M38 13A19 19 0 1 0 38 51 15 15 0 0 1 38 13Z" fill="none" stroke={`url(#${gold})`} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M43 25.5 45.2 30.3 50.3 30.9 46.6 34.3 47.6 39.3 43 36.8 38.4 39.3 39.4 34.3 35.7 30.9 40.8 30.3Z" fill={`url(#${gold})`} />
          <circle cx="48" cy="41" r="1.7" fill={`url(#${gold})`} />
        </>
      ) : null}
      {preset === "arch" ? (
        <>
          <path d="M20 49V31a12 12 0 0 1 24 0v18" fill="none" stroke={`url(#${gold})`} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 49h34" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27 31a5 5 0 0 1 10 0" fill="none" stroke={`url(#${gold})`} strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="34" r="3" fill={`url(#${gold})`} />
          <path d="M32 40v6M24 44h16" stroke={`url(#${gold})`} strokeWidth="1.7" strokeLinecap="round" />
        </>
      ) : null}
      {preset === "book" ? (
        <>
          <path d="M13 43c6.5-3 12.5-2.4 19 1.2 6.5-3.6 12.5-4.2 19-1.2V20c-6.5-2.8-12.5-2.2-19 1.3C25.5 17.8 19.5 17.2 13 20Z" fill="none" stroke={`url(#${gold})`} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 21.3v22.9" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 27c3-.8 6-.7 9 .3M19 33c3-.8 6-.7 9 .3M36 27.3c3-1 6-1.1 9-.3M36 33.3c3-1 6-1.1 9-.3" fill="none" stroke={`url(#${gold})`} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M32 8.5 34 12.5 38.4 13.1 35.2 16.2 36 20.5 32 18.4 28 20.5 28.8 16.2 25.6 13.1 30 12.5Z" fill={`url(#${gold})`} />
        </>
      ) : null}
    </svg>
  );
}

/** Brand mark that follows the live Studio logo choice, including an uploaded image. */
export function BrandLogo({ size = 44, className, tone = "dark", logo: logoOverride }: { size?: number; className?: string; tone?: "dark" | "light"; logo?: string }) {
  const config = useAppConfig();
  const logo = normalizeLogo(logoOverride ?? config.design.logo);
  if (logo.startsWith("data:image/")) {
    return (
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        className={cn("brand-mark brand-logo-img", className)}
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    );
  }
  return <PresetLogo preset={logo} size={size} className={className} tone={tone} />;
}

/** Smooth loading mark: a crisp vector D monogram with a rotating gold ring. */
export function LoadingMark({ size = 54 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <div className="loading-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 512 512" width={size} height={size}>
        <defs>
          <linearGradient id={`load-${uid}`} x1="96" y1="64" x2="420" y2="458" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fbf0d3" />
            <stop offset=".52" stopColor="#e6c27e" />
            <stop offset="1" stopColor="#b98633" />
          </linearGradient>
        </defs>
        <circle cx="256" cy="256" r="224" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="14" />
        <g className="loading-ring">
          <circle cx="256" cy="256" r="224" fill="none" stroke={`url(#load-${uid})`} strokeWidth="16" strokeLinecap="round" strokeDasharray="430 978" />
        </g>
        <path d="M256 92 300 128 356 136 364 192 400 236 364 280 356 336 300 344 256 380 212 344 156 336 148 280 112 236 148 192 156 136 212 128Z" fill="none" stroke={`url(#load-${uid})`} strokeOpacity=".3" strokeWidth="7" strokeLinejoin="round" />
        <path d="M182 126h48c86 0 148 46 148 128 0 76-58 132-144 132h-52V126zm52 48v164h6c52 0 86-30 86-86 0-52-34-78-86-78h-6z" fill={`url(#load-${uid})`} />
        <path d="M290 352c28-16 42-44 42-88 0-48-18-78-52-96" fill="none" stroke="#0b2d27" strokeOpacity=".45" strokeWidth="12" strokeLinecap="round" />
      </svg>
    </div>
  );
}
