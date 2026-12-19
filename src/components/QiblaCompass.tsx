"use client";

import { useId } from "react";

/** Original qibla dial. The gold needle points to the Kaaba. When a live heading is given, the dial and needle turn with the phone. */
export function QiblaCompass({ angle, heading = null, size = 190, ariaLabel }: { angle: number; heading?: number | null; size?: number; ariaLabel?: string }) {
  const uid = useId().replace(/:/g, "");
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const needle = heading == null ? ((angle % 360) + 360) % 360 : (((angle - heading) % 360) + 360) % 360;
  const dial = heading == null ? 0 : -heading;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="qibla-svg" role="img" aria-label={ariaLabel || `Qibla direction ${Math.round(((angle % 360) + 360) % 360)} degrees from north${heading == null ? "" : `, phone facing ${Math.round(heading)} degrees`}`}>
      <defs>
        <radialGradient id={`dial-${uid}`} cx="50%" cy="42%" r="65%">
          <stop offset="0" stopColor="var(--surface)" />
          <stop offset="1" stopColor="var(--surface-2)" />
        </radialGradient>
        <linearGradient id={`gold-${uid}`} x1="100" y1="38" x2="100" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f3d79c" />
          <stop offset="1" stopColor="#b98531" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="94" fill={`url(#dial-${uid})`} stroke="var(--gold)" strokeOpacity=".55" strokeWidth="1.6" />
      <circle cx="100" cy="100" r="86" fill="none" stroke="var(--line)" strokeWidth="1" />
      <circle cx="100" cy="100" r="60" fill="none" stroke="var(--gold)" strokeOpacity=".22" strokeWidth="1" />
      <g transform={`rotate(${dial} 100 100)`}>
        {ticks.map((deg) => {
          const major = deg % 45 === 0;
          const mid = deg % 15 === 0;
          const rad = ((deg - 90) * Math.PI) / 180;
          const r1 = major ? 78 : mid ? 81 : 84;
          const r2 = 87;
          return (
            <line
              key={deg}
              x1={100 + r1 * Math.cos(rad)}
              y1={100 + r1 * Math.sin(rad)}
              x2={100 + r2 * Math.cos(rad)}
              y2={100 + r2 * Math.sin(rad)}
              stroke={major ? "var(--brand-2)" : "var(--muted)"}
              strokeOpacity={major ? 0.75 : 0.4}
              strokeWidth={major ? 1.6 : 0.9}
              strokeLinecap="round"
            />
          );
        })}
        {(["N", "E", "S", "W"] as const).map((letter, index) => {
          const deg = index * 90;
          const rad = ((deg - 90) * Math.PI) / 180;
          return (
            <text key={letter} x={100 + 66 * Math.cos(rad)} y={100 + 66 * Math.sin(rad)} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill={letter === "N" ? "var(--gold-strong)" : "var(--muted)"}>
              {letter}
            </text>
          );
        })}
        {[45, 135, 225, 315].map((deg) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const cx = 100 + 67 * Math.cos(rad);
          const cy = 100 + 67 * Math.sin(rad);
          return (
            <g key={deg} transform={`translate(${cx} ${cy}) rotate(${deg + 45})`} opacity=".4">
              <path d="M0-5 5 0 0 5-5 0Z" fill="none" stroke="var(--muted)" strokeWidth="1" />
            </g>
          );
        })}
      </g>
      <g transform={`rotate(${needle} 100 100)`}>
        <path d="M100 30 109 95 100 104 91 95Z" fill={`url(#gold-${uid})`} stroke="#8f6525" strokeWidth=".6" />
        <path d="M100 30 100 104 91 95Z" fill="#7d5a22" fillOpacity=".35" />
        <path d="M100 170 108 105 100 96 92 105Z" fill="var(--line-strong)" opacity=".55" />
        <line x1="100" y1="30" x2="100" y2="170" stroke="var(--surface)" strokeWidth="1" strokeOpacity=".35" />
        <g transform="translate(100 18)">
          <rect x="-13" y="-10" width="26" height="20" rx="6" fill="var(--brand-2)" />
          <path d="M0-6 5.2 0 0 6-5.2 0Z" fill="var(--gold)" />
        </g>
      </g>
      <circle cx="100" cy="100" r="5.6" fill="var(--surface)" stroke="var(--gold-strong)" strokeWidth="2" />
      <circle cx="100" cy="100" r="1.8" fill="var(--gold-strong)" />
    </svg>
  );
}
