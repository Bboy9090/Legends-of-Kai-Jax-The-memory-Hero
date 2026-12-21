import { GOD_SPIRIT_MODELS, GOD_SYMBOL_MODELS, type SabertoothGodId } from "../assets/modelRegistry";

/**
 * Battle invocations of the First Sabertooth Gods (non-playable beast spirits).
 *
 * - Elemental invocation (a fighter's "special"): the fighter's ancestral echo god rises behind
 *   the arena, Manifest then Recede.
 * - Fusion ignition (an "ultimate"): all four gods manifest together and their four canonical
 *   symbols burn in as a ring above the arena.
 *
 * Echo gods follow the bloodlines in the canon digest: Boryn the sabertooth tiger carries
 * Pyraxis (the Bloodward Titan, sabertooth tiger); Borax the storm-maned sabertooth lion carries
 * Thryxen (the Storm Sovereign, sabertooth lion); Kai-Jax, the memory hero with three tails,
 * carries Myrr'Kai (the Memory Eater, three tails). Every other sabertooth being carries
 * Kar-Voth, the First Fang.
 */
export const GOD_ORDER: readonly SabertoothGodId[] = ["karVoth", "thryxen", "pyraxis", "myrrKai"];

const ECHO_GOD: Record<string, SabertoothGodId> = {
  boryn: "pyraxis",
  borax: "thryxen",
  "kai-jax": "myrrKai",
  kaijax: "myrrKai",
  kai_jax: "myrrKai",
};

export function echoGodFor(fighterId: string | null | undefined): SabertoothGodId {
  return ECHO_GOD[(fighterId ?? "").toLowerCase()] ?? "karVoth";
}

export type AttackKind = "punch" | "kick" | "special" | "ultimate" | null;

export interface Invocation {
  kind: "elemental" | "fusion";
  gods: readonly SabertoothGodId[];
  symbols: boolean;
  /** Seconds the spirits stay on stage (Manifest, hold, Recede). */
  duration: number;
}

/** What a newly started player attack invokes, if anything. */
export function invocationFor(attack: AttackKind, fighterId: string | null | undefined, reduceMotion = false): Invocation | null {
  if (attack === "ultimate") {
    return { kind: "fusion", gods: GOD_ORDER, symbols: true, duration: reduceMotion ? 2.2 : 3.2 };
  }
  if (attack === "special") {
    return { kind: "elemental", gods: [echoGodFor(fighterId)], symbols: false, duration: reduceMotion ? 1.6 : 2.4 };
  }
  return null;
}

/** Every GLB an invocation can need, for preloading when a battle mounts. */
export function invocationAssetUrls(): string[] {
  return [...GOD_ORDER.map((g) => GOD_SPIRIT_MODELS[g]), ...GOD_ORDER.map((g) => GOD_SYMBOL_MODELS[g])];
}
