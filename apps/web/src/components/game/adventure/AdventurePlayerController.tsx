import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { soundManager } from "../../../lib/soundEffects";
import { useAudio, isStatueFighter } from "../../../lib/stores/useAudio";
import { useTouchInput } from "../../../lib/stores/useTouchInput";
import { CombatState } from "../../../game/combat/stateEnums";
import { COMBAT_RANGES, MOVES } from "../../../game/combat/moveData";
import { getMoveFrameTime } from "../../../game/combat/frameTiming";
import { evaluateCancelTransition } from "../../../game/combat/cancelTransition";
import { DODGE, STAMINA_CONFIG, COMBO_CONFIG } from "../../../game/tuning/adventureTuning";
import { getAutoTarget } from "../../../game/combat/targeting";
import * as THREE from "three";
import { MOVEMENT_TUNING } from "../../../game/tuning/movementTuning";
import { canSteerOutOfAttack, stepResponsiveVelocity, resolveBoundedPlanarStep, PLANTED_LOCOMOTION, turnTowardYaw, locomotionTargetYaw, resolvePlanarControlBasis, planarInputToWorld, type PlanarControlBasis } from "../../../game/movement/movementMath";
import { MISSION6_ID, MISSION6_RESCUE_GAMEPAD_BUTTON, findRecoverableMemory, isGamepadRescueEdge } from "../../../lib/mission6";
import { useDuoCombat } from "../../../lib/stores/useDuoCombat";
import { ELEMENTAL_FORCES } from "../../../game/combat/duoCombat";
import { applyDuoAttackHits, executeCounter, executeFinisher } from "../../../game/combat/duoRuntime";

const adv = MOVEMENT_TUNING.adventure;
const WALK_SPEED = adv.walkSpeed;
const RUN_SPEED = adv.runSpeed;
const TURN_SPEED = adv.turnSpeed;
const MOVE_ACCEL = adv.moveAccel;
const MOVE_DECEL = adv.moveDecel;
const MISSION_BOUNDARY = 32;
const PLAYER_HIT_RANGE = COMBAT_RANGES.mission.playerMelee;
const GAMEPAD_DEADZONE = 0.18;
/** Duo combat bindings. Gamepad: LB counter, LT tag, RT finisher,
 *  View/Back cycles the element. Mission 6 memory rescue uses R3. */
const PAD_COUNTER = 4;
const PAD_TAG = 6;
const PAD_FINISHER = 7;
const PAD_ELEMENT = 8;
const TAG_INVULN_SEC = 0.25;

const _camDir = new THREE.Vector3();


function firstConnectedGamepad(): Gamepad | null {
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return null;
  const pads = navigator.getGamepads();
  for (const pad of pads) if (pad?.connected) return pad;
  return null;
}

