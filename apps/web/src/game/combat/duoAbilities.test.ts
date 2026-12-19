import { beforeEach, describe, expect, it } from "vitest";
import {
  COUNTER_ABILITIES,
  DUO_FINISHER_ABILITY,
  ELEMENT_PRESENTATION,
  SIGNATURE_ABILITIES,
  allDisplayedAbilities,
  counterAbilityFor,
  elementDisplayName,
  signatureAbilityFor,
} from "./duoAbilities";
import {
  DUO_TUNING,
  ELEMENTAL_FORCES,
  ELEMENT_PROFILES,
  attemptCounter,
  initialDuoState,
  registerAttackHit,
  tickDuo,
  tryFinisher,
} from "./duoCombat";
import { useAdventure } from "../../lib/stores/useAdventure";
import { useDuoCombat } from "../../lib/stores/useDuoCombat";

const GODS = ["Pyraxis", "Thryxen", "Kar-Voth", "Myrr'Kai"];

describe("duo presentation layers: divine source / element display / character ability", () => {
  it("HUD element names are EMBER, STORM, FERAL, MEMORY; internal ids are unchanged", () => {
    expect(ELEMENTAL_FORCES).toEqual(["pyraxis", "thryxen", "kar-voth", "myrrkai"]);
    expect(ELEMENTAL_FORCES.map(elementDisplayName)).toEqual(["EMBER", "STORM", "FERAL", "MEMORY"]);
    expect(ELEMENTAL_FORCES.map((f) => ELEMENT_PROFILES[f].label)).toEqual(["EMBER", "STORM", "FERAL", "MEMORY"]);
    expect(ELEMENTAL_FORCES.map((f) => ELEMENT_PRESENTATION[f].divineSource)).toEqual(GODS);
  });

  it("no player-facing element or ability name is a god's name", () => {
    const shown = [
      ...ELEMENTAL_FORCES.map((f) => ELEMENT_PROFILES[f].label),
      ...allDisplayedAbilities().map((a) => a.name),
    ];
    for (const name of shown) for (const god of GODS) expect(name).not.toContain(god);
  });

  it("each brother has his own signature per element, all distinct", () => {
    expect(signatureAbilityFor("kai", "pyraxis").name).toBe("Ember Fang");
    expect(signatureAbilityFor("kai", "thryxen").name).toBe("Arc Weaver");
    expect(signatureAbilityFor("kai", "kar-voth").name).toBe("Silken Guillotine");
    expect(signatureAbilityFor("kai", "myrrkai").name).toBe("Phantom Thread");
    expect(signatureAbilityFor("jax", "pyraxis").name).toBe("Thunderfire Rush");
    expect(signatureAbilityFor("jax", "thryxen").name).toBe("Stormbreaker");
    expect(signatureAbilityFor("jax", "kar-voth").name).toBe("Savage Blitz");
    expect(signatureAbilityFor("jax", "myrrkai").name).toBe("Afterimage Fang");
    const ids = allDisplayedAbilities().map((a) => a.id);
    const names = allDisplayedAbilities().map((a) => a.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
    expect(counterAbilityFor("kai").name).toBe("Memory Reversal");
    expect(counterAbilityFor("jax").name).toBe("Flash Reversal");
    expect(DUO_FINISHER_ABILITY.name).toBe("Twin Fang Cataclysm");
  });

  it("only abilities backed by a runtime action are displayable (no ultimates yet)", () => {
    const all = allDisplayedAbilities();
    expect(all).toHaveLength(8 + 2 + 1);
    expect(all.filter((a) => a.kind === "signature")).toHaveLength(8);
    expect(all.filter((a) => a.kind === "counter")).toHaveLength(2);
    expect(all.filter((a) => a.kind === "finisher")).toEqual([DUO_FINISHER_ABILITY]);
    const names = all.map((a) => a.name);
    for (const unbacked of ["Phantom Dominion", "Storm Sovereign", "Crown of Remembrance", "First Fang Judgment"]) {
      expect(names).not.toContain(unbacked);
    }
  });
});

describe("executed ability feedback follows the real action", () => {
  it("a connected skill attack records the active brother's signature for the active element", () => {
    const kai = { ...initialDuoState("kai"), element: "myrrkai" as const };
    expect(registerAttackHit(kai, "S", 1).state.lastAbility).toBe("Phantom Thread");
    const jax = { ...initialDuoState("jax"), element: "thryxen" as const };
    expect(registerAttackHit(jax, "S", 1).state.lastAbility).toBe("Stormbreaker");
  });

  it("light/heavy hits and whiffs do not claim a signature ability", () => {
    const s = initialDuoState("kai");
    expect(registerAttackHit(s, "L", 1).state.lastAbility).toBeNull();
    expect(registerAttackHit(s, "H", 1).state.lastAbility).toBeNull();
    expect(registerAttackHit(s, "S", 0).state.lastAbility).toBeNull();
  });

  it("damage, meter and element mechanics are unchanged by naming", () => {
    for (const partner of ["kai", "jax"] as const) {
      for (const element of ELEMENTAL_FORCES) {
        const base = { ...initialDuoState(partner), element };
        const r = registerAttackHit(base, "S", 1);
        expect(r.element).toBe(ELEMENT_PROFILES[element]);
        expect(r.damageMultiplier).toBeGreaterThan(0);
      }
    }
  });

  it("a successful counter shows that brother's reversal; a whiff shows none", () => {
    const open = [{ id: "e", distance: 2, telegraphTimer: 0.6, telegraphDuration: 0.72 }];
    expect(attemptCounter(initialDuoState("kai"), open).state.lastAbility).toBe("Memory Reversal");
    expect(attemptCounter(initialDuoState("jax"), open).state.lastAbility).toBe("Flash Reversal");
    expect(attemptCounter(initialDuoState("kai"), []).state.lastAbility).toBeNull();
  });

  it("the single finisher shows Twin Fang Cataclysm and the feedback expires", () => {
    const fired = tryFinisher({ ...initialDuoState(), meter: DUO_TUNING.meterMax }).state;
    expect(fired.lastAbility).toBe("Twin Fang Cataclysm");
    expect(tickDuo(fired, DUO_TUNING.feedbackSec * 2).lastAbility).toBeNull();
  });
});

describe("element-switch banter uses display name + the brother's ability", () => {
  beforeEach(() => {
    useAdventure.getState().reset();
    useDuoCombat.getState().reset("kai");
  });

  it("cycling as Kai announces the element and Kai's signature, never the god", () => {
    useAdventure.setState({ duoEnabled: true, activeElement: "pyraxis" });
    useDuoCombat.getState().setElement("pyraxis");
    const next = useAdventure.getState().cycleElement();
    const banter = useAdventure.getState().duoBanter ?? "";
    expect(banter).toBe(`${ELEMENT_PROFILES[next].label} · ${SIGNATURE_ABILITIES.kai[next].name}`);
    for (const god of GODS) expect(banter).not.toContain(god);
    expect(COUNTER_ABILITIES.kai.kind).toBe("counter");
  });
});

describe("command list (tutorial) stays in sync with real abilities", () => {
  it("shows the live signature, counter and finisher names and live stamina costs", async () => {
    const { buildTrainingMoves } = await import("../../components/game/MoveListOverlay");
    const { MOVES } = await import("./moveData");
    const jaxStorm = buildTrainingMoves("jax", "thryxen");
    const names = jaxStorm.map((m) => m.name);
    expect(names).toContain("Stormbreaker (STORM)");
    expect(names).toContain("Flash Reversal");
    expect(names).toContain("Twin Fang Cataclysm");
    expect(jaxStorm.find((m) => m.command === "L")?.stamina).toBe(MOVES.skill.staminaCost);
    for (const stale of ["Memory Burst", "Ultimate: Rift End", "Dash Attack"]) expect(names).not.toContain(stale);
    const generic = buildTrainingMoves().map((m) => m.name);
    expect(generic).toContain("Signature Ability");
    for (const name of [...names, ...generic]) for (const god of GODS) expect(name).not.toContain(god);
  });
});
