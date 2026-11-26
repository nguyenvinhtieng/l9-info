/* eslint-disable @typescript-eslint/no-explicit-any */
import { norm } from "../lib/text";

type Raw = any;
type Bi = { vi: string; en: string };

// ---------- Drops ----------
export interface DropMob extends Bi { idx: number; npcId: number; grade: number; lv: number; key: string; getRate: string; s: string }
export interface Item extends Bi { idx: number; id: number; grade: number; bound: boolean; icon: number; aliases: number[]; s: string }
export interface Drop { mob: DropMob; item: Item; qty: string; rate: number; rateStr: string }
export interface DropsDB {
  mobs: DropMob[];
  items: Item[];
  byMob: Map<number, Drop[]>;
  byItem: Map<number, Drop[]>;
  mobById: Map<number, DropMob>;
  itemById: Map<number, Item>;
}

function decodeDrops(o: Raw): DropsDB {
  const mobs: DropMob[] = o.mobs.map((t: Raw[], idx: number) => ({
    idx, npcId: t[0], grade: t[1], lv: t[2], vi: t[3], en: t[4], key: t[5], getRate: t[6],
    s: norm(`${t[0]} ${t[3]} ${t[4]} ${t[5]}`),
  }));
  const aliasesOf = new Map<number, number[]>();
  for (const [from, to] of (o.itemAliases ?? []) as [number, number][]) (aliasesOf.get(to) ?? aliasesOf.set(to, []).get(to)!).push(from);
  const items: Item[] = o.items.map((t: Raw[], idx: number) => {
    const aliases = aliasesOf.get(t[0]) ?? [];
    return {
      idx, id: t[0], vi: t[1], en: t[2], grade: t[3] || 2, bound: t[4] === 1,
      icon: typeof t[5] === "number" ? t[5] : -1, aliases, s: norm(`${t[0]} ${aliases.join(" ")} ${t[1]} ${t[2]}`),
    };
  });
  const byMob = new Map<number, Drop[]>();
  const byItem = new Map<number, Drop[]>();
  for (const t of o.drops as Raw[][]) {
    const mob = mobs[t[0]], item = items[t[1]];
    if (!mob || !item || mob.grade === 99) continue;
    const d: Drop = { mob, item, qty: t[2], rate: t[3], rateStr: t[4] };
    (byMob.get(mob.npcId) ?? byMob.set(mob.npcId, []).get(mob.npcId)!).push(d);
    (byItem.get(item.id) ?? byItem.set(item.id, []).get(item.id)!).push(d);
  }
  for (const l of byMob.values()) l.sort((a, b) => b.rate - a.rate || a.item.id - b.item.id);
  for (const l of byItem.values()) l.sort((a, b) => b.rate - a.rate || a.mob.lv - b.mob.lv);
  const itemById = new Map(items.map((i) => [i.id, i]));
  for (const i of items) for (const a of i.aliases) itemById.set(a, i);
  return { mobs, items, byMob, byItem, mobById: new Map(mobs.map((m) => [m.npcId, m])), itemById };
}

// ---------- Monsters ----------
export interface MapInfo extends Bi { id: number }
export interface Monster extends Bi {
  npcId: number; grade: number; lv: number; kr: string; key: string;
  hp: number; atk: number; mdef: number; rdef: number; magdef: number; acc: number;
  meva: number; reva: number; mageva: number; crit: number; critRes: number; defPen: number;
  endur: number; endurIgn: number; shPen: number; mdmg: number; rdmg: number; magdmg: number;
  aggro: number; expMin: number; expMax: number; killPt: number; detect: number; trace: number;
  spdMv: number; spdMvB: number; spdCh: number; spdChB: number; scale: number;
  respMin: number; respMax: number; fixMin: number; fixMax: number; dropId: number; dropCnt: number;
  maps: MapInfo[]; skills: { id: number; kr: string }[]; aliases: number[]; s: string;
}
export interface MonstersDB { maps: MapInfo[]; mobs: Monster[]; byId: Map<number, Monster> }

