import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useBattle } from "../../lib/stores/useBattle";
import { useAudio } from "../../lib/stores/useAudio";
import BattleCamera from "./BattleCamera";
import { getFighterById } from "../../lib/characters";
import BattleArena from "./BattleArena";
import BattlePlayer from "./BattlePlayer";
import Opponent from "./Opponent";
import PlayerController from "./PlayerController";
import OpponentAI from "./OpponentAI";
import ParticleManager from "./ParticleManager";
import CameraEffects from "./CameraEffects";
import AttackTrails from "./AttackTrails";
import EffectManager from "./EffectManager";
import BattleReadabilityOverlay from "./BattleReadabilityOverlay";
import BattleSessionGuard from "./BattleSessionGuard";
import SceneEnvironment from "./graphics/SceneEnvironment";
import { LegendaryLightingRig } from "./graphics/LegendaryGraphicsSystem";
import CinematicPostFX from "./graphics/CinematicPostFX";
import RagingCityEnvironment from "./graphics/RagingCityEnvironment";
import GodInvocation from "./graphics/SabertoothGods";
import { useAccessibility } from "../../lib/stores/useAccessibility";

/* eslint-disable react/no-unknown-property */
import { getQualitySettings } from "../../lib/threejs/PerformanceOptimizer";
import { floorY } from "./BattleFraming";
import { useMemo } from "react";

export default function BattleScene() {
  const compact = useMemo(() => getQualitySettings().deviceType !== "desktop", []);
  const {
    updateRoundTimer,
    battlePhase,
    playerFighterId,
    screenShake,
    hitStop,
    screenFlash,
    playerAttacking,
    playerAttackType,
    opponentAttacking,
    comboCount,
    maxCombo,
    playerHealth,
    opponentHealth,
    maxHealth,
    playerCombatState,
  } = useBattle();
  const reduceMotion = useAccessibility((s) => s.reduceMotion);
  const playerFighter = getFighterById(playerFighterId);
  const isKaiJax = ["kai-jax", "kaijax", "kai_jax"].includes(playerFighterId);
  const grade =
    isKaiJax ? "cosmic" : ["jaxon", "jax"].includes(playerFighterId) ? "ice" : ["kaison", "kai"].includes(playerFighterId) ? "ember" : "neutral";
  const accent = playerFighter?.accentColor || "#00f2ff";
  const bgColor = grade === "cosmic" ? "#0b0b18" : grade === "ice" ? "#0b1d34" : grade === "ember" ? "#2a0d0d" : "#121224";
  const fogColor = grade === "cosmic" ? "#111128" : grade === "ice" ? "#11384a" : grade === "ember" ? "#3a1410" : "#14142a";
  const chaos =
    (playerAttacking ? 0.12 : 0) +
    (opponentAttacking ? 0.12 : 0) +
    (comboCount >= 5 ? Math.min(0.2, (comboCount - 5) * 0.02) : 0) +
    (playerCombatState === "BLOCKING" || playerCombatState === "PARRY_WINDOW" ? 0.15 : 0);

  const rawPunch =
    screenShake * 1.6 +
    (hitStop > 0 ? 0.65 : 0) +
    (screenFlash ? 0.35 : 0) +
    (playerAttacking && playerAttackType === "ultimate"
      ? 0.55
      : playerAttacking && playerAttackType === "special"
        ? 0.25
        : 0);

  const punch =
    Math.min(1, rawPunch * Math.max(0.45, 1 - chaos * 0.85) * (reduceMotion ? 0.38 : 1)) || 0;

  useEffect(() => {
    const delayMs = 400;
    const timer = setTimeout(() => {
      const s = useBattle.getState();
      if (s.battlePhase === "preRound") {
        s.startBattle();
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, []);

  useFrame((_state, rawDelta) => {
    if (battlePhase === 'fighting') {
      const delta = Math.min(rawDelta, 0.05);
      updateRoundTimer(delta);
      const comboIntensity = Math.min(1, (comboCount + (maxCombo > 0 ? maxCombo * 0.2 : 0)) / 8);
      const healthIntensity = 1 - Math.min(playerHealth, opponentHealth) / maxHealth;
      const intensity = comboIntensity * 0.6 + healthIntensity * 0.4;
      const audio = useAudio.getState();
      if (audio.battleIntensity !== intensity) audio.setBattleIntensity(intensity);
    }
  });

  return (
    <>
      <BattleSessionGuard />
      <BattleCamera />
      <BattleReadabilityOverlay />

      {compact ? <>
        <hemisphereLight args={["#fff4ee", "#8196bc", 1.8]} />
        <directionalLight position={[4, 7, 5]} intensity={1.55} />
        {/* One-time light bake so the heroes' PBR metal/roughness maps read correctly on phones. */}
        <SceneEnvironment mode="night" environmentIntensity={0.45} resolution={128} />
      </> : <>
      <LegendaryLightingRig />
      <SceneEnvironment mode="night" environmentIntensity={0.45} />
      <CinematicPostFX grade={grade} accent={accent} punch={punch} center={[0.5, 0.44]} />
      </>}

      <color attach="background" args={[bgColor]} />

      {!compact && <RagingCityEnvironment reduceMotion={reduceMotion} />}
      <BattleArena compact={compact} />
      {/* First Sabertooth Gods: special = elemental invocation, ultimate = fusion ignition */}
      <GodInvocation reduceMotion={reduceMotion} />
      <group position={[0, -floorY, 0]}>
        <BattlePlayer />
        <Opponent />
      </group>
      <PlayerController />
      <OpponentAI />
      <ParticleManager />
      <AttackTrails />
      <EffectManager />
      <CameraEffects />

      <fog attach="fog" args={[fogColor, 74, 105]} />
    </>
  );
}
