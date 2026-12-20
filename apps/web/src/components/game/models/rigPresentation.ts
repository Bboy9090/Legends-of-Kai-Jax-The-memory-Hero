import * as THREE from 'three';

// Measure the unattached clone in bind space, before its parent can contribute
// world position, facing, animation offsets or scale.
export function rigFit(root: THREE.Object3D, height: number) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const span = box.max.y - box.min.y;
  if (!Number.isFinite(span) || span <= 0.001) return { scale: 1, lift: 0 };
  const scale = height / span;
  return { scale, lift: -box.min.y * scale };
}