export default function AdventurePlayerController() {
  const keysRef = useRef<Record<string, boolean>>({});
  const pendingKeyEdgesRef = useRef<Set<string>>(new Set());
  const prevKeysRef = useRef<Record<string, boolean>>({});
  const prevPadButtonsRef = useRef<boolean[]>([]);
  const attackTimerRef = useRef(0);
  const stoneStepTimer = useRef(0);
  const dodgeDirRef = useRef({ x: 0, z: 0 });
  const attackHitRef = useRef(false);
  const velSmoothRef = useRef({ x: 0, z: 0 });
  const controlBasis = useRef<PlanarControlBasis | null>(null);
  const prevHealthRef = useRef<number | null>(null);
  const idleBanterElapsedRef = useRef(0);
  const idleBanterCooldownRef = useRef(0);

  useEffect(() => {
    const lead = useAdventure.getState().player.fighterId === "jax" ? "jax" : "kai";
    useDuoCombat.getState().reset(lead);
    return () => useDuoCombat.getState().reset();
  }, []);

  useEffect(() => {
    const keys = keysRef.current;
    const handleDown = (e: KeyboardEvent) => {
      if (!keys[e.code]) pendingKeyEdgesRef.current.add(e.code);
      keys[e.code] = true;
    };
    const handleUp = (e: KeyboardEvent) => { keys[e.code] = false; };
    const clearHeld = () => {
      Object.keys(keys).forEach((key) => { keys[key] = false; });
      pendingKeyEdgesRef.current.clear();
      prevKeysRef.current = {};
      prevPadButtonsRef.current = [];
      velSmoothRef.current = { x: 0, z: 0 };
      controlBasis.current = null;
      useTouchInput.getState().releaseJoystick();
      useTouchInput.setState({ pendingAttacks: [] });
      const s = useAdventure.getState();
      s.setPlayerVelocity(0, 0);
      s.setPlayerMoving(false, false);
    };
    const onVisibility = () => { if (document.hidden) clearHeld(); };
    window.addEventListener("keydown", handleDown);
    window.addEventListener("keyup", handleUp);
    window.addEventListener("blur", clearHeld);
    window.addEventListener("gamepadconnected", clearHeld);
    window.addEventListener("gamepaddisconnected", clearHeld);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", handleDown);
      window.removeEventListener("keyup", handleUp);
      window.removeEventListener("blur", clearHeld);
      window.removeEventListener("gamepadconnected", clearHeld);
      window.removeEventListener("gamepaddisconnected", clearHeld);
      document.removeEventListener("visibilitychange", onVisibility);
      clearHeld();
    };
  }, []);

  useFrame((state, rawDelta) => {
    let store = useAdventure.getState();
    const keys = keysRef.current;
    const prev = prevKeysRef.current;
    const justPressed = (code: string) => pendingKeyEdgesRef.current.has(code) || (keys[code] && !prev[code]);

    const pad = firstConnectedGamepad();
    const padPressed = (index: number) => !!pad?.buttons[index]?.pressed;
    const padJustPressed = (index: number) => padPressed(index) && !prevPadButtonsRef.current[index];

    const rememberInputs = () => {
      pendingKeyEdgesRef.current.clear();
      prevKeysRef.current = { ...keys };
      prevPadButtonsRef.current = pad ? pad.buttons.map((button) => button.pressed) : [];
    };

    // HUD handles keyboard pause independently of render frames; gamepad Start
    // remains polled before the paused simulation early return.
    if (padJustPressed(9)) {
      store.togglePause();
      rememberInputs();
      return;
    }
    if (store.isPaused) {
      controlBasis.current = null;
      rememberInputs();
      return;
    }

    const realDelta = Math.min(rawDelta, 0.05);
    store.advanceDuoTimers(realDelta);
    store = useAdventure.getState();
    const p = store.player;
    const delta = realDelta * p.timeScale;
    const plantLocomotion = () => {
      velSmoothRef.current = { x: 0, z: 0 };
      const { player } = useAdventure.getState();
      if (player.velocityX || player.velocityZ || player.speed || player.isMoving || player.isRunning) {
        useAdventure.setState({ player: { ...player, ...PLANTED_LOCOMOTION } });
      }
    };
    const rawPadX = pad?.axes?.[0] ?? 0;
    const rawPadY = pad?.axes?.[1] ?? 0;
    const padX = Math.abs(rawPadX) >= GAMEPAD_DEADZONE ? rawPadX : 0;
    const padY = Math.abs(rawPadY) >= GAMEPAD_DEADZONE ? rawPadY : 0;

    if (p.hitStopTimer > 0) {
      store.setHitStopTimer(Math.max(0, p.hitStopTimer - rawDelta));
      // Preserve keyboard edges until the first active simulation frame.
      return;
    }

    if (p.screenShake > 0) store.triggerScreenShake(Math.max(0, p.screenShake - delta * 8));

    const duo = useDuoCombat.getState();
    // Taking damage breaks the current combo string (the Duo Meter is kept).
    if (prevHealthRef.current !== null && p.health < prevHealthRef.current) duo.playerHit();
    prevHealthRef.current = p.health;

    idleBanterCooldownRef.current = Math.max(0, idleBanterCooldownRef.current - realDelta);
    const nearbyThreat = store.enemies.some((enemy) =>
      !enemy.isDead && Math.hypot(enemy.posX - p.posX, enemy.posZ - p.posZ) < 9,
    );
    if (store.duoEnabled && !p.isMoving && !p.isRunning && !p.isAttacking && !nearbyThreat) {
      idleBanterElapsedRef.current += realDelta;
      if (idleBanterElapsedRef.current >= 7 && idleBanterCooldownRef.current <= 0 && store.duoBanterTimer <= 0) {
        store.setDuoBanter(
          p.fighterId === "jax"
            ? "KAI: Eyes up. The city doesn't pause for us."
            : "JAX: We fighting or sightseeing?",
          2.7,
        );
        idleBanterElapsedRef.current = 0;
        idleBanterCooldownRef.current = 18;
      }
    } else {
      idleBanterElapsedRef.current = 0;
    }

    const touch = useTouchInput.getState();
    const touchAttacks = touch.consumeAttacks();

    if (p.staminaRegenDelay > 0) store.setStaminaRegenDelay(Math.max(0, p.staminaRegenDelay - delta));
    if (p.invulnTimer > 0) store.setInvulnTimer(Math.max(0, p.invulnTimer - delta));

    if (p.hitStunTimer > 0) {
      plantLocomotion();
      store.setHitStunTimer(Math.max(0, p.hitStunTimer - delta));
      if (p.hitStunTimer - delta <= 0) store.setCombatState(CombatState.FREE);
      rememberInputs();
      return;
    }

    if (p.combatState === CombatState.DODGING) {
      plantLocomotion();
      const newDodge = p.dodgeTimer - delta;
      if (newDodge <= 0) {
        store.setDodgeTimer(0);
        store.setCombatState(CombatState.FREE);
      } else {
        store.setDodgeTimer(newDodge);
        const dodgeSpeed = DODGE.distance / DODGE.duration;
        const newX = p.posX + dodgeDirRef.current.x * dodgeSpeed * delta;
        const newZ = p.posZ + dodgeDirRef.current.z * dodgeSpeed * delta;
        store.setPlayerPos(
          THREE.MathUtils.clamp(newX, -MISSION_BOUNDARY, MISSION_BOUNDARY),
          0,
          THREE.MathUtils.clamp(newZ, -MISSION_BOUNDARY, MISSION_BOUNDARY),
        );
      }
      rememberInputs();
      return;
    }

    // Gamepad R3 explicitly rescues nearby, unlocked Ashblock memories.
    // Do not change existing X/Y/B/A combat input assignments.
    if (store.missionId === MISSION6_ID &&
        isGamepadRescueEdge(padPressed(MISSION6_RESCUE_GAMEPAD_BUTTON), !!prevPadButtonsRef.current[MISSION6_RESCUE_GAMEPAD_BUTTON])) {
      const memory = findRecoverableMemory(store.objectives.memoryRescues, p.posX, p.posZ);
      if (memory && store.rescueMemory(memory.id)) {
        rememberInputs();
        return;
      }
    }

    const enemies = store.enemies;
    const targetId = getAutoTarget(p.posX, p.posZ, p.rotY, enemies);
    store.setAutoTargetId(targetId);

    const stickRadius = touch.isJoystickActive ? Math.hypot(touch.joystickX, touch.joystickY) : 0;
    const sprint = keys["ShiftLeft"] || keys["ShiftRight"] || padPressed(10) || stickRadius >= 0.94;
    const isRunning = sprint && p.stamina >= 15 * delta;
    const moveSpeed = isRunning ? RUN_SPEED : WALK_SPEED;

    let inputX = 0;
    let inputZ = 0;
    if (keys["KeyW"] || keys["ArrowUp"] || padPressed(12)) inputZ -= 1;
    if (keys["KeyS"] || keys["ArrowDown"] || padPressed(13)) inputZ += 1;
    if (keys["KeyA"] || keys["ArrowLeft"] || padPressed(14)) inputX -= 1;
    if (keys["KeyD"] || keys["ArrowRight"] || padPressed(15)) inputX += 1;
    inputX += padX;
    inputZ += padY;
    if (touch.isJoystickActive) { inputX += touch.joystickX; inputZ += touch.joystickY; }

    const inputLen = Math.sqrt(inputX * inputX + inputZ * inputZ);
    const hasInput = inputLen > (touch.isJoystickActive ? 0.12 : 0.01);
    const throttle = touch.isJoystickActive ? Math.min(1, Math.max(0,(inputLen-.12)/.68)) : 1;
    if (hasInput) { inputX /= inputLen; inputZ /= inputLen; }

    let worldX = 0;
    let worldZ = 0;
    if (hasInput) {
      state.camera.getWorldDirection(_camDir);
      controlBasis.current = resolvePlanarControlBasis(controlBasis.current, { x: _camDir.x, z: _camDir.z });
      const move = planarInputToWorld(inputX, inputZ, controlBasis.current);
      worldX = move.x;
      worldZ = move.z;
    } else {
      controlBasis.current = null;
    }

    // Hot Pizza Slice pickup (Ashblock encounter)
    if ((justPressed("KeyP") || touchAttacks.includes("pizza")) && store.nearbyPizzaId) {
      if (store.collectPizzaSlice(store.nearbyPizzaId)) useAudio.getState().playVictory();
    }

    // Elemental force: 1-4 select directly; G / V / View / touch cycles cleanly through unified store.
    const directElement = ELEMENTAL_FORCES.findIndex((_, i) => justPressed(`Digit${i + 1}`));
    if (directElement >= 0) {
      const targetEl = ELEMENTAL_FORCES[directElement];
      duo.setElement(targetEl);
      useAdventure.setState({ activeElement: targetEl });
    } else if (justPressed("KeyG") || justPressed("KeyV") || padJustPressed(PAD_ELEMENT) || touchAttacks.includes("element")) {
      store.cycleElement();
    }

    // Kai/Jax tag: swap the active brother (short invulnerability on tag-in).
    if ((justPressed("KeyT") || justPressed("KeyQ") || padJustPressed(PAD_TAG) || touchAttacks.includes("tag")) && store.switchLeadHero()) {
      store.setInvulnTimer(Math.max(useAdventure.getState().player.invulnTimer, TAG_INVULN_SEC));
      // Tag cancels the outgoing attack. Never process its stale player
      // snapshot as the incoming hero, or land a phantom hit after the swap.
      attackTimerRef.current = 0;
      attackHitRef.current = false;
      plantLocomotion();
      rememberInputs();
      return;
    }

    // Overhead counter: answers an enemy wind-up via unified duoRuntime; may cancel the player's own attack.
    if (justPressed("KeyF") || padJustPressed(PAD_COUNTER) || touchAttacks.includes("counter") || touchAttacks.includes("parry")) {
      const counter = executeCounter();
      if (counter.verdict === "success") {
        if (!useAudio.getState().isMuted) soundManager.play("block");
        if (p.combatState === CombatState.ATTACKING) store.clearAttack();
        attackTimerRef.current = 0;
        attackHitRef.current = false;
        plantLocomotion();
        rememberInputs();
        return;
      }
    }

    // Kai-Jax fusion finisher: full Duo Meter, from neutral.
    if (p.combatState === CombatState.FREE &&
        (justPressed("KeyR") || padJustPressed(PAD_FINISHER) || touchAttacks.includes("finisher")) &&
        executeFinisher().fired) {
      if (!useAudio.getState().isMuted) soundManager.play("fusion");
      plantLocomotion();
      rememberInputs();
      return;
    }

    if (p.combatState === CombatState.ATTACKING) {
      plantLocomotion();
      attackTimerRef.current = Math.max(0, attackTimerRef.current - delta);
      if (attackTimerRef.current <= 0) {
        store.clearAttack();
        store.setComboTimer(COMBO_CONFIG.resetTime);
        attackHitRef.current = false;
      } else if (!attackHitRef.current) {
        const currentMove = p.attackType ? MOVES[p.attackType] : null;
        if (currentMove) {
          const timing = getMoveFrameTime(currentMove);
          const elapsed = timing.totalTime - attackTimerRef.current;
          if (elapsed >= timing.startupTime && elapsed < timing.startupTime + timing.activeTime) {
            attackHitRef.current = true;
            // Combo-string, element and partner scaling are applied here (duoRuntime).
            const outcome = applyDuoAttackHits(currentMove.damage, p.attackType, PLAYER_HIT_RANGE);
            if (outcome.hitIds.length > 0) {
              useAudio.getState().playHit();
              for (const enemy of enemies) {
                if (outcome.hitIds.includes(enemy.id) && isStatueFighter(enemy.fighterId)) useAudio.getState().playStoneHit();
              }
              store.setHitStopTimer(currentMove.hitStopFrames / 60);
              if (currentMove.hitStopFrames >= 6 || outcome.comboString) {
                store.triggerScreenShake(Math.max(currentMove.hitStopFrames, 6) * 0.12);
                store.triggerTimeScale(0.3, 0.08);
                store.triggerImpactFlash("#ffffff");
              }
            }
          }
        }
      }

      const currentMove = p.attackType ? MOVES[p.attackType] : null;
      if (currentMove && currentMove.cancelAt > 0) {
        const timing = getMoveFrameTime(currentMove);
        const elapsed = timing.totalTime - attackTimerRef.current;
        const lightChainPressed = justPressed("KeyJ") || justPressed("KeyX") || padJustPressed(2) || touchAttacks.includes("attack");
        const heavyChainPressed = justPressed("KeyK") || justPressed("KeyZ") || padJustPressed(3) || touchAttacks.includes("heavy");
        const uppercutChainPressed = justPressed("KeyU") || touchAttacks.includes("uppercut");
        if (elapsed >= timing.cancelTime && (lightChainPressed || heavyChainPressed || uppercutChainPressed)) {
          const nextStep = p.comboStep + 1;
          const moveKey = (heavyChainPressed ? "heavy" : uppercutChainPressed ? "uppercut" : `light${nextStep + 1}`) as keyof typeof MOVES;
          const routeAllowed = (heavyChainPressed || uppercutChainPressed) ? p.comboStep >= 1 : true;
          const decision = nextStep < COMBO_CONFIG.maxChain && routeAllowed && MOVES[moveKey]
            ? evaluateCancelTransition({
                currentMove: p.attackType as keyof typeof MOVES,
                elapsedSeconds: elapsed, attacking: p.combatState === CombatState.ATTACKING,
                dodging: false,
                guardBroken: false, hitstun: false,
                stamina: p.stamina,
              }, moveKey)
            : { allowed: false as const };
          if (decision.allowed && store.useStamina(MOVES[moveKey].staminaCost)) {
            const move = MOVES[moveKey];
            store.playerAttack(moveKey as any);
            attackTimerRef.current = getMoveFrameTime(move).totalTime;
            attackHitRef.current = false;
            store.setComboStep(nextStep);
            store.setSuperArmor("superArmor" in move && !!move.superArmor);
            if (targetId) {
              const target = enemies.find((e) => e.id === targetId);
              if (target) store.setPlayerRot(Math.atan2(target.posX - p.posX, target.posZ - p.posZ));
            }
          }
        }
      }
      // Movement cancel: once the hit window is over, a held direction in the
      // last recovery frames ends the attack and runs straight into movement.
      const tailMove = p.attackType ? MOVES[p.attackType] : null;
      const steerOut = hasInput && attackTimerRef.current > 0 && tailMove &&
        canSteerOutOfAttack(getMoveFrameTime(tailMove).totalTime - attackTimerRef.current, getMoveFrameTime(tailMove));
      if (!steerOut) {
        rememberInputs();
        return;
      }
      store.clearAttack();
      store.setComboTimer(COMBO_CONFIG.resetTime);
      attackTimerRef.current = 0;
      attackHitRef.current = false;
    }

    const exhausted = p.stamina < STAMINA_CONFIG.exhaustedThreshold;
    const wantDodge = justPressed("Space") || padJustPressed(0) || padJustPressed(5) || touchAttacks.includes("dodge");
    if (wantDodge && !exhausted && store.useStamina(DODGE.staminaCost)) {
      plantLocomotion();
      store.setCombatState(CombatState.DODGING);
      store.setDodgeTimer(DODGE.duration);
      store.setInvulnTimer(Math.max(useAdventure.getState().player.invulnTimer, DODGE.iFrames / 60));
      useAudio.getState().playDodge();
      dodgeDirRef.current = hasInput ? { x: worldX, z: worldZ } : { x: -Math.sin(p.rotY), z: -Math.cos(p.rotY) };
      rememberInputs();
      return;
    }

    let attackInput: string | null = null;
    if (justPressed("KeyJ") || justPressed("KeyX") || padJustPressed(2) || touchAttacks.includes("attack")) attackInput = "light1";
    else if (justPressed("KeyK") || justPressed("KeyZ") || padJustPressed(3) || touchAttacks.includes("heavy")) attackInput = "heavy";
    else if (justPressed("KeyU") || touchAttacks.includes("uppercut")) attackInput = "uppercut";
    else if (justPressed("KeyL") || justPressed("KeyC") || padJustPressed(1) || touchAttacks.includes("skill")) attackInput = "skill";

    if (attackInput && !exhausted) {
      const moveData = MOVES[attackInput];
      if (moveData && store.useStamina(moveData.staminaCost)) {
        store.playerAttack(attackInput as any);
        plantLocomotion();
        if (!useAudio.getState().isMuted) soundManager.play(
          attackInput === "skill" ? "special" : attackInput === "heavy" ? "kick" : "punch"
        );
        attackTimerRef.current = getMoveFrameTime(moveData).totalTime;
        attackHitRef.current = false;
        store.setComboStep(0);
        store.setSuperArmor(!!moveData.superArmor);
        if (targetId) {
          const target = enemies.find((e) => e.id === targetId);
          if (target) store.setPlayerRot(Math.atan2(target.posX - p.posX, target.posZ - p.posZ));
        }
        if (isStatueFighter(p.fighterId)) useAudio.getState().playStoneAttack();
        rememberInputs();
        return;
      }
    }

    const targetVx = worldX * moveSpeed * throttle;
    const targetVz = worldZ * moveSpeed * throttle;
    const responsive = {
      accelDamp: adv.accelDamp, decelDamp: adv.decelDamp, pivotDamp: adv.pivotDamp,
      pivotMinSpeed: adv.pivotMinSpeed, minAccel: MOVE_ACCEL, minDecel: MOVE_DECEL,
    };
    let svx = stepResponsiveVelocity(velSmoothRef.current.x, targetVx, delta, responsive);
    let svz = stepResponsiveVelocity(velSmoothRef.current.z, targetVz, delta, responsive);
    if (!hasInput) {
      if (Math.abs(svx) < 0.05) svx = 0;
      if (Math.abs(svz) < 0.05) svz = 0;
    }
    const cap = moveSpeed + 0.01;
    const vlen = Math.sqrt(svx * svx + svz * svz);
    if (vlen > cap && vlen > 0) { svx = (svx / vlen) * cap; svz = (svz / vlen) * cap; }
    const resolved = resolveBoundedPlanarStep(
      { x: p.posX, z: p.posZ }, { x: svx, z: svz }, delta, MISSION_BOUNDARY,
    );
    const moving = resolved.speed > 0.15;
    // Outward wall pressure cannot keep an invisible velocity reservoir or a
    // running animation alive while the fighter is stationary.
    velSmoothRef.current = resolved.velocity;
    store.setPlayerVelocity(resolved.velocity.x, resolved.velocity.z);
    store.setPlayerMoving(moving, moving && isRunning);

    if (moving && hasInput && isStatueFighter(p.fighterId)) {
      stoneStepTimer.current += delta;
      const stepInterval = isRunning ? 0.3 : 0.5;
      if (stoneStepTimer.current >= stepInterval) { stoneStepTimer.current = 0; useAudio.getState().playStoneMove(); }
    } else stoneStepTimer.current = 0;

    if (isRunning && hasInput && moving) store.useStamina(15 * delta);
    else if (p.staminaRegenDelay <= 0 && p.combatState === CombatState.FREE) store.regenStamina(STAMINA_CONFIG.regenRate * delta);

    if (moving || hasInput) {
      const targetRot = locomotionTargetYaw(p.rotY, resolved.velocity,
        hasInput ? { x: worldX, z: worldZ } : { x: 0, z: 0 });
      store.setPlayerRot(turnTowardYaw(p.rotY, targetRot, TURN_SPEED, delta));
    }

    const { x: newX, z: newZ } = resolved.position;
    store.setPlayerPos(newX, 0, newZ);

    const aliveForCombat = store.enemies.filter((e) => !e.isDead);
    const enemyNearby = aliveForCombat.some((e) => {
      const dx = newX - e.posX;
      const dz = newZ - e.posZ;
      return dx * dx + dz * dz < 12 * 12;
    });
    store.setPlayerCombat(enemyNearby || p.isAttacking || p.hitStunTimer > 0 || p.combatState !== CombatState.FREE);

    if (p.comboTimer > 0) {
      const newTimer = p.comboTimer - delta;
      if (newTimer <= 0) { store.setComboTimer(0); store.setComboStep(0); }
      else store.setComboTimer(newTimer);
    }

    rememberInputs();
  });

  return null;
}
