import { beforeEach, describe, expect, it } from "vitest";
import { useAdventure, type AdventureEnemy } from "../../lib/stores/useAdventure";
import { useDuoCombat } from "../../lib/stores/useDuoCombat";
import { ENEMY_TIERS } from "../tuning/enemyTuning";
import { DUO_TUNING } from "./duoCombat";
import { applyDuoAttackHits, executeCounter, executeFinisher } from "./duoRuntime";

function enemy(id: string, posX: number, posZ = 0, extra: Partial<AdventureEnemy> = {}): AdventureEnemy {
  return {
    id, fighterId: "rift-drone", tier: "minion1", posX, posY: 0, posZ,
    rotY: 0, health: 100, maxHealth: 100, isAggro: true,
    isAttacking: false, isDead: false, aiState: "chase",
    telegraphTimer: 0, patrolTargetX: 0, patrolTargetZ: 0, stunTimer: 0,
    ...extra,
  };
}
const hp = (id: string) => useAdventure.getState().enemies.find((e) => e.id === id)!.health;
const get = (id: string) => useAdventure.getState().enemies.find((e) => e.id === id)!;
const telegraphDuration = ENEMY_TIERS.minion1.telegraphDuration;

describe("duo runtime against the real adventure store", () => {
  beforeEach(() => {
    useAdventure.getState().reset();
    useAdventure.setState({ duoEnabled: true });
    useDuoCombat.getState().reset("jax"); // jax: x1 damage, keeps numbers readable
    useDuoCombat.setState({ element: "thryxen" }); // thryxen: x1 damage
  });

  it("an attack damages only enemies in range and builds the combo + meter", () => {
    useAdventure.getState().spawnEnemies([enemy("near", 2), enemy("far", 20)]);
    const out = applyDuoAttackHits(10, "light1", 4);
    expect(out.hitIds).toEqual(["near"]);
    expect(hp("near")).toBe(90);
    expect(hp("far")).toBe(100);
    expect(useDuoCombat.getState().comboCount).toBe(1);
    expect(useDuoCombat.getState().meter).toBeGreaterThan(0);
  });

  it("a whiff leaves enemies and duo state untouched", () => {
    useAdventure.getState().spawnEnemies([enemy("far", 20)]);
    const out = applyDuoAttackHits(10, "light1", 4);
    expect(out.hitIds).toEqual([]);
    expect(hp("far")).toBe(100);
    expect(useDuoCombat.getState().comboCount).toBe(0);
  });

  it("does not award damage, combo, meter, or healing when the encounter rejects a hit", () => {
    useAdventure.getState().spawnEnemies([enemy("guarded", 2)]);
    useAdventure.setState((s) => ({
      player: { ...s.player, health: 50 },
      encounterDamageHandler: () => 0,
    }));
    useDuoCombat.setState({ element: "pyraxis" });
    const before = useDuoCombat.getState().meter;
    const out = applyDuoAttackHits(10, "uppercut", 4);
    expect(out.hitIds).toEqual([]);
    expect(out.damageById).toEqual({});
    expect(hp("guarded")).toBe(100);
    expect(get("guarded").airborneVelocityY).toBeUndefined();
    expect(useAdventure.getState().player.health).toBe(50);
    expect(useDuoCombat.getState().comboCount).toBe(0);
    expect(useDuoCombat.getState().meter).toBe(before);
  });

  it("counts actual connected hits, including a mixed accepted/rejected encounter", () => {
    useAdventure.getState().spawnEnemies([enemy("accepted", 2), enemy("guarded", 3)]);
    useAdventure.setState({ encounterDamageHandler: (id, amount) => {
      if (id !== "accepted") return 0;
      useAdventure.setState((s) => ({ enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, health: e.health - amount } : e) }));
      return amount;
    } });
    const out = applyDuoAttackHits(10, "light1", 4);
    expect(out.hitIds).toEqual(["accepted"]);
    expect(out.damageById).toEqual({ accepted: 10 });
    expect(hp("accepted")).toBe(90);
    expect(hp("guarded")).toBe(100);
    expect(useDuoCombat.getState().comboCount).toBe(1);
  });

  it("does not report rejected chain damage as a connected hit", () => {
    useAdventure.getState().spawnEnemies([enemy("a", 2), enemy("b", 4.5)]);
    useDuoCombat.setState({ element: "kar-voth" });
    useAdventure.setState({ encounterDamageHandler: (id, amount) => id === "a" ? amount : 0 });
    const out = applyDuoAttackHits(10, "light1", 3);
    expect(out.hitIds).toEqual(["a"]);
    expect(out.chain).toBeNull();
  });

  it("rejects invalid or zero base damage without awarding combat state", () => {
    useAdventure.getState().spawnEnemies([enemy("near", 2)]);
    for (const amount of [0, -1, Number.NaN, Infinity]) {
      expect(applyDuoAttackHits(amount, "light1", 4).hitIds).toEqual([]);
    }
    expect(hp("near")).toBe(100);
    expect(useDuoCombat.getState().comboCount).toBe(0);
    expect(useDuoCombat.getState().meter).toBe(0);
  });

  it("each element applies its own side effect", () => {
    useAdventure.getState().spawnEnemies([enemy("a", 2), enemy("b", 4.5)]);

    useDuoCombat.setState({ element: "thryxen" });
    applyDuoAttackHits(10, "light1", 3);
    expect(get("a").stunTimer).toBeGreaterThan(0.3);

    useDuoCombat.setState({ element: "myrrkai" });
    applyDuoAttackHits(10, "light1", 3);
    expect(get("a").posX).toBeGreaterThan(2);

    useAdventure.getState().reset();
    useAdventure.getState().spawnEnemies([enemy("a", 2), enemy("b", 4.5)]);
    useDuoCombat.setState({ element: "kar-voth", comboCount: 0, sequence: [] });
    const out = applyDuoAttackHits(10, "light1", 3);
    expect(out.hitIds).toEqual(["a"]);
    expect(out.chain?.id).toBe("b");
    expect(hp("b")).toBeLessThan(100);
  });

  it("Triple Strike lands on the third connected light hit", () => {
    useAdventure.getState().spawnEnemies([enemy("a", 2)]);
    applyDuoAttackHits(6, "light1", 4);
    applyDuoAttackHits(7, "light2", 4);
    expect(applyDuoAttackHits(10, "light3", 4).comboString).toBe("Triple Strike");
  });

  it("a timed counter cancels the wind-up, damages and stuns the enemy", () => {
    useAdventure.getState().spawnEnemies([
      enemy("winding", 0, 2, { aiState: "telegraph", telegraphTimer: telegraphDuration - 0.1 }),
    ]);
    const before = useAdventure.getState().player.health;
    const r = executeCounter();
    expect(r.verdict).toBe("success");
    const e = get("winding");
    expect(e.aiState).not.toBe("telegraph");
    expect(e.telegraphTimer).toBe(0);
    expect(e.stunTimer).toBeCloseTo(DUO_TUNING.counterStunSec);
    expect(e.health).toBe(100 - DUO_TUNING.counterDamage);
    expect(useAdventure.getState().player.invulnTimer).toBeGreaterThan(0);
    expect(useAdventure.getState().player.health).toBe(before);
  });

  it("an early counter does nothing to the enemy and locks out the button", () => {
    useAdventure.getState().spawnEnemies([
      enemy("winding", 0, 2, { aiState: "telegraph", telegraphTimer: 0.05 }),
    ]);
    expect(executeCounter().verdict).toBe("early");
    const e = get("winding");
    expect(e.aiState).toBe("telegraph");
    expect(e.health).toBe(100);
    expect(useDuoCombat.getState().counterLockout).toBeGreaterThan(0);
  });

  it("a counter with no enemy winding up whiffs", () => {
    useAdventure.getState().spawnEnemies([enemy("idle", 2)]);
    expect(executeCounter().verdict).toBe("no-target");
    expect(hp("idle")).toBe(100);
  });

  it("does not mutate the encounter projection or award a rejected scripted counter", () => {
    useAdventure.getState().spawnEnemies([enemy("guard", 0, 2, { aiState: "telegraph", telegraphTimer: telegraphDuration - 0.1 })]);
    let calls = 0;
    useAdventure.setState({
      encounterDamageHandler: () => { throw new Error("generic damage cannot interrupt scripted encounters"); },
      encounterCounterHandler: () => { calls++; return 0; },
    });
    const before = useAdventure.getState().enemies[0];
    expect(executeCounter().verdict).toBe("no-target");
    expect(calls).toBe(1);
    expect(get("guard")).toEqual(before);
    expect(useAdventure.getState().duoMeter).toBe(0);
    expect(useAdventure.getState().player.invulnTimer).toBe(0);
    expect(useDuoCombat.getState().countersLanded).toBe(0);
    expect(useDuoCombat.getState().comboCount).toBe(0);
  });

  it.each(["paused", "dead", "finisher"])("suppresses counter entirely while %s", condition => {
    useAdventure.getState().spawnEnemies([enemy("winding", 0, 2, { aiState: "telegraph", telegraphTimer: telegraphDuration - 0.1 })]);
    if (condition === "paused") useAdventure.setState({ isPaused: true });
    if (condition === "dead") useAdventure.setState(s => ({ player: { ...s.player, health: 0 } }));
    if (condition === "finisher") useAdventure.setState({ duoFinisherTimer: 1 });
    const before = useAdventure.getState().enemies[0];
    expect(executeCounter().verdict).toBeNull();
    expect(get("winding")).toEqual(before);
    expect(useDuoCombat.getState().lastCounter).toBeNull();
    expect(useDuoCombat.getState().counterLockout).toBe(0);
    expect(useAdventure.getState().duoMeter).toBe(0);
  });

  it("the finisher needs a full meter, then hits every enemy in range once", () => {
    useAdventure.getState().spawnEnemies([enemy("a", 2), enemy("b", -3), enemy("far", 20)]);
    expect(executeFinisher()).toEqual({ fired: false, hitIds: [] });
    expect(hp("a")).toBe(100);

    useDuoCombat.setState({ meter: DUO_TUNING.meterMax });
    const fin = executeFinisher();
    expect(fin.fired).toBe(true);
    expect(fin.hitIds.sort()).toEqual(["a", "b"]);
    expect(hp("a")).toBe(100 - DUO_TUNING.finisherDamage);
    expect(hp("b")).toBe(100 - DUO_TUNING.finisherDamage);
    expect(hp("far")).toBe(100);
    expect(useDuoCombat.getState().meter).toBe(0);

    // A full meter with nobody in range still fires once the cinematic timer clears (and is spent).
    useAdventure.setState({ duoFinisherTimer: 0 });
    useDuoCombat.setState({ meter: DUO_TUNING.meterMax });
    useAdventure.getState().setPlayerPos(-30, 0, -30);
    expect(executeFinisher()).toEqual({ fired: true, hitIds: [] });
    expect(useDuoCombat.getState().meter).toBe(0);
  });

  it("reports only accepted finisher hits and never mutates director-owned reactions", () => {
    useAdventure.getState().spawnEnemies([
      enemy("guarded", 2, 0, { aiState: "telegraph", telegraphTimer: 0.4, isAttacking: true }),
      enemy("accepted", 3, 0, { aiState: "chase" }),
    ]);
    useAdventure.setState({ encounterDamageHandler: (id, amount) => {
      if (id !== "accepted") return 0;
      useAdventure.setState(s => ({ enemies: s.enemies.map(e => e.id === id ? {
        ...e, health: e.health - amount, aiState: "retreat",
      } : e) }));
      return amount;
    } });
    useDuoCombat.setState({ meter: DUO_TUNING.meterMax });
    const result = executeFinisher({ targetId: "guarded" });
    expect(result).toEqual({ fired: true, hitIds: ["accepted"] });
    expect(get("guarded")).toMatchObject({ health: 100, aiState: "telegraph", telegraphTimer: 0.4, isAttacking: true });
    expect(get("accepted")).toMatchObject({ health: 40, aiState: "retreat", stunTimer: 0 });
    expect(useAdventure.getState().duoFinisherTargetId).toBe("accepted");
    expect(useDuoCombat.getState().meter).toBe(0);
  });

  it("rejects the finisher without spending meter when paused, dead, outside duo mode, or mid-cinematic", () => {
    useAdventure.getState().spawnEnemies([enemy("a", 2)]);
    useDuoCombat.setState({ meter: DUO_TUNING.meterMax });

    useAdventure.setState({ isPaused: true });
    expect(executeFinisher()).toEqual({ fired: false, hitIds: [] });
    expect(useDuoCombat.getState().meter).toBe(DUO_TUNING.meterMax);

    useAdventure.setState((s) => ({ isPaused: false, player: { ...s.player, health: 0 } }));
    expect(executeFinisher()).toEqual({ fired: false, hitIds: [] });
    expect(useDuoCombat.getState().meter).toBe(DUO_TUNING.meterMax);

    useAdventure.setState((s) => ({ duoEnabled: false, player: { ...s.player, health: 100 } }));
    expect(executeFinisher()).toEqual({ fired: false, hitIds: [] });
    expect(useDuoCombat.getState().meter).toBe(DUO_TUNING.meterMax);

    useAdventure.setState({ duoEnabled: true, duoFinisherTimer: 0.4 });
    expect(executeFinisher()).toEqual({ fired: false, hitIds: [] });
    expect(useDuoCombat.getState().meter).toBe(DUO_TUNING.meterMax);
  });
});
