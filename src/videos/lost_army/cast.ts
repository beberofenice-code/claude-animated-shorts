// Cast of "The Army That Vanished in the Desert": all original cartoon designs.
import { CharacterAppearance } from "../../characters/types";

export const CAMBYSES: CharacterAppearance = {
  id: "cambyses",
  outfit: "royal_robe",
  outfitColor: "#5a2a72",
  outfitSecondary: "#c8a040",
  outfitAccent: "#f0c850",
  hat: "persian_crown",
  hatColor: "#e2b448",
  facialHair: "beard_chin",
  facialHairColor: "#1e1814",
  heightMeters: 1.84,
};

export const DARIUS: CharacterAppearance = {
  id: "darius",
  outfit: "royal_robe",
  outfitColor: "#2a4a7a",
  outfitSecondary: "#d8b048",
  outfitAccent: "#f2d060",
  hat: "persian_crown",
  hatColor: "#f0c860",
  facialHair: "beard_chin",
  facialHairColor: "#3a2a1c",
  heightMeters: 1.82,
};

const soldierBase = (id: string, tunic: string, cap: string, beard: string): CharacterAppearance => ({
  id,
  outfit: "persian_scale",
  outfitColor: tunic,
  outfitSecondary: "#e8d8b0",
  outfitAccent: "#b8873a",
  hat: "soldier_cap",
  hatColor: cap,
  facialHair: "beard_chin",
  facialHairColor: beard,
  heightMeters: 1.76,
});

export const SOLDIER_HERO = soldierBase("soldier_hero", "#3a6a9a", "#d8c8a0", "#2a1e16");
export const SOLDIER_BUDDY = { ...soldierBase("soldier_buddy", "#a8443a", "#c8b48c", "#3a2618"), heightMeters: 1.8 };
export const SOLDIER_VARIANTS: CharacterAppearance[] = [
  soldierBase("sv0", "#3a6a9a", "#d8c8a0", "#2a1e16"),
  soldierBase("sv1", "#a8443a", "#c8b48c", "#3a2618"),
  soldierBase("sv2", "#5a7a3a", "#e0d0a8", "#1e1612"),
  soldierBase("sv3", "#c88a2a", "#d0c098", "#2e2016"),
];

export const PRIEST: CharacterAppearance = {
  id: "priest",
  outfit: "linen_collar",
  outfitColor: "#f2ede0",
  outfitSecondary: "#2f6fa8",
  outfitAccent: "#e0b040",
  hair: "none",
  heightMeters: 1.7,
};

export const KAPER: CharacterAppearance = {
  id: "egyptologist",
  outfit: "collared_shirt",
  outfitColor: "#c8b88e",
  outfitSecondary: "#8a7a58",
  outfitAccent: "#4a6a8a",
  hat: "wide_brim_hat",
  hatColor: "#d8c49a",
  eyewear: "round_glasses",
  heightMeters: 1.8,
};

export const PETUBASTIS: CharacterAppearance = {
  id: "petubastis",
  outfit: "linen_collar",
  outfitColor: "#f4efe2",
  outfitSecondary: "#c83a2a",
  outfitAccent: "#e8b840",
  hat: "nemes",
  hatColor: "#e8c15a",
  heightMeters: 1.78,
};

export const REBEL: CharacterAppearance = {
  id: "rebel",
  outfit: "linen_collar",
  outfitColor: "#efe6d0",
  outfitSecondary: "#4a7a4a",
  outfitAccent: "#a86a2a",
  hair: "dome_short",
  hairColor: "#1a1410",
  heightMeters: 1.74,
};
export const REBEL_VARIANTS: CharacterAppearance[] = [
  REBEL,
  { ...REBEL, id: "rebel2", outfitSecondary: "#a83a2a", hairColor: "#2a1a10", heightMeters: 1.78 },
  { ...REBEL, id: "rebel3", outfitSecondary: "#2a5a8a", hair: "swept_tuft", heightMeters: 1.7 },
];

export const SCRIBE: CharacterAppearance = {
  id: "scribe",
  outfit: "patterned_robe",
  outfitColor: "#7a5a3a",
  outfitSecondary: "#c8a870",
  outfitAccent: "#e0c060",
  hat: "soldier_cap",
  hatColor: "#e8dcc0",
  facialHair: "beard_chin",
  facialHairColor: "#2a2018",
  heightMeters: 1.68,
};

export const HUNTER_A: CharacterAppearance = {
  id: "hunter_a",
  outfit: "mechanic_jacket",
  outfitColor: "#4a6a4a",
  outfitSecondary: "#e8e4d8",
  outfitAccent: "#e06a2a",
  hat: "campaign_hat",
  hatColor: "#c0a070",
  eyewear: "forehead_sunglasses",
  sunglassTint: "#1a2a3a",
  heightMeters: 1.78,
};

export const HUNTER_B: CharacterAppearance = {
  id: "hunter_b",
  outfit: "collared_shirt",
  outfitColor: "#d86a3a",
  outfitSecondary: "#8a3a1a",
  outfitAccent: "#f0d080",
  hair: "bun",
  hairColor: "#5a3420",
  heightMeters: 1.66,
};

export const ALEXANDER: CharacterAppearance = {
  id: "alexander",
  outfit: "greek_cuirass",
  outfitColor: "#b0262e",
  outfitSecondary: "#f0e8d8",
  outfitAccent: "#d8a848",
  hat: "greek_helmet",
  hatColor: "#c9963e",
  heightMeters: 1.74,
};
