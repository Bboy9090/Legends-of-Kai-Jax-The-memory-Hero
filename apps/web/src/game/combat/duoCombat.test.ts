import { describe, expect, it } from "vitest";
import {
  DUO_METER_MAX,
  DUO_TUNING,
  ELEMENTAL_COMBAT_PROFILES,
  ELEMENTAL_FORCES,
  addDuoMeter,
  attackTokenFor,
  attemptCounter,
  comboDamageMultiplier,
  initialDuoState,
  isCounterWindowOpen,
  isFinisherReady,
  isTargetInFrontArc,
  matchComboString,
  nextElementalForce,
  registerAttackHit,
  registerPlayerHit,
  resolveDuoPair,
  switchElement,
  tagSwap,
  tickDuo,
  tryFinisher,
} from "./duoCombat";

describe("duo combat: combo strings", () => {
  it("maps adventure attack types to tokens and rejects unknown ones", () => {
    expect(attackTokenFor("light1")).toBe("L");
    expect(attackTokenFor("light3")).toBe("L");
    expect(attackTokenFor("heavy")).toBe("H");
    expect(attackTokenFor("uppercut")).toBe("H");
    expect(attackTokenFor("skill")).toBe("S");
    expect(attackTokenFor(null)).toBeNull();
    expect(attackTokenFor("taunt")).toBeNull();
  });

  it("recognises the most specific string and nothing for unrelated sequences", () => {
    expect(matchComboString(["L", "L", "L", "H"])?.id).toBe("rising-breaker");
    expect(matchComboString(["L", "L", "L"])?.id).toBe("triple-strike");
    expect(matchComboString(["H", "L", "L", "S"])?.id).toBe("force-burst");
    expect(matchComboString(["L", "H", "S"])?.id).toBe("guard-crush");
    expect(matchComboString(["L", "H"])).toBeNull();
    expect(matchComboString([])).toBeNull();
  });

  it("grows combo damage per hit, capped", () => {
    expect(comboDamageMultiplier(0)).toBe(1);
    expect(comboDamageMultiplier(5)).toBeCloseTo(1.15);
    expect(comboDamageMultiplier(1000)).toBe(DUO_TUNING.comboDamageCap);
    expect(comboDamageMultiplier(-3)).toBe(1);
  });

  it("completes Triple Strike on the third light hit, then resets the sequence", () => {
    let s = initialDuoState("jax"); // jax: no damage multiplier, cleaner numbers
    s = { ...s, element: "thryxen" }; // thryxen: x1 damage
    s = registerAttackHit(s, "L", 1).state;
    s = registerAttackHit(s, "L", 1).state;
    const third = registerAttackHit(s, "L", 1);
    expect(third.comboString?.name).toBe("Triple Strike");
    expect(third.damageMultiplier).toBeCloseTo(comboDamageMultiplier(2) * 1.15);
    expect(third.state.sequence).toEqual([]);
    expect(third.state.lastString).toBe("Triple Strike");
    expect(third.state.comboCount).toBe(3);
  });

  it("a whiff (0 hits) changes nothing", () => {
    const s = initialDuoState();
    const r = registerAttackHit(s, "L", 0);
    expect(r.state).toBe(s);
    expect(r.damageMultiplier).toBe(1);
  });

  it("combo drops after the decay time and when the player is hit", () => {
    let s = registerAttackHit(initialDuoState(), "L", 2).state;
    expect(s.comboCount).toBe(2);
    s = tickDuo(s, DUO_TUNING.comboDropSec - 0.01);
    expect(s.comboCount).toBe(2);
    s = tickDuo(s, 0.02);
    expect(s.comboCount).toBe(0);
    expect(s.sequence).toEqual([]);

    const hitDuring = registerPlayerHit(registerAttackHit(initialDuoState(), "L", 1).state);
    expect(hitDuring.comboCount).toBe(0);
  });

  it("ignores bad tick deltas", () => {
    const s = registerAttackHit(initialDuoState(), "L", 1).state;
    expect(tickDuo(s, Number.NaN)).toBe(s);
    expect(tickDuo(s, -1)).toBe(s);
  });
});

