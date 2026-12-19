import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GOD_SPIRIT_MODELS } from "../../../assets/modelRegistry";
import { getAssetPath } from "../../../lib/assetPath";
import {
  DEFAULT_FLASHBACK_ID,
  FLASHBACKS,
  clipFor,
  nextBeat,
  previousBeat,
  type FlashbackBeat,
  type GodId,
} from "../../../lib/flashbacks";
import { useRunner } from "../../../lib/stores/useRunner";
import { useAccessibility } from "../../../lib/stores/useAccessibility";
import RagingCityEnvironment from "../graphics/RagingCityEnvironment";

/**
 * Ancestral flashback scene: the First Sabertooth Gods as non-playable beast spirits on a ring,
 * under the Raging City sky. Each beat focuses one god (Manifest) while the others Witness,
 * or plays one clip on the whole circle. Captions come from lib/flashbacks.ts (canon digest).
 */
const ORDER: GodId[] = ["pyraxis", "thryxen", "karVoth", "myrrKai"];
const RING_RADIUS = 6;
const FORCE_COLOUR: Record<GodId, string> = { pyraxis: "#ff8a3d", thryxen: "#3dd6ff", karVoth: "#d44a4a", myrrKai: "#b76dff" };

function seat(i: number, compact: boolean): [number, number, number] {
  if (compact) {
    // Portrait phones: a 2x2 formation (back row raised) so all four stay large enough to read.
    const col = i % 2 === 0 ? -1.75 : 1.75;
    return i < 2 ? [col, 3.0, -1.4] : [col, 0.9, 0.8];
  }
  // Landscape: an arc facing the camera (+z), left to right.
  const a = THREE.MathUtils.degToRad(-60 + i * 40);
  return [Math.sin(a) * RING_RADIUS, 0, -Math.cos(a) * RING_RADIUS + 2.4];
}

function useCompact() {
  const { size } = useThree();
  return size.width / Math.max(1, size.height) < 1;
}

function Apparition({ god, index, beat }: { god: GodId; index: number; beat: FlashbackBeat }) {
  const { scene, animations } = useGLTF(getAssetPath(GOD_SPIRIT_MODELS[god]));
  // SkeletonUtils clone keeps the skin bound to its own skeleton (a plain clone would not).
  const model = useMemo(() => cloneSkinned(scene), [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, group);
  const clip = clipFor(beat, god);
  const focused = beat.focus === god;
  const compact = useCompact();

  useEffect(() => {
    const next = actions[clip];
    if (!next) return;
    const loop = clip === "Idle" || clip === "Witness";
    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.fadeIn(0.35).play();
    return () => {
      next.fadeOut(0.35);
    };
  }, [actions, clip]);

  const [x, y, z] = seat(index, compact);
  // Quadruped spirits (~5.5 units nose to tail): a three-quarter turn toward the centre shows
  // each god's flank, fangs and signature (mane, plates, tails) instead of a head-on silhouette.
  const base = compact ? 0.6 : 0.62;
  const facing = Math.atan2(-x, 10.5 - z) + (x < -0.1 ? 0.65 : x > 0.1 ? -0.65 : 0.4);
  return (
    <group ref={group} position={[x, y, z]} rotation={[0, facing, 0]} scale={focused ? base * 1.17 : base}>
      <primitive object={model} />
      <pointLight position={[0, 2.6, 1.6]} color={FORCE_COLOUR[god]} intensity={focused ? 6 : 1.6} distance={5} decay={2} />
    </group>
  );
}

function OrbitCamera({ still }: { still: boolean }) {
  const { camera, size } = useThree();
  const t = useRef(0);
  useFrame((_, delta) => {
    if (!still) t.current += Math.min(delta, 0.05);
    const a = Math.sin(t.current * 0.12) * 0.28;
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 1) {
      // Portrait: frame the 2x2 formation; the narrow horizontal view sets the distance.
      const dist = Math.min(18, 2.9 / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(22.5)) * aspect)));
      camera.position.set(Math.sin(a * 0.5) * dist, 1.6, Math.cos(a * 0.5) * dist);
      camera.lookAt(0, 1.7, -0.3);
      return;
    }
    const dist = aspect >= 1.2 ? 10.5 : 13;
    camera.position.set(Math.sin(a) * dist, 2.4, Math.cos(a) * dist);
    camera.lookAt(0, 1.5, -1.2);
  });
  return null;
}

export default function FlashbackScene({ flashbackId = DEFAULT_FLASHBACK_ID }: { flashbackId?: string }) {
  const flashback = FLASHBACKS[flashbackId] ?? FLASHBACKS[DEFAULT_FLASHBACK_ID];
  const setGameState = useRunner((s) => s.setGameState);
  const reduceMotion = useAccessibility((s) => s.reduceMotion);
  const [index, setIndex] = useState(0);
  const beat = flashback.beats[index];

  const exit = useCallback(() => setGameState("lore-hub"), [setGameState]);
  const advance = useCallback(() => {
    const n = nextBeat(flashback, index);
    if (n === null) exit();
    else setIndex(n);
  }, [exit, flashback, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); advance(); }
      else if (e.key === "ArrowLeft") setIndex((i) => previousBeat(i));
      else if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, exit]);

  return (
    <div className="fixed inset-0 z-40 bg-[#05060c]" data-testid="flashback-scene" data-beat={beat.id} data-focus={beat.focus}>
      <Canvas camera={{ position: [0, 2.4, 9.5], fov: 45, far: 400 }} dpr={[1, 1.5]}>
        <fog attach="fog" args={["#0a0818", 10, 40]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 8, 6]} intensity={0.9} color="#c9c2ff" />
        <OrbitCamera still={reduceMotion} />
        <RagingCityEnvironment reduceMotion={reduceMotion} showArena={false} />
        <Suspense fallback={null}>
          {ORDER.map((god, i) => (
            <Apparition key={god} god={god} index={i} beat={beat} />
          ))}
        </Suspense>
      </Canvas>

      {/* Memory-film vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(3,2,10,.85)_100%)]" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-6">
        <div className="text-[10px] uppercase tracking-[0.4em] text-[#a88d62]">
          Flashback · {flashback.source}
        </div>
        <button type="button" onClick={exit} className="kj-vision-button min-h-11 px-4 py-2 text-xs" aria-label="Skip flashback">
          Skip
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4 pb-[max(env(safe-area-inset-bottom),16px)] sm:p-10">
        <div className="mx-auto max-w-2xl kj-vision-panel p-5 text-center sm:p-6" aria-live="polite">
          <div className="text-[10px] uppercase tracking-[0.42em]" style={{ color: beat.focus === "all" ? "#c69b55" : FORCE_COLOUR[beat.focus] }}>
            {beat.eyebrow}
          </div>
          <p className="mt-3 text-base leading-relaxed text-[#efe3cc] sm:text-xl" data-testid="flashback-caption">
            {beat.caption}
          </p>
          <div className="mt-5 flex items-center justify-between gap-3">
            <button type="button" onClick={() => setIndex((i) => previousBeat(i))} disabled={index === 0} className="kj-vision-button min-h-11 px-4 py-2 text-xs disabled:opacity-40">
              Back
            </button>
            <div className="text-[10px] tracking-[0.3em] text-[#8f8371]">{index + 1} / {flashback.beats.length}</div>
            <button type="button" onClick={advance} className="kj-vision-button min-h-11 px-4 py-2 text-xs" data-testid="flashback-next">
              {nextBeat(flashback, index) === null ? "Return" : "Continue"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

