import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GOD_SPIRIT_MODELS, GOD_SYMBOL_MODELS, type SabertoothGodId } from "../../../assets/modelRegistry";
import { getAssetPath } from "../../../lib/assetPath";
import { GOD_ORDER, invocationAssetUrls, invocationFor, type Invocation } from "../../../lib/sabertoothGods";
import { useBattle } from "../../../lib/stores/useBattle";

/**
 * The First Sabertooth Gods in 3D: skinned beast-spirit rigs and their canonical symbols
 * (scripts/blender/build_kaijax_assets.py). Non-playable; used by the battle invocation layer,
 * the ancestral flashback and the beast preview.
 */

export const GOD_FORCE_COLOUR: Record<SabertoothGodId, string> = {
  karVoth: "#ff3b3b",
  thryxen: "#3dd6ff",
  pyraxis: "#ff8a3d",
  myrrKai: "#b76dff",
};

export type SpiritClip = "Idle" | "Manifest" | "Surge" | "Recede" | "Witness";

/** Renders nothing (instead of crashing the scene) if a god GLB cannot load. */
export class GodAssetBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("[SabertoothGods] god GLB unavailable; skipping the spirit layer", err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Clone a GLB scene with its own materials so per-instance fades never leak into the cache. */
function useSpiritMaterials(root: THREE.Object3D, glow: string, glowScale = 1) {
  return useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    const tint = new THREE.Color(glow);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false; // skinned bounds lag the pose; never pop out mid-surge
      const list = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
        const c = (m as THREE.MeshStandardMaterial).clone();
        // Keep authored emissive accents (fangs, crown, ember fang, tail tips); give the hide a
        // faint force-coloured spirit glow so the god reads against the night sky.
        if (c.emissive && c.emissive.getHex() === 0) {
          c.emissive = tint.clone();
          c.emissiveIntensity = 0.12;
        } else {
          // Scenes with strong bloom (battle) pass glowScale < 1 so accents don't blow out.
          c.emissiveIntensity *= glowScale;
        }
        mats.push(c);
        return c;
      });
      mesh.material = Array.isArray(mesh.material) ? list : list[0];
    });
    return mats;
  }, [root, glow, glowScale]);
}

export interface GodSpiritProps {
  god: SabertoothGodId;
  clip?: SpiritClip;
  /** Clip to cross-fade to after `then` seconds (e.g. Manifest -> Recede). */
  thenClip?: SpiritClip;
  then?: number;
  /** 0..1 opacity driver; omit for fully solid. */
  fade?: React.MutableRefObject<number>;
  /** Multiplier for authored emissive accents (lower it under heavy bloom). */
  glowScale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

export function GodSpirit({ god, clip = "Idle", thenClip, then, fade, glowScale = 1, position, rotation, scale = 1 }: GodSpiritProps) {
  const { scene, animations } = useGLTF(getAssetPath(GOD_SPIRIT_MODELS[god]));
  // SkeletonUtils clone keeps the skin bound to its own skeleton (a plain clone would not).
  const model = useMemo(() => cloneSkinned(scene), [scene]);
  const mats = useSpiritMaterials(model, GOD_FORCE_COLOUR[god], glowScale);
  const group = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, group);
  const [current, setCurrent] = useState<SpiritClip>(clip);

  useEffect(() => setCurrent(clip), [clip]);
  useEffect(() => {
    if (!thenClip || then === undefined) return;
    const t = setTimeout(() => setCurrent(thenClip), then * 1000);
    return () => clearTimeout(t);
  }, [thenClip, then, clip]);

  useEffect(() => {
    const next = actions[current];
    if (!next) return;
    const loop = current === "Idle" || current === "Witness";
    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.fadeIn(0.3).play();
    return () => {
      next.fadeOut(0.3);
    };
  }, [actions, current]);

  const lastOpacity = useRef(-1);
  useFrame(() => {
    const o = fade ? THREE.MathUtils.clamp(fade.current, 0, 1) : 1;
    if (Math.abs(o - lastOpacity.current) < 0.005) return;
    lastOpacity.current = o;
    for (const m of mats) {
      m.transparent = o < 0.999;
      m.opacity = o;
      m.depthWrite = o > 0.6;
    }
  });

