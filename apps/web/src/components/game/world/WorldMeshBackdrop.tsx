import React, { Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { type BiomeId, getArenaWorldModelPath } from '../../../assets/arenaRegistry';

interface WorldMeshBackdropProps {
  biome?: BiomeId;
  verifiedModelUrl?: string;
  arenaId?: string;
  scale?: number;
  position?: [number, number, number];
}

class WorldMeshErrorBoundary extends React.Component<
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

function WorldMeshInner({ modelPath, scale = 1, position = [0, -0.02, 0] }: {
  modelPath: string;
  scale?: number;
  position?: [number, number, number];
}) {
  const { scene } = useGLTF(modelPath);
  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child: THREE.Object3D) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  useEffect(() => {
    return () => {
      cloned.traverse((child: THREE.Object3D) => {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
    };
  }, [cloned]);

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <primitive object={cloned} />
    </group>
  );
}

/**
 * Renders the sculpted 3D biome diorama GLB for an arena or adventure zone.
 */
export default function WorldMeshBackdrop({
  biome,
  verifiedModelUrl,
  arenaId,
  scale = 1,
  position = [0, -0.02, 0],
}: WorldMeshBackdropProps) {
  if (verifiedModelUrl) return <WorldMeshInner modelPath={verifiedModelUrl} scale={scale} position={position} />;
  const modelPath = getArenaWorldModelPath(biome ?? arenaId ?? 'urban');

  return (
    <WorldMeshErrorBoundary>
      <Suspense fallback={null}>
        <WorldMeshInner modelPath={modelPath} scale={scale} position={position} />
      </Suspense>
    </WorldMeshErrorBoundary>
  );
}
