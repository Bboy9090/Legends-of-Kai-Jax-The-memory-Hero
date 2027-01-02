/**
 * ULTIMATE ENTERTAINMENT ENTERPRISES PRESENTS
 * OPTIMIZED BEAST MODEL - REAL GLB WITH ANIMATIONS
 * Mobile/Tablet/PC optimized Three.js character model
 */

import { AnimationFadeRetirement, isRiggedClipSet, selectClip, type AttackKind } from '../../../lib/animationClips';
import { useRef, useMemo, useEffect, useState } from 'react';
import { rigFit } from './rigPresentation';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { attachMeshoptDecoder } from '../../../lib/threejs/GLBLoader';
import { useBattle } from '../../../lib/stores/useBattle';
import { MODEL_REGISTRY, PRELOAD_MODEL_IDS } from '../../../assets/modelRegistry';
import { resolveModelPresentation, type ModelPresentationAxis } from '../../../game/characters/modelPresentation';
import { getQualitySettings } from '../../../lib/threejs/PerformanceOptimizer';
import {
  P1P_HERO_SCALE,
  createRigDynamics,
  p1pCrossFade,
  p1pHeroForModel,
  secondaryKind,
  selectP1PLocomotion,
  stepRigDynamics,
  turnYawDeltaFromStep,
  type SecondaryKind,
} from '../../../game/characters/p1pRigRuntime';
import {
  findLimbs,
  captureBaseRotations,
  createAnimState,
  animateIdle,
  animateWalk,
  animatePunch,
  animateKick,
  animateSpecial,
  animateUltimate,
  animateHitReaction,
  triggerHit,
  resetAttackPhase,
  type LimbRefs,
  type LimbBaseRotations,
} from '../../../lib/animationUtils';

const _rigWorldPos = new THREE.Vector3();
const _rigWorldDir = new THREE.Vector3();

// Production combat uses each fighter's canonical registry asset. Performance
// optimization must happen through real per-character LODs, texture/mesh
// compression, and animation optimization — never by silently substituting a
// different fighter's body/rig.

interface OptimizedBeastModelProps {
  beast: any;
  verifiedModelUrl?: string;
  /** Battle actors are side-on (+X); mission roots already face world +Z. */
  presentationAxis?: ModelPresentationAxis;
  bodyRef?: React.RefObject<THREE.Group>;
  headRef?: React.RefObject<THREE.Group>;
  emotionIntensity?: number;
  hitAnim?: number;
  animTime?: number;
  isAttacking?: boolean;
  isInvulnerable?: boolean;
  isMoving?: boolean;
  isRunning?: boolean;
  /** Actual world-units/sec so animation cadence can match translation speed. */
  locomotionSpeed?: number;
  attackType?: 'light1' | 'light2' | 'light3' | 'heavy' | 'uppercut' | 'skill' | 'punch' | 'kick' | 'special' | 'ultimate' | null;
  locomotionState?: 'neutral' | 'dodge' | 'block' | 'parry' | 'hitstun' | 'airborne';
  /** Plays the victory / defeat clip on rigged models. */
  pose?: 'victory' | 'defeat' | null;
  scale?: number;
}

/** Resolve identity before mounting a loader. A missing master is not Kai-Jax. */
export default function OptimizedBeastModel(props: OptimizedBeastModelProps) {
  const presentation = resolveModelPresentation(
    MODEL_REGISTRY, props.beast.id, props.verifiedModelUrl, props.presentationAxis,
  );
  if (!presentation) {
    return <Html center><span role="status" className="rounded border border-amber-400/60 bg-black/90 px-3 py-2 text-xs text-amber-100">Model unavailable: {props.beast.id}</span></Html>;
  }
  return <AdmittedBeastModel key={props.beast.id + ':' + presentation.path} {...props} modelPath={presentation.path} modelYaw={presentation.yaw} />;
}

