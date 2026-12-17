#!/usr/bin/env node
/**
 * Register a built Deen APK with the app config and download page.
 *
 * Usage:
 *   node scripts/register-apk.mjs [path/to/app.apk] [--version 1.0.0] [--date YYYY-MM-DD]
 *
 * The APK is copied to public/downloads/deen-<version>.apk. The SHA-256,
 * byte size, release date and download URL are written to public/app-config.json.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flags = new Map();
const positional = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i].startsWith("--")) {
    flags.set(args[i].slice(2), args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : "true");
  } else {
    positional.push(args[i]);
  }
}

const configPath = join(root, "public", "app-config.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
const version = flags.get("version") || config.download?.version || "1.0.0";
const releaseDate = flags.get("date") || new Date().toISOString().slice(0, 10);

const candidates = [
  positional[0],
  "android/app/build/outputs/apk/release/app-release.apk",
  "android/app/build/outputs/apk/release/app-release-unsigned.apk",
  "android/app/build/outputs/apk/debug/app-debug.apk",
].filter(Boolean);

let source = null;
for (const candidate of candidates) {
  const full = resolve(root, candidate);
  if (existsSync(full) && statSync(full).isFile()) {
    source = full;
    break;
  }
}
if (!source) {
  console.error("No APK found. Pass the APK path as the first argument, for example:");
  console.error("  node scripts/register-apk.mjs android/app/build/outputs/apk/release/app-release.apk");
  process.exit(1);
}

const outDir = join(root, "public", "downloads");
mkdirSync(outDir, { recursive: true });
const fileName = `deen-${version}.apk`;
const outFile = join(outDir, fileName);
copyFileSync(source, outFile);
for (const entry of readdirSync(outDir)) {
  if (entry.endsWith(".apk") && entry !== fileName) {
    rmSync(join(outDir, entry), { force: true });
    console.log(`Removed old APK public/downloads/${entry}`);
  }
}

const bytes = readFileSync(outFile);
const sha256 = createHash("sha256").update(bytes).digest("hex");
const sizeBytes = statSync(outFile).size;

const notesFlag = flags.get("notes");
const notifyFlag = flags.get("notify");
config.updatedAt = new Date().toISOString();
config.download = {
  ...(config.download || {}),
  version,
  releaseDate,
  sizeBytes,
  apkUrl: `/downloads/${fileName}`,
  sha256,
  minAndroid: config.download?.minAndroid || "Android 7.0 (API 24) or newer",
};
if (notesFlag && notesFlag !== "true") {
  const notes = String(notesFlag).split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 10);
  if (notes.length) config.download.notes = notes;
}
if (notifyFlag && notifyFlag !== "true" && String(notifyFlag).trim().length >= 2) {
  config.updateNotice = {
    active: true,
    version,
    message: String(notifyFlag).trim().slice(0, 240),
    href: "/download/",
  };
} else if (!config.updateNotice) {
  config.updateNotice = { active: false, version, message: "", href: "/download/" };
}
writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");

console.log(`Registered ${fileName}`);
console.log(`  source:  ${source}`);
console.log(`  output:  public/downloads/${fileName}`);
console.log(`  size:    ${sizeBytes} bytes`);
console.log(`  sha256:  ${sha256}`);
console.log(`  url:     ${config.download.apkUrl}`);