const MOB_KEYS = [
  "npcId", "grade", "lv", "vi", "en", "kr", "key", "hp", "atk", "mdef", "rdef", "magdef", "acc",
  "meva", "reva", "mageva", "crit", "critRes", "defPen", "endur", "endurIgn", "shPen", "mdmg", "rdmg",
  "magdmg", "aggro", "expMin", "expMax", "killPt", "detect", "trace", "spdMv", "spdMvB", "spdCh",
  "spdChB", "scale", "respMin", "respMax", "fixMin", "fixMax", "dropId", "dropCnt",
] as const;

function decodeMonsters(o: Raw): MonstersDB {
  const maps: MapInfo[] = o.maps.map((t: Raw[]) => ({ id: t[0], vi: t[1], en: t[2] }));
  const skills = o.skills.map((t: Raw[]) => ({ id: t[0], kr: t[1] }));
  const aliasesOf = new Map<number, number[]>();
  for (const [from, to] of (o.aliases ?? []) as [number, number][]) (aliasesOf.get(to) ?? aliasesOf.set(to, []).get(to)!).push(from);
  const mobs: Monster[] = o.mobs.map((t: Raw[]) => {
    const m: Raw = {};
    MOB_KEYS.forEach((k, i) => (m[k] = t[i]));
    m.maps = (t[42] as number[]).map((i) => maps[i]).filter(Boolean);
    m.skills = (t[43] as number[]).map((i) => skills[i]).filter(Boolean);
    m.aliases = aliasesOf.get(t[0]) ?? [];
    m.s = norm(`${t[0]} ${m.aliases.join(" ")} ${t[3]} ${t[4]} ${t[6]} ${m.maps.map((x: MapInfo) => `${x.vi} ${x.en}`).join(" ")}`);
    return m as Monster;
  });
  const byId = new Map(mobs.map((m) => [m.npcId, m]));
  for (const m of mobs) for (const a of m.aliases) byId.set(a, m);
  return { maps, mobs, byId };
}

// ---------- Skills ----------
export interface SkillWeapon extends Bi { id: number }
export interface Skill extends Bi {
  sid: number; wid: number; weapon: SkillWeapon; cat: number; tMain: string; tagsVi: string; tagsEn: string;
  cd: number; gcd: number; cast: number; dur: number; aura: number; range: number; targets: number; maxHit: number;
  costType: string; costVal: number; descDmg: number; realHits: number; realMulti: string; realTotal: number;
  realFlat: number; hitBonus: number; criBonus: number; trueDmg: number; dmgType: string; conds: string;
  effVi: string; effEn: string; descVi: string; descEn: string; s: string;
}
export interface SkillsDB { weapons: SkillWeapon[]; rows: Skill[] }

function decodeSkills(o: Raw): SkillsDB {
  const weapons: SkillWeapon[] = o.weapons.map((t: Raw[]) => ({ id: t[0], vi: t[1], en: t[2] }));
  const rows: Skill[] = o.rows.map((t: Raw[]) => {
    const w = weapons[t[2]] ?? { id: 0, vi: "", en: "" };
    return {
      sid: t[0], wid: t[1], weapon: w, cat: t[3], tMain: t[4], vi: t[5], en: t[6], tagsVi: t[7], tagsEn: t[8],
      cd: t[9], gcd: t[10], cast: t[11], dur: t[12], aura: t[13], range: t[14], targets: t[15], maxHit: t[16],
      costType: t[17], costVal: t[18], descDmg: t[19], realHits: t[20], realMulti: t[21], realTotal: t[22],
      realFlat: t[23], hitBonus: t[24], criBonus: t[25], trueDmg: t[26], dmgType: t[27], conds: t[28],
      effVi: t[29], effEn: t[30], descVi: t[31], descEn: t[32],
      s: norm(`${t[0]} ${t[1]} ${w.vi} ${w.en} ${t[5]} ${t[6]} ${t[28]} ${t[29]} ${t[30]} ${t[31]} ${t[32]}`),
    };
  });
  return { weapons, rows };
}

