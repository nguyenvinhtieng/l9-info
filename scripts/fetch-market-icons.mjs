#!/usr/bin/env node
// Downloads item icons from the LORDNINE NEXT Market (l9asia.nextmarket.games) into public/market/.
// Listings change over time, so results are merged into public/data/market-icons.json on every run.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://api.nextmarket.games/l9asia/v1";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "public", "data");
const iconDir = join(root, "public", "market");
const indexFile = join(dataDir, "market-icons.json");

async function get(url, init) {
  const res = await fetch(url, { ...init, headers: { "user-agent": "Mozilla/5.0 l9info-sync", "content-type": "application/json", ...init?.headers } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

const norm = (s) => s.toLowerCase().replace(/\s*\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");

const known = new Map();
const byName = new Map();
const addItem = (id, en) => {
  known.set(id, en);
  if (en && !byName.has(norm(en))) byName.set(norm(en), id);
};
const drops = JSON.parse(await readFile(join(dataDir, "drops.json"), "utf8"));
for (const t of drops.items) addItem(t[0], t[2]);
const conquest = JSON.parse(await readFile(join(dataDir, "conquest.json"), "utf8"));
for (const c of conquest.chests) for (const s of c[7] || []) addItem(s[0], s[2]);

/** Market SKUs drop the leading "1" of the game item ID; appraised gear also flips the 6th digit to 1. */
function resolveId(sku, name) {
  const base = `1${sku}`;
  const candidates = [base];
  if (base.length >= 9 && base[6] === "1") candidates.push(`${base.slice(0, 6)}0${base.slice(7)}`);
  for (const c of candidates) if (known.has(Number(c))) return Number(c);
  return byName.get(norm(name)) ?? Number(base);
}

const sales = [];
for (let page = 0; ; page++) {
  const d = await (await get(`${API}/sale/c2c?page=${page}&size=100`, { method: "POST", body: "{}" })).json();
  sales.push(...d.content);
  if (d.last || !d.content.length) break;
}

const index = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, "utf8")) : {};
await mkdir(iconDir, { recursive: true });

let added = 0;
for (const s of sales) {
  const { sku, name, imageUrl } = s.item;
  if (!imageUrl) continue;
  const id = resolveId(sku, name);
  const file = join(iconDir, `${id}.png`);
  if (!existsSync(file)) {
    await writeFile(file, Buffer.from(await (await get(imageUrl)).arrayBuffer()));
    added++;
    console.log(`market/${id}.png  ${name}${known.has(id) ? "" : "  (unknown id)"}`);
  }
  index[id] = { url: `/market/${id}.png`, color: s.backgroundColor, name: name.replace(/\s*\(.*?\)/g, "") };
}

await writeFile(indexFile, JSON.stringify(index, null, 1));
console.log(`${sales.length} listings, ${added} new icons, ${Object.keys(index).length} total`);
