/**
 * Character design spec — locked looks for 3D and 2D rendering.
 * Canonical source: specs/primary/character_art_spec.json
 */

import type { CanonicalLineageId } from "../game/characters/shared/LineageRoster";

export interface CharacterDesign {
  id: string;
  name: string;
  title?: string;
  primaryColor: string;
  accentColor: string;
  secondaryColor?: string;
  webbingColor?: string;
  eyeColors?: string[];
  features: string[];
  portraitPath?: string;
}

const DESIGN_BY_ID: Record<string, CharacterDesign> = {
  "kai-jax": {
    id: "kai-jax" satisfies CanonicalLineageId,
    name: "KAIJAX",
    title: "Memory Hybrid",
    primaryColor: "#1a1a1a",
    accentColor: "#7fff00",
    secondaryColor: "#e07800",
    webbingColor: "#7fff00",
    eyeColors: ["#7fff00", "#00f2ff", "#ffb000"],
    features: ["no_clothes", "charcoal_fur", "lime_webbing", "tri_color_eyes", "tribal_scars", "tail_streaks"],
    portraitPath: "",
  },
  jaxon: {
    id: "jaxon" satisfies CanonicalLineageId,
    name: "JAXON",
    primaryColor: "#0b1020",
    accentColor: "#5dd9ff",
    secondaryColor: "#5dd9ff",
    features: ["tactical_jacket"],
    portraitPath: "",
  },
  kaijax: {
    id: "kaijax" as any,
    name: "KAIJAX",
    primaryColor: "#1a1a1a",
    accentColor: "#7fff00",
    features: ["three_memory_tails", "neon_webbing"],
  },
  borax: {
    id: "borax",
    name: "BORAX",
    title: "The Returning Fang",
    primaryColor: "#20273c",
    accentColor: "#d4a64a",
    secondaryColor: "#d9d9d9",
    features: ["sabertooth_lion", "silver_storm_mane", "ivory_fangs", "dark_robes", "gold_trim", "single_lion_tail"],
    portraitPath: "/images/canon/portraits/borax.webp",
  },
  boryn: {
    id: "boryn" as any,
    name: "BORYN",
    primaryColor: "#1e3a8a",
    accentColor: "#38bdf8",
    features: ["blue_energy", "lupine_armor"],
  },
  voidonus: {
    id: "voidonus" as any,
    name: "VOIDONUS",
    primaryColor: "#4c1d95",
    accentColor: "#000000",
    features: ["dark_energy", "void_cloak"],
  },
};

export function getDesignForFighterId(fighterId: string): CharacterDesign | null {
  return DESIGN_BY_ID[fighterId] ?? null;
}

export function getPortraitPath(fighterId: string): string | null {
  const d = getDesignForFighterId(fighterId);
  return d?.portraitPath && d.portraitPath.length > 0 ? d.portraitPath : null;
}

/** Parse hex color to [r,g,b] in 0..1 */
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace(/^#/, ""), 16);
  return [(n >> 16) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255];
}