// ---------- Jobs ----------
export interface JobTag extends Bi { id: number; lv: number; abilVi: string; abilEn: string }
export interface Job extends Bi { id: number; hidden: boolean; rank: number; tags: JobTag[]; msVi: string; msEn: string; descVi: string; descEn: string; s: string }

function decodeJobs(o: Raw): Job[] {
  return (o as Raw[][]).map((t) => {
    const tags: JobTag[] = (t[5] || []).map((i: Raw[]) => ({ id: i[0], vi: i[1], en: i[2], lv: i[3], abilVi: i[4], abilEn: i[5] }));
    return {
      id: t[0], hidden: t[1] === 1, rank: t[2], vi: t[3], en: t[4], tags, msVi: t[6], msEn: t[7], descVi: t[8], descEn: t[9],
      s: norm(`${t[0]} ${t[3]} ${t[4]} ${tags.map((x) => `${x.vi} ${x.en} ${x.abilVi} ${x.abilEn}`).join(" ")} ${t[6]} ${t[7]}`),
    };
  });
}

// ---------- Carving / Tabula ----------
export interface CarvingRow extends Bi { slotId: number; ctype: number; order: number; bundleId: number; bProb: string; effProb: number; tier: number; isSkill: boolean; val: string; effVi: string; effEn: string; s: string }
export interface CarvingDB { types: (Bi & { id: number })[]; rows: CarvingRow[] }

function decodeCarving(o: Raw): CarvingDB {
  const str = (i: number) => (i >= 0 ? o.strings[i] : "");
  return {
    types: o.types.map((s: Raw[]) => ({ id: s[0], vi: s[1], en: s[2] })),
    rows: o.rows.map((s: Raw[]) => {
      const vi = str(s[8]), en = str(s[9]), effVi = str(s[11]), effEn = str(s[12]);
      return {
        slotId: s[0], ctype: s[1], order: s[2], bundleId: s[3], bProb: s[4], effProb: s[5], tier: s[6],
        isSkill: s[7] === 1, vi, en, val: s[10], effVi, effEn, s: norm(`${s[0]} ${s[3]} ${vi} ${en} ${effVi} ${effEn}`),
      };
    }),
  };
}

export interface TabulaRow { slotId: number; boardId: number; grpId: number; slotNum: number; tSlot: number; stVi: string; stEn: string; stVal: number; portalId: number; rwVi: string; rwEn: string; setNote: string; s: string }
export interface TabulaDB { boards: (Bi & { id: number })[]; rows: TabulaRow[]; groups: number[] }

function decodeTabula(o: Raw): TabulaDB {
  const str = (i: number) => (i >= 0 ? o.strings[i] : "");
  const boards = o.boards.map((s: Raw[]) => ({ id: s[0], vi: s[1], en: s[2] }));
  const rows: TabulaRow[] = o.rows.map((s: Raw[]) => {
    const stVi = str(s[5]), stEn = str(s[6]), rwVi = str(s[9]), rwEn = str(s[10]), setNote = str(s[11]);
    return {
      slotId: s[0], boardId: s[1], grpId: s[2], slotNum: s[3], tSlot: s[4], stVi, stEn, stVal: s[7], portalId: s[8],
      rwVi, rwEn, setNote, s: norm(`${s[0]} ${s[2]} ${stVi} ${stEn} ${rwVi} ${rwEn} ${setNote}`),
    };
  });
  return { boards, rows, groups: [...new Set(rows.map((r) => r.grpId))].sort((a, b) => a - b) };
}

// ---------- Stat definitions ----------
export interface StatDef extends Bi { id: number; cat: number; order: number; visible: boolean; unit: number; minCap: string; maxCap: string; formula: string; cpByWep: number[]; rateByWep: number[]; maxCp: number; incVi: string; incEn: string; descVi: string; descEn: string; s: string }
export interface StatsDB { weapons: (Bi & { key: string })[]; rows: StatDef[] }

