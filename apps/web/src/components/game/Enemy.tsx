import React, { useRef, useMemo, useState, useEffect, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Points, PointMaterial, useGLTF, useAnimations } from "@react-three/drei";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { type Enemy as EnemyType } from "../../lib/gameLogic";
import { getAssetPath } from "../../lib/assetPath";

interface EnemyProps {
  enemy: EnemyType;
  /** Actual arena position, supplied by the owner of player state. */
  player: Readonly<Pick<THREE.Vector3, "x" | "y" | "z">>;
  /** Combat owner applies damage, including its own guards. */
  takeDamage: (damage: number) => void;
}

const RUNNER_VILLAIN_GLB: Record<string, string> = {
  scuttle: "/models/enemies/syndicate_stalker_master.glb",
  stomper: "/models/enemies/fang_enforcer_master.glb",
  goo: "/models/enemies/erasure_choir_master.glb",
  default: "/models/enemies/hollow_architect_master.glb",
};

class VillainMeshErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {}
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function DuoVillainGlb({
  modelPath,
  targetHeight,
  isAggressive,
  aiState,
}: {
  modelPath: string;
  targetHeight: number;
  isAggressive: boolean;
  aiState: "patrol" | "aggressive" | "attacking" | "stunned";
}) {
  const rootRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(getAssetPath(modelPath));

  const { clonedScene, normScale, offsetY } = useMemo(() => {
    const copy = SkeletonUtils.clone(scene);
    copy.traverse((obj: THREE.Object3D) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(copy);
    const size = box.getSize(new THREE.Vector3());
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;
    const minY = Number.isFinite(box.min.y) ? -box.min.y * scale : 0;
    return { clonedScene: copy, normScale: scale, offsetY: minY };
  }, [scene, targetHeight]);

  const { actions } = useAnimations(animations, rootRef);

  useEffect(() => {
    const preferred =
      aiState === "attacking"
        ? "attack_1"
        : isAggressive
        ? "run"
        : "idle";
    const action = actions[preferred] ?? actions.idle ?? Object.values(actions)[0];
    if (!action) return;
    action.reset().fadeIn(0.15).play();
    return () => {
      action.fadeOut(0.15);
    };
  }, [actions, aiState, isAggressive]);

  return (
    <group ref={rootRef} position={[0, offsetY - targetHeight * 0.5, 0]} scale={[normScale, normScale, normScale]}>
      <primitive object={clonedScene} />
    </group>
  );
}

export default function Enemy({ enemy, player, takeDamage }: EnemyProps) {
  const meshRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);

  const [isAggressive, setIsAggressive] = useState(false);
  const [attackCooldown, setAttackCooldown] = useState(0);
  const [, setLastAttackTime] = useState(0);
  const [aiState, setAiState] = useState<"patrol" | "aggressive" | "attacking" | "stunned">("patrol");

  const effectParticles = useMemo(() => {
    const count = enemy.enemyType === "scuttle" ? 15 : enemy.enemyType === "stomper" ? 20 : 12;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      position: [
        (Math.random() - 0.5) * 2,
        Math.random() * 1.5,
        (Math.random() - 0.5) * 2,
      ] as [number, number, number],
      radius: 0.05 + Math.random() * 0.08,
      speed: 0.5 + Math.random() * 1.5,
    }));
  }, [enemy.id, enemy.enemyType]);

  useFrame((state, delta) => {
    if (!meshRef.current || !enemy.active) return;

    const time = state.clock.elapsedTime;
    const distanceToPlayer = Math.abs(player.x - enemy.position.x);
    const isPlayerNear = distanceToPlayer < 8;

    if (attackCooldown > 0) {
      setAttackCooldown((prev) => Math.max(0, prev - delta));
    }

    if (isPlayerNear && aiState === "patrol") {
      setAiState("aggressive");
      setIsAggressive(true);
    } else if (!isPlayerNear && aiState === "aggressive") {
      setAiState("patrol");
      setIsAggressive(false);
    }

    if (enemy.enemyType === "scuttle") {
      const speed = isAggressive ? enemy.speed * 1.5 : enemy.speed;
      meshRef.current.position.z -= speed * delta;
      meshRef.current.rotation.y += delta * (isAggressive ? 4.5 : 2.0);
      if (isAggressive) {
        meshRef.current.position.y = Math.abs(Math.sin(time * 12)) * 0.25;
      }
    } else if (enemy.enemyType === "stomper") {
      const stompIntensity = isAggressive ? 6 : 4;
      const stomp = Math.sin(time * stompIntensity);
      meshRef.current.position.y = Math.abs(stomp) * (isAggressive ? 0.55 : 0.35);
      if (isPlayerNear && attackCooldown <= 0 && Math.abs(player.x - enemy.position.x) < 2) {
        setAttackCooldown(2.0);
        setLastAttackTime(time);
        setAiState("attacking");
        takeDamage(25);
      }
    } else if (enemy.enemyType === "goo") {
      if (isPlayerNear && attackCooldown <= 0) {
        setAttackCooldown(3.0);
        setAiState("attacking");
        takeDamage(15);
      }
    }

    if (eyeRef.current && isAggressive) {
      const direction = new THREE.Vector3(
        player.x - enemy.position.x,
        player.y - enemy.position.y,
        player.z - enemy.position.z
      ).normalize();
      eyeRef.current.lookAt(
        enemy.position.x + direction.x,
        enemy.position.y + direction.y,
        enemy.position.z + direction.z
      );
    }
  });

  if (!enemy.active) return null;

  const getEnemyConfig = () => {
    switch (enemy.enemyType) {
      case "scuttle":
        return { primaryColor: "#FF2222", accentColor: "#CC0000", glowColor: "#FF6666", eyeColor: "#000000" };
      case "stomper":
        return { primaryColor: "#4444FF", accentColor: "#2222CC", glowColor: "#6666FF", eyeColor: "#000000" };
      case "goo":
        return { primaryColor: "#44FF44", accentColor: "#22CC22", glowColor: "#66FF66", eyeColor: "#000000" };
      default:
        return { primaryColor: "#FF44FF", accentColor: "#CC22CC", glowColor: "#FF66FF", eyeColor: "#000000" };
    }
  };

  const config = getEnemyConfig();
  const targetHeight =
    enemy.enemyType === "stomper" ? 2.8 : enemy.enemyType === "goo" ? 2.1 : 2.3;
  const modelPath = RUNNER_VILLAIN_GLB[enemy.enemyType] ?? RUNNER_VILLAIN_GLB.default;

  return (
    <group ref={meshRef} position={enemy.position}>
      <VillainMeshErrorBoundary>
        <Suspense fallback={null}>
          <DuoVillainGlb
            modelPath={modelPath}
            targetHeight={targetHeight}
            isAggressive={isAggressive}
            aiState={aiState}
          />
        </Suspense>
      </VillainMeshErrorBoundary>

      <group ref={eyeRef} />

      {isAggressive && (
        <mesh>
          <sphereGeometry args={[targetHeight * 0.72, 16, 12]} />
          <meshBasicMaterial
            color={config.glowColor}
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
      )}

      {enemy.enemyType === "stomper" && attackCooldown > 1.5 && (
        <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2, 3, 16]} />
          <meshStandardMaterial
            color="#FF4444"
            transparent
            opacity={0.6}
            emissive="#FF4444"
            emissiveIntensity={0.8}
          />
        </mesh>
      )}

      {enemy.enemyType === "goo" && attackCooldown > 2.0 && (
        <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1, 4, 16]} />
          <meshStandardMaterial
            color={config.glowColor}
            transparent
            opacity={0.4}
            emissive={config.glowColor}
            emissiveIntensity={0.8}
          />
        </mesh>
      )}

      <Points positions={new Float32Array(effectParticles.flatMap((p) => p.position))}>
        <PointMaterial
          size={isAggressive ? 0.08 : 0.05}
          color={config.glowColor}
          transparent
          opacity={isAggressive ? 1.0 : 0.6}
          sizeAttenuation
          depthWrite={false}
        />
      </Points>
    </group>
  );
}
