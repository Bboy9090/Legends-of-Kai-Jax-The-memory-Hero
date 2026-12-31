import { CombatState } from "../../../game/combat/stateEnums";
import { useRef, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import { useAdventure } from "../../../lib/stores/useAdventure";
import OptimizedBeastModel from "../models/OptimizedBeastModel";
import { getFighterById } from "../../../lib/characters";
import * as THREE from "three";
import { getQualitySettings } from "../../../lib/threejs/PerformanceOptimizer";
import ElementalAura from "./ElementalAura";

interface Props {
  fighterId?: string;
  verifiedModelUrl?: string;
  accentColor?: string;
}

/**
 * Non-obscuring player locator: a pulsing ring on the ground plus a small
 * floating pointer above the character. Lets you find your fighter in missions
 * without covering the model.
 */
function PlayerLocator({ accentColor }: { accentColor: string }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const arrowRef = useRef<THREE.Mesh>(null);
  const compact = getQualitySettings().deviceType !== "desktop";

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 3) * 0.08;
      ringRef.current.scale.set(s, s, s);
    }
    if (arrowRef.current) {
      arrowRef.current.position.y = 2.7 + Math.sin(t * 2.5) * 0.12;
    }
  });

  return (
    <group name="player-locator">
      {!compact && <pointLight position={[0, 2.2, 1.2]} intensity={1.4} distance={7} color="#ffffff" />}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.55, 0.72, compact ? 16 : 40]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.75} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={arrowRef} position={[0, 2.7, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.16, 0.34, 4]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.85} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * AdventureCharacter bridges useAdventure state into the battle-proven model
 * renderer while keeping the player visually locatable in Mission mode.
 */
export default function AdventureCharacter({
  fighterId,
  verifiedModelUrl,
  accentColor,
}: Props) {
  const groupRef = useRef<THREE.Group>(null);

  const stateFighterId = useAdventure((s) => s.player.fighterId);
  const duoFinisherTimer = useAdventure((s) => s.duoFinisherTimer);
  const activeElement = useAdventure((s) => s.activeElement);
  const isAttacking = useAdventure((s) => s.player.isAttacking);
  const isMoving = useAdventure((s) => s.player.isMoving);
  const isRunning = useAdventure((s) => s.player.isRunning);
  const hitStunTimer = useAdventure((s) => s.player.hitStunTimer);
  const attackType = useAdventure((s) => s.player.attackType);
  const invulnTimer = useAdventure((s) => s.player.invulnTimer);
  const posY = useAdventure((s) => s.player.posY);
  const combatState = useAdventure((s) => s.player.combatState);
  const velocityX = useAdventure((s) => s.player.velocityX);
  const velocityZ = useAdventure((s) => s.player.velocityZ);

  const yOffset = useRef(0);
  const resolvedFighterId = fighterId ?? stateFighterId;
  const beast = getFighterById(resolvedFighterId) ?? { id: resolvedFighterId, color: "#1a1a1a", accentColor: accentColor || "#00f0ff" };
  const resolvedAccent = accentColor || beast.accentColor || beast.color;

  useFrame(() => {
    if (!groupRef.current) return;
    const { player: latestPlayer } = useAdventure.getState();

    groupRef.current.position.set(latestPlayer.posX, latestPlayer.posY + yOffset.current, latestPlayer.posZ);
    groupRef.current.rotation.y = latestPlayer.rotY;
    groupRef.current.visible = true;

    if (!groupRef.current.userData.visibilityLogged) {
      console.log(
        "[AdventureCharacter] Frame update - meshes:",
        groupRef.current.children.length,
        "visible:",
        groupRef.current.visible,
      );
      groupRef.current.userData.visibilityLogged = true;
    }
  });

  return (
    <group ref={groupRef} name="adventure-player-root">
      <PlayerLocator accentColor={resolvedAccent} />
      <ElementalAura force={activeElement} intensity={0.92} />

      <Suspense fallback={null}>
        <OptimizedBeastModel
          presentationAxis="adventure-z"
          key={resolvedFighterId}
          beast={beast}
          verifiedModelUrl={resolvedFighterId === "kai" ? verifiedModelUrl : undefined}
          isAttacking={isAttacking || duoFinisherTimer > 0}
          isMoving={isMoving || isRunning}
          isRunning={isRunning}
          locomotionSpeed={Math.hypot(velocityX, velocityZ)}
          attackType={duoFinisherTimer > 0 ? "ultimate" : attackType}
          isInvulnerable={invulnTimer > 0}
          hitAnim={hitStunTimer > 0 ? 1 : 0}
          locomotionState={
            combatState === CombatState.DODGING
              ? "dodge"
              : combatState === CombatState.HITSTUN || hitStunTimer > 0
              ? "hitstun"
              : posY > 0.3
              ? "airborne"
              : "neutral"
          }
        />
      </Suspense>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -posY + 0.02, 0]}>
        <circleGeometry args={[0.64, 20]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={Math.max(0, 0.4 - posY * 0.2)}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