function decodeStats(o: Raw): StatsDB {
  return {
    weapons: o.weapons.map((t: Raw[]) => ({ key: t[0], vi: t[1], en: t[2] })),
    rows: o.rows.map((t: Raw[]) => ({
      id: t[0], cat: t[1], order: t[2], visible: t[3] === 1, unit: t[4], vi: t[5], en: t[6], minCap: t[7], maxCap: t[8],
      formula: t[9], cpByWep: t[10] || [], rateByWep: t[11] || [], maxCp: Math.max(0, ...(t[10] || [0])),
      incVi: t[12], incEn: t[13], descVi: t[14], descEn: t[15], s: norm(`${t[0]} ${t[5]} ${t[6]} ${t[14]} ${t[15]}`),
    })),
  };
}

// ---------- Armor mastery ----------
export interface ArmorEffect { armorId: number; milestone: number; statId: number; statVi: string; statEn: string; unit: number; vals: string[]; setVi: string; setEn: string }
export interface ArmorDB {
  armors: (Bi & { id: number; subVi: string; subEn: string })[];
  levels: { lv: number; req: number; cum: number; minPc: number; rate10000: number; expProc: number }[];
  effects: Map<number, ArmorEffect[]>;
  buffs: (Bi & { id: string; statId: number; pct: number; durSec: number; noteVi: string; noteEn: string })[];
}

function decodeArmor(o: Raw): ArmorDB {
  const effects = new Map<number, ArmorEffect[]>();
  for (const t of o.effects as Raw[][]) {
    const e: ArmorEffect = { armorId: t[0], milestone: t[1], statId: t[2], statVi: t[3], statEn: t[4], unit: t[5], vals: t[6], setVi: t[8], setEn: t[9] };
    (effects.get(e.armorId) ?? effects.set(e.armorId, []).get(e.armorId)!).push(e);
  }
  return {
    armors: o.armors.map((t: Raw[]) => ({ id: t[0], vi: t[1], en: t[2], subVi: t[3], subEn: t[4] })),
    levels: o.levels.map((t: Raw[]) => ({ lv: t[0], req: t[1], cum: t[2], minPc: t[3], rate10000: t[4], expProc: t[5] })),
    effects,
    buffs: o.buffs.map((t: Raw[]) => ({ id: t[0], statId: t[1], vi: t[2], en: t[3], pct: t[4], durSec: t[5], noteVi: t[6], noteEn: t[7] })),
  };
}

// ---------- Relics ----------
export interface Relic extends Bi { id: number; unlockItem: number; unlockQty: number; levels: { lv: number; cost: number; once: number; cum: number }[]; total: number }

function decodeRelic(o: Raw): Relic[] {
  const relics: Relic[] = o.relics.map((t: Raw[]) => ({ id: t[0], vi: t[1], en: t[2], unlockItem: t[3], unlockQty: t[4], levels: [], total: 0 }));
  const byId = new Map(relics.map((r) => [r.id, r]));
  for (const t of o.levels as Raw[][]) byId.get(t[0])?.levels.push({ lv: t[2], cost: t[3], once: t[4], cum: 0 });
  for (const r of relics) {
    r.levels.sort((a, b) => a.lv - b.lv);
    let c = 0;
    for (const l of r.levels) l.cum = c += l.cost;
    r.total = c;
  }
  return relics;
}

// ---------- Weapon mastery ----------
export interface TraitNode extends Bi { id: number; pt: number; lv: number; stVi: string; stEn: string }
export interface TraitGroup { grpId: number; skillId: number; skillVi: string; skillEn: string; nodes: TraitNode[] }
export interface WeaponMastery extends Bi { id: number; lv1Vi: string; lv1En: string; lv100Vi: string; lv100En: string; perLv: Record<string, [string, string]>; extra: Raw[]; traits: TraitGroup[] }
export interface WeaponsDB { levels: { lv: number; req: number; cum: number; gainTp: number; cumTp: number }[]; weapons: WeaponMastery[] }

