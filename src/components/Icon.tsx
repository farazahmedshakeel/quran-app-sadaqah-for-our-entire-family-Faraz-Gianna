import type { CSSProperties, ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  home: <><path d="M3.5 11.2 12 4l8.5 7.2V20a1 1 0 0 1-1 1h-4.6v-6.2H9.1V21H4.5a1 1 0 0 1-1-1z" /></>,
  book: <><path d="M12 6.6C9.8 4.9 6.6 4.6 3.5 5.2v12.3c3.1-.6 6.3-.3 8.5 1.4 2.2-1.7 5.4-2 8.5-1.4V5.2c-3.1-.6-6.3-.3-8.5 1.4z" /><path d="M12 6.6v12.3" /></>,
  prayer: <><path d="M4.5 21V10.5a7.5 7.5 0 0 1 15 0V21" /><path d="M8.8 21v-9.4a3.2 3.2 0 0 1 6.4 0V21" /><path d="M3 21h18" /></>,
  beads: <><circle cx="12" cy="4" r="1.6" /><circle cx="17.5" cy="6.5" r="1.6" /><circle cx="19.5" cy="12" r="1.6" /><circle cx="17.5" cy="17.5" r="1.6" /><circle cx="12" cy="19.5" r="1.6" /><circle cx="6.5" cy="17.5" r="1.6" /><circle cx="4.5" cy="12" r="1.6" /><circle cx="6.5" cy="6.5" r="1.6" /><path d="M13.4 21v2.2" /></>,
  scroll: <><path d="M7 4h11a2 2 0 0 1 2 2v1H7z" /><path d="M6 7v11.5A2.5 2.5 0 0 0 8.5 21h9a2.5 2.5 0 0 0 2.5-2.5V9" /><path d="M9 11.5h7M9 15h5" /></>,
  lamp: <><path d="M9 3h6M10 3v3.2L7.4 9.4A4 4 0 0 0 6.6 12v5.2a2.8 2.8 0 0 0 2.8 2.8h5.2a2.8 2.8 0 0 0 2.8-2.8V12a4 4 0 0 0-.8-2.6L14 6.2V3" /><path d="M12 10.2c1.5 1.2 2 2 2 3a2 2 0 1 1-4 0c0-1 .5-1.8 2-3z" /><path d="M10 21v1.5h4V21" /></>,
  wave: <><path d="M4 10v4M8 6v12M12 3.5v17M16 7v10M20 10v4" /></>,
  memorize: <><path d="M12 20.5S4.5 16 4.5 10.9A4.1 4.1 0 0 1 12 8.3a4.1 4.1 0 0 1 7.5 2.6c0 5.1-7.5 9.6-7.5 9.6z" /><path d="M12 8.3V4.5l2.2 1.4L12 7.4" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h2M14 14h2M8 17.2h2" /></>,
  kaaba: <><path d="M12 3 4.5 6.3v11.4L12 21l7.5-3.3V6.3z" /><path d="M4.5 6.3 12 9.4l7.5-3.1M12 9.4V21" /><path d="M4.8 10.3 12 13l7.2-2.7" /></>,
  bookmark: <><path d="M6.5 4.5h11a1 1 0 0 1 1 1V21L12 16.8 5.5 21V5.5a1 1 0 0 1 1-1z" /></>,
  quiz: <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><path d="M9.4 9.2a2.7 2.7 0 1 1 4 2.4c-.9.5-1.4 1.1-1.4 2.1" /><circle cx="12" cy="17" r=".7" fill="currentColor" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.7 4.7" /></>,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  download: <><path d="M12 3.5v11.5M7.5 11l4.5 4.5 4.5-4.5" /><path d="M4.5 19.5h15" /></>,
  shield: <><path d="M12 3 5 5.7v5.6c0 4.4 2.8 7.8 7 9.7 4.2-1.9 7-5.3 7-9.7V5.7z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></>,
  user: <><circle cx="12" cy="8" r="3.7" /><path d="M4.8 20.2c.9-3.7 3.6-5.6 7.2-5.6s6.3 1.9 7.2 5.6" /></>,
  logout: <><path d="M9.5 4.5h-4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4" /><path d="M15 8l4 4-4 4M19 12H9.5" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h10" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  chevronRight: <><path d="m9 5 7 7-7 7" /></>,
  chevronLeft: <><path d="m15 5-7 7 7 7" /></>,
  chevronDown: <><path d="m5 9 7 7 7-7" /></>,
  chevronUp: <><path d="m5 15 7-7 7 7" /></>,
  arrowRight: <><path d="M4.5 12h15M14 6.5l5.5 5.5-5.5 5.5" /></>,
  arrowLeft: <><path d="M19.5 12h-15M10 6.5 4.5 12l5.5 5.5" /></>,
  check: <><path d="m4.5 12.5 5 5 10-11" /></>,
  checkCircle: <><circle cx="12" cy="12" r="8.5" /><path d="m8.2 12.3 2.6 2.6 5-5.4" /></>,
  play: <path d="M7.5 4.8v14.4L20 12z" fill="currentColor" stroke="none" />,
  pause: <><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" /><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2.2" fill="currentColor" stroke="none" />,
  volume: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.5a7.6 7.6 0 0 1 0 11" /></>,
  share: <><circle cx="6" cy="12" r="2.3" /><circle cx="17.5" cy="5.5" r="2.3" /><circle cx="17.5" cy="18.5" r="2.3" /><path d="m8 10.8 7.4-4.1M8 13.2l7.4 4.1" /></>,
  copy: <><rect x="8" y="8" width="11.5" height="11.5" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  minus: <><path d="M5 12h14" /></>,
  trash: <><path d="M4.5 7h15M9 7V4.8h6V7M7 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7M10 11v5.5M14 11v5.5" /></>,
  edit: <><path d="M4.5 19.5 5.2 15 15.8 4.4a1.8 1.8 0 0 1 2.6 0l1.2 1.2a1.8 1.8 0 0 1 0 2.6L9 18.8z" /><path d="m14.2 6 3.8 3.8" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.2V12l3.3 2" /></>,
  pin: <><path d="M12 21s6.5-5.5 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.5 6.5 11 6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  sun: <><circle cx="12" cy="12" r="3.8" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" /></>,
  moon: <><path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a.5.5 0 0 0-.7-.6 8.6 8.6 0 1 0 11.4 11.4.5.5 0 0 0-.6-.7z" /></>,
  star: <><path d="m12 3.5 2.5 5.4 5.8.7-4.3 4 1.2 5.8L12 16.6l-5.2 2.8 1.2-5.8-4.3-4 5.8-.7z" /></>,
  sparkle: <><path d="M12 3c.5 4.7 2.3 6.5 7 7-4.7.5-6.5 2.3-7 7-.5-4.7-2.3-6.5-7-7 4.7-.5 6.5-2.3 7-7z" /><path d="M19 16.5c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5z" /></>,
  external: <><path d="M13.5 5H19v5.5M19 5l-8.5 8.5" /><path d="M10 7.5H6.5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V14" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.2" /><circle cx="12" cy="7.8" r=".8" fill="currentColor" /></>,
  alert: <><path d="M12 4 3.5 19h17z" /><path d="M12 9.5v4.3" /><circle cx="12" cy="16.5" r=".7" fill="currentColor" /></>,
  wifiOff: <><path d="M3.5 9.2A14 14 0 0 1 8 6.5M12 5.5c3 0 5.8 1.2 8 3.2M6.5 12.5a8.5 8.5 0 0 1 4-2.2M14.5 10.6a8 8 0 0 1 3 1.9M9.4 15.6a4 4 0 0 1 5.2 0" /><circle cx="12" cy="19" r=".8" fill="currentColor" /><path d="m4 4 16 16" /></>,
  refresh: <><path d="M19.5 8.5V4l-2.2 2.2A8 8 0 1 0 20 12" /><path d="M19.5 4h-4.2" /></>,
  eye: <><path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeOff: <><path d="M4 4l16 16M9.8 6.2c.7-.2 1.4-.4 2.2-.4 5.8 0 9.2 6.2 9.2 6.2a15 15 0 0 1-2.5 3.3M6.5 7.7A15 15 0 0 0 2.8 12S6.2 18.2 12 18.2c1.3 0 2.5-.3 3.6-.8" /><path d="M10 10a2.8 2.8 0 0 0 4 4" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15.5" r="1" fill="currentColor" /></>,
  mail: <><rect x="3.2" y="5.2" width="17.6" height="13.6" rx="3" /><path d="m4.5 7.5 7.5 5.3 7.5-5.3" /></>,
  folder: <><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></>,
  bell: <><path d="M6.2 10a5.8 5.8 0 0 1 11.6 0c0 4.4 1.8 5.6 1.8 5.6H4.4s1.8-1.2 1.8-5.6z" /><path d="M9.8 18.5a2.3 2.3 0 0 0 4.4 0" /></>,
  note: <><rect x="4.5" y="3.5" width="15" height="17" rx="3" /><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" /></>,
  flame: <><path d="M12 21c3.5 0 6-2.4 6-5.8 0-2.7-1.6-4.5-3-6-.4 1.2-1 1.9-2 2.4.2-2.9-1.2-5.4-3.6-7.1.2 2.3-.9 3.8-2.4 5.4A6.5 6.5 0 0 0 6 15.2C6 18.6 8.5 21 12 21z" /><path d="M12 21c1.6 0 2.8-1.1 2.8-2.7 0-1.4-1-2.2-1.8-3.2-.3.6-.7 1-1.2 1.3 0-1.3-.6-2.3-1.5-3-.2 2-1.1 2.7-1.1 4.8 0 1.7 1.2 2.8 2.8 2.8z" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5S14.4 18.2 12 20.5C9.6 18.2 8.4 15.3 8.4 12S9.6 5.8 12 3.5z" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></>,
  filter: <><path d="M4 5.5h16l-6.2 7.4v5.3l-3.6 1.8v-7.1z" /></>,
  list: <><path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11" /><circle cx="4.6" cy="6.5" r=".9" fill="currentColor" /><circle cx="4.6" cy="12" r=".9" fill="currentColor" /><circle cx="4.6" cy="17.5" r=".9" fill="currentColor" /></>,
  send: <><path d="M20.5 3.5 3.6 10.3l6 2.4 2.3 6z" /><path d="m9.6 12.7 5.2-4.8" /></>,
  monitor: <><rect x="3" y="4.5" width="18" height="12.5" rx="2.5" /><path d="M8.5 21h7M12 17v4" /></>,
  smartphone: <><rect x="6.5" y="2.8" width="11" height="18.4" rx="3" /><path d="M10.5 18.3h3" /></>,
  cloud: <><path d="M7.2 18.5a4.4 4.4 0 0 1-.7-8.7 6 6 0 0 1 11.4 1.2 3.8 3.8 0 0 1-.6 7.5z" /></>,
  upload: <><path d="M12 16V4.5M7.5 8.5 12 4l4.5 4.5" /><path d="M4.5 19.5h15" /></>,
  key: <><circle cx="8" cy="15.5" r="3.8" /><path d="m10.8 12.7 8.4-8.4M16 7.5l2.2 2.2M13.5 10l2.1 2.1" /></>,
  layers: <><path d="m12 3.5 8.5 4.6L12 12.7 3.5 8.1z" /><path d="m4 12.2 8 4.3 8-4.3M4 16l8 4.3 8-4.3" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="9.5" r="1.6" /><path d="m4.5 17 4.8-4.4 3.3 3 2.3-2 4.6 4.2" /></>,
  type: <><path d="M5 6.5V4.5h14v2M12 4.5v15M9 19.5h6" /></>,
  save: <><path d="M5 4.5h11l3.5 3.5v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z" /><path d="M8 4.5V9h7V4.5M8 20v-6h8v6" /></>,
  rocket: <><path d="M12 3c3.7 1.8 5.8 5.2 5.8 9.6L15.4 15h-6.8l-2.4-2.4C6.2 8.2 8.3 4.8 12 3z" /><circle cx="12" cy="9.5" r="1.8" /><path d="M8.5 15 6 17.5M5 14l-1.5 4.5L8 17M15.5 15l2.5 2.5M19 14l1.5 4.5L16 17M12 15v5.5" /></>,
  quote: <><path d="M10 7.5H5.5v4.8H8c0 2.3-1.1 3.6-3 4.3M19 7.5h-4.5v4.8H17c0 2.3-1.1 3.6-3 4.3" /></>,
  link: <><path d="M10.2 13.8a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.2 1.2" /><path d="M13.8 10.2a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.2-1.2" /></>,
  heart: <><path d="M12 20.2S4.8 16 4.8 10.8A4.1 4.1 0 0 1 12 8.4a4.1 4.1 0 0 1 7.2 2.4c0 5.2-7.2 9.4-7.2 9.4z" /></>,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18, strokeWidth = 1.8, className, style }: { name: IconName; size?: number; strokeWidth?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  );
}