describe("duo combat: elemental forces", () => {
  it("has exactly four forces and applies each profile", () => {
    expect(ELEMENTAL_FORCES).toEqual(["pyraxis", "thryxen", "kar-voth", "myrrkai"]);
    const kai = initialDuoState("kai");
    expect(registerAttackHit({ ...kai, element: "pyraxis" }, "H", 1).damageMultiplier).toBeCloseTo(1.15 * 1.25);
    expect(registerAttackHit({ ...kai, element: "thryxen" }, "H", 1).element.stunBonusSec).toBeGreaterThan(0);
    expect(registerAttackHit({ ...kai, element: "kar-voth" }, "H", 1).element.chainFraction).toBeGreaterThan(0);
    expect(registerAttackHit({ ...kai, element: "myrrkai" }, "H", 1).element.knockback).toBeGreaterThan(0);
  });

  it("cycles live, respects the cooldown, and rejects a no-op or unknown target", () => {
    const s = initialDuoState();
    const first = switchElement(s);
    expect(first.switched).toBe(true);
    expect(first.state.element).toBe("thryxen");

    const blocked = switchElement(first.state, "myrrkai");
    expect(blocked.switched).toBe(false);
    expect(blocked.state.element).toBe("thryxen");

    const ready = tickDuo(first.state, DUO_TUNING.elementCooldownSec);
    expect(switchElement(ready, "myrrkai").state.element).toBe("myrrkai");
    expect(switchElement(ready, "thryxen").switched).toBe(false);
    expect(switchElement(ready, "plasma" as never).switched).toBe(false);
  });
});

describe("duo combat: overhead counters", () => {
  const duration = 0.72; // minion1 wind-up

  it("opens only in the final part of the wind-up; Jax's window is wider", () => {
    expect(isCounterWindowOpen({ telegraphTimer: 0.1, telegraphDuration: duration }, "kai")).toBe(false);
    expect(isCounterWindowOpen({ telegraphTimer: 0.5, telegraphDuration: duration }, "kai")).toBe(true);
    expect(isCounterWindowOpen({ telegraphTimer: duration, telegraphDuration: duration }, "kai")).toBe(false);
    // 0.30s in: 0.42s left. Closed for Kai (0.38), open for Jax (0.50).
    expect(isCounterWindowOpen({ telegraphTimer: 0.3, telegraphDuration: duration }, "kai")).toBe(false);
    expect(isCounterWindowOpen({ telegraphTimer: 0.3, telegraphDuration: duration }, "jax")).toBe(true);
    expect(isCounterWindowOpen({ telegraphTimer: 0, telegraphDuration: 0 }, "jax")).toBe(false);
  });

  it("succeeds on the nearest open enemy and builds meter", () => {
    const r = attemptCounter(initialDuoState(), [
      { id: "far", distance: 4, telegraphTimer: 0.6, telegraphDuration: duration },
      { id: "near", distance: 2, telegraphTimer: 0.6, telegraphDuration: duration },
      { id: "early", distance: 1, telegraphTimer: 0.05, telegraphDuration: duration },
    ]);
    expect(r.verdict).toBe("success");
    expect(r.targetId).toBe("near");
    expect(r.state.meter).toBe(DUO_TUNING.meterPerCounter);
    expect(r.state.countersLanded).toBe(1);
    expect(r.state.counterLockout).toBe(0);
  });

  it("mistimed or empty presses whiff and lock out mashing", () => {
    const early = attemptCounter(initialDuoState(), [
      { id: "a", distance: 2, telegraphTimer: 0.05, telegraphDuration: duration },
    ]);
    expect(early.verdict).toBe("early");
    expect(early.targetId).toBeNull();
    expect(early.state.meter).toBe(0);

    const mashed = attemptCounter(early.state, [
      { id: "a", distance: 2, telegraphTimer: 0.6, telegraphDuration: duration },
    ]);
    expect(mashed.verdict).toBeNull();
    expect(mashed.targetId).toBeNull();

    const outOfRange = attemptCounter(initialDuoState(), [
      { id: "a", distance: DUO_TUNING.counterRange + 0.1, telegraphTimer: 0.6, telegraphDuration: duration },
    ]);
    expect(outOfRange.verdict).toBe("no-target");
    expect(attemptCounter(initialDuoState(), []).verdict).toBe("no-target");
  });
});

