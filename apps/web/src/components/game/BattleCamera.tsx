import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useBattle } from "../../lib/stores/useBattle";
import { BattleCombatState } from "../../game/combat/stateEnums";
import { detRand11, type BattleCameraMode } from "../../lib/cameraModes";
import { useAccessibility } from "../../lib/stores/useAccessibility";
import { CAMERA_TUNING } from "../../game/tuning/cameraTuning";

const bt = CAMERA_TUNING.battle;
const BASE_HEIGHT = bt.baseHeight;
const BASE_DIST = bt.baseDist;
const CAM_LERP = bt.camLerp;
// Upper bound on the frame time the camera integrates over (seconds).
const CAMERA_MAX_FRAME_DELTA = 0.25;
// World-unit margin each side of the fighter midpoint (covers fighter half-width + padding).
const BATTLE_FIT_MARGIN = 1.2;
const SHAKE_SEED_BASE = bt.shakeSeedBase;

function resolveBattleCameraMode(s: {
  playerAttacking: boolean;
  opponentAttacking: boolean;
  playerCombatState: BattleCombatState;
}): BattleCameraMode {
  const inTightCombat =
    s.playerAttacking ||
    s.opponentAttacking ||
    s.playerCombatState === BattleCombatState.BLOCKING ||
    s.playerCombatState === BattleCombatState.PARRY_WINDOW ||
    s.playerCombatState === BattleCombatState.HITSTUN ||
    s.playerCombatState === BattleCombatState.GUARD_BROKEN;

  if (inTightCombat) return "combat";
  if (s.playerCombatState === BattleCombatState.DODGING) return "lockOn";
  return "exploration";
}

export default function BattleCamera() {
  const { camera } = useThree();
  const reduceMotion = useAccessibility((s) => s.reduceMotion);
  const targetRef = useRef(new THREE.Vector3(0, 1.2, 0));
  const posRef = useRef(new THREE.Vector3(0, BASE_HEIGHT, BASE_DIST));
  const frameRef = useRef(0);
  const currentParams = useRef({
    distMul: 1.04,
    heightMul: 1.0,
    targetYOffset: 1.12,
  });

  useFrame((state, rawDelta) => {
    // Camera follow must keep pace with the fighters even at low frame rates.
    // The 0.05s clamp used elsewhere made the camera move at ~5% of real time
    // when frames were slow, which left fighters at the frame edge.
    const delta = Math.min(rawDelta, CAMERA_MAX_FRAME_DELTA);
    frameRef.current += 1;
    const b = useBattle.getState();
    const {
      playerX,
      playerY,
      opponentX,
      opponentY,
      screenShake,
      playerAttacking,
      opponentAttacking,
      playerCombatState,
    } = b;

    const mode = resolveBattleCameraMode({
      playerAttacking,
      opponentAttacking,
      playerCombatState,
    });

    const dx = opponentX - playerX;
    const dy = opponentY - playerY;
    const horizontalSeparation = Math.abs(dx);
    const fullSeparation = Math.sqrt(dx * dx + dy * dy);
    const separation = THREE.MathUtils.clamp(fullSeparation, 3, bt.separationMax);

    // Readability-first rule: the midpoint between both fighters is sacred.
    // Do not lead with velocity or bias toward either fighter; those cinematic
    // offsets were causing the camera to abandon the playable action.
    const midX = (playerX + opponentX) * 0.5;
    const midY = (playerY + opponentY) * 0.5;

    const targetParams = {
      distMul: 1.06,
      heightMul: 1.0,
      targetYOffset: 1.12,
    };

    // Combat should not zoom *into* the action. Give both silhouettes breathing
    // room so attacks, dodges, and knockback remain readable.
    if (mode === "combat") {
      targetParams.distMul = 0.98;
      targetParams.heightMul = 0.98;
      targetParams.targetYOffset = 1.08;
    } else if (mode === "lockOn") {
      targetParams.distMul = 1.0;
      targetParams.heightMul = 0.99;
      targetParams.targetYOffset = 1.1;
    }

    const paramK = 1 - Math.exp(-(mode === "exploration" ? 3.5 : 5.0) * delta);
    currentParams.current.distMul = THREE.MathUtils.lerp(
      currentParams.current.distMul,
      targetParams.distMul,
      paramK,
    );
    currentParams.current.heightMul = THREE.MathUtils.lerp(
      currentParams.current.heightMul,
      targetParams.heightMul,
      paramK,
    );
    currentParams.current.targetYOffset = THREE.MathUtils.lerp(
      currentParams.current.targetYOffset,
      targetParams.targetYOffset,
      paramK,
    );

    const { distMul, heightMul, targetYOffset } = currentParams.current;

    // Horizontal spacing drives the majority of zoom-out. Vertical knockback
    // also contributes so launched fighters remain visible.
    const dynamicDist =
      (BASE_DIST + horizontalSeparation * Math.max(0.26, bt.separationDistScale) + Math.abs(dy) * 0.18) *
      distMul;
    const dynamicHeight =
      (BASE_HEIGHT + separation * Math.max(0.1, bt.separationHeightScale)) * heightMul;

    const idealTarget = new THREE.Vector3(midX, midY + targetYOffset, 0);
    const lookK = 1 - Math.exp(-8 * delta);
    targetRef.current.lerp(idealTarget, lookK);

    // Keep FOV predictable. Wide enough for separation, never so wide that
    // fighters become tiny, and never punch in during hit-stop.
    const targetFov = THREE.MathUtils.clamp(44 + separation * 0.32, 44, 52);

    // Aspect-aware framing: the horizontal half-width at the fighters' depth
    // must cover half the separation plus a margin for each silhouette.
    // Without this, portrait viewports (phones) push both fighters outside the
    // frustum, because the distance was tuned for landscape widths.
    let fitDist = dynamicDist;
    if ("aspect" in camera && typeof camera.aspect === "number" && camera.aspect > 0) {
      const halfTan = Math.tan(THREE.MathUtils.degToRad(targetFov / 2));
      const requiredHalfWidth = horizontalSeparation / 2 + BATTLE_FIT_MARGIN;
      fitDist = Math.max(dynamicDist, requiredHalfWidth / (halfTan * camera.aspect));
    }

    const idealPos = new THREE.Vector3(midX, dynamicHeight, fitDist);
    const posK = 1 - Math.exp(-CAM_LERP * delta);
    posRef.current.lerp(idealPos, posK);

    if ("fov" in camera && typeof camera.fov === "number") {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * delta));
      camera.updateProjectionMatrix();
    }

    let shakeScale = mode === "combat" ? bt.shakeScaleCombat * 0.55 : 0.45;
    if (mode === "lockOn") shakeScale = bt.shakeScaleLockOn * 0.5;
    if (reduceMotion) shakeScale *= bt.reduceMotionShakeMult;

    let shakeX = 0;
    let shakeY = 0;
    if (screenShake > 0.01) {
      const intensity = Math.min(1, screenShake) * shakeScale;
      const t = Math.floor(state.clock.elapsedTime * 60) + frameRef.current;
      shakeX = detRand11(t + SHAKE_SEED_BASE) * intensity * 0.1;
      shakeY = detRand11(t + SHAKE_SEED_BASE + 17) * intensity * 0.07;
    }

    camera.position.set(
      posRef.current.x + shakeX,
      posRef.current.y + shakeY,
      posRef.current.z,
    );
    camera.lookAt(targetRef.current);
  });

  return null;
}
