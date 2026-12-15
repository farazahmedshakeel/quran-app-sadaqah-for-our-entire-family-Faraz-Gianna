// Generates the Deen app icons from original vector artwork. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const iconsDir = path.join(root, "public", "icons");
const appDir = path.join(root, "src", "app");

await mkdir(iconsDir, { recursive: true });

function svg({ rounded = true, scale = 1, transparent = false, bgOnly = false }) {
  const radius = rounded ? 118 : 0;
  const transform = `translate(256 256) scale(${scale}) translate(-256 -256)`;
  const art = `
    <path d="M256 52 312 98 384 108 394 180 440 236 394 292 384 364 312 374 256 420 200 374 128 364 118 292 72 236 118 180 128 108 200 98Z" fill="none" stroke="url(#gold)" stroke-opacity=".24" stroke-width="5" stroke-linejoin="round" />
    <circle cx="256" cy="236" r="158" fill="none" stroke="url(#gold)" stroke-opacity=".32" stroke-width="3" />
    <path d="M182 126h48c86 0 148 46 148 128 0 76-58 132-144 132h-52V126zm52 48v164h6c52 0 86-30 86-86 0-52-34-78-86-78h-6z" fill="url(#gold)" />
    <path d="M290 352c28-16 42-44 42-88 0-48-18-78-52-96" fill="none" stroke="#0b2d27" stroke-opacity=".5" stroke-width="10" stroke-linecap="round" />
    <circle cx="196" cy="418" r="11" fill="url(#gold)" />
    <path d="M148 418h-36M364 418h36" stroke="url(#gold)" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" />`;
  const background = transparent
    ? ""
    : `<rect width="512" height="512" rx="${radius}" fill="url(#bg)" />${bgOnly ? "" : ""}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    <defs>
      <linearGradient id="gold" x1="96" y1="64" x2="420" y2="458" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fbf0d3" /><stop offset=".52" stop-color="#e6c27e" /><stop offset="1" stop-color="#b98633" />
      </linearGradient>
      <radialGradient id="bg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(154 104) rotate(50) scale(520)">
        <stop stop-color="#1a5a49" /><stop offset=".55" stop-color="#0e3c32" /><stop offset="1" stop-color="#08231d" />
      </radialGradient>
    </defs>
    ${background}
    <g transform="${transform}">${art}</g>
  </svg>`;
}

async function render(name, options, size) {
  const buffer = Buffer.from(svg(options));
  await sharp(buffer, { density: 384 }).resize(size, size).png().toFile(path.join(iconsDir, name));
}

await render("icon-512.png", { rounded: true, scale: 1 }, 512);
await render("icon-192.png", { rounded: true, scale: 1 }, 192);
await render("icon-maskable-512.png", { rounded: false, scale: 0.76 }, 512);
await render("apple-touch-icon.png", { rounded: false, scale: 0.84 }, 180);
await render("favicon-32.png", { rounded: true, scale: 1 }, 32);
await render("icon-foreground-512.png", { transparent: true, scale: 0.7 }, 512);
await render("icon-1024.png", { rounded: true, scale: 1 }, 1024);
// A clean full-bleed background plate for splash screens.
const plate = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><radialGradient id="bg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(154 104) rotate(50) scale(520)"><stop stop-color="#1a5a49"/><stop offset=".55" stop-color="#12483c"/><stop offset="1" stop-color="#08231d"/></radialGradient></defs><rect width="512" height="512" fill="url(#bg)"/></svg>`;
await sharp(Buffer.from(plate), { density: 384 }).resize(512, 512).png().toFile(path.join(iconsDir, "splash-plate.png"));

// Next.js app icon (served as the browser tab icon).
await sharp(Buffer.from(svg({ rounded: true, scale: 1 })), { density: 384 }).resize(64, 64).png().toFile(path.join(appDir, "icon.png"));

// Standalone vector mark for documentation and listings.
const { writeFile } = await import("node:fs/promises");
await writeFile(path.join(iconsDir, "deen-mark.svg"), svg({ rounded: true, scale: 1 }), "utf8");

console.log("Icons written to public/icons and src/app/icon.png");
