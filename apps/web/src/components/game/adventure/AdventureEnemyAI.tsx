import { verifiedAshblockUrl, type AshblockAssetUrls } from "../cinematic/AshblockAssetGate";
import { useRef, Suspense, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useAdventure, type AdventureEnemy } from "../../../lib/stores/useAdventure";
import { getModelConfig, type GLBModelConfig } from "../../../assets/modelRegistry";
import { useAudio, isStatueFighter } from "../../../lib/stores/useAudio";
import { ENEMY_TIERS } from "../../../game/tuning/enemyTuning";
import { civilianPursuitStep } from "../../../lib/civilianPursuit";
import { approachMovementStep, retreatMovementStep, withinAttackRange } from "../../../lib/enemyMovement";
import { turnTowardYaw } from "../../../game/movement/movementMath";
import { enemyRegistryId, admitsEnemyRegistryModel } from "../../../game/characters/modelPresentation";
import { stepAirborne } from "../../../game/combat/airborneJuggle";
import {
  findLimbs,
  captureBaseRotations,
  hasAnyLimb,
  createAnimState,
  animateIdle,
  animateAggroWalk,
  animateEnemyAttack,
  animateHitReaction,
  animateDeath,
  resetAttackPhase,
  triggerHit,
  type LimbRefs,
  type LimbBaseRotations,
  type AnimState,
} from "../../../lib/animationUtils";
import * as THREE from "three";
import { useDuoCombat } from "../../../lib/stores/useDuoCombat";
import { isCounterReady } from "../../../game/combat/duoCombat";
import { counterCandidates } from "../../../game/combat/duoRuntime";

interface EnemyMeshProps {
  enemy: AdventureEnemy;
  ashblockAssets?: AshblockAssetUrls;
}

const MAX_SIMULTANEOUS_THREATS = 2;
const ATTACK_RECOVERY_SEC = 0.48;
const ATTACK_ACTIVE_SEC = 0.42;
const POST_HIT_INVULN_SEC = 0.42;

