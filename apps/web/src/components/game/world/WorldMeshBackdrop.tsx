import { Component, Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { getAssetPath } from "../../../lib/assetPath";

class WorldMeshErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch(): void {}
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function WorldMeshInner({ modelPath, scale = 1 }: { modelPath: string; scale?: number }) {
  const resolved = getAssetPath(modelPath);
  const { scene } = useGLTF(resolved);
  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  return <primitive object={cloned} scale={scale} />;
}

/**
 * Loads sculpted PBR 3D world diorama geometry for Kai-Jax combat arenas & open-world districts.
 * Fails cleanly via Suspense + ErrorBoundary if a test harness renders without GLTF fetch.
 */
export function WorldMeshBackdrop({ modelPath, scale = 1 }: { modelPath?: string; scale?: number }) {
  if (!modelPath) return null;
  return (
    <WorldMeshErrorBoundary>
      <Suspense fallback={null}>
        <WorldMeshInner modelPath={modelPath} scale={scale} />
      </Suspense>
    </WorldMeshErrorBoundary>
  );
}
