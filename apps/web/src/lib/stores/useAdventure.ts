import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA, assertAshblockStoryHero, assertAshblockStoryWave, ashblockWaveCleared } from "../../game/world/zones/AshblockHeights/AshblockStoryContext";
import { create } from "zustand";
import { CombatState } from "../../game/combat/stateEnums";
import { MISSION6_ID, freshMission6Memories, isMemoryInRange, unlockMission6Memories, type TrappedMemory } from "../mission6";
import { STAMINA_CONFIG } from "../../game/tuning/adventureTuning";
import type { CampaignNodeId } from "./useRunner";
import {
  addDuoMeter as clampDuoMeter,
  DUO_METER_PER_COUNTER,
  DUO_METER_PER_PIZZA,
  ELEMENTAL_COMBAT_PROFILES,
  nextElementalForce,
  resolveDuoPair,
  isTargetInFrontArc,
  type DuoHeroId,
  type ElementalForce,
} from "../../game/combat/duoCombat";
import { executeFinisher } from "../../game/combat/duoRuntime";
import { signatureAbilityFor } from "../../game/combat/duoAbilities";
import { useDuoCombat } from "./useDuoCombat";
import { launchAirborne } from "../../game/combat/airborneJuggle";

export interface AdventurePlayerState {
  fighterId: string;
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  velocityX: number;
  velocityZ: number;
  speed: number;
  isMoving: boolean;
  isRunning: boolean;
  isCombat: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  combo: number;
  isAttacking: boolean;
  attackType: "light1" | "light2" | "light3" | "heavy" | "uppercut" | "skill" | "punch" | "kick" | "special" | "ultimate" | null;
  attackCooldown: number;
  attackTimer: number;

  combatState: CombatState;
  comboStep: number;
  comboTimer: number;
  dodgeTimer: number;
  invulnTimer: number;
  hitStunTimer: number;
  hitStopTimer: number;
  staminaRegenDelay: number;
  autoTargetId: string | null;
  superArmor: boolean;
  screenShake: number;
  timeScale: number;
  impactFlash: string | null;
}

export type EnemyAIState = "idle" | "patrol" | "chase" | "telegraph" | "attack" | "retreat" | "stun";

export interface AdventureEnemy {
  id: string;
  fighterId: string;
  tier: "minion1" | "minion2" | "boss1" | "boss2";
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  health: number;
  maxHealth: number;
  isAggro: boolean;
  isAttacking: boolean;
  isDead: boolean;
  aiState: EnemyAIState;
  telegraphTimer: number;
  patrolTargetX: number;
  patrolTargetZ: number;
  stunTimer: number;
  airborneVelocityX?: number;
  airborneVelocityY?: number;
  airborneVelocityZ?: number;
}

export interface DedicatedCivilian {
  id: string;
  health: number;
  maxHealth: number;
  posX: number;
  posY: number;
  posZ: number;
}
export interface ObjectiveState {
  status: "UNINITIALIZED" | "ACTIVE" | "FAILED" | "VICTORY";
  civilianRegistry: DedicatedCivilian[];
  memoryRescues: TrappedMemory[];
  milestones: {
    stalkerIntercepted: boolean;
    generalDefeated: boolean;
    chaseTargetEscaped: boolean;
  };
}
const freshObjectives = (missionId: string | null): ObjectiveState => ({
  status: missionId ? "ACTIVE" : "UNINITIALIZED",
  civilianRegistry: missionId === "story_act1_m5" ? [
    { id: "civ_01", health: 100, maxHealth: 100, posX: -5, posY: 0, posZ: 10 },
    { id: "civ_02", health: 100, maxHealth: 100, posX: -8, posY: 0, posZ: 12 },
  ] : [],
  memoryRescues: freshMission6Memories(missionId),
  milestones: { stalkerIntercepted: false, generalDefeated: false, chaseTargetEscaped: false },
});