function TelegraphRing({ enemy }: { enemy: AdventureEnemy }) {
  if (enemy.aiState !== "telegraph" || enemy.isDead) return null;
  const cfg = ENEMY_TIERS[enemy.tier] || ENEMY_TIERS.minion1;
  const progress = Math.min(1, enemy.telegraphTimer / Math.max(0.01, enemy.telegraphDuration ?? cfg.telegraphDuration));
  const isBoss = enemy.tier === "boss1" || enemy.tier === "boss2";
  const outer = (isBoss ? 3.4 : 2.7) - progress * 0.25;

  return (
    <group position={[enemy.posX, 0.06, enemy.posZ]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <ringGeometry args={[0.65, outer, 40]} />
        <meshBasicMaterial
          color={isBoss ? "#ff9a1f" : "#ff2f2f"}
          transparent
          opacity={0.18 + progress * 0.42}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <ringGeometry args={[Math.max(0.55, outer - 0.18), outer, 40]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.28 + progress * 0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

const ENEMY_TARGET_HEIGHTS: Record<string, number> = {
  minion1: 2.4,
  minion2: 2.8,
  boss1: 4.0,
  boss2: 5.0,
};

/**
 * Overhead counter cue: amber while an enemy winds up, then a larger bright
 * cue (white core, element-coloured shell) during the counter window.
 */
function CounterCue({ enemy }: { enemy: AdventureEnemy }) {
  const partner = useDuoCombat((s) => s.partner);
  const counterLockout = useDuoCombat((s) => s.counterLockout);
  const player = useAdventure((s) => s.player);
  const paused = useAdventure((s) => s.isPaused);
  const finisherTimer = useAdventure((s) => s.duoFinisherTimer);
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (meshRef.current) meshRef.current.rotation.y = state.clock.elapsedTime * 4;
  });
  if (enemy.aiState !== "telegraph" || enemy.isDead) return null;
  const open = !paused && player.health > 0 && finisherTimer <= 0 &&
    isCounterReady({ partner, counterLockout }, counterCandidates([enemy], player));
  const height = (ENEMY_TARGET_HEIGHTS[enemy.tier] ?? 2.4) + 0.7;
  const size = open ? 0.42 : 0.26;
  return (
    <group position={[enemy.posX, height, enemy.posZ]} userData={{ counterCue: open ? "open" : "warning" }}>
      <mesh ref={meshRef}>
        <octahedronGeometry args={[size, 0]} />
        <meshBasicMaterial color={open ? "#5ff3ff" : "#ffb020"} transparent opacity={open ? 0.95 : 0.75} depthTest={false} />
      </mesh>
      {open && (
        <mesh>
          <octahedronGeometry args={[size * 0.45, 0]} />
          <meshBasicMaterial color="#ffffff" depthTest={false} />
        </mesh>
      )}
    </group>
  );
}

function EnemyMesh({ enemy, ashblockAssets }: EnemyMeshProps) {
  const registered = getModelConfig(enemyRegistryId(enemy.fighterId));
  const config = admitsEnemyRegistryModel(enemy.fighterId, registered?.path) ? registered : null;
  const modelPath = ashblockAssets ? verifiedAshblockUrl(ashblockAssets, `/models/enemies/${enemy.fighterId}_master.glb`) : config?.path;
  if (!modelPath) {
    if (enemy.isDead) return null;
    // Keep the combat target locatable, but do not identify another master's body
    // as this missing enemy. This visible marker is a review blocker, not artwork.
    return <group position={[enemy.posX, enemy.posY, enemy.posZ]} name={`missing-enemy-${enemy.fighterId}`}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[0.9, 2, 0.9]} /><meshBasicMaterial color="#ffbc64" wireframe /></mesh>
      <Html center position={[0, 2.4, 0]}><span role="status" className="whitespace-nowrap rounded bg-black/90 px-2 py-1 text-xs text-amber-100">Model unavailable: {enemy.fighterId}</span></Html>
    </group>;
  }
  return <AdmittedEnemyMesh key={enemy.id + ':' + modelPath} enemy={enemy} modelPath={modelPath} config={config} />;
}

function AdmittedEnemyMesh({ enemy, modelPath, config }: { enemy: AdventureEnemy; modelPath: string; config: GLBModelConfig | null }) {
  const { scene, animations } = useGLTF(modelPath);
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene]);

  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const previousAttackingRef = useRef(false);
  const previousDeadRef = useRef(false);
  const limbsRef = useRef<LimbRefs | null>(null);
  const basesRef = useRef<LimbBaseRotations | null>(null);
  const animRef = useRef<AnimState>(createAnimState());
  const initialized = useRef(false);
  const prevHealth = useRef(enemy.health);
  const attackVariant = useRef(0);
  const yOffset = useRef(0);
  const flashRef = useRef(0);
  // Measure in unscaled model space. Measuring the configured wrapper and
  // applying its inverse again shrank some enemies to a few pixels.
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(clonedScene, true);
    const height = box.max.y - box.min.y;
    if (!Number.isFinite(height) || height <= 0.01) return {scale: config?.scale || 1, floor: 0};
    const scale = (ENEMY_TARGET_HEIGHTS[enemy.tier] || 2.6) / height;
    return {scale, floor: -box.min.y * scale};
  }, [clonedScene, config?.scale, enemy.tier]);

  useFrame((state, rawDelta) => {
    if (!groupRef.current || !innerRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const anim = animRef.current;

    if (!initialized.current) {
      initialized.current = true;
      yOffset.current = fit.floor;
      limbsRef.current = findLimbs(clonedScene);
      basesRef.current = captureBaseRotations(limbsRef.current);
      if (animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clonedScene);
        mixerRef.current = mixer;
        actionsRef.current = Object.fromEntries(
          animations.map((clip) => [clip.name.toLowerCase(), mixer.clipAction(clip)])
        );
      }
    }

    mixerRef.current?.update(delta);

    const bakedNames = Object.keys(actionsRef.current);
    const desiredPattern = enemy.isDead
      ? /death|die|defeat|ko/
      : enemy.isAttacking
        ? /attack|punch|kick|slash|strike|bite/
        : (enemy.aiState === "chase" || enemy.aiState === "retreat" || enemy.aiState === "patrol")
          ? /run|walk|locomotion/
          : /idle|breath|stand/;
    const bakedName = bakedNames.find((name) => desiredPattern.test(name));
    const bakedAction = bakedName ? actionsRef.current[bakedName] : null;
    const attackStarted = enemy.isAttacking && !previousAttackingRef.current;
    const deathStarted = enemy.isDead && !previousDeadRef.current;

    if (!bakedAction && activeActionRef.current) {
      activeActionRef.current.fadeOut(0.12);
      activeActionRef.current = null;
    } else if (bakedAction) {
      const isTerminal = enemy.isDead;
      const isAttack = enemy.isAttacking;
      if (isTerminal || isAttack) {
        bakedAction.setLoop(THREE.LoopOnce, 1);
        bakedAction.clampWhenFinished = true;
      } else {
        bakedAction.setLoop(THREE.LoopRepeat, Infinity);
        bakedAction.clampWhenFinished = false;
      }

      if (
        activeActionRef.current !== bakedAction ||
        (isAttack && attackStarted) ||
        (isTerminal && deathStarted)
      ) {
        if (activeActionRef.current && activeActionRef.current !== bakedAction) {
          activeActionRef.current.fadeOut(0.12);
        }
        bakedAction.reset().fadeIn(0.12).play();
        activeActionRef.current = bakedAction;
      }
    }

    previousAttackingRef.current = enemy.isAttacking;
    previousDeadRef.current = enemy.isDead;

    if (enemy.health < prevHealth.current) {
      triggerHit(anim);
      attackVariant.current += 1;
      flashRef.current = 0.2;
    }
    prevHealth.current = enemy.health;
    if (flashRef.current > 0) flashRef.current = Math.max(0, flashRef.current - delta);

    if (enemy.isDead) {
      if (!bakedAction) animateDeath(groupRef.current, innerRef.current, anim, delta);
      return;
    }

    groupRef.current.position.set(enemy.posX, enemy.posY + yOffset.current, enemy.posZ);
    groupRef.current.rotation.y = enemy.rotY;
    const pulse = enemy.aiState === "telegraph" ? 1 + Math.sin(t * 18) * 0.035 : 1;
    groupRef.current.scale.setScalar(pulse);

    const limbs = limbsRef.current;
    const bases = basesRef.current;
    const proceduralLimbs = hasAnyLimb(limbs);
    const seed = enemy.posX * 7 + enemy.posZ * 3;

    if (!bakedAction) {
      if (enemy.isAttacking) {
        animateEnemyAttack(innerRef.current, proceduralLimbs ? limbs : null, bases, anim, delta, t, attackVariant.current);
      } else if (enemy.aiState === "chase" || enemy.aiState === "retreat" || enemy.aiState === "patrol") {
        resetAttackPhase(anim, innerRef.current, delta);
        animateAggroWalk(innerRef.current, proceduralLimbs ? limbs : null, bases, anim, delta, t);
      } else {
        resetAttackPhase(anim, innerRef.current, delta);
        if (enemy.aiState !== "telegraph") anim.walkCycle = 0;
        animateIdle(innerRef.current, proceduralLimbs ? limbs : null, bases, t, delta, seed);
      }
    }

    animateHitReaction(innerRef.current, anim, delta, t);
  });

  if (enemy.isDead && animRef.current.deathProgress >= 1) return null;
  const isTelegraphing = enemy.aiState === "telegraph";

  return (
    <group ref={groupRef}>
      {!enemy.isDead && <mesh position={[0,.04-yOffset.current,0]} rotation={[-Math.PI/2,0,0]}>
        <circleGeometry args={[.78,24]} />
        <meshBasicMaterial color="#091122" transparent opacity={.48} depthWrite={false}/>
      </mesh>}
      <group ref={innerRef} scale={fit.scale}>
        <primitive object={clonedScene} castShadow receiveShadow />
      </group>
      <pointLight
        position={[0, 1.5, 0]}
        color={isTelegraphing ? "#ff4433" : enemy.isAggro ? "#ff3333" : "#883333"}
        intensity={isTelegraphing ? 1.35 : enemy.isAggro ? 0.42 : 0.12}
        distance={isTelegraphing ? 6 : 3}
        decay={2}
      />
    </group>
  );
}

