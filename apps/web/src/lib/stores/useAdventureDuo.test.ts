import { beforeEach, describe, expect, it, vi } from "vitest";
import { DUO_TUNING } from "../../game/combat/duoCombat";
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

  it("opens a timed counter window only for a telegraph in the player's forward arc", () => {
    useAdventure.getState().spawnEnemies([enemy({ aiState: "telegraph" })]);
    expect(useAdventure.getState().startParryWindow()).toBe(true);
    expect(useAdventure.getState().parryWindowTimer).toBeGreaterThan(0);
    for (let frame = 0; frame < 10; frame++) useAdventure.getState().advanceDuoTimers(0.05);
    expect(useAdventure.getState().parryWindowTimer).toBe(0);
  });

  it("rejects a counter window when the telegraph is behind the player", () => {
    useAdventure.getState().spawnEnemies([enemy({ posZ: -3, aiState: "telegraph" })]);
    expect(useAdventure.getState().startParryWindow()).toBe(false);
    expect(useAdventure.getState().parryWindowTimer).toBe(0);
  });

  it("resolves a timed counter into real enemy damage, stun, slow motion, and Duo Meter", () => {
    useAdventure.getState().cycleElement(); // pyraxis -> thryxen
    useAdventure.getState().cycleElement(); // thryxen -> kar-voth
    useAdventure.getState().cycleElement(); // kar-voth -> myrrkai
    useAdventure.getState().spawnEnemies([enemy({ aiState: "telegraph" })]);
    expect(useAdventure.getState().startParryWindow()).toBe(true);
    expect(useAdventure.getState().resolveParry("fang-01", 4)).toBe(true);
    const state = useAdventure.getState();
    expect(state.enemies[0].health).toBeCloseTo(100 - 13 * 0.95, 5);
    expect(state.enemies[0].aiState).toBe("stun");
    expect(state.enemies[0].stunTimer).toBeGreaterThan(0.8);
    expect(state.duoMeter).toBeCloseTo(24.3, 5);
    expect(state.player.timeScale).toBe(0.24);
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
