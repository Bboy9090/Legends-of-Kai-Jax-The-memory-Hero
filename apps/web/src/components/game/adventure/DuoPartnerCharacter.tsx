import { useMemo, useRef, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { getFighterById } from "../../../lib/characters";
import OptimizedBeastModel from "../models/OptimizedBeastModel";
import ElementalAura from "./ElementalAura";
import { advanceMobileFormation, type MobileFormation } from "./mobileFrame";
import { isTouchDevice } from "../../../lib/touchUtils";

export default function DuoPartnerCharacter() {
  const groupRef = useRef<THREE.Group>(null);
  const mobile = useRef(isTouchDevice());
  const formation = useRef<MobileFormation | null>(null);
  const session = useRef<number | null>(null);
  const enabled = useAdventure((s) => s.duoEnabled);
  const partnerHero = useAdventure((s) => s.partnerHero);
  const activeElement = useAdventure((s) => s.activeElement);
  const duoFinisherTimer = useAdventure((s) => s.duoFinisherTimer);
  const isMoving = useAdventure((s) => s.player.isMoving);
  const isRunning = useAdventure((s) => s.player.isRunning);
  const velocityX = useAdventure((s) => s.player.velocityX);
  const velocityZ = useAdventure((s) => s.player.velocityZ);
  const beast = useMemo(() => getFighterById(partnerHero), [partnerHero]);

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    if (!group || !enabled) return;
    const state = useAdventure.getState();
    const player = state.player;
    const forwardX = Math.sin(player.rotY);
    const forwardZ = Math.cos(player.rotY);
    const rightX = Math.cos(player.rotY);
    const rightZ = -Math.sin(player.rotY);

    let x = player.posX + rightX * 1.55 - forwardX * 1.25;
    let z = player.posZ + rightZ * 1.55 - forwardZ * 1.25;
    if (mobile.current) {
      if (session.current !== state.roamSessionId) {
        session.current = state.roamSessionId;
        formation.current = null;
      }
      formation.current = advanceMobileFormation(player, formation.current, rawDelta);
      x = formation.current.point.posX;
      z = formation.current.point.posZ;
    }
    const target = state.duoFinisherTargetId
      ? state.enemies.find((enemy) => enemy.id === state.duoFinisherTargetId && !enemy.isDead)
      : undefined;

    if (state.duoFinisherTimer > 0 && target) {
      const directionX = target.posX - player.posX;
      const directionZ = target.posZ - player.posZ;
      const length = Math.max(0.001, Math.hypot(directionX, directionZ));
      const attackX = target.posX - directionX / length * 1.15;
      const attackZ = target.posZ - directionZ / length * 1.15;
      const progress = Math.max(0, Math.min(1, 1 - state.duoFinisherTimer / 0.92));
      const dash = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
      const eased = dash * dash * (3 - 2 * dash);
      x = THREE.MathUtils.lerp(x, attackX, eased);
      z = THREE.MathUtils.lerp(z, attackZ, eased);
      group.rotation.y = Math.atan2(target.posX - x, target.posZ - z);
    } else {
      group.rotation.y = player.rotY;
    }

    const pulse = state.tagSwitchTimer > 0 ? 1 + Math.sin(state.tagSwitchTimer * 42) * 0.045 : 1;
    group.scale.setScalar(pulse);
    group.position.set(x, player.posY, z);
    group.visible = state.duoEnabled;
  });

  if (!enabled || !beast) return null;

  return (
    <group ref={groupRef} name={"duo-partner-" + partnerHero}>
      <ElementalAura force={activeElement} intensity={0.48} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[0.56, 0.68, 32]} />
        <meshBasicMaterial color={beast.accentColor || beast.color} transparent opacity={0.68} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Suspense fallback={null}>
        <OptimizedBeastModel
          presentationAxis="adventure-z"
          key={partnerHero}
          beast={beast}
          isAttacking={duoFinisherTimer > 0}
          isMoving={isMoving || isRunning}
          isRunning={isRunning}
          locomotionSpeed={Math.hypot(velocityX, velocityZ)}
          attackType={duoFinisherTimer > 0 ? "ultimate" : null}
          isInvulnerable={false}
          hitAnim={0}
          locomotionState="neutral"
        />
      </Suspense>
    </group>
  );
}
