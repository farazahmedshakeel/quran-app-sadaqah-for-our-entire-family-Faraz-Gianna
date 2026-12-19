import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/noto-sans-arabic";
import "@fontsource/noto-nastaliq-urdu/arabic-400.css";
import "@fontsource/noto-nastaliq-urdu/arabic-700.css";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/noto-sans-bengali";
import "@fontsource/scheherazade-new/arabic-400.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} | ${APP_TAGLINE}`, template: `%s | ${APP_NAME}` },
  description: "Deen is a calm daily worship app with the full Quran, English transliteration and translation, prayer times, qibla, adhkar with audio, hadith, learning and memorization tools.",
  applicationName: APP_NAME,
  authors: [{ name: "Faraz and Gianna" }],
  creator: "Faraz and Gianna",
  publisher: "Faraz and Gianna",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4efe4" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1613" },
  ],
};

const themeScript = `(function(){try{var raw=localStorage.getItem('deen-state-v1');var t='light';var l='en';if(raw){var s=JSON.parse(raw).state;if(s&&s.settings){t=s.settings.theme||'light';if(t==='system')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';l=s.settings.language||'en';}}var root=document.documentElement;root.dataset.theme=t;root.style.colorScheme=t;root.lang=l;root.dataset.lang=l;root.dir=(l==='ur'||l==='ar')?'rtl':'ltr';}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/UthmanicHafs1Ver18.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