function decodeWeapons(o: Raw): WeaponsDB {
  return {
    levels: o.levels.map((t: Raw[]) => ({ lv: t[0], req: t[1], cum: t[2], gainTp: t[3], cumTp: t[4] })),
    weapons: o.weapons.map((t: Raw[]) => ({
      id: t[0], vi: t[1], en: t[2], lv1Vi: t[3], lv1En: t[4], lv100Vi: t[5], lv100En: t[6], perLv: t[7] || {}, extra: t[8] || [], traits: t[9] || [],
    })),
  };
}

// ---------- Avatars / Vehicles / Emblems ----------
export interface Avatar extends Bi { id: number; grade: number; cat: number; addVi: string; addEn: string; spVi: string; spEn: string; skVi: string; skEn: string; relVi: string; relEn: string; colPt: number; spColPt: number; epicColPt: number; canCompose: boolean; skDescVi: string; skDescEn: string; icon: number; s: string }

function decodeAvatars(o: Raw): Avatar[] {
  return (o as Raw[][]).map((t) => ({
    id: t[0], grade: t[1], cat: t[2], vi: t[3], en: t[4], addVi: t[5], addEn: t[6], spVi: t[7], spEn: t[8], skVi: t[9], skEn: t[10],
    relVi: t[11], relEn: t[12], colPt: t[13], spColPt: t[14], epicColPt: t[15], canCompose: t[16] === 1,
    skDescVi: t[17] || "", skDescEn: t[18] || "", icon: typeof t[19] === "number" ? t[19] : -1,
    s: norm(t.slice(0, 19).filter((x) => typeof x === "string" || typeof x === "number").join(" ")),
  }));
}

export interface VehicleGear { slot: number; vi: string; en: string; eq0Vi: string; eq0En: string; eq10Vi: string; eq10En: string; pos0Vi: string; pos0En: string; pos10Vi: string; pos10En: string }
export interface Vehicle extends Bi { id: number; grade: number; gearSlots: number; actSkVi: string; actSkEn: string; pasSkVi: string; pasSkEn: string; eq0Vi: string; eq0En: string; eq10Vi: string; eq10En: string; pos0Vi: string; pos0En: string; pos10Vi: string; pos10En: string; gears: VehicleGear[]; skDescVi: string; skDescEn: string; icon: number; s: string }

function decodeVehicles(o: Raw): Vehicle[] {
  return (o as Raw[][]).map((t) => ({
    id: t[0], grade: t[1], vi: t[2], en: t[3], gearSlots: t[4], actSkVi: t[5], actSkEn: t[6], pasSkVi: t[7], pasSkEn: t[8],
    eq0Vi: t[9], eq0En: t[10], eq10Vi: t[11], eq10En: t[12], pos0Vi: t[13], pos0En: t[14], pos10Vi: t[15], pos10En: t[16],
    gears: t[17] || [], skDescVi: t[18] || "", skDescEn: t[19] || "", icon: typeof t[20] === "number" ? t[20] : -1,
    s: norm(`${t[0]} ${t[2]} ${t[3]} ${t[5]} ${t[6]} ${t[7]} ${t[8]} ${t[11]} ${t[12]} ${t[15]} ${t[16]} ${t[18] || ""} ${t[19] || ""}`),
  }));
}

export interface Emblem extends Bi { id: number; grade: number; type: number; statsVi: string; statsEn: string; skId: number; skVi: string; skEn: string; colPt: number; spColPt: number; epicColPt: number; canCompose: boolean; skCd: number; skDescVi: string; skDescEn: string; skEffVi: string; skEffEn: string; icon: number; s: string }

function decodeEmblems(o: Raw): Emblem[] {
  return (o as Raw[][]).map((t) => ({
    id: t[0], grade: t[1], type: t[2], vi: t[3], en: t[4], statsVi: t[5], statsEn: t[6], skId: t[7], skVi: t[8], skEn: t[9],
    colPt: t[10], spColPt: t[11], epicColPt: t[12], canCompose: t[13] === 1, skCd: t[14] || 0, skDescVi: t[15] || "", skDescEn: t[16] || "",
    skEffVi: t[17] || "", skEffEn: t[18] || "", icon: typeof t[19] === "number" ? t[19] : -1,
    s: norm(`${t[0]} ${t[3]} ${t[4]} ${t[5]} ${t[6]} ${t[8]} ${t[9]} ${t[15] || ""} ${t[16] || ""}`),
  }));
}

