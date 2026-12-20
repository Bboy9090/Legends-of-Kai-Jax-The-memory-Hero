import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useBattle } from "../../lib/stores/useBattle";
import { BattleCombatState } from "../../game/combat/stateEnums";
import { detRand11, type BattleCameraMode } from "../../lib/cameraModes";
import { useAccessibility } from "../../lib/stores/useAccessibility";
import { CAMERA_TUNING } from "../../game/tuning/cameraTuning";

import { duelFrame } from "./BattleFraming";

const bt = CAMERA_TUNING.battle;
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
  const radius = useRef(0);
  const frameRef = useRef(0);

  // Follow the same committed React snapshot as the two rendered groups.
  // The simulation can advance before the meshes commit during a long frame.
  const playerX = useBattle(s => s.playerX);
  const playerY = useBattle(s => s.playerY);
  const opponentX = useBattle(s => s.opponentX);
  const opponentY = useBattle(s => s.opponentY);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    frameRef.current += 1;
    const b = useBattle.getState();
    const {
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

    const aspect = state.size.width / Math.max(1, state.size.height);
    if (aspect <= 0) return;
    const frame = duelFrame(playerX, playerY, opponentX, opponentY, aspect);
    const midX = frame.x;
    // Expand immediately on knockback or rotation. Ease only the return.
    radius.current = Math.max(frame.distance,
      THREE.MathUtils.damp(radius.current, frame.distance, 5, delta));
    if (camera instanceof THREE.PerspectiveCamera && (camera.fov !== frame.fov || camera.aspect !== aspect)) {
      camera.aspect = aspect;
      camera.fov = frame.fov;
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
      midX + shakeX,
      frame.y + radius.current * Math.sin(frame.pitch) + shakeY,
      radius.current * Math.cos(frame.pitch),
    );
    camera.lookAt(midX, frame.y, 0);
  });

  return null;
}