describe("duo combat: tag team and finisher", () => {
  it("swaps partners, grants a one-hit assist bonus, and enforces cooldown", () => {
    const swapped = tagSwap(initialDuoState("kai"));
    expect(swapped.swapped).toBe(true);
    expect(swapped.state.partner).toBe("jax");
    expect(tagSwap(swapped.state).swapped).toBe(false);

    const s = { ...swapped.state, element: "thryxen" as const };
    const assisted = registerAttackHit(s, "L", 1);
    expect(assisted.damageMultiplier).toBeCloseTo(DUO_TUNING.tagAssistDamageBonus);
    expect(assisted.state.tagAssistTimer).toBe(0);
    expect(registerAttackHit(assisted.state, "L", 1).damageMultiplier).toBeLessThan(DUO_TUNING.tagAssistDamageBonus);

    const ready = tickDuo(swapped.state, DUO_TUNING.tagCooldownSec);
    expect(tagSwap(ready).state.partner).toBe("kai");
  });

  it("the meter is shared across a swap and capped", () => {
    let s = initialDuoState("kai");
    for (let i = 0; i < 40; i += 1) s = registerAttackHit(s, "L", 2).state;
    expect(s.meter).toBe(DUO_TUNING.meterMax);
    const swapped = tagSwap(s).state;
    expect(swapped.meter).toBe(DUO_TUNING.meterMax);
  });

  it("finisher fires only with a full meter and empties it", () => {
    const empty = tryFinisher(initialDuoState());
    expect(empty.fired).toBe(false);

    const almost = { ...initialDuoState(), meter: DUO_TUNING.meterMax - 1 };
    expect(isFinisherReady(almost)).toBe(false);
    expect(tryFinisher(almost).fired).toBe(false);

    const full = { ...initialDuoState(), meter: DUO_TUNING.meterMax };
    const r = tryFinisher(full);
    expect(r.fired).toBe(true);
    expect(r.state.meter).toBe(0);
    expect(r.state.finishersFired).toBe(1);
    expect(r.state.lastString).toBe("Kai-Jax Fusion Finisher");
  });
});

describe("duo combat: pair identity, element cycling, and arc checks", () => {
  it("resolves the merged Kai/Jax identity to two separate master-rig leads", () => {
    expect(resolveDuoPair("kai-jax")).toEqual({ enabled: true, leadHero: "kai", partnerHero: "jax" });
    expect(resolveDuoPair("jax")).toEqual({ enabled: true, leadHero: "jax", partnerHero: "kai" });
    expect(resolveDuoPair("kai")).toEqual({ enabled: true, leadHero: "kai", partnerHero: "jax" });
  });

  it("does not silently convert unrelated roster identities into the duo", () => {
    expect(resolveDuoPair("kaison")).toEqual({ enabled: false, leadHero: "kaison", partnerHero: "jax" });
  });

  it("clamps Duo Meter and rejects non-finite or negative awards", () => {
    expect(addDuoMeter(92, 18)).toBe(DUO_METER_MAX);
    expect(addDuoMeter(10, -20)).toBe(10);
    expect(addDuoMeter(10, Number.NaN)).toBe(10);
    expect(addDuoMeter(Number.NaN, 8)).toBe(8);
  });

  it("cycles all four canonical elemental forces in order", () => {
    expect(nextElementalForce("pyraxis")).toBe("thryxen");
    expect(nextElementalForce("thryxen")).toBe("kar-voth");
    expect(nextElementalForce("kar-voth")).toBe("myrrkai");
    expect(nextElementalForce("myrrkai")).toBe("pyraxis");
  });

  it("keeps each elemental modifier distinct and bounded", () => {
    expect(ELEMENTAL_COMBAT_PROFILES.pyraxis.damageMultiplier).toBeGreaterThan(1);
    expect(ELEMENTAL_COMBAT_PROFILES.pyraxis.healOnHitFraction).toBeGreaterThan(0);
    expect(ELEMENTAL_COMBAT_PROFILES.thryxen.parryWindowBonusSeconds).toBeGreaterThan(0);
    expect(ELEMENTAL_COMBAT_PROFILES["kar-voth"].chainFraction).toBeGreaterThan(0);
    expect(ELEMENTAL_COMBAT_PROFILES.myrrkai.duoMeterMultiplier).toBeGreaterThan(1);
    for (const profile of Object.values(ELEMENTAL_COMBAT_PROFILES)) {
      expect(profile.damageMultiplier).toBeGreaterThan(0);
      expect(profile.duoMeterMultiplier).toBeGreaterThan(0);
      expect(profile.healOnHitFraction).toBeGreaterThanOrEqual(0);
      expect(profile.healOnHitFraction).toBeLessThanOrEqual(0.1);
    }
  });

  it("accepts targets in front and rejects behind, outside-range, and degenerate targets", () => {
    const actor = { posX: 0, posZ: 0, rotY: 0 };
    expect(isTargetInFrontArc(actor, { posX: 0, posZ: 3 }, 4)).toBe(true);
    expect(isTargetInFrontArc(actor, { posX: 0, posZ: -3 }, 4)).toBe(false);
    expect(isTargetInFrontArc(actor, { posX: 0, posZ: 5 }, 4)).toBe(false);
    expect(isTargetInFrontArc(actor, { posX: 0, posZ: 0 }, 4)).toBe(false);
  });
});
