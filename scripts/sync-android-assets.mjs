// Copies the original Deen artwork into the Capacitor Android project.
// Run after `npx cap add android`: node scripts/sync-android-assets.mjs
import sharp from "sharp";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const res = path.join(root, "android", "app", "src", "main", "res");
const icons = path.join(root, "public", "icons");

const iconFull = path.join(icons, "icon-1024.png");
const iconMaskable = path.join(icons, "icon-maskable-512.png");
const iconForeground = path.join(icons, "icon-foreground-512.png");

const legacy = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const adaptive = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

for (const [density, size] of Object.entries(legacy)) {
  const dir = path.join(res, `mipmap-${density}`);
  await mkdir(dir, { recursive: true });
  await sharp(iconFull).resize(size, size).png().toFile(path.join(dir, "ic_launcher.png"));
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  await sharp(iconMaskable)
    .resize(size, size)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toFile(path.join(dir, "ic_launcher_round.png"));
}

for (const [density, size] of Object.entries(adaptive)) {
  const dir = path.join(res, `mipmap-${density}`);
  await mkdir(dir, { recursive: true });
  await sharp(iconForeground)
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(dir, "ic_launcher_foreground.png"));
}

const splashTargets = [
  ["drawable/splash.png", 480, 320],
  ["drawable-port-mdpi/splash.png", 320, 480],
  ["drawable-port-hdpi/splash.png", 480, 800],
  ["drawable-port-xhdpi/splash.png", 720, 1280],
  ["drawable-port-xxhdpi/splash.png", 960, 1600],
  ["drawable-port-xxxhdpi/splash.png", 1280, 1920],
  ["drawable-land-mdpi/splash.png", 480, 320],
  ["drawable-land-hdpi/splash.png", 800, 480],
  ["drawable-land-xhdpi/splash.png", 1280, 720],
  ["drawable-land-xxhdpi/splash.png", 1600, 960],
  ["drawable-land-xxxhdpi/splash.png", 1920, 1280],
];

for (const [relative, width, height] of splashTargets) {
  const min = Math.min(width, height);
  const markSize = Math.round(min * 0.44);
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2 - min * 0.03);
  const ring = Math.round(markSize * 0.78);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs>
      <radialGradient id="bg" cx="50%" cy="38%" r="85%">
        <stop offset="0" stop-color="#1a5a49"/>
        <stop offset=".55" stop-color="#0e3c32"/>
        <stop offset="1" stop-color="#08231d"/>
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <g fill="none" stroke="#e8c885" stroke-opacity=".14" stroke-width="${Math.max(1.4, min * 0.0035)}">
      <circle cx="${cx}" cy="${cy}" r="${ring}" />
      <circle cx="${cx}" cy="${cy}" r="${Math.round(ring * 1.18)}" stroke-opacity=".07" />
      <path d="M${cx} ${cy - ring} L${cx + ring * 0.72} ${cy} L${cx} ${cy + ring} L${cx - ring * 0.72} ${cy} Z" stroke-opacity=".1" />
      <path d="M${cx - ring} ${cy} L${cx} ${cy - ring * 0.72} L${cx + ring} ${cy} L${cx} ${cy + ring * 0.72} Z" stroke-opacity=".1" />
    </g>
    <circle cx="${cx}" cy="${cy + ring * 1.05}" r="${Math.max(2, min * 0.007)}" fill="#e8c885" fill-opacity=".55" />
    <path d="M${cx - ring * 0.62} ${cy + ring * 1.05} H${cx - ring * 0.98} M${cx + ring * 0.62} ${cy + ring * 1.05} H${cx + ring * 0.98}" stroke="#e8c885" stroke-opacity=".35" stroke-width="${Math.max(1.2, min * 0.003)}" stroke-linecap="round" />
  </svg>`;
  // Draw the monogram from vector paths at the exact target size so the splash stays crisp.
  const monogram = `<svg xmlns="http://www.w3.org/2000/svg" width="${markSize}" height="${markSize}" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="mg" x1="96" y1="64" x2="420" y2="458" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fbf0d3"/><stop offset=".52" stop-color="#e6c27e"/><stop offset="1" stop-color="#b98633"/>
      </linearGradient>
    </defs>
    <path d="M256 52 312 98 384 108 394 180 440 236 394 292 384 364 312 374 256 420 200 374 128 364 118 292 72 236 118 180 128 108 200 98Z" fill="none" stroke="url(#mg)" stroke-opacity=".28" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="256" cy="236" r="158" fill="none" stroke="url(#mg)" stroke-opacity=".35" stroke-width="3"/>
    <path d="M182 126h48c86 0 148 46 148 128 0 76-58 132-144 132h-52V126zm52 48v164h6c52 0 86-30 86-86 0-52-34-78-86-78h-6z" fill="url(#mg)"/>
    <path d="M290 352c28-16 42-44 42-88 0-48-18-78-52-96" fill="none" stroke="#0b2d27" stroke-opacity=".5" stroke-width="10" stroke-linecap="round"/>
    <circle cx="196" cy="418" r="11" fill="url(#mg)"/>
    <path d="M148 418h-36M364 418h36" stroke="url(#mg)" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
  const mark = await sharp(Buffer.from(monogram)).png().toBuffer();
  const out = path.join(res, relative);
  await mkdir(path.dirname(out), { recursive: true });
  await sharp(Buffer.from(svg))
    .resize(width, height)
    .composite([{ input: mark, left: Math.round(cx - markSize / 2), top: Math.round(cy - markSize / 2) }])
    .png()
    .toFile(out);
}

// Remove the template Capacitor launcher vector. The adaptive icon uses the custom PNG foreground.
await rm(path.join(res, "drawable-v24", "ic_launcher_foreground.xml"), { force: true });
await rm(path.join(res, "drawable", "ic_launcher_background.xml"), { force: true });

// The APK must not contain a copy of itself. The download page detects the native app
// and shows the installed state, so the web download folder is left out of the bundle.
await rm(path.join(root, "android", "app", "src", "main", "assets", "public", "downloads"), { recursive: true, force: true });

console.log("Android launcher icons, splash screens and web asset pruning updated.");
