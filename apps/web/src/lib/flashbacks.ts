import { GOD_SPIRIT_MODELS } from "../assets/modelRegistry";

/**
 * Flashback scenes (ancestral memory). Non-playable: the Four Gods appear only as elemental
 * beast spirits (GOD_SPIRIT_MODELS in assets/modelRegistry.ts), never as fighters.
 *
 * Canon source for "When the Gods Still Had Bodies": franchise bible, Volume I — Bloodward
 * (Bloodward_Ulgorr_Canon_R2), Prologue digest: Ulgorr responds to conflict over living,
 * contradictory memories by seeking centralised control of remembrance; the Four Gods divide
 * their embodied authority into bloodlines and forces rather than claiming a final sovereign
 * victory (Kar-Voth gold motion, Thryxen storm and restraint, Pyraxis protective heat,
 * Myrr'Kai surviving memory thread); the sleeping Architect and the empty-centred crown remain
 * warnings. The bible marks the intermediate prologue events as needing a complete reading, so
 * captions stay within that digest and add no new events.
 */
export type GodId = keyof typeof GOD_SPIRIT_MODELS;
export type ApparitionClip = "Idle" | "Manifest" | "Surge" | "Recede" | "Witness";

export interface FlashbackBeat {
  id: string;
  eyebrow: string;
  caption: string;
  /** God in focus (Manifest, then Surge), or "all" for the whole circle. */
  focus: GodId | "all";
  /** Clip for the whole circle when focus is "all", and for the gods not in focus otherwise. */
  circleClip: ApparitionClip;
}

export interface Flashback {
  id: string;
  title: string;
  source: string;
  beats: readonly FlashbackBeat[];
}

export const GODS_STILL_HAD_BODIES: Flashback = {
  id: "gods-still-had-bodies",
  title: "When the Gods Still Had Bodies",
  source: "Bloodward · Prologue",
  beats: [
    { id: "memory", eyebrow: "Before the bloodlines", caption: "When the gods still had bodies, memory was alive, and it contradicted itself.", focus: "all", circleClip: "Witness" },
    { id: "ulgorr", eyebrow: "The first hunger", caption: "Ulgorr wanted one owner for all remembrance.", focus: "all", circleClip: "Idle" },
    { id: "pyraxis", eyebrow: "Pyraxis", caption: "Protective heat.", focus: "pyraxis", circleClip: "Witness" },
    { id: "thryxen", eyebrow: "Thryxen", caption: "Storm, and restraint.", focus: "thryxen", circleClip: "Witness" },
    { id: "kar-voth", eyebrow: "Kar-Voth", caption: "Gold motion.", focus: "karVoth", circleClip: "Witness" },
    { id: "myrr-kai", eyebrow: "Myrr'Kai", caption: "The thread of memory that survives.", focus: "myrrKai", circleClip: "Witness" },
    { id: "division", eyebrow: "No final sovereign", caption: "The Four Gods did not claim victory. They divided their embodied authority into bloodlines and forces.", focus: "all", circleClip: "Recede" },
    { id: "warning", eyebrow: "What remains", caption: "The sleeping Architect and a crown with an empty centre remain as warnings.", focus: "all", circleClip: "Recede" },
  ],
};

export const FLASHBACKS: Record<string, Flashback> = { [GODS_STILL_HAD_BODIES.id]: GODS_STILL_HAD_BODIES };

export const DEFAULT_FLASHBACK_ID = GODS_STILL_HAD_BODIES.id;

/** Clip a given god plays on a beat. */
export function clipFor(beat: FlashbackBeat, god: GodId): ApparitionClip {
  if (beat.focus === "all") return beat.circleClip;
  return beat.focus === god ? "Manifest" : beat.circleClip;
}

/** Pure navigation: returns the next beat index, or null when the flashback is finished. */
export function nextBeat(flashback: Flashback, index: number): number | null {
  return index + 1 < flashback.beats.length ? index + 1 : null;
}

export function previousBeat(index: number): number {
  return Math.max(0, index - 1);
}