  return (
    <group ref={group} position={position} rotation={rotation} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

export interface GodSymbolProps {
  god: SabertoothGodId;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  fade?: React.MutableRefObject<number>;
  glowScale?: number;
}

export function GodSymbol({ god, position, rotation, scale = 1, fade, glowScale = 1 }: GodSymbolProps) {
  const { scene } = useGLTF(getAssetPath(GOD_SYMBOL_MODELS[god]));
  const model = useMemo(() => scene.clone(true), [scene]);
  const mats = useSpiritMaterials(model, GOD_FORCE_COLOUR[god], glowScale);
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = fade ? THREE.MathUtils.clamp(fade.current, 0, 1) : 1;
    if (ref.current) ref.current.scale.setScalar(scale * (0.35 + 0.65 * o));
    for (const m of mats) {
      m.transparent = o < 0.999;
      m.opacity = o;
    }
  });
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

/**
 * Seats behind the fighters (the camera looks down -z at fighters on z = 0; the world backdrop
 * starts at z = -4, so spirits stand just in front of it).
 */
function stageFor(inv: Invocation, index: number, playerX: number): { position: [number, number, number]; rotation: [number, number, number]; scale: number } {
  // Elemental invocation: the echo god rises behind its fighter, turned toward the opponent.
  if (inv.kind === "elemental") return { position: [playerX - 0.6, 0, -3.3], rotation: [0, 1.0, 0], scale: 0.95 };
  const x = -7.2 + index * 4.8;
  // Fusion ignition: all four in a line, each turned three-quarters toward the centre.
  return { position: [x, 0, -3.6 + Math.abs(x) * 0.08], rotation: [0, x < 0 ? 0.75 : -0.75, 0], scale: 0.85 };
}

function SymbolRing({ fade, spin }: { fade: React.MutableRefObject<number>; spin: boolean }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (spin && ring.current) ring.current.rotation.y += Math.min(delta, 0.05) * 0.5;
  });
  return (
    <group position={[0, 3.2, -2.4]}>
      <group ref={ring}>
        {GOD_ORDER.map((god, i) => {
          const a = (i / GOD_ORDER.length) * Math.PI * 2;
          return <GodSymbol key={god} god={god} position={[Math.sin(a) * 2.6, 0, Math.cos(a) * 1.2]} rotation={[0, a, 0]} scale={0.8} fade={fade} glowScale={0.35} />;
        })}
      </group>
    </group>
  );
}

function InvocationStage({ inv, reduceMotion, onShown }: { inv: Invocation; reduceMotion: boolean; onShown: () => void }) {
  const fade = useRef(0);
  const start = useRef(0);
  const frames = useRef(0);
  useFrame(() => {
    // The clock starts on the second frame, after the first render has compiled the spirits'
    // shaders (which can take seconds on weak GPUs), and then runs on wall-clock time, so a
    // compile hitch never eats the whole invocation.
    frames.current += 1;
    if (frames.current < 2) {
      fade.current = 0;
      return;
    }
    const now = performance.now() / 1000;
    if (!start.current) {
      start.current = now;
      onShown();
    }
    const t = now - start.current;
    const fadeIn = Math.min(1, t / 0.45);
    const fadeOut = Math.min(1, Math.max(0, (inv.duration - t) / 0.7));
    fade.current = Math.min(fadeIn, fadeOut) * 0.92;
  });
  const recedeAt = Math.max(0.6, inv.duration - 0.9);
  const [playerX] = useState(() => useBattle.getState().playerX ?? -3.25);
  return (
    <group>
      {inv.gods.map((god, i) => {
        const s = stageFor(inv, i, playerX);
        return (
          <group key={god}>
            <GodSpirit god={god} clip="Manifest" thenClip="Recede" then={recedeAt} fade={fade} glowScale={0.3} {...s} />
            <pointLight position={[s.position[0], 3.2, s.position[2] + 2]} color={GOD_FORCE_COLOUR[god]} intensity={inv.kind === "fusion" ? 2.2 : 3} distance={6} decay={2} />
          </group>
        );
      })}
      {inv.symbols && <SymbolRing fade={fade} spin={!reduceMotion} />}
    </group>
  );
}

/**
 * Battle invocation layer: a player's special (elemental invocation) raises their echo god; an
 * ultimate (fusion ignition) raises all four gods and burns in their symbols above the arena.
 * Assets are preloaded when the battle mounts; a load failure leaves the battle untouched.
 */
export default function GodInvocation({ reduceMotion }: { reduceMotion: boolean }) {
  const [active, setActive] = useState<(Invocation & { key: number }) | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    for (const url of invocationAssetUrls()) useGLTF.preload(getAssetPath(url));
  }, []);

  const clear = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const unsub = useBattle.subscribe((s, prev) => {
      const started = s.playerAttacking && (!prev.playerAttacking || s.playerAttackType !== prev.playerAttackType);
      if (!started || busy.current) return;
      const found = invocationFor(s.playerAttackType, s.playerFighterId, reduceMotion);
      if (!found) return;
      // Opt-in hold for screenshot tooling on very slow (software-rendered) browsers, alongside
      // the existing window.battleStore test hook. Unset in normal play.
      const hold = (window as unknown as { __kjGodInvocationHold?: unknown }).__kjGodInvocationHold;
      const inv = typeof hold === "number" && hold > 0 ? { ...found, duration: hold } : found;
      busy.current = true;
      setActive({ ...inv, key: Date.now() });
      // Safety net if the stage never renders (e.g. a GLB fails to load).
      clear.current = setTimeout(() => setActive(null), (inv.duration + 8) * 1000);
    });
    return () => {
      unsub();
      if (clear.current) clearTimeout(clear.current);
      busy.current = false;
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (active) return;
    busy.current = false;
    delete document.documentElement.dataset.godInvocation;
  }, [active]);

  const onShown = useCallback(() => {
    if (!active) return;
    // Marker for tooling/tests: which invocation is on screen right now.
    document.documentElement.dataset.godInvocation = active.kind;
    if (clear.current) clearTimeout(clear.current);
    clear.current = setTimeout(() => setActive(null), active.duration * 1000);
  }, [active]);

  if (!active) return null;
  return (
    <GodAssetBoundary>
      <Suspense fallback={null}>
        <InvocationStage key={active.key} inv={active} reduceMotion={reduceMotion} onShown={onShown} />
      </Suspense>
    </GodAssetBoundary>
  );
}
