#!/usr/bin/env node
// Next static export stores some prefetch payloads at /<route>/__next.<route>/__PAGE__.txt
// while the client requests /<route>/__next.<route>.__PAGE__.txt. Copy each payload
// to the path the browser and the Android asset loader ask for.
import { copyFile, readdir, stat, access } from "node:fs/promises";
import path from "node:path";

const out = path.join(process.cwd(), "out");

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const found = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await walk(full)));
    } else if (entry.name === "__PAGE__.txt" && /^__next\./.test(path.basename(dir))) {
      found.push({ dir, name: path.basename(dir) });
    }
  }
  return found;
}

let copied = 0;
for (const item of await walk(out)) {
  const parent = path.dirname(item.dir);
  const target = path.join(parent, `${item.name}.__PAGE__.txt`);
  try {
    await access(target);
    continue;
  } catch {
    /* copy below */
  }
  await copyFile(path.join(item.dir, "__PAGE__.txt"), target);
  copied += 1;
}
console.log(`Prefetch payload paths ready (${copied} copied).`);