interface AdventureState {
  objectives: ObjectiveState;
  damageCivilian: (id: string, amount: number) => void;
  rescueMemory: (id: TrappedMemory["id"]) => boolean;
  markChaseTargetEscaped: () => void;
  player: AdventurePlayerState;
  enemies: AdventureEnemy[];
  /** Scripted encounter damage authority; rendering snapshots are not simulation. */
  encounterDamageHandler: ((id: string, amount: number, heavy: boolean) => number) | null;
  encounterLaunchHandler: ((id: string, directionX: number, directionZ: number, verticalVelocity: number, horizontalSpeed: number) => void) | null;
  duoEnabled: boolean;
  partnerHero: DuoHeroId;
  duoMeter: number;
  activeElement: ElementalForce;
  collectedPizzaIds: string[];
  nearbyPizzaId: string | null;
  duoBanter: string | null;
  duoBanterTimer: number;
  parryWindowTimer: number;
  tagSwitchCooldown: number;
  tagSwitchTimer: number;
  duoFinisherTimer: number;
  duoFinisherTargetId: string | null;
  missionId: string | null;
  arenaId: string;
  waveCount: number;
  enemiesDefeated: number;
  isPaused: boolean;
  /** When set, open-world uses scripted district encounters instead of infinite waves */
  roamDistrictId: CampaignNodeId | null;
  /** Bumps when starting a new district patrol (spawner resets) */
  roamSessionId: number;
  encounterIndex: number;
  /** All encounters in district cleared */
  districtCompleted: boolean;
  /** Between scripted encounters: partial restore (checkpoint) */
  checkpointBetweenEncounters: boolean;

  setPlayerPos: (x: number, y: number, z: number) => void;
  setPlayerRot: (rotY: number) => void;
  setPlayerVelocity: (vx: number, vz: number) => void;
  setPlayerMoving: (moving: boolean, running: boolean) => void;
  setPlayerCombat: (combat: boolean) => void;
  playerAttack: (type: AdventurePlayerState["attackType"]) => void;
  clearAttack: () => void;
  damagePlayer: (amount: number) => void;
  healPlayer: (amount: number) => void;
  useStamina: (amount: number) => boolean;
  regenStamina: (amount: number) => void;
  setCombatState: (state: CombatState) => void;
  setComboStep: (step: number) => void;
  setComboTimer: (time: number) => void;
  setDodgeTimer: (time: number) => void;
  setInvulnTimer: (time: number) => void;
  setHitStunTimer: (time: number) => void;
  setHitStopTimer: (time: number) => void;
  setStaminaRegenDelay: (time: number) => void;
  setAutoTargetId: (id: string | null) => void;
  setSuperArmor: (val: boolean) => void;
  triggerScreenShake: (intensity: number) => void;
  triggerTimeScale: (scale: number, duration: number) => void;
  triggerImpactFlash: (color: string) => void;
  addDuoMeter: (amount: number) => void;
  switchLeadHero: () => boolean;
  cycleElement: () => ElementalForce;
  setDuoBanter: (message: string | null, duration?: number) => void;
  advanceDuoTimers: (delta: number) => void;
  setNearbyPizza: (id: string | null) => void;
  collectPizzaSlice: (id: string) => boolean;
  startParryWindow: () => boolean;
  resolveParry: (enemyId: string, maxDistance: number) => boolean;
  executeDuoFinisher: (targetId: string) => boolean;

  spawnEnemies: (enemies: AdventureEnemy[]) => void;
  damageEnemy: (id: string, amount: number, heavy?: boolean) => number;
  launchEnemy: (id: string, directionX: number, directionZ: number, verticalVelocity?: number, horizontalSpeed?: number) => void;
  setEnemyAggro: (id: string, aggro: boolean) => void;
  setEnemyPos: (id: string, x: number, y: number, z: number) => void;
  setEnemyAttacking: (id: string, attacking: boolean) => void;
  setEnemyAIState: (id: string, aiState: EnemyAIState) => void;
  setEnemyTelegraph: (id: string, timer: number) => void;
  setEnemyStun: (id: string, timer: number) => void;
  removeEnemy: (id: string) => void;

  initAdventure: (characterId: string, missionId: string | null, arenaId: string) => void;
  /** Phase 5: district-based roam (scripted encounters) */
  startDistrictRoam: (districtId: CampaignNodeId, characterId: string) => void;
  applyDistrictCheckpoint: () => void;
  togglePause: () => void;
  reset: () => void;
  retryMission: () => void;
}

