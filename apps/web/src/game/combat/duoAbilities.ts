/**
 * Duo combat presentation layer: the names players see.
 *
 * Three separate layers of the same universe (owner direction, 2026-12-12):
 *  1. Divine source: the First Sabertooth gods (Pyraxis, Thryxen, Kar-Voth,
 *     Myrr'Kai). Lore, trials and transformations only; never a HUD chip or a
 *     move name.
 *  2. Element display name: EMBER / STORM / FERAL / MEMORY. Short HUD label.
 *  3. Character ability: what Kai or Jax actually executes while channeling
 *     that element.
 *
 * Internal ids (`ElementalForce`), damage, cooldowns and resistances live in
 * duoCombat.ts and are NOT changed by this file.
 *
 * Every name here maps to an implemented runtime action:
 *  - signature ability = the existing skill attack (token "S", key L / C,
 *    pad B, touch ABILITY) of the active brother in the active element;
 *  - counter ability   = the existing overhead counter (executeCounter);
 *  - duo finisher      = the single finisher authority (executeFinisher).
 * Names for moves that do not exist yet (per-brother ultimates and the other
 * Kai-Jax unified moves) are deliberately NOT listed here; add them only with
 * the move that backs them.
 */
import type { DuoPartner, ElementalForce } from "./duoCombat";

export type ElementDisplayName = "EMBER" | "STORM" | "FERAL" | "MEMORY";

export interface ElementPresentation {
  /** Short HUD label. */
  displayName: ElementDisplayName;
  /** Divine origin, for lore surfaces only. */
  divineSource: "Pyraxis" | "Thryxen" | "Kar-Voth" | "Myrr'Kai";
}

export const ELEMENT_PRESENTATION: Readonly<Record<ElementalForce, ElementPresentation>> = Object.freeze({
  pyraxis: Object.freeze({ displayName: "EMBER", divineSource: "Pyraxis" }),
  thryxen: Object.freeze({ displayName: "STORM", divineSource: "Thryxen" }),
  "kar-voth": Object.freeze({ displayName: "FERAL", divineSource: "Kar-Voth" }),
  myrrkai: Object.freeze({ displayName: "MEMORY", divineSource: "Myrr'Kai" }),
});

export type AbilityKind = "signature" | "counter" | "finisher";

export interface DuoAbility {
  id: string;
  name: string;
  kind: AbilityKind;
  description: string;
}

function ability(id: string, name: string, kind: AbilityKind, description: string): DuoAbility {
  return Object.freeze({ id, name, kind, description });
}

/** Signature ability = the brother's skill attack while channeling each element. */
export const SIGNATURE_ABILITIES: Readonly<Record<DuoPartner, Readonly<Record<ElementalForce, DuoAbility>>>> =
  Object.freeze({
    kai: Object.freeze({
      pyraxis: ability("kai-ember-fang", "Ember Fang", "signature", "Ignited close-range slash"),
      thryxen: ability("kai-arc-weaver", "Arc Weaver", "signature", "Electrified web-chain attack"),
      "kar-voth": ability("kai-silken-guillotine", "Silken Guillotine", "signature", "Four-limb descending strike"),
      myrrkai: ability("kai-phantom-thread", "Phantom Thread", "signature", "Memory-web binding attack"),
    }),
    jax: Object.freeze({
      pyraxis: ability("jax-thunderfire-rush", "Thunderfire Rush", "signature", "Ignited acceleration attack"),
      thryxen: ability("jax-stormbreaker", "Stormbreaker", "signature", "High-velocity electrical impact"),
      "kar-voth": ability("jax-savage-blitz", "Savage Blitz", "signature", "Rapid predatory combo"),
      myrrkai: ability("jax-afterimage-fang", "Afterimage Fang", "signature", "Memory-echo strike"),
    }),
  });

export const COUNTER_ABILITIES: Readonly<Record<DuoPartner, DuoAbility>> = Object.freeze({
  kai: ability("kai-memory-reversal", "Memory Reversal", "counter", "Precision counterattack"),
  jax: ability("jax-flash-reversal", "Flash Reversal", "counter", "Lightning-speed counterattack"),
});

/** The single Kai-Jax duo finisher (see duoRuntime.executeFinisher). */
export const DUO_FINISHER_ABILITY: DuoAbility =
  ability("kaijax-twin-fang-cataclysm", "Twin Fang Cataclysm", "finisher", "Combined brotherhood assault");

export function elementDisplayName(element: ElementalForce): ElementDisplayName {
  return ELEMENT_PRESENTATION[element].displayName;
}

export function signatureAbilityFor(partner: DuoPartner, element: ElementalForce): DuoAbility {
  return SIGNATURE_ABILITIES[partner][element];
}

export function counterAbilityFor(partner: DuoPartner): DuoAbility {
  return COUNTER_ABILITIES[partner];
}

/** Every ability name the game can display; each one is backed by a runtime action. */
export function allDisplayedAbilities(): DuoAbility[] {
  return [
    ...Object.values(SIGNATURE_ABILITIES.kai),
    ...Object.values(SIGNATURE_ABILITIES.jax),
    COUNTER_ABILITIES.kai,
    COUNTER_ABILITIES.jax,
    DUO_FINISHER_ABILITY,
  ];
}