export default function AdventureEnemyAI({ ashblockAssets }: { ashblockAssets?: AshblockAssetUrls } = {}) {
  const attackTimers = useRef<Record<string, number>>({});
  const attackStateTimers = useRef<Record<string, number>>({});
  const recoveryTimers = useRef<Record<string, number>>({});

  useFrame((_, rawDelta) => {
    const adv = useAdventure.getState();
    if (adv.isPaused || adv.encounterDamageHandler) return;
    const delta = Math.min(rawDelta, 0.05) * adv.player.timeScale;

    const { player, enemies } = adv;
    const liveIds = new Set(enemies.map((enemy) => enemy.id));
    for (const id of Object.keys(attackTimers.current)) if (!liveIds.has(id)) delete attackTimers.current[id];
    for (const id of Object.keys(attackStateTimers.current)) if (!liveIds.has(id)) delete attackStateTimers.current[id];
    for (const id of Object.keys(recoveryTimers.current)) if (!liveIds.has(id)) delete recoveryTimers.current[id];

    let activeThreats = enemies.filter(
      (e) => !e.isDead && (e.aiState === "telegraph" || e.aiState === "attack" || e.isAttacking),
    ).length;

    enemies.forEach((enemy) => {
      if (enemy.isDead) {
        delete attackTimers.current[enemy.id];
        delete attackStateTimers.current[enemy.id];
        delete recoveryTimers.current[enemy.id];
        return;
      }

      recoveryTimers.current[enemy.id] = Math.max(0, (recoveryTimers.current[enemy.id] || 0) - delta);

      if (enemy.airborneVelocityY !== undefined) {
        const step = stepAirborne({
          posX: enemy.posX,
          posY: enemy.posY,
          posZ: enemy.posZ,
          velocityX: enemy.airborneVelocityX ?? 0,
          velocityY: enemy.airborneVelocityY,
          velocityZ: enemy.airborneVelocityZ ?? 0,
          stunTimer: enemy.stunTimer,
        }, delta);
        useAdventure.setState((state) => ({
          enemies: state.enemies.map((current) => current.id === enemy.id ? {
            ...current,
            posX: step.motion.posX,
            posY: step.motion.posY,
            posZ: step.motion.posZ,
            airborneVelocityX: step.grounded ? undefined : step.motion.velocityX,
            airborneVelocityY: step.grounded ? undefined : step.motion.velocityY,
            airborneVelocityZ: step.grounded ? undefined : step.motion.velocityZ,
            stunTimer: step.motion.stunTimer,
            aiState: step.grounded && step.motion.stunTimer <= 0 ? "chase" : "stun",
            isAttacking: false,
          } : current),
        }));
        return;
      }

      if (enemy.stunTimer > 0) {
        delete attackStateTimers.current[enemy.id];
        const remaining = Math.max(0, enemy.stunTimer - delta);
        adv.setEnemyStun(enemy.id, remaining);
        if (remaining === 0 && enemy.aiState === "stun") adv.setEnemyAIState(enemy.id, "chase");
        adv.setEnemyAttacking(enemy.id, false);
        return;
      }

      const tierConfig = ENEMY_TIERS[enemy.tier] || ENEMY_TIERS.minion1;
      const dx = player.posX - enemy.posX;
      const dz = player.posZ - enemy.posZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < tierConfig.aggroRange && !enemy.isAggro) adv.setEnemyAggro(enemy.id, true);
      const healthPct = enemy.health / enemy.maxHealth;
      const interceptedStalker = adv.missionId === "story_act1_m4" && enemy.fighterId === "void-stalker" && adv.objectives.milestones.stalkerIntercepted;
      if (interceptedStalker && enemy.aiState !== "retreat") {
        adv.setEnemyAIState(enemy.id, "retreat");
        adv.setEnemyAttacking(enemy.id, false);
      }

      if (interceptedStalker || (enemy.aiState === "retreat" && healthPct <= tierConfig.retreatThreshold)) {
        const flee = retreatMovementStep(enemy, player, tierConfig.speed, delta);
        adv.setEnemyPos(enemy.id, flee.nextX, enemy.posY, flee.nextZ);
        const fleeRot = flee.fleeRotation;
        useAdventure.setState((s) => ({
          enemies: s.enemies.map((e) =>
            e.id === enemy.id ? { ...e, rotY: turnTowardYaw(e.rotY, fleeRot, 5, delta) } : e,
          ),
        }));
        return;
      }

      if (adv.missionId === "story_act1_m5" && dist > tierConfig.aggroRange &&
          enemy.aiState !== "telegraph" && enemy.aiState !== "attack" && enemy.aiState !== "retreat") {
        const pursuit = civilianPursuitStep(enemy, adv.objectives.civilianRegistry, tierConfig.speed, delta);
        if (pursuit) {
          adv.setEnemyPos(enemy.id, pursuit.nextX, enemy.posY, pursuit.nextZ);
          adv.setEnemyAIState(enemy.id, "chase");
          const angle = Math.atan2(pursuit.nextX - enemy.posX, pursuit.nextZ - enemy.posZ);
          if (pursuit.nextX !== enemy.posX || pursuit.nextZ !== enemy.posZ) {
            useAdventure.setState(s => ({ enemies: s.enemies.map(e => e.id === enemy.id ? { ...e, rotY: angle } : e) }));
          }
          return;
        }
      }

      if ((enemy.aiState === "idle" || enemy.aiState === "patrol") && !enemy.isAggro) {
        const pdx = enemy.patrolTargetX - enemy.posX;
        const pdz = enemy.patrolTargetZ - enemy.posZ;
        const pdist = Math.sqrt(pdx * pdx + pdz * pdz);
        if (pdist > 1) {
          const angle = Math.atan2(pdx, pdz);
          const speed = tierConfig.speed * 0.32;
          adv.setEnemyPos(
            enemy.id,
            enemy.posX + Math.sin(angle) * speed * delta,
            enemy.posY,
            enemy.posZ + Math.cos(angle) * speed * delta,
          );
          useAdventure.setState((s) => ({
            enemies: s.enemies.map((e) =>
              e.id === enemy.id
                ? { ...e, rotY: turnTowardYaw(e.rotY, angle, 3, delta), aiState: "patrol" }
                : e,
            ),
          }));
        } else {
          const newPtx = enemy.posX + (Math.random() - 0.5) * 10;
          const newPtz = enemy.posZ + (Math.random() - 0.5) * 10;
          useAdventure.setState((s) => ({
            enemies: s.enemies.map((e) =>
              e.id === enemy.id ? { ...e, patrolTargetX: newPtx, patrolTargetZ: newPtz, aiState: "idle" } : e,
            ),
          }));
        }
        return;
      }

      if (!enemy.isAggro) return;
      const targetRot = dist > 1e-6 ? Math.atan2(dx, dz) : enemy.rotY;
      const newRot = turnTowardYaw(enemy.rotY, targetRot, 6, delta);

      if (enemy.aiState === "telegraph") {
        const newTimer = enemy.telegraphTimer + delta;
        adv.setEnemyTelegraph(enemy.id, newTimer);
        useAdventure.setState((s) => ({
          enemies: s.enemies.map((e) => (e.id === enemy.id ? { ...e, rotY: newRot } : e)),
        }));

        if (newTimer >= tierConfig.telegraphDuration) {
          adv.setEnemyTelegraph(enemy.id, 0);

          if (!withinAttackRange(dist, tierConfig.attackRange)) {
            adv.setEnemyAttacking(enemy.id, false);
            adv.setEnemyAIState(enemy.id, "chase");
            recoveryTimers.current[enemy.id] = ATTACK_RECOVERY_SEC * 0.75;
            activeThreats = Math.max(0, activeThreats - 1);
            return;
          }

          adv.setEnemyAIState(enemy.id, "attack");
          adv.setEnemyAttacking(enemy.id, true);
          attackStateTimers.current[enemy.id] = ATTACK_ACTIVE_SEC;

          const wasVulnerable = player.invulnTimer <= 0;
          adv.damagePlayer(tierConfig.damage);
          if (wasVulnerable) adv.setInvulnTimer(POST_HIT_INVULN_SEC);

          if (isStatueFighter(enemy.fighterId)) useAudio.getState().playStoneAttack();
        }
        return;
      }

      if (enemy.aiState === "attack" || enemy.isAttacking) {
        const remaining = Math.max(0, (attackStateTimers.current[enemy.id] || ATTACK_ACTIVE_SEC) - delta);
        attackStateTimers.current[enemy.id] = remaining;
        useAdventure.setState((s) => ({
          enemies: s.enemies.map((e) => (e.id === enemy.id ? { ...e, rotY: newRot } : e)),
        }));

        if (remaining <= 0) {
          delete attackStateTimers.current[enemy.id];
          adv.setEnemyAttacking(enemy.id, false);
          adv.setEnemyAIState(enemy.id, "chase");
          recoveryTimers.current[enemy.id] = ATTACK_RECOVERY_SEC;
          activeThreats = Math.max(0, activeThreats - 1);
        }
        return;
      }

      if (!withinAttackRange(dist, tierConfig.attackRange)) {
        const step = approachMovementStep(enemy, player, tierConfig.speed, delta, tierConfig.attackRange);
        adv.setEnemyPos(enemy.id, step.nextX, enemy.posY, step.nextZ);
        adv.setEnemyAttacking(enemy.id, false);
        adv.setEnemyAIState(enemy.id, "chase");
      } else {
        attackTimers.current[enemy.id] = (attackTimers.current[enemy.id] || 0) + delta;

        const canClaimThreatSlot = activeThreats < MAX_SIMULTANEOUS_THREATS;
        if (
          attackTimers.current[enemy.id] >= tierConfig.attackInterval &&
          recoveryTimers.current[enemy.id] <= 0 &&
          canClaimThreatSlot
        ) {
          attackTimers.current[enemy.id] = 0;
          adv.setEnemyAIState(enemy.id, "telegraph");
          adv.setEnemyTelegraph(enemy.id, 0);
          activeThreats += 1;
        }
      }

      useAdventure.setState((s) => ({
        enemies: s.enemies.map((e) => (e.id === enemy.id ? { ...e, rotY: newRot } : e)),
      }));
    });
  });

  const enemies = useAdventure((s) => s.enemies);

  return (
    <>
      {enemies.map((enemy) => (
        <Suspense key={enemy.id} fallback={null}>
          <EnemyMesh enemy={enemy} ashblockAssets={ashblockAssets} />
          <TelegraphRing enemy={enemy} />
          <CounterCue enemy={enemy} />
        </Suspense>
      ))}
    </>
  );
}