const defaultPlayer: AdventurePlayerState = {
  fighterId: "kai-jax",
  posX: 0,
  posY: 0,
  posZ: 0,
  rotY: 0,
  velocityX: 0,
  velocityZ: 0,
  speed: 0,
  isMoving: false,
  isRunning: false,
  isCombat: false,
  health: 100,
  maxHealth: 100,
  stamina: STAMINA_CONFIG.max,
  maxStamina: STAMINA_CONFIG.max,
  combo: 0,
  isAttacking: false,
  attackType: null,
  attackCooldown: 0,
  attackTimer: 0,

  combatState: CombatState.FREE,
  comboStep: 0,
  comboTimer: 0,
  dodgeTimer: 0,
  invulnTimer: 0,
  hitStunTimer: 0,
  hitStopTimer: 0,
  staminaRegenDelay: 0,
  autoTargetId: null,
  superArmor: false,
  screenShake: 0,
  timeScale: 1.0,
  impactFlash: null,
};

export const useAdventure = create<AdventureState>((set, get) => ({
  player: { ...defaultPlayer },
  enemies: [],
  encounterDamageHandler: null,
  encounterLaunchHandler: null,
  duoEnabled: false,
  partnerHero: "jax",
  duoMeter: 0,
  activeElement: "pyraxis",
  collectedPizzaIds: [],
  nearbyPizzaId: null,
  duoBanter: null,
  duoBanterTimer: 0,
  parryWindowTimer: 0,
  tagSwitchCooldown: 0,
  tagSwitchTimer: 0,
  duoFinisherTimer: 0,
  duoFinisherTargetId: null,
  missionId: null,
  objectives: freshObjectives(null),
  damageCivilian: (id, amount) => set(s => ({
    objectives: s.objectives.status !== "ACTIVE" || s.missionId !== "story_act1_m5" ? s.objectives : {
      ...s.objectives,
      civilianRegistry: s.objectives.civilianRegistry.map(c =>
        c.id === id ? { ...c, health: Math.max(0, c.health - Math.max(0, amount)) } : c),
    },
  })),
  rescueMemory: (id) => {
    const s = get();
    const memory = s.objectives.memoryRescues.find(node => node.id === id);
    if (s.missionId !== MISSION6_ID || s.objectives.status !== "ACTIVE" ||
        s.isPaused || s.player.health <= 0 || !memory || !memory.unlocked ||
        memory.rescued || !isMemoryInRange(memory, s.player.posX, s.player.posZ)) return false;
    set(state => ({
      objectives: {
        ...state.objectives,
        memoryRescues: state.objectives.memoryRescues.map(node =>
          node.id === id ? { ...node, rescued: true } : node),
      },
    }));
    return true;
  },
  markChaseTargetEscaped: () => set(s => ({
    objectives: s.missionId !== "story_act1_m4" || s.objectives.status !== "ACTIVE" ? s.objectives : {
      ...s.objectives,
      milestones: { ...s.objectives.milestones, chaseTargetEscaped: true },
    },
  })),
  arenaId: "open-world",
  waveCount: 0,
  enemiesDefeated: 0,
  isPaused: false,
  roamDistrictId: null,
  roamSessionId: 0,
  encounterIndex: 0,
  districtCompleted: false,
  checkpointBetweenEncounters: true,

  setPlayerPos: (x, y, z) =>
    set((s) => ({ player: { ...s.player, posX: x, posY: y, posZ: z } })),

  setPlayerRot: (rotY) =>
    set((s) => ({ player: { ...s.player, rotY } })),

  setPlayerVelocity: (vx, vz) => {
    const speed = Math.sqrt(vx * vx + vz * vz);
    set((s) => ({
      player: { ...s.player, velocityX: vx, velocityZ: vz, speed },
    }));
  },

  setPlayerMoving: (isMoving, isRunning) =>
    set((s) => ({ player: { ...s.player, isMoving, isRunning } })),

  setPlayerCombat: (isCombat) =>
    set((s) => ({ player: { ...s.player, isCombat } })),

  playerAttack: (type) =>
    set((s) => ({
      player: {
        ...s.player,
        isAttacking: true,
        attackType: type,
        combatState: CombatState.ATTACKING,
      },
    })),

  clearAttack: () =>
    set((s) => ({
      player: {
        ...s.player,
        isAttacking: false,
        attackType: null,
        attackCooldown: 0,
        combatState: CombatState.FREE,
      },
    })),

  damagePlayer: (amount) => {
    const p = get().player;
    // @ts-ignore - Avoid circular dependency if useRunner is not imported yet, 
    // but we can check the trainingSession flag via the global runner store if needed 
    // or just pass it in. For now, let's assume we can get it.
    const { trainingSession } = (typeof window !== "undefined" ? (window as any).runnerStore?.getState() : null) || { trainingSession: false };
    
    if (p.invulnTimer > 0 || trainingSession) return;
    if (p.superArmor) {
      set((s) => ({
        player: { ...s.player, health: Math.max(0, s.player.health - amount * 0.5) },
      }));
      return;
    }
    set((s) => ({
      player: {
        ...s.player,
        health: Math.max(0, s.player.health - amount),
        combatState: CombatState.HITSTUN,
        hitStunTimer: 0.3,
        isAttacking: false,
        attackType: null,
      },
    }));
  },

  healPlayer: (amount) =>
    set((s) => ({
      player: {
        ...s.player,
        health: Math.min(s.player.maxHealth, s.player.health + amount),
      },
    })),

  useStamina: (amount) => {
    const s = get();
    const cur = s.player.stamina;
    // @ts-ignore
    const { trainingSession } = (typeof window !== "undefined" ? (window as any).runnerStore?.getState() : null) || { trainingSession: false };
    
    if (trainingSession) return true; // Infinite stamina in training
    if (cur < amount) return false;
    set((s) => ({
      player: {
        ...s.player,
        stamina: Math.max(0, s.player.stamina - amount),
        staminaRegenDelay: STAMINA_CONFIG.regenDelay,
      },
    }));
    return true;
  },

  regenStamina: (amount) =>
    set((s) => ({
      player: {
        ...s.player,
        stamina: Math.min(s.player.maxStamina, s.player.stamina + amount),
      },
    })),

  setCombatState: (combatState) =>
    set((s) => ({ player: { ...s.player, combatState } })),

  setComboStep: (comboStep) =>
    set((s) => ({ player: { ...s.player, comboStep } })),

  setComboTimer: (comboTimer) =>
    set((s) => ({ player: { ...s.player, comboTimer } })),

  setDodgeTimer: (dodgeTimer) =>
    set((s) => ({ player: { ...s.player, dodgeTimer } })),

  setInvulnTimer: (invulnTimer) =>
    set((s) => ({ player: { ...s.player, invulnTimer } })),

  setHitStunTimer: (hitStunTimer) =>
    set((s) => ({ player: { ...s.player, hitStunTimer } })),

  setHitStopTimer: (hitStopTimer) =>
    set((s) => ({ player: { ...s.player, hitStopTimer } })),

  setStaminaRegenDelay: (staminaRegenDelay) =>
    set((s) => ({ player: { ...s.player, staminaRegenDelay } })),

  setAutoTargetId: (autoTargetId) =>
    set((s) => ({ player: { ...s.player, autoTargetId } })),

  setSuperArmor: (superArmor) =>
    set((s) => ({ player: { ...s.player, superArmor } })),

  triggerScreenShake: (intensity) =>
    set((s) => ({ player: { ...s.player, screenShake: intensity } })),

  triggerTimeScale: (scale, duration) => {
    set((s) => ({ player: { ...s.player, timeScale: scale } }));
    setTimeout(() => {
      set((s) => ({ player: { ...s.player, timeScale: 1.0 } }));
    }, duration * 1000);
  },

  triggerImpactFlash: (color) => {
    set((s) => ({ player: { ...s.player, impactFlash: color } }));
    setTimeout(() => {
      set((s) => ({ player: { ...s.player, impactFlash: null } }));
    }, 150);
  },

  addDuoMeter: (amount) => set((s) => {
    if (!s.duoEnabled) return s;
    const meter = useDuoCombat.getState().addMeter(amount);
    return { duoMeter: meter };
  }),

  switchLeadHero: () => {
    const s = get();
    if (!s.duoEnabled || s.isPaused || s.player.health <= 0 ||
        s.tagSwitchCooldown > 0 || s.duoFinisherTimer > 0) return false;
    const current = s.player.fighterId === "jax" ? "jax" : "kai";
    const next = s.partnerHero;
    useDuoCombat.getState().setPartner(next);
    set({
      player: { ...s.player, fighterId: next, isAttacking: false, attackType: null, combatState: CombatState.FREE },
      partnerHero: current,
      tagSwitchCooldown: 0.48,
      tagSwitchTimer: 0.34,
      duoBanter: next === "jax"
        ? "JAX: My turn. Try not to fall behind."
        : "KAI: Stay close. I have the opening.",
      duoBanterTimer: 2.6,
    });
    get().triggerImpactFlash(ELEMENTAL_COMBAT_PROFILES[s.activeElement].color);
    return true;
  },

  cycleElement: () => {
    const s = get();
    if (!s.duoEnabled || s.isPaused || s.player.health <= 0) return s.activeElement;
    const next = nextElementalForce(useDuoCombat.getState().element);
    useDuoCombat.getState().setElement(next);
    set({
      activeElement: next,
      // Player-facing: element display name + the active brother's own ability, never the god's name.
      duoBanter: ELEMENTAL_COMBAT_PROFILES[next].label + " · " +
        signatureAbilityFor(s.player.fighterId === "jax" ? "jax" : "kai", next).name,
      duoBanterTimer: 1.6,
    });
    get().triggerImpactFlash(ELEMENTAL_COMBAT_PROFILES[next].color);
    return next;
  },

  setDuoBanter: (message, duration = 2.8) => set({
    duoBanter: message,
    duoBanterTimer: message ? Math.max(0, duration) : 0,
  }),

  advanceDuoTimers: (delta) => {
    const dt = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.05) : 0;
    if (dt === 0) return;
    useDuoCombat.getState().tick(dt);
    const duoState = useDuoCombat.getState();
    set((s) => {
      const duoBanterTimer = Math.max(0, s.duoBanterTimer - dt);
      const duoFinisherTimer = Math.max(0, s.duoFinisherTimer - dt);
      return {
        activeElement: duoState.element,
        duoMeter: duoState.meter,
        duoBanterTimer,
        duoBanter: duoBanterTimer <= 0 ? null : s.duoBanter,
        parryWindowTimer: Math.max(0, s.parryWindowTimer - dt),
        tagSwitchCooldown: Math.max(0, s.tagSwitchCooldown - dt),
        tagSwitchTimer: Math.max(0, s.tagSwitchTimer - dt),
        duoFinisherTimer,
        duoFinisherTargetId: duoFinisherTimer <= 0 ? null : s.duoFinisherTargetId,
      };
    });
  },

  setNearbyPizza: (id) => set((s) => ({
    nearbyPizzaId: id && !s.collectedPizzaIds.includes(id) ? id : null,
  })),

  collectPizzaSlice: (id) => {
    const s = get();
    if (!s.duoEnabled || s.isPaused || s.player.health <= 0 ||
        s.nearbyPizzaId !== id || s.collectedPizzaIds.includes(id)) return false;
    // Keep the existing health + Duo award. Roll only after a valid pickup.
    const p = s.player;
    const hp = Math.min(25, p.maxHealth - p.health);
    const stamina = p.stamina < p.maxStamina && Math.random() < 0.5
      ? Math.min(40, p.maxStamina - p.stamina) : 0;
    const duo = useDuoCombat.getState();
    const before = duo.meter;
    const nextMeter = duo.addMeter(DUO_METER_PER_PIZZA);
    const guard = stamina ? 0 : (Math.random() < 0.5 ? 2 : 3);
    const reward = [hp ? "+" + hp + " HP" : "HP full",
      stamina ? "+" + Math.round(stamina) + " SP" : guard + "s shield",
      nextMeter > before ? "+" + Math.round(nextMeter - before) + " Duo" : "Duo full"];
    set((current) => ({
      player: { ...current.player, health: p.health + hp,
        stamina: p.stamina + stamina, invulnTimer: Math.max(p.invulnTimer, guard) },
      duoMeter: nextMeter,
      collectedPizzaIds: [...current.collectedPizzaIds, id],
      nearbyPizzaId: null,
      duoBanter: "Pizza  ·  " + reward.join("  ·  "),
      duoBanterTimer: 3.1,
    }));
    return true;
  },

  startParryWindow: () => {
    const s = get();
    if (s.isPaused || s.player.health <= 0 || s.parryWindowTimer > 0) return false;
    const inFront = s.enemies.some((enemy) =>
      !enemy.isDead &&
      (enemy.aiState === "telegraph" || enemy.aiState === "attack") &&
      isTargetInFrontArc(s.player, enemy, 6.2),
    );
    if (!inFront) {
      get().setDuoBanter("WAIT FOR THE RED / GOLD TELEGRAPH", 1.15);
      return false;
    }
    const profile = ELEMENTAL_COMBAT_PROFILES[s.activeElement];
    set({ parryWindowTimer: 0.24 + profile.parryWindowBonusSeconds });
    return true;
  },

  resolveParry: (enemyId, maxDistance) => {
    const s = get();
    const target = s.enemies.find((enemy) => enemy.id === enemyId && !enemy.isDead);
    if (!target || s.parryWindowTimer <= 0 ||
        (target.aiState !== "telegraph" && target.aiState !== "attack") ||
        !isTargetInFrontArc(s.player, target, maxDistance)) return false;
    const profile = ELEMENTAL_COMBAT_PROFILES[s.activeElement];
    const applied = s.damageEnemy(enemyId, 13 * profile.damageMultiplier, true);
    if (applied <= 0) return false;
    set((current) => ({
      parryWindowTimer: 0,
      enemies: current.encounterDamageHandler ? current.enemies : current.enemies.map((enemy) =>
        enemy.id === enemyId && !enemy.isDead
          ? { ...enemy, aiState: "stun" as EnemyAIState, isAttacking: false, telegraphTimer: 0, stunTimer: Math.max(enemy.stunTimer, 0.82) }
          : enemy,
      ),
      duoBanter: current.player.fighterId === "jax"
        ? "KAI: Good read. Now punish."
        : "JAX: He announced that punch three business days ago.",
      duoBanterTimer: 2.8,
    }));
    get().addDuoMeter(DUO_METER_PER_COUNTER * profile.duoMeterMultiplier);
    get().triggerTimeScale(0.24, 0.2);
    get().triggerScreenShake(0.72);
    get().triggerImpactFlash(profile.color);
    return true;
  },

  executeDuoFinisher: (targetId) => executeFinisher({ targetId }).fired,

  spawnEnemies: (enemies) => {
    const state = get();
    if (state.missionId !== ASHBLOCK_STORY_ID) { set({ enemies }); return; }
    assertAshblockStoryHero(state.player.fighterId);
    if (state.duoEnabled || state.roamDistrictId || !state.isPaused ||
        (state.waveCount > 0 && !ashblockWaveCleared(state.waveCount - 1, state.enemies))) {
      throw new Error("Ashblock story wave cannot start in this state.");
    }
    assertAshblockStoryWave(state.waveCount, enemies);
    set({ enemies, encounterIndex: state.waveCount, waveCount: state.waveCount + 1, isPaused: false });
  },

  damageEnemy: (id, amount, heavy = false) => {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const handler = get().encounterDamageHandler;
    if (handler) return handler(id, amount, heavy);
    let applied = 0;
    set((s) => {
      const target = s.enemies.find(e => e.id === id && !e.isDead);
      if (!target) return s;
      const isStalkerIntercept = s.objectives.status === "ACTIVE" && s.missionId === "story_act1_m4" && target.fighterId === "void-stalker";
      const floorHp = isStalkerIntercept ? Math.max(1, target.maxHealth * 0.1) : 0;
      const targetHp = Math.max(floorHp, target.health - amount);
      applied = Math.max(0, target.health - targetHp);
      const enemies = s.enemies.map((e) => {
        if (e.id !== id || e.isDead) return e;
        return {
          ...e,
          health: targetHp,
          isDead: targetHp <= 0,
          aiState: (isStalkerIntercept && targetHp <= floorHp ? "retreat" : targetHp <= 0 ? "idle" : targetHp / e.maxHealth < 0.3 ? "retreat" : e.aiState) as EnemyAIState,
          stunTimer: targetHp > 0 ? 0.3 : 0,
        };
      });
      const milestones = { ...s.objectives.milestones };
      if (s.objectives.status === "ACTIVE") {
        if (s.missionId === "story_act1_m4" && target.fighterId === "void-stalker" && targetHp <= target.maxHealth * 0.1) {
          milestones.stalkerIntercepted = true;
        }
        if (s.missionId === "story_act1_m5" && target.fighterId === "rift-general" && targetHp === 0) {
          milestones.generalDefeated = true;
        }
      }
      const enemiesDefeated = targetHp === 0 && target.health > 0
        ? s.enemiesDefeated + 1 : s.enemiesDefeated;
      const memoryRescues = s.missionId === MISSION6_ID
        ? unlockMission6Memories(s.objectives.memoryRescues, enemiesDefeated)
        : s.objectives.memoryRescues;
      return {
        enemies,
        enemiesDefeated,
        objectives: { ...s.objectives, milestones, memoryRescues },
      };
    });
    return applied;
  },

  launchEnemy: (id, directionX, directionZ, verticalVelocity = 6.2, horizontalSpeed = 2.2) => {
    const handler = get().encounterLaunchHandler;
    if (handler) handler(id, directionX, directionZ, verticalVelocity, horizontalSpeed);
    set((s) => ({
    enemies: s.enemies.map((enemy) => {
      if (enemy.id !== id || enemy.isDead) return enemy;
      const motion = launchAirborne({
        posX: enemy.posX,
        posY: enemy.posY,
        posZ: enemy.posZ,
        velocityX: enemy.airborneVelocityX ?? 0,
        velocityY: enemy.airborneVelocityY ?? 0,
        velocityZ: enemy.airborneVelocityZ ?? 0,
        stunTimer: enemy.stunTimer,
      }, directionX, directionZ, verticalVelocity, horizontalSpeed);
      return {
        ...enemy,
        posX: motion.posX,
        posY: motion.posY,
        posZ: motion.posZ,
        airborneVelocityX: motion.velocityX,
        airborneVelocityY: motion.velocityY,
        airborneVelocityZ: motion.velocityZ,
        stunTimer: motion.stunTimer,
        aiState: "stun" as EnemyAIState,
        isAttacking: false,
      };
    }),
  }));
  },

  setEnemyAggro: (id, aggro) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, isAggro: aggro, aiState: aggro ? "chase" as EnemyAIState : "idle" as EnemyAIState } : e
      ),
    })),

  setEnemyPos: (id, x, y, z) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, posX: x, posY: y, posZ: z } : e
      ),
    })),

  setEnemyAttacking: (id, attacking) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, isAttacking: attacking } : e
      ),
    })),

  setEnemyAIState: (id, aiState) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, aiState } : e
      ),
    })),

  setEnemyTelegraph: (id, timer) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, telegraphTimer: timer } : e
      ),
    })),

  setEnemyStun: (id, timer) =>
    set((s) => ({
      enemies: s.enemies.map((e) =>
        e.id === id ? { ...e, stunTimer: timer } : e
      ),
    })),

  removeEnemy: (id) =>
    set((s) => ({ enemies: s.enemies.filter((e) => e.id !== id) })),

  initAdventure: (characterId, missionId, arenaId) => {
    const ashblock = missionId === ASHBLOCK_STORY_ID;
    if (ashblock) {
      assertAshblockStoryHero(characterId);
      if (arenaId !== ASHBLOCK_STORY_ARENA) throw new Error("Invalid Ashblock story arena.");
    }
    const duo = ashblock ? { enabled: false, leadHero: characterId, partnerHero: "jax" as const } : resolveDuoPair(characterId);
    useDuoCombat.getState().reset(duo.leadHero === "jax" ? "jax" : "kai");
    set({
      player: { ...defaultPlayer, fighterId: duo.leadHero },
      enemies: [],
      encounterDamageHandler: null,
      encounterLaunchHandler: null,
      duoEnabled: duo.enabled,
      partnerHero: duo.partnerHero,
      duoMeter: useDuoCombat.getState().meter,
      activeElement: useDuoCombat.getState().element,
      collectedPizzaIds: [],
      nearbyPizzaId: null,
      duoBanter: null,
      duoBanterTimer: 0,
      parryWindowTimer: 0,
      tagSwitchCooldown: 0,
      tagSwitchTimer: 0,
      duoFinisherTimer: 0,
      duoFinisherTargetId: null,
      missionId,
      objectives: freshObjectives(missionId),
      arenaId,
      waveCount: 0,
      enemiesDefeated: 0,
      isPaused: ashblock,
      roamDistrictId: null,
      roamSessionId: 0,
      encounterIndex: 0,
      districtCompleted: false,
      checkpointBetweenEncounters: true,
    });
  },

  startDistrictRoam: (districtId, characterId) => {
    const sid = get().roamSessionId + 1;
    const duo = resolveDuoPair(characterId);
    useDuoCombat.getState().reset(duo.leadHero === "jax" ? "jax" : "kai");
    set({
      player: { ...defaultPlayer, fighterId: duo.leadHero },
      enemies: [],
      encounterDamageHandler: null,
      encounterLaunchHandler: null,
      duoEnabled: duo.enabled,
      partnerHero: duo.partnerHero,
      duoMeter: useDuoCombat.getState().meter,
      activeElement: useDuoCombat.getState().element,
      collectedPizzaIds: [],
      nearbyPizzaId: null,
      duoBanter: null,
      duoBanterTimer: 0,
      parryWindowTimer: 0,
      tagSwitchCooldown: 0,
      tagSwitchTimer: 0,
      duoFinisherTimer: 0,
      duoFinisherTargetId: null,
      missionId: null,
      objectives: freshObjectives(null),
      arenaId: `roam-${districtId}`,
      waveCount: 0,
      enemiesDefeated: 0,
      isPaused: false,
      roamDistrictId: districtId,
      roamSessionId: sid,
      encounterIndex: 0,
      districtCompleted: false,
      checkpointBetweenEncounters: true,
    });
  },

  applyDistrictCheckpoint: () => {
    const s = get();
    if (!s.roamDistrictId || !s.checkpointBetweenEncounters) return;
    const p = s.player;
    const heal = Math.round(p.maxHealth * 0.22);
    const stam = Math.round(STAMINA_CONFIG.max * 0.35);
    set({
      player: {
        ...p,
        health: Math.min(p.maxHealth, p.health + heal),
        stamina: Math.min(p.maxStamina, p.stamina + stam),
        staminaRegenDelay: 0,
      },
    });
    get().triggerImpactFlash("#22d3ee");
  },

  togglePause: () => set((s) => ({ isPaused: !s.isPaused })),

  reset: () => {
    useDuoCombat.getState().reset("kai");
    set({
      player: { ...defaultPlayer },
      enemies: [],
      encounterDamageHandler: null,
      encounterLaunchHandler: null,
      duoEnabled: false,
      partnerHero: "jax",
      duoMeter: 0,
      activeElement: useDuoCombat.getState().element,
      collectedPizzaIds: [],
      nearbyPizzaId: null,
      duoBanter: null,
      duoBanterTimer: 0,
      parryWindowTimer: 0,
      tagSwitchCooldown: 0,
      tagSwitchTimer: 0,
      duoFinisherTimer: 0,
      duoFinisherTargetId: null,
      missionId: null,
      objectives: freshObjectives(null),
      arenaId: "open-world",
      waveCount: 0,
      enemiesDefeated: 0,
      isPaused: false,
      roamDistrictId: null,
      roamSessionId: 0,
      encounterIndex: 0,
      districtCompleted: false,
      checkpointBetweenEncounters: true,
    });
  },
  retryMission: () => {
    const state = get();
    useDuoCombat.getState().reset(state.player.fighterId === "jax" ? "jax" : "kai");
    set({
      player: { ...defaultPlayer, fighterId: state.player.fighterId },
      enemies: [],
      duoMeter: 0,
      activeElement: useDuoCombat.getState().element,
      collectedPizzaIds: [],
      nearbyPizzaId: null,
      duoBanter: null,
      duoBanterTimer: 0,
      parryWindowTimer: 0,
      tagSwitchCooldown: 0,
      tagSwitchTimer: 0,
      duoFinisherTimer: 0,
      duoFinisherTargetId: null,
      objectives: freshObjectives(state.missionId),
      waveCount: 1,
      enemiesDefeated: 0,
      isPaused: false,
    });
  },
}));

if (typeof window !== "undefined") (window as any).useAdventure = useAdventure;
