#!/usr/bin/env node
// Downloads the latest JSON chunks + icon sprites from l9info.site into public/.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://l9info.site";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "public", "data");
const spriteDir = join(root, "public", "sprites");

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 l9info-sync" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

const html = await (await get(`${ORIGIN}/`)).text();
const m = html.match(/window\.__DATA_MANIFEST__=(\{.*?\});<\/script>/s);
if (!m) throw new Error("Could not find __DATA_MANIFEST__ in page HTML");
const manifest = JSON.parse(m[1]);

await mkdir(dataDir, { recursive: true });
await mkdir(spriteDir, { recursive: true });

for (const [name, path] of Object.entries(manifest.chunks)) {
  const buf = Buffer.from(await (await get(ORIGIN + path)).arrayBuffer());
  await writeFile(join(dataDir, `${name}.json`), buf);
  console.log(`data/${name}.json  ${(buf.length / 1024).toFixed(0)} KB`);
}

const sprites = {};
for (const [name, s] of Object.entries(manifest.sprites || {})) {
  const buf = Buffer.from(await (await get(ORIGIN + s.url)).arrayBuffer());
  await writeFile(join(spriteDir, `${name}.webp`), buf);
  sprites[name] = { cols: s.cols, rows: s.rows, tile: s.tile, count: s.count, url: `/sprites/${name}.webp` };
  console.log(`sprites/${name}.webp  ${(buf.length / 1024).toFixed(0)} KB`);
}

await writeFile(
  join(dataDir, "manifest.json"),
  JSON.stringify({ updatedAt: manifest.updatedAt, counts: manifest.counts, sprites }, null, 2),
);
console.log(`manifest.json  updatedAt=${manifest.updatedAt}`);
