import { useState, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import SceneEnvironment from "./graphics/SceneEnvironment";
import * as THREE from "three";
import { FIGHTERS, getFighterById } from "../../lib/characters";
import { VERSUS_ROSTER_IDS } from "../../lib/versusRoster";

/** Only canon roster fighters with a model are previewed; the old extended roster stays hidden. */
const CANON_FIGHTERS = FIGHTERS.filter((f) => VERSUS_ROSTER_IDS.includes(f.id));
import GLBCharacterModel from "./models/GLBCharacterModel";
import { LegendaryLightingRig } from "./graphics/LegendaryGraphicsSystem";
import CinematicPostFX from "./graphics/CinematicPostFX";
import { getQualitySettings } from "../../lib/threejs/PerformanceOptimizer";
import { useRunner } from "../../lib/stores/useRunner";
import { GOD_TITLES, type SabertoothGodId } from "../../assets/modelRegistry";
import { GOD_ORDER } from "../../lib/sabertoothGods";
import { GOD_FORCE_COLOUR, GodAssetBoundary, GodSpirit, GodSymbol } from "./graphics/SabertoothGods";

function BeastModelPanel({ fighterId }: { fighterId: string }) {
  const fighter = getFighterById(fighterId);
  if (!fighter) return null;

  const isKaiJax = ["kai-jax", "kaijax", "kai_jax"].includes(fighterId);
  const grade = isKaiJax ? "cosmic" : ["jaxon", "jax"].includes(fighterId) ? "ice" : "ember";
  const punch = isKaiJax ? 0.35 : 0.18;

  return (
    <Canvas
      shadows
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
      camera={{ position: [0, 1.65, 5.5], fov: 42 }}
      onCreated={({ gl }) => {
        const q = getQualitySettings();
        gl.setPixelRatio(q.pixelRatio);
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.2;
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = q.shadowMap.type as THREE.ShadowMapType;
      }}
      gl={{ antialias: getQualitySettings().antialias, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#0b0b12"]} />
      <LegendaryLightingRig />
      <SceneEnvironment mode="sunset" />
      <CinematicPostFX profile="portrait" grade={grade} accent={fighter.accentColor} punch={punch} center={[0.5, 0.44]} />
      <Suspense fallback={null}>
        <group position={[0, -1, 0]}>
          <GLBCharacterModel
            fighterId={fighterId}
            accentColor={fighter.accentColor}
            emotionIntensity={0.5}
          />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.7, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <shadowMaterial opacity={0.3} />
        </mesh>
        <OrbitControls
          enableZoom={true}
          enablePan={false}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.8}
          minDistance={3}
          maxDistance={12}
          autoRotate
          autoRotateSpeed={1.5}
        />
      </Suspense>
    </Canvas>
  );
}

/** The First Sabertooth Gods: non-playable beast spirits, previewed on their own stage. */
function GodModelPanel({ god }: { god: SabertoothGodId }) {
  return (
    <Canvas
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
      camera={{ position: [3.6, 1.8, 6.6], fov: 42 }}
      onCreated={({ gl }) => {
        gl.setPixelRatio(getQualitySettings().pixelRatio);
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
      gl={{ antialias: getQualitySettings().antialias, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#0b0b12"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 8, 6]} intensity={1.8} />
      <directionalLight position={[-6, 4, -4]} intensity={0.7} color={GOD_FORCE_COLOUR[god]} />
      <GodAssetBoundary>
        <Suspense fallback={null}>
          <group position={[0, -1.35, 0]}>
            <GodSpirit god={god} clip="Idle" scale={0.92} />
            <GodSymbol god={god} position={[0, 3.45, 0]} scale={0.6} />
          </group>
        </Suspense>
      </GodAssetBoundary>
      <OrbitControls
        enablePan={false}
        target={[0, 0.5, 0]}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 1.8}
        minDistance={4}
        maxDistance={13}
        autoRotate
        autoRotateSpeed={1.2}
      />
    </Canvas>
  );
}

export default function BeastPreview() {
  const setGameState = useRunner((s) => s.setGameState);
  const [activeFighter, setActiveFighter] = useState("kai-jax");
  const [activeGod, setActiveGod] = useState<SabertoothGodId | null>(null);
  const fighter = activeGod ? undefined : getFighterById(activeFighter);
  const godInfo = activeGod ? GOD_TITLES[activeGod] : null;

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-gradient-to-b from-[#07070d] via-purple-950/20 to-[#07070d]" data-testid="beast-preview-screen">
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <button
          onClick={() => setGameState("menu")}
          className="kj-touch-target px-4 py-2 rounded-lg border border-slate-600 text-slate-300 hover:border-slate-400 hover:text-white transition-all"
        >
          Back
        </button>
        <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase">
          Beast Preview
        </h1>
        <div className="w-20" />
      </div>

      {/* The roster is long: cap its height (scrolls) so the 3D stage keeps most of the screen. */}
      <div className="flex gap-2 justify-center pb-2 shrink-0 flex-wrap px-2 max-h-[22vh] overflow-y-auto" data-testid="beast-preview-roster">
        {CANON_FIGHTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => {
              setActiveGod(null);
              setActiveFighter(f.id);
            }}
            aria-pressed={!activeGod && activeFighter === f.id}
            className={`kj-touch-target px-4 py-1.5 rounded-lg font-bold text-sm transition-all ${
              !activeGod && activeFighter === f.id
                ? "text-white"
                : "text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500"
            }`}
            style={
              !activeGod && activeFighter === f.id
                ? {
                    background: `linear-gradient(135deg, ${f.color}, ${f.accentColor})`,
                    borderColor: f.accentColor,
                    border: `2px solid ${f.accentColor}`,
                    boxShadow: `0 0 20px ${f.accentColor}40`,
                  }
                : undefined
            }
          >
            {f.displayName}
          </button>
        ))}
      </div>

      <div className="flex gap-2 justify-center pb-2 shrink-0 flex-wrap px-2 items-center" data-testid="beast-preview-gods">
        <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mr-1">Sabertooth Gods</span>
        {GOD_ORDER.map((g) => (
          <button
            key={g}
            data-testid={`beast-preview-god-${g}`}
            onClick={() => setActiveGod(g)}
            aria-pressed={activeGod === g}
            className={`kj-touch-target px-3 py-1 rounded-lg font-bold text-xs transition-all border ${
              activeGod === g ? "text-white" : "text-slate-400 hover:text-white border-slate-700 hover:border-slate-500"
            }`}
            style={activeGod === g ? { borderColor: GOD_FORCE_COLOUR[g], boxShadow: `0 0 16px ${GOD_FORCE_COLOUR[g]}55` } : undefined}
          >
            {GOD_TITLES[g].name}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 relative w-full">
        {activeGod ? (
          <GodModelPanel key={activeGod} god={activeGod} />
        ) : (
          <BeastModelPanel key={activeFighter} fighterId={activeFighter} />
        )}
      </div>

      {godInfo && (
        <div className="px-4 py-3 flex items-center justify-center gap-6 shrink-0 border-t border-slate-800/50" data-testid="beast-preview-god-info">
          <h2 className="text-lg font-black text-white">
            {godInfo.name} <span className="font-semibold text-slate-400">· {godInfo.title}</span>
          </h2>
          <span className="text-sm text-slate-300">Symbol: {godInfo.symbol}</span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Beast spirit · not playable</span>
        </div>
      )}

      {fighter && (
        <div className="px-4 py-3 flex items-center justify-center gap-8 shrink-0 border-t border-slate-800/50">
          <h2 className="text-lg font-black text-white">{fighter.displayName}</h2>
          <div className="flex gap-5 text-sm">
            <div className="text-center">
              <div className="text-slate-500 text-[10px] uppercase">Power</div>
              <div className="text-white font-bold">{fighter.baseStats?.power ?? 0}</div>
            </div>
            <div className="text-center">
              <div className="text-slate-500 text-[10px] uppercase">Speed</div>
              <div className="text-white font-bold">{fighter.baseStats?.speed ?? 0}</div>
            </div>
            <div className="text-center">
              <div className="text-slate-500 text-[10px] uppercase">Defense</div>
              <div className="text-white font-bold">{fighter.baseStats?.defense ?? 0}</div>
            </div>
          </div>
          <span className="text-slate-600 text-xs hidden sm:inline">Scroll to zoom · Drag to rotate</span>
        </div>
      )}
    </div>
  );
}
