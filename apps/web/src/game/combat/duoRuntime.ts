/**
 * Applies duo-combat verdicts (see duoCombat.ts) to the live adventure store
 * and synchronizes mirrored HUD/character fields in useAdventure.
 *
 * Kept outside React so the exact runtime path the controller uses can be
 * tested against the real stores without a renderer.
 */
import { useAdventure, type AdventureEnemy, type AdventurePlayerState } from "../../lib/stores/useAdventure";
import { useDuoCombat } from "../../lib/stores/useDuoCombat";
import { ENEMY_TIERS } from "../tuning/enemyTuning";
import {
  DUO_TUNING,
  ELEMENT_PROFILES,
  attackTokenFor,
  isTargetInFrontArc,
  registerAttackHit,
  type CounterAttemptResult,
  type CounterCandidate,
} from "./duoCombat";

const ARENA_BOUNDARY = 32;

function distanceXZ(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

function liveEnemy(id: string): AdventureEnemy | undefined {
  return useAdventure.getState().enemies.find((e) => e.id === id && !e.isDead);
}

export interface DuoAttackOutcome {
  hitIds: string[];
  damageById: Record<string, number>;
  chain: { id: string; damage: number } | null;
  comboString: string | null;
}

/**
 * Resolve one attack's active frame: every live enemy within `range` is hit
 * once, with combo/element/partner damage scaling, element side effects,
 * Pyraxis heal-on-hit, and airborne juggle launches.
 */
export function applyDuoAttackHits(
  baseDamage: number,
  attackType: string | null,
  range: number,
): DuoAttackOutcome {
  if (!Number.isFinite(baseDamage) || baseDamage <= 0 || !Number.isFinite(range) || range <= 0) {
    return { hitIds: [], damageById: {}, chain: null, comboString: null };
  }
  const adv = useAdventure.getState();
  const p = adv.player;
  const targets = adv.enemies
    .filter((e) => !e.isDead && distanceXZ(p.posX, p.posZ, e.posX, e.posZ) <= range)
    .sort((a, b) => distanceXZ(p.posX, p.posZ, a.posX, a.posZ) - distanceXZ(p.posX, p.posZ, b.posX, b.posZ));
  if (targets.length === 0) return { hitIds: [], damageById: {}, chain: null, comboString: null };

  const token = attackTokenFor(attackType) ?? "L";
  // Preview the multiplier without awarding combo or meter before damage is confirmed.
  const preview = registerAttackHit(useDuoCombat.getState(), token, 1);
  const element = preview.element;
  const damage = Math.max(1, Math.round(baseDamage * preview.damageMultiplier));
  if (!Number.isFinite(damage)) return { hitIds: [], damageById: {}, chain: null, comboString: null };
  const damageById: Record<string, number> = {};
  const confirmed: AdventureEnemy[] = [];

  for (const target of targets) {
    const applied = adv.damageEnemy(target.id, damage, attackType === "heavy" || attackType === "uppercut" || attackType === "ultimate");
    if (!Number.isFinite(applied) || applied <= 0) continue;
    damageById[target.id] = applied;
    confirmed.push(target);
    const after = liveEnemy(target.id);
    if (!after) continue;
    if (element.stunBonusSec > 0) {
      adv.setEnemyStun(after.id, Math.max(after.stunTimer, 0.3 + element.stunBonusSec));
    }
    if (element.knockback > 0) {
      const d = distanceXZ(p.posX, p.posZ, after.posX, after.posZ) || 1;
      const nx = (after.posX - p.posX) / d;
      const nz = (after.posZ - p.posZ) / d;
      const clamp = (v: number) => Math.max(-ARENA_BOUNDARY, Math.min(ARENA_BOUNDARY, v));
      adv.setEnemyPos(after.id, clamp(after.posX + nx * element.knockback), after.posY, clamp(after.posZ + nz * element.knockback));
    }
    if (attackType === "uppercut") {
      const dx = after.posX - p.posX;
      const dz = after.posZ - p.posZ;
      adv.launchEnemy(after.id, dx, dz, 6.2, 2.2);
    } else if (after.airborneVelocityY !== undefined) {
      const dx = after.posX - p.posX;
      const dz = after.posZ - p.posZ;
      adv.launchEnemy(after.id, dx, dz, 3.2, 0.7);
    }
  }

  if (confirmed.length === 0) return { hitIds: [], damageById, chain: null, comboString: null };
  const verdict = useDuoCombat.getState().attackHit(token, confirmed.length);

  if (element.healOnHitFraction > 0) {
    const totalDealt = Object.values(damageById).reduce((sum, val) => sum + val, 0);
    const heal = Math.min(4, Math.max(1, Math.round(totalDealt * element.healOnHitFraction)));
    if (heal > 0) adv.healPlayer(heal);
  }

  let chain: DuoAttackOutcome["chain"] = null;
  if (element.chainFraction > 0) {
    const primary = confirmed[0];
    const hit = new Set(targets.map((t) => t.id));
    const next = useAdventure.getState().enemies
      .filter((e) => !e.isDead && !hit.has(e.id) && distanceXZ(primary.posX, primary.posZ, e.posX, e.posZ) <= element.chainRange)
      .sort((a, b) => distanceXZ(primary.posX, primary.posZ, a.posX, a.posZ) - distanceXZ(primary.posX, primary.posZ, b.posX, b.posZ))[0];
    if (next) {
      const chainDamage = Math.max(1, Math.round(damage * element.chainFraction));
      const applied = useAdventure.getState().damageEnemy(next.id, chainDamage);
      if (Number.isFinite(applied) && applied > 0) chain = { id: next.id, damage: applied };
    }
  }

  useAdventure.setState({ duoMeter: verdict.state.meter });
  return {
    hitIds: confirmed.map((t) => t.id),
    damageById,
    chain,
    comboString: verdict.comboString?.name ?? null,
  };
}

export function counterCandidates(
  enemies: readonly AdventureEnemy[],
  player: Pick<AdventurePlayerState, "posX" | "posZ" | "rotY">,
): CounterCandidate[] {
  return enemies
    .filter((e) => !e.isDead && e.aiState === "telegraph" && isTargetInFrontArc(player, e, DUO_TUNING.counterRange))
    .map((e) => ({
      id: e.id,
      distance: distanceXZ(player.posX, player.posZ, e.posX, e.posZ),
      telegraphTimer: e.telegraphTimer,
      telegraphDuration: e.telegraphDuration ?? (ENEMY_TIERS[e.tier] ?? ENEMY_TIERS.minion1).telegraphDuration,
    }));
}

/**
 * Single adventure parry/counter input authority. A confirmed counter cancels
 * the actual simulation owner's wind-up exactly once, before granting rewards.
 */
export function executeCounter(): CounterAttemptResult {
  const adv = useAdventure.getState();
  const duo = useDuoCombat.getState();
  if (adv.isPaused || adv.player.health <= 0 || adv.duoFinisherTimer > 0) {
    return { state: duo, verdict: null, targetId: null };
  }
  const result = duo.counter(counterCandidates(adv.enemies, adv.player), (id) => {
    const target = liveEnemy(id);
    if (!target) return false;
    // Scripted encounter projections are not simulation. Only that owner may
    // confirm damage and interrupt a telegraph; never fall back to generic writes.
    const applied = adv.encounterDamageHandler
      ? adv.encounterCounterHandler?.(id) ?? 0
      : adv.damageEnemy(id, DUO_TUNING.counterDamage, true);
    if (!Number.isFinite(applied) || applied <= 0) return false;
    if (!adv.encounterDamageHandler && liveEnemy(id)) {
      adv.setEnemyTelegraph(id, 0);
      adv.setEnemyAttacking(id, false);
      adv.setEnemyAIState(id, "stun");
      adv.setEnemyStun(id, DUO_TUNING.counterStunSec);
    }
    return true;
  });
  useAdventure.setState({ duoMeter: result.state.meter });
  if (result.verdict !== "success" || !result.targetId) return result;

  const target = useAdventure.getState().enemies.find((e) => e.id === result.targetId) ??
    adv.enemies.find((e) => e.id === result.targetId);
  if (!target) return result;
  const p = useAdventure.getState().player;
  adv.setPlayerRot(Math.atan2(target.posX - p.posX, target.posZ - p.posZ));
  adv.setInvulnTimer(Math.max(p.invulnTimer, DUO_TUNING.counterInvulnSec));
  adv.setHitStopTimer(6 / 60);
  adv.triggerScreenShake(0.5);
  adv.triggerImpactFlash(ELEMENT_PROFILES[result.state.element].color);
  adv.setDuoBanter(
    p.fighterId === "jax"
      ? "KAI: Good read. Now punish."
      : "JAX: He announced that punch three business days ago.",
    2.8,
  );
  return result;
}

/** Kai-Jax fusion finisher: needs a full Duo Meter; hits every enemy in range. */
export function executeFinisher(options?: { targetId?: string }): { fired: boolean; hitIds: string[] } {
  const adv = useAdventure.getState();
  const p = adv.player;
  if (!adv.duoEnabled || adv.isPaused || p.health <= 0 || adv.duoFinisherTimer > 0) {
    return { fired: false, hitIds: [] };
  }
  const requestedTargetId = options?.targetId;
  if (requestedTargetId !== undefined) {
    const requested = adv.enemies.find((e) => e.id === requestedTargetId && !e.isDead);
    if (!requested || distanceXZ(p.posX, p.posZ, requested.posX, requested.posZ) > DUO_TUNING.finisherRange) {
      return { fired: false, hitIds: [] };
    }
  }
  if (!useDuoCombat.getState().finisher()) return { fired: false, hitIds: [] };

  const targets = adv.enemies
    .filter((e) => !e.isDead && distanceXZ(p.posX, p.posZ, e.posX, e.posZ) <= DUO_TUNING.finisherRange)
    .sort((a, b) => {
      if (requestedTargetId) {
        if (a.id === requestedTargetId && b.id !== requestedTargetId) return -1;
        if (b.id === requestedTargetId && a.id !== requestedTargetId) return 1;
      }
      return distanceXZ(p.posX, p.posZ, a.posX, a.posZ) - distanceXZ(p.posX, p.posZ, b.posX, b.posZ);
    });
  const ids: string[] = [];
  for (const { id } of targets) {
    const applied = adv.damageEnemy(id, DUO_TUNING.finisherDamage, true);
    if (!Number.isFinite(applied) || applied <= 0) continue;
    ids.push(id);
    // The encounter director publishes its own reactions. Never overwrite its
    // render projection with generic adventure stun/telegraph mutations.
    if (adv.encounterDamageHandler) continue;
    const after = liveEnemy(id);
    if (after) {
      adv.setEnemyTelegraph(id, 0);
      adv.setEnemyAttacking(id, false);
      adv.setEnemyAIState(id, "stun");
      adv.setEnemyStun(id, Math.max(after.stunTimer, 1.2));
    }
  }
  useAdventure.setState({
    duoMeter: useDuoCombat.getState().meter,
    duoFinisherTimer: 0.92,
    duoFinisherTargetId: requestedTargetId && ids.includes(requestedTargetId) ? requestedTargetId : (ids[0] ?? null),
    duoBanter: "KAI + JAX: DOUBLE DOWN!",
    duoBanterTimer: 3.2,
  });
  adv.setInvulnTimer(Math.max(p.invulnTimer, DUO_TUNING.finisherInvulnSec));
  adv.setHitStopTimer(10 / 60);
  adv.triggerScreenShake(1.4);
  adv.triggerTimeScale(0.3, 0.25);
  adv.triggerImpactFlash("#ffd36b");
  return { fired: true, hitIds: ids };
}
