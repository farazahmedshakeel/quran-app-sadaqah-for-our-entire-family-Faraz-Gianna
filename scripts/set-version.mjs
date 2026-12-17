#!/usr/bin/env node
/**
 * Bump the Deen version everywhere before a release build.
 *
 * Usage: node scripts/set-version.mjs 1.0.2
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const version = (process.argv[2] || "").trim();
if (!/^[0-9]+\.[0-9]+\.[0-9]+([-.][0-9A-Za-z.-]+)?$/.test(version)) {
  console.error("Usage: node scripts/set-version.mjs <version>  (for example 1.0.2)");
  process.exit(1);
}
const date = new Date().toISOString().slice(0, 10);

function edit(relative, transform) {
  const file = join(root, relative);
  const before = readFileSync(file, "utf8");
  const after = transform(before);
  if (after === before) {
    console.warn(`No change in ${relative}`);
    return;
  }
  writeFileSync(file, after, "utf8");
  console.log(`Updated ${relative}`);
}

edit("package.json", (text) => text.replace(/("version"\s*:\s*")[^"]+(")/, `$1${version}$2`));

edit("src/lib/constants.ts", (text) =>
  text
    .replace(/APP_VERSION\s*=\s*"[^"]+"/, `APP_VERSION = "${version}"`)
    .replace(/APP_RELEASE_DATE\s*=\s*"[^"]+"/, `APP_RELEASE_DATE = "${date}"`),
);

edit("android/app/build.gradle", (text) =>
  text
    .replace(/versionCode\s+\d+/, (match) => {
      const current = Number(match.replace(/\D+/g, "")) || 0;
      return `versionCode ${current + 1}`;
    })
    .replace(/versionName\s+"[^"]+"/, `versionName "${version}"`),
);

edit("public/sw.js", (text) => text.replace(/const VERSION\s*=\s*"[^"]+"/, `const VERSION = "deen-v${version}"`));

edit("public/app-config.json", (text) => {
  const config = JSON.parse(text);
  config.download = {
    ...(config.download || {}),
    version,
    releaseDate: date,
    apkUrl: `/downloads/deen-${version}.apk`,
  };
  if (config.updateNotice) config.updateNotice.version = version;
  return `${JSON.stringify(config, null, 2)}\n`;
});

console.log(`Deen version set to ${version} (${date}).`);