// ---------- Conquest ----------
export interface ConquestDB {
  bases: { id: number; gid: number; rank: string; gradeVi: string; gradeEn: string; vi: string; en: string; reqBp: number; minMem: number; matchMax: number; bfs: number; perBf: number; tribPct: number; savePct: number; mintHr: number; mintDay: number; dgVi: string; dgEn: string; s: string }[];
  chests: { gid: number; rank: string; typeVi: string; typeEn: string; cid: number; vi: string; en: string; items: { id: number; vi: string; en: string; min: number; max: number; rate: number; grade: number; bound: boolean; icon: number }[]; grade: number; icon: number }[];
  schedule: { rowType: string; seasonVi: string; seasonEn: string; num: number; step: number; phaseVi: string; phaseEn: string; start: string; end: string; occGrp: number; pay: string }[];
  rules: { sec: string; vi: string; en: string; valVi: string; valEn: string; descVi: string; descEn: string }[];
  mobs: { npcId: number; gid: number; rank: string; lv: number; vi: string; en: string; hp: number; atk: number; mdef: number; rdef: number; magdef: number; acc: number; expMin: number; expMax: number; ethRate: string; dropCnt: number }[];
}

function decodeConquest(o: Raw): ConquestDB {
  return {
    bases: o.bases.map((t: Raw[]) => ({
      id: t[0], gid: t[1], rank: t[2], gradeVi: t[3], gradeEn: t[4], vi: t[5], en: t[6], reqBp: t[7], minMem: t[8], matchMax: t[9],
      bfs: t[10], perBf: t[11], tribPct: t[12], savePct: t[13], mintHr: t[14], mintDay: t[15], dgVi: t[16], dgEn: t[17],
      s: norm(`${t[0]} ${t[2]} ${t[5]} ${t[6]} ${t[16]} ${t[17]}`),
    })),
    chests: o.chests.map((t: Raw[]) => ({
      gid: t[0], rank: t[1], typeVi: t[2], typeEn: t[3], cid: t[4], vi: t[5], en: t[6],
      items: (t[7] || []).map((s: Raw[]) => ({ id: s[0], vi: s[1], en: s[2], min: s[3], max: s[4], rate: s[5], grade: s[6] || 2, bound: s[7] === 1, icon: typeof s[8] === "number" ? s[8] : -1 })),
      grade: t[8] || 2, icon: typeof t[10] === "number" ? t[10] : -1,
    })),
    schedule: o.schedule.map((t: Raw[]) => ({ rowType: t[0], seasonVi: t[1], seasonEn: t[2], num: t[3], step: t[4], phaseVi: t[5], phaseEn: t[6], start: t[7], end: t[8], occGrp: t[9], pay: t[10] })),
    rules: o.rules.map((t: Raw[]) => ({ sec: t[0], vi: t[1], en: t[2], valVi: t[3], valEn: t[4], descVi: t[5], descEn: t[6] })),
    mobs: o.mobs.map((t: Raw[]) => ({
      npcId: t[0], gid: t[1], rank: t[2], lv: t[3], vi: t[4], en: t[5], hp: t[6], atk: t[7], mdef: t[8], rdef: t[9], magdef: t[10], acc: t[11],
      expMin: t[12], expMax: t[13], ethRate: t[14], dropCnt: t[15],
    })),
  };
}

export const decoders = {
  drops: decodeDrops,
  monsters: decodeMonsters,
  skills: decodeSkills,
  jobs: decodeJobs,
  carving: decodeCarving,
  tabula: decodeTabula,
  stats: decodeStats,
  armor: decodeArmor,
  relic: decodeRelic,
  weapons: decodeWeapons,
  avatars: decodeAvatars,
  vehicles: decodeVehicles,
  emblems: decodeEmblems,
  conquest: decodeConquest,
};

export type DatasetName = keyof typeof decoders;
export type Dataset<K extends DatasetName> = ReturnType<(typeof decoders)[K]>;
