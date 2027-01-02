import { beforeEach, describe, expect, it, vi } from "vitest";
import { CombatState } from "../../game/combat/stateEnums";
import { DUO_TUNING, isCounterReady } from "../../game/combat/duoCombat";
import { counterCandidates, executeCounter } from "../../game/combat/duoRuntime";
import { ENEMY_TIERS } from "../../game/tuning/enemyTuning";
import { useAdventure, type AdventureEnemy } from "./useAdventure";
import { useDuoCombat } from "./useDuoCombat";

const enemy = (overrides: Partial<AdventureEnemy> = {}): AdventureEnemy => ({
  id: "fang-01",
  fighterId: "fang-enforcer",
  tier: "minion1",
  posX: 0,
  posY: 0,
  posZ: 3,
  rotY: Math.PI,
  health: 100,
  maxHealth: 100,
  isAggro: true,
  isAttacking: false,
  isDead: false,
  aiState: "chase",
  telegraphTimer: 0,
  patrolTargetX: 0,
  patrolTargetZ: 0,
  stunTimer: 0,
  ...overrides,
});

beforeEach(() => {
  useAdventure.getState().reset();
  useAdventure.getState().initAdventure("kai-jax", null, "open-world");
});

describe("Adventure Duo runtime", () => {
  it("starts with distinct Kai and Jax master-rig identities", () => {
    const state = useAdventure.getState();
    expect(state.duoEnabled).toBe(true);
    expect(state.player.fighterId).toBe("kai");
    expect(state.partnerHero).toBe("jax");
  });

  it("switches the lead instantly, swaps the partner, and enforces a short cooldown", () => {
    const state = useAdventure.getState();
    expect(state.switchLeadHero()).toBe(true);
    expect(useAdventure.getState().player.fighterId).toBe("jax");
    expect(useAdventure.getState().partnerHero).toBe("kai");
    expect(state.switchLeadHero()).toBe(false);
    for (let frame = 0; frame < 10; frame++) useAdventure.getState().advanceDuoTimers(0.05);
    expect(useAdventure.getState().switchLeadHero()).toBe(true);
    expect(useAdventure.getState().player.fighterId).toBe("kai");
  });

  it("does not allow tag switching while paused, dead, or outside duo mode", () => {
    useAdventure.setState({ isPaused: true });
    expect(useAdventure.getState().switchLeadHero()).toBe(false);
    useAdventure.setState((s) => ({ isPaused: false, player: { ...s.player, health: 0 } }));
    expect(useAdventure.getState().switchLeadHero()).toBe(false);
    useAdventure.getState().reset();
    useAdventure.getState().initAdventure("kaison", null, "open-world");
    expect(useAdventure.getState().duoEnabled).toBe(false);
    expect(useAdventure.getState().switchLeadHero()).toBe(false);
    expect(useAdventure.getState().player.fighterId).toBe("kaison");
  });

  it("clears outgoing attack, movement and armor on a tag without consuming resources", () => {
    const store = useAdventure.getState();
    store.addDuoMeter(32);
    store.playerAttack("heavy");
    store.setSuperArmor(true);
    store.setComboStep(2);
    store.setComboTimer(0.2);
    store.setPlayerVelocity(3, -2);
    store.setPlayerMoving(true, true);
    const before = useAdventure.getState().player;
    expect(before.combatState).toBe(CombatState.ATTACKING);
    expect(store.switchLeadHero()).toBe(true);
    const after = useAdventure.getState();
    expect(after.player).toMatchObject({
      fighterId: "jax", combatState: CombatState.FREE, isAttacking: false,
      attackType: null, attackCooldown: 0, attackTimer: 0, superArmor: false,
      comboStep: 0, comboTimer: 0, velocityX: 0, velocityZ: 0, speed: 0,
      isMoving: false, isRunning: false, health: before.health, stamina: before.stamina,
      posX: before.posX, posZ: before.posZ,
    });
    expect(after.duoMeter).toBe(32);
    expect(after.partnerHero).toBe("kai");
  });

  it("allows armor during an active heavy but never after attack recovery", () => {
    const store = useAdventure.getState();
    store.playerAttack("heavy");
    store.setSuperArmor(true);
    store.damagePlayer(20);
    expect(useAdventure.getState().player.health).toBe(90);
    expect(useAdventure.getState().player.combatState).toBe(CombatState.ATTACKING);
    store.clearAttack();
    expect(useAdventure.getState().player.superArmor).toBe(false);
    store.damagePlayer(20);
    expect(useAdventure.getState().player.health).toBe(70);
    expect(useAdventure.getState().player.combatState).toBe(CombatState.HITSTUN);
  });

  it("rejects stale armor flags in neutral state rather than halving damage", () => {
    const store = useAdventure.getState();
    store.setSuperArmor(true);
    expect(useAdventure.getState().player.combatState).toBe(CombatState.FREE);
    store.damagePlayer(20);
    expect(useAdventure.getState().player.health).toBe(80);
    expect(useAdventure.getState().player.combatState).toBe(CombatState.HITSTUN);
  });

  it("cycles the four elemental forces without leaving an active combo state", () => {
    useAdventure.setState((s) => ({ player: { ...s.player, isAttacking: true, attackType: "light2" } }));
    expect(useAdventure.getState().cycleElement()).toBe("thryxen");
    expect(useAdventure.getState().cycleElement()).toBe("kar-voth");
    expect(useAdventure.getState().cycleElement()).toBe("myrrkai");
    expect(useAdventure.getState().cycleElement()).toBe("pyraxis");
    expect(useAdventure.getState().player.attackType).toBe("light2");
  });

  it("clamps meter and refuses non-positive awards", () => {
    useAdventure.getState().addDuoMeter(82);
    useAdventure.getState().addDuoMeter(50);
    expect(useAdventure.getState().duoMeter).toBe(100);
    useAdventure.getState().addDuoMeter(-10);
    expect(useAdventure.getState().duoMeter).toBe(100);
  });

  it("collects a nearby pizza once, restores health, and overcharges the Duo Meter", () => {
    useAdventure.setState((s) => ({ player: { ...s.player, health: 60 }, nearbyPizzaId: "slice-01" }));
    expect(useAdventure.getState().collectPizzaSlice("slice-01")).toBe(true);
    const state = useAdventure.getState();
    expect(state.player.health).toBe(85);
    expect(state.duoMeter).toBe(35);
    expect(state.collectedPizzaIds).toEqual(["slice-01"]);
    expect(state.nearbyPizzaId).toBeNull();
    expect(state.collectPizzaSlice("slice-01")).toBe(false);
    expect(useAdventure.getState().duoMeter).toBe(35);
  });

  it.each([0.1, 0.9])("pizza rolls only on a live pickup (%s)", roll => {
    const random = vi.spyOn(Math, "random").mockReturnValue(roll);
    try {
      useAdventure.setState(s=>({player:{...s.player,health:90,stamina:20},nearbyPizzaId:"test",isPaused:true}));
      const pick=()=>useAdventure.getState().collectPizzaSlice("test");
      expect(pick()).toBe(false);
      expect(random).not.toHaveBeenCalled();
      useAdventure.setState({isPaused:false});
      expect(pick()).toBe(true);
      const {player,duoBanter}=useAdventure.getState();
      expect(player.health).toBe(100);
      expect(player.stamina).toBe(roll<0.5?60:20);
      expect(player.invulnTimer).toBe(roll<0.5?0:3);
      expect(duoBanter).toContain(roll<0.5?"+40 SP":"3s shield");
      random.mockClear();
      expect(pick()).toBe(false);
      expect(random).not.toHaveBeenCalled();
    } finally {random.mockRestore();}
  });

  it("refuses a pizza that is not the current nearby pickup", () => {
    expect(useAdventure.getState().collectPizzaSlice("not-nearby")).toBe(false);
    expect(useAdventure.getState().player.health).toBe(100);
    expect(useAdventure.getState().duoMeter).toBe(0);
  });

  const duration = ENEMY_TIERS.minion1.telegraphDuration;
  const ready = () => {
    const state = useAdventure.getState();
    return isCounterReady(useDuoCombat.getState(), counterCandidates(state.enemies, state.player));
  };

  it("uses the actual telegraph timing and rejects mashing, including after the window expires", () => {
    useAdventure.getState().spawnEnemies([enemy({ aiState: "telegraph", telegraphTimer: 0.01 })]);
    expect(ready()).toBe(false);
    expect(executeCounter().verdict).toBe("early");
    useAdventure.getState().setEnemyTelegraph("fang-01", duration - 0.1);
    expect(ready()).toBe(false);
    expect(executeCounter().verdict).toBeNull();
    for (let frame = 0; frame < 10; frame++) useAdventure.getState().advanceDuoTimers(0.05);
    expect(ready()).toBe(true);
    useAdventure.getState().setEnemyTelegraph("fang-01", duration);
    expect(ready()).toBe(false);
    expect(executeCounter().verdict).not.toBe("success");
    expect(useAdventure.getState().enemies[0].health).toBe(100);
    expect(useDuoCombat.getState().meter).toBe(0);
  });

  it.each([
    ["behind", { posZ: -3 }],
    ["out of range", { posZ: DUO_TUNING.counterRange + 0.5 }],
    ["already striking", { aiState: "attack" }],
    ["dead", { isDead: true }],
  ] as const)("rejects a telegraph that is %s", (_label, overrides) => {
    useAdventure.getState().spawnEnemies([enemy({ aiState: "telegraph", telegraphTimer: duration - 0.1, ...overrides })]);
    const before = useAdventure.getState().enemies[0];
    expect(ready()).toBe(false);
    expect(executeCounter().verdict).toBe("no-target");
    expect(useAdventure.getState().enemies[0]).toEqual(before);
    expect(useAdventure.getState().duoMeter).toBe(0);
    expect(useAdventure.getState().player.invulnTimer).toBe(0);
  });

  it("confirms a single timed counter with canonical damage, stun, hit-stop, invulnerability and Duo Meter", () => {
    useAdventure.getState().cycleElement(); // pyraxis -> thryxen
    useAdventure.getState().cycleElement(); // thryxen -> kar-voth
    useAdventure.getState().cycleElement(); // kar-voth -> myrrkai
    useAdventure.getState().spawnEnemies([enemy({ aiState: "telegraph", telegraphTimer: duration - 0.1 })]);
    expect(ready()).toBe(true);
    expect(executeCounter().verdict).toBe("success");
    const state = useAdventure.getState();
    const duo = useDuoCombat.getState();
    expect(state.enemies[0].health).toBe(100 - DUO_TUNING.counterDamage);
    expect(state.enemies[0].aiState).toBe("stun");
    expect(state.enemies[0].telegraphTimer).toBe(0);
    expect(state.enemies[0].stunTimer).toBe(DUO_TUNING.counterStunSec);
    expect(state.duoMeter).toBe(DUO_TUNING.meterPerCounter);
    expect(duo.meter).toBe(state.duoMeter);
    expect(duo.countersLanded).toBe(1);
    expect(state.player.invulnTimer).toBe(DUO_TUNING.counterInvulnSec);
    expect(state.player.hitStopTimer).toBe(6 / 60);
    // Repeating the input cannot damage or reward the same interrupted wind-up.
    expect(ready()).toBe(false);
    expect(executeCounter().verdict).toBe("no-target");
    expect(useAdventure.getState().enemies[0].health).toBe(state.enemies[0].health);
    expect(useDuoCombat.getState().countersLanded).toBe(1);
    expect(useDuoCombat.getState().meter).toBe(duo.meter);
  });

  it("requires a full meter and a live target in range for a Duo Finisher", () => {
    useAdventure.getState().spawnEnemies([enemy({ posZ: 12 })]);
    useAdventure.getState().addDuoMeter(100);
    expect(useAdventure.getState().executeDuoFinisher("fang-01")).toBe(false);
    expect(useAdventure.getState().duoMeter).toBe(100);
    useAdventure.getState().setEnemyPos("fang-01", 0, 0, 4);
    expect(useAdventure.getState().executeDuoFinisher("fang-01")).toBe(true);
    const state = useAdventure.getState();
    expect(state.duoMeter).toBe(0);
    expect(state.enemies[0].health).toBe(100 - DUO_TUNING.finisherDamage);
    expect(state.enemies[0].aiState).toBe("stun");
    expect(state.enemies[0].stunTimer).toBeGreaterThanOrEqual(1.2);
    expect(state.player.invulnTimer).toBeGreaterThanOrEqual(DUO_TUNING.finisherInvulnSec);
    expect(state.duoFinisherTargetId).toBe("fang-01");
    expect(state.duoFinisherTimer).toBeGreaterThan(0.9 - 0.01);
  });

  it("cannot mint authoritative finisher meter from a stale adventure mirror", () => {
    useAdventure.getState().spawnEnemies([enemy()]);
    useAdventure.setState({ duoMeter: 100 });
    expect(useDuoCombat.getState().meter).toBe(0);
    expect(useAdventure.getState().executeDuoFinisher("fang-01")).toBe(false);
    expect(useDuoCombat.getState().meter).toBe(0);
    expect(useAdventure.getState().enemies[0].health).toBe(100);
    expect(useAdventure.getState().duoFinisherTimer).toBe(0);
  });

  it("does not allow duplicate finishers while the cinematic is active", () => {
    useAdventure.getState().spawnEnemies([enemy()]);
    useAdventure.getState().addDuoMeter(100);
    expect(useAdventure.getState().executeDuoFinisher("fang-01")).toBe(true);
    useAdventure.getState().addDuoMeter(100);
    expect(useAdventure.getState().executeDuoFinisher("fang-01")).toBe(false);
  });

  it("returns actual applied damage and rejects invalid damage inputs", () => {
    useAdventure.getState().spawnEnemies([enemy()]);
    expect(useAdventure.getState().damageEnemy("fang-01", 25)).toBe(25);
    expect(useAdventure.getState().damageEnemy("fang-01", Number.NaN)).toBe(0);
    expect(useAdventure.getState().damageEnemy("fang-01", -5)).toBe(0);
    expect(useAdventure.getState().enemies[0].health).toBe(75);
  });

  it("launches a confirmed hit into a juggle state and advances the air arc", () => {
    useAdventure.getState().spawnEnemies([enemy()]);
    useAdventure.getState().launchEnemy("fang-01", 0, 1, 6.2, 2.2);
    const launched = useAdventure.getState().enemies[0];
    expect(launched.posY).toBeGreaterThan(0);
    expect(launched.airborneVelocityY).toBe(6.2);
    expect(launched.airborneVelocityZ).toBeGreaterThan(0);
  });
});