/** Only admitted identities reach the actual GLB loader and mixer. */
function AdmittedBeastModel({
  beast,
  verifiedModelUrl,
  modelPath,
  modelYaw,
  bodyRef,
  headRef,
  emotionIntensity = 0,
  hitAnim = 0,
  animTime = 0,
  isAttacking = false,
  isInvulnerable = false,
  isMoving = false,
  isRunning = false,
  locomotionSpeed,
  attackType = null,
  locomotionState = 'neutral',
  pose = null,
  scale = 2.5,
}: OptimizedBeastModelProps & { modelPath: string; modelYaw: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  const motionRef = useRef<THREE.Group>(null!);
  const quality = useMemo(() => getQualitySettings(), []);
  const limbsRef = useRef<LimbRefs | null>(null);
  const basesRef = useRef<LimbBaseRotations | null>(null);
  const proceduralStateRef = useRef(createAnimState());
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const outgoingActions = useMemo(() => new AnimationFadeRetirement<THREE.AnimationAction>(), []);
  const authoredActionStartedAtRef = useRef(0);
  const previousHitAnimRef = useRef(0);
  const previousAttackRef = useRef(false);
  const animationSelectionAttackRef = useRef(false);
  const kickVariantRef = useRef(0);
  const [companionAnimations, setCompanionAnimations] = useState<THREE.AnimationClip[]>([]);
  const [prefetchRunDonor, setPrefetchRunDonor] = useState(false);
  const loadedCompanionPathsRef = useRef(new Set<string>());
  const loadingCompanionPathsRef = useRef(new Set<string>());
  const mountedRef = useRef(true);
  const deformationSampleRef = useRef<{ frames: number; motion: number; last: number[] | null }>({ frames: 0, motion: 0, last: null });
  const skinSampleRef = useRef<Array<{ mesh: THREE.SkinnedMesh; vertexIndex: number; base: THREE.Vector3 }>>([]);
  const skinDeformationSampleRef = useRef<{ frames: number; motion: number; last: number[] | null }>({ frames: 0, motion: 0, last: null });
  const forceProceduralRef = useRef(false);
  // Once the current authored clip is proven to deform the skin, stop re-sampling
  // vertices every frame (it forces full matrix and skeleton updates).
  const deformationVerifiedRef = useRef(false);
  const locomotionBaseline = isRunning ? 9.5 : 6;
  const locomotionRate = isMoving
    ? THREE.MathUtils.clamp((locomotionSpeed ?? locomotionBaseline) / locomotionBaseline, 0.6, 2.5)
    : 1;
  const animationPaths = verifiedModelUrl ? undefined : MODEL_REGISTRY[beast.id]?.animationPaths;
  // The five original Android Studio (P1-P) hero rigs are presented exactly as the
  // original engine did: lit PBR materials, uniform scale, stride-matched clips,
  // secondary appendage motion and facial expressions (see p1pRigRuntime.ts).
  // Story missions pass hash-verified blob: URLs, so fall back to the fighter's
  // registered path to recognise the rig.
  const p1pHero = p1pHeroForModel(modelPath) ?? p1pHeroForModel(MODEL_REGISTRY[beast.id]?.path);
  const maxAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const dynamicsRef = useRef(createRigDynamics());
  const activeClipNameRef = useRef<string | null>(null);
  const motionTrackRef = useRef<{ y: number; yaw: number; vy: number; turn: number; ready: boolean }>({ y: 0, yaw: 0, vy: 0, turn: 0, ready: false });
  const warmLocomotionDonors =
    beast.id === 'kai' ||
    beast.id === 'kaijax' ||
    beast.id === 'kai-jax' ||
    beast.id === 'kai_jax';

  // Keep donor GLBs off the render-critical path. Companion animations are
  // requested only when gameplay actually enters the matching state. This
  // prevents large donor GLBs from competing with the initial battle scene,
  // while still making authored locomotion/attacks available on demand.
  const requestedCompanionPaths = useMemo(() => {
    const paths: string[] = [];

    // Core-hero locomotion warms immediately after the fighter component
    // mounts, but through GLTFLoader rather than useGLTF/Suspense. This keeps
    // battle startup non-blocking while making authored walk/run available by
    // first input on ordinary network/disk conditions.
    if ((warmLocomotionDonors || (isMoving && !isRunning)) && animationPaths?.walk) {
      paths.push(animationPaths.walk);
    }
    // Do not warm walk + run donors concurrently. Kai's locomotion donor GLBs
    // are each large enough that fetching both during battle startup can delay
    // the authored walk clip beyond the release smoke window. Warm walk first
    // and request run only when sprint is actually entered.
    if ((prefetchRunDonor || (isMoving && isRunning)) && animationPaths?.run) {
      paths.push(animationPaths.run);
    }

    if (isAttacking) {
      if ((attackType === 'kick' || attackType === 'heavy') && animationPaths?.kick) {
        paths.push(...animationPaths.kick);
      } else if (
        (attackType === 'punch' ||
          attackType === 'light1' ||
          attackType === 'light2' ||
          attackType === 'light3' ||
          attackType === 'uppercut') &&
        animationPaths?.punch
      ) {
        paths.push(...animationPaths.punch);
      }
    }

    return [...new Set(paths)];
  }, [animationPaths, attackType, isAttacking, isMoving, isRunning, prefetchRunDonor, warmLocomotionDonors]);

  // DIAGNOSTIC: log model path resolution
  useEffect(() => {
    console.log('[OptimizedBeastModel] Trace:', {
      beastId: beast.id,
      resolvedPath: modelPath,
      beastData: { id: beast.id, color: beast.color },
    });
  }, [modelPath, beast.id, beast.color]);

  // Target on-screen character height in world units. Keep heroes assertive in
  // the frame while preventing oversized boss exports from swallowing the versus read.
  const TARGET_HEIGHT = beast.id === 'kai'
    ? 2.45
    : beast.id === 'granite-colossus'
      ? 2.32
      : beast.role === 'boss'
        ? 2.42
        : 2.3;

  // Load GLB model. Note: useGLTF's fourth argument is extendLoader, NOT an
  // onError callback. The previous code mislabeled successful loader setup as
  // a model load failure in release smoke tests.
  const { scene, animations } = useGLTF(modelPath);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Companion files are complete GLBs, not animation-only payloads. Keep all
  // donor files out of useGLTF/useLoader's render-critical cache so entering a
  // battle never waits on optional animation payloads. Walk/run and attacks
  // load only when gameplay requests them, then their render payloads are
  // disposed immediately after animation extraction.
  useEffect(() => {
    if (requestedCompanionPaths.length === 0) return;

    const loader = attachMeshoptDecoder(new GLTFLoader());

    const disposeCompanionScene = (root: THREE.Object3D) => {
      root.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        const materials = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        materials.forEach((material: any) => {
          Object.values(material).forEach((value: any) => {
            if (value?.isTexture) value.dispose?.();
          });
          material.dispose?.();
        });
      });
    };

    requestedCompanionPaths.forEach((path) => {
      if (
        loadedCompanionPathsRef.current.has(path) ||
        loadingCompanionPathsRef.current.has(path)
      ) {
        return;
      }

      loadingCompanionPathsRef.current.add(path);
      if (typeof window !== 'undefined') {
        const w = window as any;
        w.__KAI_JAX_COMPANION_PROBE__ ??= {};
        w.__KAI_JAX_COMPANION_PROBE__[path] = { status: 'loading', startedAt: performance.now() };
      }
      void loader.loadAsync(path)
        .then((gltf) => {
          if (!mountedRef.current) {
            loadingCompanionPathsRef.current.delete(path);
            disposeCompanionScene(gltf.scene);
            return;
          }

          const semantic =
            /Running/i.test(path) ? 'Run'
            : /Walking/i.test(path) ? 'Walk'
            : /Kick/i.test(path) ? 'Kick'
            : /Punch|Jab/i.test(path) ? 'Punch'
            : 'Companion';

          const extracted = (gltf.animations ?? []).map((clip, clipIndex) => {
            const clone = clip.clone();
            clone.name = `${semantic}:${clip.name || clipIndex}:${path.split('/').pop() || clipIndex}`;
            return clone;
          });

          loadedCompanionPathsRef.current.add(path);
          loadingCompanionPathsRef.current.delete(path);
          disposeCompanionScene(gltf.scene);
          if (typeof window !== 'undefined') {
            const w = window as any;
            w.__KAI_JAX_COMPANION_PROBE__ ??= {};
            w.__KAI_JAX_COMPANION_PROBE__[path] = {
              status: 'loaded',
              clipCount: extracted.length,
              completedAt: performance.now(),
            };
          }

          if (extracted.length > 0) {
            // Publish each source immediately instead of waiting for every
            // optional companion to finish. This lets authored locomotion
            // become available as soon as its own file is ready.
            setCompanionAnimations((current) => [...current, ...extracted]);

            // Sequential locomotion prefetch: once the warmed walk donor is
            // fully available, start the run donor in the background. This
            // preserves non-blocking battle startup and avoids competing large
            // GLB downloads while ensuring first sprint can use authored run.
            if (animationPaths?.walk === path && animationPaths?.run) {
              setPrefetchRunDonor(true);
            }
          }
        })
        .catch((error) => {
          loadingCompanionPathsRef.current.delete(path);
          if (typeof window !== 'undefined') {
            const w = window as any;
            w.__KAI_JAX_COMPANION_PROBE__ ??= {};
            w.__KAI_JAX_COMPANION_PROBE__[path] = {
              status: 'failed',
              completedAt: performance.now(),
              message: String(error),
            };
          }
          console.warn('[OptimizedBeastModel] Optional companion animation failed to load', {
            beastId: beast.id,
            path,
            error,
          });
        });
    });

  }, [animationPaths?.run, animationPaths?.walk, beast.id, requestedCompanionPaths]);

  const authoredAnimations = useMemo(
    () => [...animations, ...companionAnimations],
    [animations, companionAnimations],
  );
  // DIAGNOSTIC: log scene load success
  useEffect(() => {
    if (scene) {
      console.log('[OptimizedBeastModel] Scene loaded:', {
        beastId: beast.id,
        childrenCount: scene.children.length,
        animationCount: animations?.length || 0,
      });
    }
  }, [scene, beast.id, animations]);

  // Clone with SkeletonUtils so the skinned mesh keeps its rig — a plain clone
  // (or drei <Clone>) leaves the SkinnedMesh bound to the ORIGINAL bones, so
  // the animation mixer moves bones that drive nothing and the model looks
  // stiff/unrigged (no arm swing). Binding the mixer to this clone fixes it.
  const cloned = useMemo(() => {
    const c = SkeletonUtils.clone(scene) as THREE.Group;
    console.log('[OptimizedBeastModel] Cloned scene:', {
      beastId: beast.id,
      childrenCount: c.children.length,
    });

    // Compact renderers keep the exact geometry, skeleton, textures and
    // silhouette, but swap expensive PBR materials for Lambert equivalents.
    // This removes normal/metal/roughness sampling and real-time shadow work
    // while preserving the approved character art direction and animation.
    if (p1pHero) {
      // Original GLBCharacterController: per-instance material clones, sRGB colour
      // maps, anisotropic filtering and envMapIntensity 0.95 (desktop PBR). Phones
      // and tablets get lit Lambert clones; shadows stay desktop-only.
      const anisotropy = Math.min(maxAnisotropy || 1, quality.deviceType === 'desktop' ? 8 : 4);
      c.traverse((node: any) => {
        if (!node?.isMesh) return;
        node.castShadow = quality.deviceType === 'desktop';
        node.receiveShadow = quality.deviceType === 'desktop';
        if (node.isSkinnedMesh) node.frustumCulled = false;
        const cloneMaterial = (source: THREE.Material): THREE.Material => {
          if (quality.deviceType !== 'desktop' && source instanceof THREE.MeshStandardMaterial) {
            // Phones/tablets: cheap per-vertex-lit Lambert keeps the shaded look of
            // the original without per-pixel PBR, normal-map or environment cost.
            const map = source.map;
            if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy; }
            if (source.emissiveMap) source.emissiveMap.colorSpace = THREE.SRGBColorSpace;
            return new THREE.MeshLambertMaterial({
              name: source.name,
              color: source.color.clone(),
              map,
              emissive: source.emissive.clone(),
              emissiveMap: source.emissiveMap,
              emissiveIntensity: source.emissiveIntensity,
              transparent: source.transparent,
              opacity: source.opacity,
              alphaTest: source.alphaTest,
              side: source.side,
              vertexColors: source.vertexColors,
            });
          }
          const material = source.clone() as THREE.MeshStandardMaterial;
          if (material.map) { material.map.colorSpace = THREE.SRGBColorSpace; material.map.anisotropy = anisotropy; }
          if (material.emissiveMap) { material.emissiveMap.colorSpace = THREE.SRGBColorSpace; material.emissiveMap.anisotropy = anisotropy; }
          if (material.normalMap) material.normalMap.anisotropy = anisotropy;
          if ('envMapIntensity' in material) material.envMapIntensity = 0.95;
          return material;
        };
        node.material = Array.isArray(node.material) ? node.material.map(cloneMaterial) : cloneMaterial(node.material);
      });
    } else if (quality.deviceType !== 'desktop') {
      c.traverse((node: any) => {
        if (!node?.isMesh) return;
        node.castShadow = false;
        node.receiveShadow = false;
        const sourceMaterials = Array.isArray(node.material)
          ? node.material
          : node.material
            ? [node.material]
            : [];

        const compact = sourceMaterials.map((source: THREE.Material) => {
          if (!(source instanceof THREE.MeshStandardMaterial) && !(source instanceof THREE.MeshPhysicalMaterial)) {
            const clone = source.clone();
            clone.needsUpdate = true;
            return clone;
          }

          // Compact/mobile uses an unlit material so the rigged hero keeps its
          // exact textured silhouette without paying per-pixel PBR or dynamic
          // lighting cost. The desktop path above remains unchanged.
          const material = new THREE.MeshBasicMaterial({
            name: source.name,
            color: source.map ? new THREE.Color('#ffffff') : source.color?.clone?.() ?? new THREE.Color('#ffffff'),
            map: source.map ?? source.emissiveMap ?? null,
            transparent: source.transparent,
            opacity: source.opacity,
            alphaTest: source.alphaTest,
            side: source.side,
            depthWrite: source.depthWrite,
            depthTest: source.depthTest,
            vertexColors: source.vertexColors,
            fog: true,
          });
          material.needsUpdate = true;
          return material;
        });

        node.material = Array.isArray(node.material) ? compact : compact[0];
      });
    }

    // Never zero imported bone rotations here. Meshy/glTF bind transforms are
    // part of the rig and must remain intact for skin deformation.
    c.updateMatrixWorld(true);
    return c;
  }, [scene, beast.id, quality.deviceType, p1pHero, maxAnisotropy]);
  const { actions } = useAnimations(authoredAnimations, cloned);
  useEffect(() => () => outgoingActions.stopAll(), [outgoingActions]);
  // Sample still-visible reentry before Drei advances the mixer.
  useFrame((_, delta) => outgoingActions.prepareFrame(delta), -1);

  const fit = useMemo(() => {
    if (!p1pHero) return rigFit(cloned, TARGET_HEIGHT);
    // One uniform scale for all P1-P heroes keeps their authored height differences.
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
    return { scale: P1P_HERO_SCALE, lift: -minY * P1P_HERO_SCALE };
  }, [cloned, TARGET_HEIGHT, p1pHero]);

  // Secondary appendage chains and facial morph meshes on this clone.
  const rigParts = useMemo(() => {
    const secondary: Array<{ bone: THREE.Bone; kind: SecondaryKind; index: number }> = [];
    const counts: Record<SecondaryKind, number> = { tail: 0, spider: 0, mane: 0 };
    const seen = new Set<THREE.Bone>();
    const morphMeshes: THREE.Mesh[] = [];
    if (!p1pHero) return { secondary, morphMeshes };
    cloned.traverse((node: any) => {
      if (node.isSkinnedMesh && node.skeleton) {
        for (const bone of node.skeleton.bones as THREE.Bone[]) {
          if (seen.has(bone)) continue;
          seen.add(bone);
          const kind = secondaryKind(bone.name);
          if (kind) secondary.push({ bone, kind, index: counts[kind]++ });
        }
      }
      if (node.isMesh && node.morphTargetDictionary && node.morphTargetInfluences) morphMeshes.push(node);
    });
    return { secondary, morphMeshes };
  }, [cloned, p1pHero]);

  // Discover the actual cloned skeleton once. This gives models without a
  // useful baked clip a real articulated fallback instead of statue sliding.
  useEffect(() => {
    const limbs = findLimbs(cloned);
    limbsRef.current = limbs;
    basesRef.current = captureBaseRotations(limbs);

    // Build a small set of vertices that are actually weighted to the primary
    // arm/leg/spine bones. Measuring these vertices proves visible skin
    // deformation instead of merely proving that a detached bone rotated.
    const targetBones = new Set(
      [
        limbs.leftUpperArm,
        limbs.rightUpperArm,
        limbs.leftUpperLeg,
        limbs.rightUpperLeg,
        limbs.spine,
      ].filter((node): node is THREE.Bone => Boolean(node && (node as THREE.Bone).isBone)),
    );
    const skinSamples: Array<{ mesh: THREE.SkinnedMesh; vertexIndex: number; base: THREE.Vector3 }> = [];

    cloned.traverse((node) => {
      if (skinSamples.length >= 24 || !(node as THREE.SkinnedMesh).isSkinnedMesh) return;
      const mesh = node as THREE.SkinnedMesh;
      const position = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
      const skinIndex = mesh.geometry.getAttribute('skinIndex') as THREE.BufferAttribute | undefined;
      const skinWeight = mesh.geometry.getAttribute('skinWeight') as THREE.BufferAttribute | undefined;
      if (!position || !skinIndex || !skinWeight || !mesh.skeleton) return;

      const targetIndices = new Set<number>();
      mesh.skeleton.bones.forEach((bone, index) => {
        let cursor: THREE.Object3D | null = bone;
        while (cursor) {
          if (targetBones.has(cursor as THREE.Bone)) {
            targetIndices.add(index);
            break;
          }
          cursor = cursor.parent;
        }
      });
      if (targetIndices.size === 0) return;

      const stride = Math.max(1, Math.floor(position.count / 2500));
      for (let vertexIndex = 0; vertexIndex < position.count && skinSamples.length < 24; vertexIndex += stride) {
        const indices = [
          skinIndex.getX(vertexIndex),
          skinIndex.getY(vertexIndex),
          skinIndex.getZ(vertexIndex),
          skinIndex.getW(vertexIndex),
        ];
        const weights = [
          skinWeight.getX(vertexIndex),
          skinWeight.getY(vertexIndex),
          skinWeight.getZ(vertexIndex),
          skinWeight.getW(vertexIndex),
        ];
        const drivenByTarget = indices.some((boneIndex, slot) =>
          targetIndices.has(Math.round(boneIndex)) && weights[slot] >= 0.18,
        );
        if (!drivenByTarget) continue;

        const base = new THREE.Vector3().fromBufferAttribute(position, vertexIndex);
        skinSamples.push({ mesh, vertexIndex, base });
      }
    });

    skinSampleRef.current = skinSamples;
    skinDeformationSampleRef.current = { frames: 0, motion: 0, last: null };

    if (typeof window !== 'undefined') {
      const w = window as any;
      w.__KAI_JAX_RIG_PROBE__ ??= {};
      w.__KAI_JAX_RIG_PROBE__[beast.id] = {
        limbCount: Object.values(limbs).filter(Boolean).length,
        sampledSkinVertices: skinSamples.length,
        sampledLimbNames: [
          limbs.leftUpperArm?.name,
          limbs.rightUpperArm?.name,
          limbs.leftUpperLeg?.name,
          limbs.rightUpperLeg?.name,
          limbs.spine?.name,
        ].filter(Boolean),
        timestamp: performance.now(),
      };
    }
  }, [cloned, beast.id]);

  const sampleRigPose = () => {
    const limbs = limbsRef.current;
    if (!limbs) return [] as number[];
    const nodes = [
      limbs.leftUpperArm,
      limbs.rightUpperArm,
      limbs.leftUpperLeg,
      limbs.rightUpperLeg,
      limbs.spine,
    ].filter(Boolean) as THREE.Object3D[];
    return nodes.flatMap((node) => [
      node.quaternion.x,
      node.quaternion.y,
      node.quaternion.z,
      node.quaternion.w,
    ]);
  };

  const sampleVisibleSkinPose = () => {
    // AnimationMixer updates local bone transforms inside the frame loop. The
    // renderer refreshes matrixWorld later, so force that refresh before
    // sampling skinned vertices or the deformation probe can read stale poses.
    cloned.updateMatrixWorld(true);

    const values: number[] = [];
    const point = new THREE.Vector3();
    const updatedSkeletons = new Set<THREE.Skeleton>();
    for (const sample of skinSampleRef.current) {
      if (!updatedSkeletons.has(sample.mesh.skeleton)) {
        sample.mesh.skeleton.update();
        updatedSkeletons.add(sample.mesh.skeleton);
      }
      point.copy(sample.base);
      sample.mesh.applyBoneTransform(sample.vertexIndex, point);
      values.push(point.x, point.y, point.z);
    }
    return values;
  };

  // Handle animations
  useEffect(() => {
    if (!actions || Object.keys(actions).length === 0) return;

    const available = Object.keys(actions);

    // Pick the authored clip for this state. Rigged masters carry 19 named clips; older models fall back to name
    // matching. No match means the articulated procedural pose runs instead (never an arbitrary first clip, which
    // would recreate the skating-statue bug).
    const startingAttack = isAttacking && !animationSelectionAttackRef.current;
    const variant = animationSelectionAttackRef.current ? Math.max(0, kickVariantRef.current - 1) : kickVariantRef.current;
    const selection = selectClip({
      available,
      isAttacking,
      attackType: attackType as AttackKind,
      isMoving,
      isRunning,
      locomotion: locomotionState,
      pose,
      variant,
    });
    if (startingAttack && selection && !isRiggedClipSet(available) && (attackType === 'kick' || attackType === 'heavy')) {
      kickVariantRef.current += 1;
    }
    let match = selection?.clip;
    let p1pTimeScale: number | null = null;
    if (p1pHero && selection && (selection.kind === 'walk' || selection.kind === 'run')) {
      const loco = selectP1PLocomotion(locomotionSpeed ?? locomotionBaseline, isRunning, P1P_HERO_SCALE);
      const clip = loco.clip === 'sprint' && !actions.sprint ? 'run' : loco.clip;
      match = clip;
      p1pTimeScale = clip === 'idle' ? 1 : loco.timeScale;
    }
    const targetAction: 'idle' | 'walk' | 'run' | 'attack' =
      selection?.kind === 'walk' || selection?.kind === 'run' || selection?.kind === 'attack' ? selection.kind : 'idle';
    const playOnce = selection?.loop === 'once';

    if (typeof window !== 'undefined') {
      const w = window as any;
      w.__KAI_JAX_ANIMATION_PROBE__ ??= {};
      w.__KAI_JAX_ANIMATION_PROBE__[beast.id] = {
        requested: targetAction,
        locomotion: locomotionState,
        attackType: isAttacking ? attackType : null,
        selectedClip: match ?? null,
        authored: Boolean(match),
        availableClips: available,
        timestamp: performance.now(),
      };
    }

    if (match && actions[match]) {
      // Do not instantiate every lazy mixer action or reschedule fades on
      // each velocity change. Only the outgoing clip needs a fade.
      const next = actions[match];
      next.setEffectiveTimeScale(p1pTimeScale ?? (targetAction === 'walk' || targetAction === 'run' ? locomotionRate : 1));
      if (activeActionRef.current !== next || startingAttack) {
        const previous = activeActionRef.current;
        const blend = p1pHero
          ? p1pCrossFade(activeClipNameRef.current, match, playOnce ? 0.065 : 0.14)
          : playOnce ? 0.065 : 0.14;
        activeClipNameRef.current = match;
        const sampledGain = next.isScheduled() ? next.getEffectiveWeight() : 0;
        outgoingActions.cancel(next);
        if (previous && previous !== next) outgoingActions.retire(previous, blend);
        forceProceduralRef.current = false;
        next.reset();
        if (playOnce) {
          next.setLoop(THREE.LoopOnce, 1);
          next.clampWhenFinished = true;
        } else {
          next.setLoop(THREE.LoopRepeat, Infinity);
          next.clampWhenFinished = false;
        }
        deformationSampleRef.current = { frames: 0, motion: 0, last: null };
        deformationVerifiedRef.current = false;
        skinDeformationSampleRef.current = { frames: 0, motion: 0, last: null };
        authoredActionStartedAtRef.current =
          typeof performance !== 'undefined' ? performance.now() : 0;
        outgoingActions.fadeIn(next, blend, sampledGain);
        next.play();
        activeActionRef.current = next;
      }
      if (typeof window !== 'undefined') {
        const probe = (window as any).__KAI_JAX_ANIMATION_PROBE__?.[beast.id];
        if (probe) probe.effectiveTimeScale = next.getEffectiveTimeScale();
      }
    } else if (activeActionRef.current) {
      // When the next state intentionally falls back to procedural animation,
      // release the prior authored clip. Otherwise a LoopRepeat kick can keep
      // driving the skeleton underneath procedural idle.
      const previous = activeActionRef.current;
      outgoingActions.retire(previous, 0.12);
      activeActionRef.current = null;
      activeClipNameRef.current = null;
    }

    animationSelectionAttackRef.current = isAttacking;
    if (!isMoving && !isAttacking) {
      forceProceduralRef.current = false;
      deformationSampleRef.current = { frames: 0, motion: 0, last: null };
        deformationVerifiedRef.current = false;
      skinDeformationSampleRef.current = { frames: 0, motion: 0, last: null };
    }
  }, [actions, isAttacking, isMoving, isRunning, locomotionRate, locomotionSpeed, locomotionBaseline, attackType, beast.id, locomotionState, pose, p1pHero, outgoingActions]);

  // Hit animation and effects
  useFrame((state, rawDelta) => {
    outgoingActions.update();
    // Keep procedural combat motion aligned with the rest of the battle
    // simulation during long render hitches.
    const delta = Math.min(rawDelta, 0.05);
    // useAnimations advances its mixer once per frame. Rig deformation and
    // procedural fallback must not depend on the optional presentation wrapper
    // ref being assigned; the cloned skinned model is the animation authority.
    const visualGroup = groupRef.current;
    const motion = motionRef.current;
    if (!motion) return;
    // Procedural actions must never overwrite imported transforms or fit.
    motion.scale.setScalar(1);
    motion.position.set(0, 0, 0);
    motion.rotation.set(0, 0, 0);

    const procedural = proceduralStateRef.current;
    const t = animTime || state.clock.elapsedTime;

    if (typeof window !== 'undefined' && (window as any).__KAI_JAX_CERTIFICATION__) {
      const w = window as any;
      w.__KAI_JAX_FRAME_PROBE__ ??= {};
      w.__KAI_JAX_FRAME_PROBE__[beast.id] = {
        isMoving,
        isRunning,
        isAttacking,
        wrapperReady: Boolean(visualGroup),
        rigReady: Boolean(limbsRef.current && basesRef.current),
        boneFrames: deformationSampleRef.current.frames,
        skinFrames: skinDeformationSampleRef.current.frames,
        skinSampleCount: skinSampleRef.current.length,
        timestamp: performance.now(),
      };
    }

    // A selected AnimationAction is not proof that the visible rig is moving.
    // Measure actual arm/leg/spine quaternion changes. If an authored clip is
    // bound incorrectly and the visible skeleton remains static, fail over to
    // the articulated procedural rig instead of letting the fighter skate.
    const certifying = typeof window !== 'undefined' && Boolean((window as any).__KAI_JAX_CERTIFICATION__);
    if ((isMoving || isAttacking) && (certifying || !deformationVerifiedRef.current)) {
      const pose = sampleRigPose();
      const skinPose = sampleVisibleSkinPose();

      const boneSample = deformationSampleRef.current;
      if (pose.length > 0) {
        if (boneSample.last && boneSample.last.length === pose.length) {
          let deltaSum = 0;
          for (let i = 0; i < pose.length; i += 1) deltaSum += Math.abs(pose[i] - boneSample.last[i]);
          boneSample.motion += deltaSum;
        }
        boneSample.last = pose;
        boneSample.frames += 1;
      }

      const skinSample = skinDeformationSampleRef.current;
      if (skinPose.length > 0) {
        if (skinSample.last && skinSample.last.length === skinPose.length) {
          let deltaSum = 0;
          for (let i = 0; i < skinPose.length; i += 1) deltaSum += Math.abs(skinPose[i] - skinSample.last[i]);
          skinSample.motion += deltaSum;
        }
        skinSample.last = skinPose;
        skinSample.frames += 1;
      }

      const measuredFrames = Math.max(boneSample.frames, skinSample.frames);
      // Software WebGL runners can deliver only a handful of animation frames.
      // Two distinct samples are the minimum needed to measure a real delta.
      // A static authored clip still fails this check, switches to procedural,
      // and must produce a non-zero weighted-vertex delta on the next cycle.
      const authoredWarmupElapsedMs =
        activeActionRef.current && !forceProceduralRef.current && authoredActionStartedAtRef.current > 0
          ? (typeof performance !== 'undefined' ? performance.now() : 0) - authoredActionStartedAtRef.current
          : Number.POSITIVE_INFINITY;
      const authoredWarmupComplete = authoredWarmupElapsedMs >= 250;

      if (measuredFrames >= 2 && authoredWarmupComplete) {
        const averageBoneMotion = boneSample.frames > 0 ? boneSample.motion / boneSample.frames : 0;
        const averageSkinMotion = skinSample.frames > 0 ? skinSample.motion / skinSample.frames : 0;
        const skinVerified = skinPose.length > 0;
        const moving = skinVerified
          ? averageSkinMotion > 0.00008
          : averageBoneMotion > 0.0015;
        const source = activeActionRef.current && !forceProceduralRef.current ? 'authored' : 'procedural';

        if (typeof window !== 'undefined') {
          const w = window as any;
          w.__KAI_JAX_DEFORMATION_PROBE__ ??= {};
          w.__KAI_JAX_DEFORMATION_PROBE__[beast.id] = {
            requested: isAttacking ? attackType ?? 'attack' : isRunning ? 'run' : 'walk',
            moving,
            averageMotion: averageBoneMotion,
            averageSkinMotion,
            skinVerified,
            skinSampleCount: skinSampleRef.current.length,
            source,
            forcedProcedural: forceProceduralRef.current,
            timestamp: performance.now(),
          };
        }

        if (moving && source === 'authored') deformationVerifiedRef.current = true;
        if (!moving && activeActionRef.current && !forceProceduralRef.current) {
          forceProceduralRef.current = true;
          activeActionRef.current.stop();
          outgoingActions.stopAll();
          activeActionRef.current = null;
        }

        deformationSampleRef.current = { frames: 0, motion: 0, last: pose.length > 0 ? pose : null };
        skinDeformationSampleRef.current = { frames: 0, motion: 0, last: skinPose.length > 0 ? skinPose : null };
      }
    }

    if (hitAnim > 0 && previousHitAnimRef.current <= 0) {
      triggerHit(procedural);
    }
    previousHitAnimRef.current = hitAnim;

    if (previousAttackRef.current && !isAttacking) {
      resetAttackPhase(procedural, motion, delta);
      procedural.comboStep = (procedural.comboStep + 1) % 4;
    }
    if (!previousAttackRef.current && isAttacking) {
      procedural.attackPhase = 0;
    }
    previousAttackRef.current = isAttacking;

    // Defensive/mobility states must visibly deform the rendered character,
    // not exist only in the combat store.
    if (limbsRef.current && basesRef.current && !isAttacking && (!activeActionRef.current || locomotionState === 'block')) {
      const limbs = limbsRef.current;
      const bases = basesRef.current;
      if (locomotionState === 'dodge') {
        motion.rotation.z = THREE.MathUtils.lerp(motion.rotation.z, -0.45, Math.min(1, delta * 18));
        if (limbs.spine) limbs.spine.rotation.z = (bases.spine?.z ?? 0) - 0.3;
      } else if (locomotionState === 'block' || locomotionState === 'parry') {
        const guard = locomotionState === 'parry' ? 1.0 : 0.72;
        if (limbs.leftUpperArm) limbs.leftUpperArm.rotation.x = (bases.leftUpperArm?.x ?? 0) - guard;
        if (limbs.rightUpperArm) limbs.rightUpperArm.rotation.x = (bases.rightUpperArm?.x ?? 0) - guard;
        if (limbs.spine) limbs.spine.rotation.x = (bases.spine?.x ?? 0) + 0.16;
      } else if (locomotionState === 'airborne') {
        if (limbs.leftUpperArm) limbs.leftUpperArm.rotation.z = (bases.leftUpperArm?.z ?? 0) + 0.65;
        if (limbs.rightUpperArm) limbs.rightUpperArm.rotation.z = (bases.rightUpperArm?.z ?? 0) - 0.65;
        if (limbs.leftUpperLeg) limbs.leftUpperLeg.rotation.x = (bases.leftUpperLeg?.x ?? 0) - 0.35;
        if (limbs.rightUpperLeg) limbs.rightUpperLeg.rotation.x = (bases.rightUpperLeg?.x ?? 0) - 0.35;
      }
    }

    // Hit reaction has visual priority over ordinary locomotion.
    if (hitAnim > 0 || procedural.hitFlash > 0 || locomotionState === 'hitstun') {
      if (locomotionState === 'hitstun' && procedural.hitFlash <= 0) triggerHit(procedural);
      animateHitReaction(motion, procedural, delta, t);
    }

    // Baked clips are preferred, but many roster GLBs do not carry a complete
    // idle/walk/attack set. Drive their real bones procedurally so locomotion
    // and combat still articulate arms, legs, hips and spine.
    // selectClip already maps e.g. kick -> attack_2 and special -> ability_cast.
    // A second name regex used to overwrite both authored poses.
    const hasStateClip = Boolean(activeActionRef.current);
    if ((!hasStateClip || forceProceduralRef.current) && limbsRef.current && basesRef.current) {
      if (isAttacking) {
        if (attackType === 'kick' || attackType === 'heavy') {
          animateKick(motion, limbsRef.current, basesRef.current, procedural, delta);
        } else if (attackType === 'special' || attackType === 'skill') {
          animateSpecial(motion, limbsRef.current, basesRef.current, procedural, delta);
        } else if (attackType === 'ultimate') {
          animateUltimate(motion, limbsRef.current, basesRef.current, procedural, delta);
        } else {
          animatePunch(motion, limbsRef.current, basesRef.current, procedural, delta, t);
        }
      } else if (isMoving) {
        animateWalk(motion, limbsRef.current, basesRef.current, procedural, delta * locomotionRate, isRunning);
      } else {
        animateIdle(motion, limbsRef.current, basesRef.current, t, delta);
      }
      cloned.updateMatrixWorld(true);
    }
    
    if (p1pHero) {
      // Original P1-P secondary motion, applied after the mixer has posed the rig.
      const track = motionTrackRef.current;
      const step = Math.max(1e-4, delta);
      const worldPos = _rigWorldPos;
      const worldDir = _rigWorldDir;
      cloned.getWorldPosition(worldPos);
      cloned.getWorldDirection(worldDir);
      const yaw = Math.atan2(worldDir.x, worldDir.z);
      let landingImpact = 0;
      if (track.ready) {
        let yawStep = yaw - track.yaw;
        yawStep = Math.atan2(Math.sin(yawStep), Math.cos(yawStep));
        const vy = (worldPos.y - track.y) / step;
        const grounded = locomotionState !== 'airborne';
        if (grounded && !dynamicsRef.current.wasGrounded) landingImpact = THREE.MathUtils.clamp(-track.vy / 14.5, 0.16, 1);
        track.vy = vy;
        track.turn = Math.abs(yawStep) > 1e-4
          ? turnYawDeltaFromStep(yawStep, step)
          : THREE.MathUtils.damp(track.turn, 0, 12, step);
      }
      track.y = worldPos.y;
      track.yaw = yaw;
      track.ready = true;

      const rig = stepRigDynamics(dynamicsRef.current, {
        planarSpeed: locomotionSpeed ?? (isMoving ? locomotionBaseline : 0),
        sprinting: isRunning,
        grounded: locomotionState !== 'airborne',
        verticalVel: track.vy,
        turnYawDelta: track.turn,
        landingImpact,
        attackActive: isAttacking,
        abilityActive: isAttacking && (attackType === 'special' || attackType === 'skill' || attackType === 'ultimate'),
        hurtActive: hitAnim > 0 || locomotionState === 'hitstun',
        guardActive: locomotionState === 'block' || locomotionState === 'parry',
        isDefeat: pose === 'defeat',
      }, step, state.clock.elapsedTime);

      // Every secondary bone is keyed in the authored clips, so the mixer resets
      // it each frame; only add the lag on top of a playing authored clip.
      if (activeActionRef.current && !forceProceduralRef.current) {
        for (const { bone, kind, index } of rigParts.secondary) {
          const offset = rig.secondary(kind, index);
          bone.rotation.x += offset.x;
          bone.rotation.y += offset.y;
        }
      }
      cloned.rotation.z = rig.bank;
      cloned.rotation.x = rig.pitch;
      cloned.scale.set(rig.scaleXZ, rig.scaleY, rig.scaleXZ);
      for (const mesh of rigParts.morphMeshes) {
        const dict = mesh.morphTargetDictionary!;
        const influences = mesh.morphTargetInfluences!;
        for (const [name, weight] of Object.entries(rig.morphs)) {
          const slot = dict[name];
          if (slot !== undefined) influences[slot] = weight;
        }
      }
    } else if (visualGroup) {
      // Emotion intensity adds a subtle breathing pulse around 1.0
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.03 * emotionIntensity;
      visualGroup.scale.setScalar(pulse);
    }
  });


  return (
    <group ref={groupRef} rotation={[0, modelYaw, 0]}>
      <group ref={motionRef}>
        <group scale={fit.scale} position={[0, fit.lift, 0]}>
          <primitive object={cloned} />
        </group>
      </group>
    </group>
  );
}

// Share the same canonical startup list as GLBCharacterModel.
for (const id of PRELOAD_MODEL_IDS) useGLTF.preload(MODEL_REGISTRY[id].path);
