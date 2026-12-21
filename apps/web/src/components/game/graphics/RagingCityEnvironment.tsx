import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { getEnvironmentModelPath } from "../../../assets/modelRegistry";

/**
 * Blender-built Raging City environment for the battle scene
 * (scripts/blender/build_kaijax_assets.py): twilight/storm sky dome, drifting cloud ring,
 * and the Ashblock Heights arena shell (beveled deck rim, neon pylons, rooftop props,
 * distant skyline) framing the existing procedural BattleArena street deck.
 *
 * Purely additive: if a GLB fails to load (offline, mocked WebGL in tests), the error boundary
 * renders nothing and the existing arena stays exactly as before.
 */

class EnvironmentBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("[RagingCityEnvironment] environment GLB unavailable; keeping procedural arena", err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useEnvironmentScene(key: Parameters<typeof getEnvironmentModelPath>[0]) {
  const { scene } = useGLTF(getEnvironmentModelPath(key));
  // Clone so remounts (round restarts) never share mutated materials with the cache.
  return useMemo(() => scene.clone(true), [scene]);
}

function SkyDome() {
  const scene = useEnvironmentScene("ragingCitySkyDome");
  useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Painted with vertex colours in Blender: show them unlit, never fogged, always behind.
      // DoubleSide: the dome's normals (and winding) were flipped inward in Blender, so the
      // inside is already the front face; BackSide would cull exactly the faces we look at.
      mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false });
      mesh.renderOrder = -10;
      mesh.frustumCulled = false;
    });
  }, [scene]);
  return <primitive object={scene} />;
}

function CloudRing({ drift }: { drift: boolean }) {
  const scene = useEnvironmentScene("ragingCityCloudRing");
  const ref = useRef<THREE.Group>(null);
  useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = new THREE.MeshLambertMaterial({
        vertexColors: true,
        color: "#8f86b0",
        emissive: "#1c1430",
        fog: false,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      mesh.renderOrder = -9;
    });
  }, [scene]);
  useFrame((_, delta) => {
    // Slow drift; disabled under reduced motion.
    if (drift && ref.current) ref.current.rotation.y += Math.min(delta, 0.05) * 0.006;
  });
  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}

function ArenaShell() {
  const scene = useEnvironmentScene("ashblockHeightsArena");
  useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      mesh.castShadow = false;
    });
  }, [scene]);
  return <primitive object={scene} />;
}

export default function RagingCityEnvironment({ reduceMotion = false, showArena = true }: { reduceMotion?: boolean; showArena?: boolean }) {
  return (
    <EnvironmentBoundary>
      <Suspense fallback={null}>
        <SkyDome />
        <CloudRing drift={!reduceMotion} />
        {showArena ? <ArenaShell /> : null}
      </Suspense>
    </EnvironmentBoundary>
  );
}
