#!/usr/bin/env node
// Merges monsters that are identical except for their NPC ID (stats, maps, skills and drop table all equal).
// The lowest ID is kept; removed IDs are recorded in monsters.json `aliases` so old links keep resolving.
// Items are normalized the same way across drops.json and conquest.json (see drops.json `itemAliases`).
// Idempotent: safe to run again on already-cleaned data.
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "data");
const read = async (name) => JSON.parse(await readFile(join(dataDir, `${name}.json`), "utf8"));
const write = (name, v, pretty) => writeFile(join(dataDir, `${name}.json`), JSON.stringify(v, null, pretty ? 2 : undefined));

const MOB_ID = 0, MOB_DROP_ID = 40;

const monsters = await read("monsters");
const drops = await read("drops");

const dropMobIdx = new Map(drops.mobs.map((t, i) => [t[0], i]));
const dropRows = new Map();
for (const t of drops.drops) (dropRows.get(t[0]) ?? dropRows.set(t[0], []).get(t[0])).push(JSON.stringify(t.slice(1)));

// Same lookup as MonsterDetail: drop table key is `dropId || npcId`.
const dropKey = (t) => t[MOB_DROP_ID] || t[MOB_ID];
function dropSig(t) {
  const i = dropMobIdx.get(dropKey(t));
  if (i === undefined) return "none";
  return JSON.stringify(drops.mobs[i].slice(1)) + "#" + (dropRows.get(i) ?? []).sort().join("|");
}

const groups = new Map();
for (const t of monsters.mobs) {
  const sig = JSON.stringify(t.filter((_, i) => i !== MOB_ID && i !== MOB_DROP_ID)) + "@" + dropSig(t);
  (groups.get(sig) ?? groups.set(sig, []).get(sig)).push(t);
}

const canonical = new Map(); // removed npcId -> kept npcId
const kept = [];
for (const rows of groups.values()) {
  const keep = rows.reduce((a, b) => (b[MOB_ID] < a[MOB_ID] ? b : a));
  kept.push(keep);
  for (const t of rows) if (t !== keep) canonical.set(t[MOB_ID], keep[MOB_ID]);
}
const keptSet = new Set(kept);
const mobs = monsters.mobs.filter((t) => keptSet.has(t));

// Carry over aliases from previous runs, re-pointing them if their target was merged now.
const resolve = (id) => canonical.get(id) ?? id;
const aliasMap = new Map((monsters.aliases ?? []).map(([from, to]) => [from, resolve(to)]));
for (const [from, to] of canonical) aliasMap.set(from, to);
const aliases = [...aliasMap].sort((a, b) => a[0] - b[0]);

// Drop-table entries only used by removed monsters are now redundant.
const usedDropKeys = new Set(mobs.map(dropKey));
const knownMobIds = new Set(monsters.mobs.map((t) => t[MOB_ID]));
const removeDropMob = (t) => canonical.has(t[0]) && knownMobIds.has(t[0]) && !usedDropKeys.has(t[0]);
const newIdx = new Map();
const dropMobs = [];
drops.mobs.forEach((t, i) => {
  if (removeDropMob(t)) return;
  newIdx.set(i, dropMobs.length);
  dropMobs.push(t);
});
let dropList = drops.drops.filter((t) => newIdx.has(t[0])).map((t) => [newIdx.get(t[0]), ...t.slice(1)]);

// ---------- Items ----------
// The same item appears under several IDs (e.g. tradable 13050004 vs bound 33050004 in conquest chests).
// Items with identical names, grade and icon are merged into the lowest ID; the others become `itemAliases`.
const ITEM_ID = 0;
const itemSig = (vi, en, grade, icon) => JSON.stringify([vi, en, grade || 2, icon]);
const conquest = await read("conquest");

const itemCanon = new Map(); // item id -> kept item id
const keptBySig = new Map(); // sig -> kept drops.items row
for (const t of drops.items) {
  const sig = itemSig(t[1], t[2], t[3], t[5]);
  const k = keptBySig.get(sig);
  if (!k || t[ITEM_ID] < k[ITEM_ID]) keptBySig.set(sig, t);
}
const itemRows = [];
const itemIdx = new Map(); // old drops.items index -> new index
const keptRowIdx = new Map();
drops.items.forEach((t) => {
  const keep = keptBySig.get(itemSig(t[1], t[2], t[3], t[5]));
  if (keep !== t) {
    itemCanon.set(t[ITEM_ID], keep[ITEM_ID]);
    return;
  }
  keptRowIdx.set(t, itemRows.length);
  itemRows.push(t);
});
drops.items.forEach((t, i) => itemIdx.set(i, keptRowIdx.get(keptBySig.get(itemSig(t[1], t[2], t[3], t[5])))));
const seenDrop = new Set();
dropList = dropList
  .map((t) => [t[0], itemIdx.get(t[1]), ...t.slice(2)])
  .filter((t) => {
    const k = JSON.stringify(t);
    return !seenDrop.has(k) && seenDrop.add(k);
  });

// Conquest chest rewards: point them at the drops item, or register them as items so /items/:id resolves.
for (const chest of conquest.chests) {
  for (const s of chest[7] ?? []) {
    const sig = itemSig(s[1], s[2], s[6], s[8]);
    let keep = keptBySig.get(sig);
    if (!keep) {
      keep = [s[0], s[1], s[2], s[6] || 2, s[7] ? 1 : 0, s[8]];
      keptBySig.set(sig, keep);
      itemRows.push(keep);
    } else if (s[0] < keep[ITEM_ID]) {
      itemCanon.set(keep[ITEM_ID], s[0]);
      keep[ITEM_ID] = s[0];
    }
    if (s[0] !== keep[ITEM_ID]) itemCanon.set(s[0], keep[ITEM_ID]);
    s[0] = keep[ITEM_ID];
  }
}

const resolveItem = (id) => {
  while (itemCanon.has(id) && itemCanon.get(id) !== id) id = itemCanon.get(id);
  return id;
};
const itemAliasMap = new Map((drops.itemAliases ?? []).map(([from, to]) => [from, resolveItem(to)]));
for (const from of itemCanon.keys()) itemAliasMap.set(from, resolveItem(from));
for (const [from, to] of itemAliasMap) if (from === to) itemAliasMap.delete(from);
const itemAliases = [...itemAliasMap].sort((a, b) => a[0] - b[0]);

await write("monsters", { ...monsters, mobs, aliases });
await write("drops", { ...drops, mobs: dropMobs, items: itemRows, drops: dropList, itemAliases });
await write("conquest", conquest);

const manifest = await read("manifest");
Object.assign(manifest.counts, { statMobs: mobs.length, mobs: dropMobs.length, items: itemRows.length, drops: dropList.length });
await write("manifest", manifest, true);

console.log(
  `monsters ${monsters.mobs.length} -> ${mobs.length}, drop mobs ${drops.mobs.length} -> ${dropMobs.length}, ` +
    `items ${drops.items.length} -> ${itemRows.length}, drop rows ${drops.drops.length} -> ${dropList.length}, ` +
    `aliases ${aliases.length}, item aliases ${itemAliases.length}`,
);
