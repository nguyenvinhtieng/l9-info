import type { Lang } from "./i18n";

/** Unified rarity tiers 1..6 (Common → Mythic), plus "bf" (battlefield) and "skin". */
export type Tier = 1 | 2 | 3 | 4 | 5 | 6 | "bf" | "skin";

const TIER_NAMES: Record<string, [string, string]> = {
  1: ["Thường", "Common"],
  2: ["Tinh Anh", "Uncommon"],
  3: ["Hiếm", "Rare"],
  4: ["Anh Hùng", "Epic"],
  5: ["Huyền Thoại", "Legendary"],
  6: ["Thần Thoại", "Mythic"],
  bf: ["Chiến trường", "Battlefield"],
  skin: ["Ngoại hình", "Skin / Event"],
};

/** Items, avatars and artifacts use grades 2..7. */
export const itemTier = (g: number): Tier => (g >= 2 && g <= 7 ? ((g - 1) as Tier) : 1);
/** Mounts use 1..6, 8 = battlefield, anything else = skin/event. */
export const vehicleTier = (g: number): Tier => (g >= 1 && g <= 6 ? (g as Tier) : g === 8 ? "bf" : "skin");

export const tierName = (t: Tier, lang: Lang) => TIER_NAMES[t][lang === "vi" ? 0 : 1];

export const ITEM_GRADES = [7, 6, 5, 4, 3, 2];
export const VEHICLE_GRADES = [6, 5, 4, 3, 2, 1, 8, 0];

const MOB_GRADES: Record<number, [string, string]> = {
  1: ["Thường", "Normal"],
  2: ["Tinh anh", "Elite"],
  3: ["Named", "Named"],
  4: ["Boss", "Boss"],
  5: ["World Boss", "World Boss"],
  6: ["Guild Boss", "Guild Boss"],
};
export const mobGradeName = (g: number, lang: Lang) => MOB_GRADES[g]?.[lang === "vi" ? 0 : 1] ?? `G${g}`;
export const MOB_GRADE_IDS = [1, 2, 3, 4, 5, 6];
