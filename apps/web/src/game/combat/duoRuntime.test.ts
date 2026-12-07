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
      enemy("winding", 2, 0, { aiState: "telegraph", telegraphTimer: telegraphDuration - 0.1 }),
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
      enemy("winding", 2, 0, { aiState: "telegraph", telegraphTimer: 0.05 }),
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

    // A full meter with nobody in range still fires (and is spent).
    useDuoCombat.setState({ meter: DUO_TUNING.meterMax });
    useAdventure.getState().setPlayerPos(-30, 0, -30);
    expect(executeFinisher()).toEqual({ fired: true, hitIds: [] });
  });
});
