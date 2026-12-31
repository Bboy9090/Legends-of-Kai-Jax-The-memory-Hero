import AshblockAssetGate, { type AshblockAssetUrls } from "./components/game/cinematic/AshblockAssetGate";
import AdaptiveResolution from "./lib/threejs/AdaptiveResolution";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO } from "./game/world/zones/AshblockHeights/AshblockStoryContext";
import { Canvas } from "@react-three/fiber";
import { Suspense, lazy, useState, useRef, useMemo, useEffect, useCallback } from "react";
import { KeyboardControls } from "@react-three/drei";
import "@fontsource/inter";
import "@fontsource/bebas-neue";
import "./styles/kai-jax-vision.css";

import BattleScene from "./components/game/BattleScene";
import MobileControls from "./components/game/MobileControls";
import BattleUI from "./components/game/BattleUI";
import DialogueDisplay from "./components/game/DialogueDisplay";
import LegendaryMainMenu from "./components/game/LegendaryMainMenu";

import VersusCharacterSelect from "./components/game/VersusCharacterSelect";
import BeastPreview from "./components/game/BeastPreview";
import CampaignMap from "./components/game/CampaignMap";
import DistrictSelectScreen from "./components/game/DistrictSelectScreen";
import TransformationOverlay from "./components/game/TransformationOverlay";
import ScreenEffects from "./components/game/ScreenEffects";
import { GameIntro } from "./components/game/LoadingScreen";
import CustomizationMenu from "./components/game/CustomizationMenu";
import LoreHub from "./components/game/LoreHub";
import GameCodex from "./components/game/GameCodex";
import EnhancedCombatHUD from "./components/game/EnhancedCombatHUD";
import ControllerTestScene from "./components/game/ControllerTestScene";
import AdventureArena from "./components/game/adventure/AdventureArena";
import AdventureHUD from "./components/game/adventure/AdventureHUD";
import AdventureTouchControls from "./components/game/adventure/AdventureTouchControls";
import StoryAdventure from "./components/game/StoryAdventure";
import SettingsMenu from "./components/game/SettingsMenu";
import { useAccessibility } from "./lib/stores/useAccessibility";
import TitleScreen from "./components/game/TitleScreen";
import SaveSlotScreen from "./components/game/SaveSlotScreen";
import BootAccessibilityScreen from "./components/game/BootAccessibilityScreen";
import StoryHubScreen from "./components/game/StoryHubScreen";
import BloodwardChapterOne from "./components/game/BloodwardChapterOne";
import BloodwardChapterTwo from "./components/game/BloodwardChapterTwo";
import BloodwardChapterThree from "./components/game/BloodwardChapterThree";
import BloodwardChapterFour from "./components/game/BloodwardChapterFour";
import BloodwardChapterThirteen from "./components/game/BloodwardChapterThirteen";
import BloodwardChapterFourteen from "./components/game/BloodwardChapterFourteen";
import BloodwardChapterFifteen from "./components/game/BloodwardChapterFifteen";
import BloodwardChapterTwelve from "./components/game/BloodwardChapterTwelve";
import BloodwardChapterEleven from "./components/game/BloodwardChapterEleven";
import BloodwardChapterTen from "./components/game/BloodwardChapterTen";
import BloodwardChapterNine from "./components/game/BloodwardChapterNine";
import BloodwardChapterEight from "./components/game/BloodwardChapterEight";
import BloodwardChapterSeven from "./components/game/BloodwardChapterSeven";
import BloodwardChapterSix from "./components/game/BloodwardChapterSix";
import BloodwardChapterFive from "./components/game/BloodwardChapterFive";
import LegendSelectScreen from "./components/game/LegendSelectScreen";
import MissionSelectScreen from "./components/game/MissionSelectScreen";
import CharacterAbilityScreen from "./components/game/CharacterAbilityScreen";
import CreditsScreen from "./components/game/CreditsScreen";
import DevFrameHud from "./components/game/DevFrameHud";
import GameOverlays from "./components/game/GameOverlays";
import { useGame } from "./lib/stores/useGame";
import { useRunner } from "./lib/stores/useRunner";
import { useBattle } from "./lib/stores/useBattle";
import { useAudio } from "./lib/stores/useAudio";
import { useMissions } from "./lib/stores/useMissions";
import { useProgression } from "./lib/stores/useProgression";
import { useAdventure } from "./lib/stores/useAdventure";
import { useStoryOverlay } from "./lib/stores/useStoryOverlay";
import { registerServiceWorker } from "./lib/offlineModeSystem";
import { getFighterById } from "./lib/characters";
import { nextStoryMissionId } from "./lib/missionResults";
import { getStoryMissionById } from "./lib/story_missions";
import { getLegacyStoryEntry } from "./lib/campaignProgression";
import { initializeVoiceSystem, preloadVoices } from "./lib/voiceActing";
import * as THREE from "three";
import { getQualitySettings } from "./lib/threejs/PerformanceOptimizer";

// Ancestral flashback (the First Sabertooth Gods as beast spirits). Lazy so its GLBs only load when entered.
const FlashbackScene = lazy(() => import("./components/game/flashback/FlashbackScene"));

// Define control keys for the game
enum Controls {
  jump = 'jump',
  slide = 'slide',
  left = 'left',
  right = 'right',
  pause = 'pause',
  punch = 'punch',
  kick = 'kick',
  special = 'special',
  dash = 'dash',
  webSwing = 'webSwing',
  chargeKick = 'chargeKick',
  transform = 'transform',
  energyBlast = 'energyBlast',
  ultimate = 'ultimate'
}

const controls = [
  { name: Controls.jump, keys: ["Space", "ArrowUp", "KeyW"] },
  { name: Controls.slide, keys: ["ArrowDown", "KeyS"] },
  { name: Controls.left, keys: ["ArrowLeft", "KeyA"] },
  { name: Controls.right, keys: ["ArrowRight", "KeyD"] },
  { name: Controls.pause, keys: ["Escape"] },
  { name: Controls.punch, keys: ["KeyJ", "KeyX"] },
  { name: Controls.kick, keys: ["KeyK", "KeyZ"] },
  { name: Controls.special, keys: ["KeyL", "KeyC"] },
  { name: Controls.dash, keys: ["ShiftLeft", "KeyV"] },
  { name: Controls.webSwing, keys: ["ControlLeft", "ControlRight"] },
  { name: Controls.chargeKick, keys: ["KeyF"] },
  { name: Controls.transform, keys: ["KeyT"] },
  { name: Controls.energyBlast, keys: ["KeyE"] },
  { name: Controls.ultimate, keys: ["KeyR"] },
];

function exitAshblockStory() {
  useRunner.getState().setActiveStoryMission(null);
  useRunner.getState().setGameState("story-hub");
}

function StoryModeScene() {
  const { activeStoryMissionId: id, completedStoryMissionIds, selectedCharacter } = useRunner();
  if (id === ASHBLOCK_STORY_ID) {
    return <AshblockAssetGate onBack={exitAshblockStory}>
      {assets => <StoryModeSceneContent key={id} ashblockAssets={assets} />}
    </AshblockAssetGate>;
  }
  const access = getLegacyStoryEntry(id ?? "story_act1_m1", completedStoryMissionIds, selectedCharacter);
  if (!access.isUnlocked) {
    return <div className="fixed inset-0 z-50 grid place-content-center gap-4 bg-black text-white p-6 text-center">
      <p role="alert">{access.reason}</p>
      <button className="kj-vision-button px-4 py-3" onClick={exitAshblockStory}>Return to story hub</button>
    </div>;
  }
  return <StoryModeSceneContent key={access.mission!.id} />;
}

function StoryModeSceneContent({ ashblockAssets }: { ashblockAssets?: AshblockAssetUrls }) {
  const { selectedCharacter, activeStoryMissionId } = useRunner();
  const QUALITY = useMemo(() => getQualitySettings(), []);
  const charId = ashblockAssets ? ASHBLOCK_STORY_HERO : selectedCharacter || "kai-jax";
  const storyMissionId = activeStoryMissionId || "story_act1_m1";
  const containerRef = useRef<HTMLDivElement>(null);
  const ashblockCombat = useAdventure(s => s.player.health > 0 && s.enemies.some(e => !e.isDead));
  const storyOverlayOpen = useStoryOverlay(s => s.open);

  useEffect(() => {
    if (import.meta.env.DEV) console.log('[StoryModeScene] Mounted, resizing canvas');

    const forceCanvasResize = () => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return;

      const w = window.innerWidth;
      const h = window.innerHeight;

      if (canvas.width !== w || canvas.height !== h) {
        if (import.meta.env.DEV) console.log(`[StoryModeScene] Canvas: ${canvas.width}x${canvas.height} → ${w}x${h}`);
        canvas.width = w;
        canvas.height = h;
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        canvas.style.zIndex = '1';

        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (gl) {
          gl.viewport(0, 0, w, h);
        }
      }
    };

    forceCanvasResize();
    const interval = setInterval(forceCanvasResize, 50);
    window.addEventListener('resize', forceCanvasResize);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', forceCanvasResize);
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="relative w-full h-screen"
        style={{ position: 'fixed', inset: 0, width: '100vw', height: '100dvh', zIndex: 10, overflow: 'hidden' }}
      >
        <Canvas
          style={{ width: '100%', height: '100%', display: 'block' }}
          shadows={QUALITY.shadowMap.enabled}
          dpr={QUALITY.pixelRatio}
          camera={{
            position: [0, 4, 7],
            fov: 50,
            near: 0.1,
            far: 200,
          }}
          gl={{
            antialias: QUALITY.antialias,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.setPixelRatio(QUALITY.pixelRatio);
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = QUALITY.toneMapping;
            gl.toneMappingExposure = QUALITY.isMobile ? 1.0 : 0.85;
            gl.shadowMap.enabled = QUALITY.shadowMap.enabled;
            gl.shadowMap.type = QUALITY.shadowMap.type as THREE.ShadowMapType;
            gl.setSize(window.innerWidth, window.innerHeight, false);
          }}
        >
          <AdaptiveResolution max={QUALITY.pixelRatio} min={QUALITY.minPixelRatio} />
          <Suspense fallback={null}>
            <AdventureArena ashblockAssets={ashblockAssets} />
          </Suspense>
        </Canvas>
        {(!ashblockAssets || ashblockCombat) && <AdventureHUD />}
        <StoryAdventure
          missionId={storyMissionId}
          characterId={charId}
          onComplete={(success, goNext) => {
            // The legacy story settles on actual results entry, before
            // navigation/reload. Ashblock retains its independent handler.
            if (success && ashblockAssets) {
              useMissions.getState().startMission("story", storyMissionId);
              useMissions.getState().completeMission(true);
              useRunner.getState().setLastPlayedTitle(
                getStoryMissionById(storyMissionId)?.title ?? storyMissionId
              );
            }
            if (ashblockAssets) { exitAshblockStory(); return; }
            // Continue: launch the next unlocked campaign mission straight away.
            const runner = useRunner.getState();
            const next = success && goNext ? nextStoryMissionId(storyMissionId, runner.completedStoryMissionIds) : null;
            if (next) {
              useMissions.getState().startMission("story", next);
              runner.setActiveStoryMission(next);
              return;
            }
            runner.setGameState("campaign-map");
          }}
          onBack={() => ashblockAssets ? exitAshblockStory() : useRunner.getState().setGameState("campaign-map")}
        />
      </div>
      {(!ashblockAssets || ashblockCombat) && !storyOverlayOpen && <AdventureTouchControls />}
    </>
  );
}

function App() {
  const { phase } = useGame();
  const reduceMotion = useAccessibility((s) => s.reduceMotion);
  const [qualityRevision, setQualityRevision] = useState(0);
  const QUALITY = useMemo(() => getQualitySettings(), [qualityRevision]);
  const gameState = useRunner(s => s.gameState);
  const selectedCharacter = useRunner(s => s.selectedCharacter);
  const battleCanvasActive =
    (phase === "playing" || phase === "ended") && gameState === "playing";

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('[Blocker A Trace] App render', { phase, gameState, battleCanvasActive });
    }
  }, [phase, gameState, battleCanvasActive]);

  // If we left battle with phase "ended" but navigated to a menu screen, recover so UI mounts.
  useEffect(() => {
    const menuLike =
      gameState === "menu" ||
      gameState === "versus-select" ||
      gameState === "campaign-map" ||
      gameState === "district-select" ||
      gameState === "beast-preview" ||
      gameState === "customization" ||
      gameState === "character-select";
    if (phase === "ended" && menuLike) {
      useGame.getState().reset();
    }
  }, [phase, gameState]);
  // BattleScene starts its round only after both suspended models resolve.
  // Selection already supplies both fighter identities. Do not reroll here.
  const screenShake = useBattle(s => QUALITY.isMobile || QUALITY.isTablet ? 0 : s.screenShake);
  const backgroundMusic = useAudio(s => s.backgroundMusic);
  const isMuted = useAudio(s => s.isMuted);
  const { setBackgroundMusic, setBattleMusic, setBossMusic, setHitSound, setSuccessSound } = useAudio.getState();

  useEffect(() => {
    const onLoss = (event: Event) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      event.preventDefault();
      const mode = useRunner.getState().gameState;
      if (mode === "playing" && useBattle.getState().battlePhase === "fighting") useBattle.getState().togglePause();
      if (mode === "adventure" && !useAdventure.getState().isPaused) useAdventure.getState().togglePause();
      console.warn("[Kai-Jax] graphics context lost", mode);
    };
    document.addEventListener("webglcontextlost", onLoss, true);
    return () => document.removeEventListener("webglcontextlost", onLoss, true);
  }, []);

  useEffect(() => {
    const handleQualityChange = () => setQualityRevision((value) => value + 1);
    window.addEventListener('kai-jax-quality-change', handleQualityChange);
    return () => window.removeEventListener('kai-jax-quality-change', handleQualityChange);
  }, []);

  // ⚡ LEGENDARY INTRO SYSTEM
  const [showIntro, setShowIntro] = useState(true);

  // Wave 2: ensure progression store is initialized (registers window global
  // used by the mission-XP bridge), and register the offline service worker.
  // Also initialize voice acting system for character dialogue.
  useEffect(() => {
    void useProgression.getState();
    registerServiceWorker().catch(() => {
      /* offline support is best-effort; non-fatal if unavailable */
    });
    initializeVoiceSystem();
    preloadVoices();

    // Expose stores on window for testing/debugging
    if (typeof window !== 'undefined') {
      (window as any).runnerStore = useRunner;
      (window as any).useAdventure = useAdventure;
      (window as any).useGame = useGame;
      (window as any).useBattle = useBattle;
    }
  }, []);

  // Initialize audio on mount (non-fatal if files missing)
  useEffect(() => {
    try {
      const createLazyAudio = (src: string) => {
        const audio = new Audio();
        audio.preload = "none";
        audio.src = src;
        return audio;
      };
      const bgMusic = createLazyAudio("/sounds/music/menu_anthem.mp3");
      bgMusic.loop = true;
      bgMusic.volume = 0.32;
      setBackgroundMusic(bgMusic);
      const battleMusic = createLazyAudio("/sounds/music/battle_rush.mp3");
      battleMusic.loop = true;
      battleMusic.volume = 0.42;
      setBattleMusic(battleMusic);
      const bossMusic = createLazyAudio("/sounds/music/boss_overdrive.mp3");
      bossMusic.loop = true;
      bossMusic.volume = 0.45;
      setBossMusic(bossMusic);
      setHitSound(createLazyAudio("/sounds/hit.mp3"));
      setSuccessSound(createLazyAudio("/sounds/success.mp3"));
    } catch (e) {
      console.warn("Audio init skipped:", e);
    }
  }, [setBackgroundMusic, setBattleMusic, setBossMusic, setHitSound, setSuccessSound]);

  // Play background music in menu states
  useEffect(() => {
    if (!backgroundMusic || isMuted) return;

    if (
      gameState === 'menu' ||
      gameState === 'character-select' ||
      gameState === 'story-mode' ||
      gameState === 'versus-select'
    ) {
      // Story missions start battle music from AdventureHUD, whose effect runs
      // before this one; never layer the menu anthem over a combat track.
      const { battleMusic, bossMusic } = useAudio.getState();
      if ((battleMusic && !battleMusic.paused) || (bossMusic && !bossMusic.paused)) {
        backgroundMusic.pause();
        return;
      }
      backgroundMusic.play().catch(() => {
        console.log("Background music autoplay blocked - waiting for user interaction");
      });
    } else {
      backgroundMusic.pause();
    }
  }, [gameState, backgroundMusic, isMuted]);

  // Handle intro completion
  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  // Calculate screen shake transform - stable random offsets per shake intensity change
  const shakeOffsetRef = useRef({ x: 0, y: 0 });
  const shakeTransform = useMemo(() => {
    if (!reduceMotion && screenShake > 0) {
      shakeOffsetRef.current = {
        x: (Math.random() - 0.5) * screenShake * 5,
        y: (Math.random() - 0.5) * screenShake * 5,
      };
      return `translate(${shakeOffsetRef.current.x}px, ${shakeOffsetRef.current.y}px)`;
    }
    return 'none';
  }, [screenShake, reduceMotion]);

  return (
    <div data-reduce-motion={reduceMotion ? "true" : "false"}
      style={{ 
        width: '100vw', 
        height: '100dvh',
        position: 'relative', 
        overflow: gameState === 'lore-hub' ? 'auto' : 'hidden',
        background: 'linear-gradient(to bottom, #0a0a1a, #1a0a2e)',
        transform: shakeTransform,
      }}
    >
      {/* Global additive overlays: F3 perf HUD, F1 quest log */}
      <GameOverlays />

      {/* Lore Hub - Landing Page */}
      {gameState === "lore-hub" && <LoreHub />}

      {/* Ancestral flashback - First Sabertooth Gods (non-playable beast spirits) */}
      {gameState === "flashback" && (
        <Suspense fallback={<div className="fixed inset-0 z-40 bg-[#05060c]" data-testid="flashback-loading" />}>
          <FlashbackScene />
        </Suspense>
      )}

      {/* Game Codex - Reference Guide */}
      {gameState === "codex" && <GameCodex />}

      {/* Settings Menu */}
      {gameState === "settings" && <SettingsMenu />}

      {/* ⚡ LEGENDARY INTRO SEQUENCE */}
      {showIntro && gameState !== "lore-hub" && <GameIntro onComplete={handleIntroComplete} />}
      
      <KeyboardControls map={controls}>
        {/* Title Screen */}
        {phase === "ready" && gameState === "title" && !showIntro && <TitleScreen />}

        {/* Main Menu */}
        {phase === "ready" && gameState === "menu" && !showIntro && <LegendaryMainMenu />}

        {/* Save Slots */}
        {phase === "ready" && gameState === "save-slots" && <SaveSlotScreen />}

        {/* Story Hub (Raging City Map) */}
        {phase === "ready" && gameState === "story-hub" && <StoryHubScreen />}
        {phase === "ready" && gameState === "bloodward-chapter-one" && <BloodwardChapterOne />}
        {phase === "ready" && gameState === "bloodward-chapter-two" && <BloodwardChapterTwo />}
        {phase === "ready" && gameState === "bloodward-chapter-three" && <BloodwardChapterThree />}
        {phase === "ready" && gameState === "bloodward-chapter-four" && <BloodwardChapterFour />}
        {phase === "ready" && gameState === "bloodward-chapter-thirteen" && <BloodwardChapterThirteen />}
        {phase === "ready" && gameState === "bloodward-chapter-fourteen" && <BloodwardChapterFourteen />}
        {phase === "ready" && gameState === "bloodward-chapter-fifteen" && <BloodwardChapterFifteen />}
        {phase === "ready" && gameState === "bloodward-chapter-twelve" && <BloodwardChapterTwelve />}
        {phase === "ready" && gameState === "bloodward-chapter-eleven" && <BloodwardChapterEleven />}
        {phase === "ready" && gameState === "bloodward-chapter-ten" && <BloodwardChapterTen />}
        {phase === "ready" && gameState === "bloodward-chapter-nine" && <BloodwardChapterNine />}
        {phase === "ready" && gameState === "bloodward-chapter-eight" && <BloodwardChapterEight />}
        {phase === "ready" && gameState === "bloodward-chapter-seven" && <BloodwardChapterSeven />}
        {phase === "ready" && gameState === "bloodward-chapter-six" && <BloodwardChapterSix />}
        {phase === "ready" && gameState === "bloodward-chapter-five" && <BloodwardChapterFive />}

        {/* Story / Adventure Legend Select */}
        {phase === "ready" && gameState === "character-select" && <LegendSelectScreen />}

        {/* Mission Select */}
        {phase === "ready" && gameState === "mission-select" && <MissionSelectScreen />}

        {/* Ability Tree */}
        {phase === "ready" && gameState === "abilities" && <CharacterAbilityScreen />}

        {/* Mission Complete */}

        {/* Credits */}
        {phase === "ready" && gameState === "credits" && <CreditsScreen />}

        {/* Campaign Map */}
        {phase === "ready" && gameState === "campaign-map" && <CampaignMap />}

        {phase === "ready" && gameState === "district-select" && <DistrictSelectScreen />}

        {/* Versus Mode - full 3D beast model character select */}
        {phase === 'ready' && gameState === 'versus-select' && (
          <VersusCharacterSelect />
        )}
        
        {/* Beast Preview - inspect the layered rendering system */}
        {phase === 'ready' && gameState === 'beast-preview' && <BeastPreview />}
        
        {/* Customization Menu */}
        {phase === 'ready' && gameState === 'customization' && <CustomizationMenu />}

        {/* Controller Test - movement state foundation */}
        {gameState === 'controller-test' && <ControllerTestScene />}
        
        {/* ⚡ ADVENTURE MODE - Open World 3D Arena */}
        {gameState === 'adventure' && (() => {
          const charId = selectedCharacter || "kai-jax";
          const fighter = getFighterById(charId);
          return (
            <>
              <div className="relative w-full h-screen" style={{ position: 'fixed', inset: 0, width: '100vw', height: '100dvh', zIndex: 10 }}>
                <Canvas
                  style={{ width: '100%', height: '100%', display: 'block' }}
                  shadows={QUALITY.shadowMap.enabled}
                  dpr={QUALITY.pixelRatio}
                  camera={{
                    position: [0, 4, 7],
                    fov: 50,
                    near: 0.1,
                    far: 200,
                  }}
                  onCreated={({ gl }) => {
                    gl.setPixelRatio(QUALITY.pixelRatio);
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                    gl.toneMapping = QUALITY.toneMapping;
                    gl.toneMappingExposure = QUALITY.isMobile ? 1.0 : 0.85;
                    gl.shadowMap.enabled = QUALITY.shadowMap.enabled;
                    gl.shadowMap.type = QUALITY.shadowMap.type as THREE.ShadowMapType;
                  }}
                  gl={{
                    antialias: QUALITY.antialias,
                    powerPreference: "high-performance",
                  }}
                >
                  <AdaptiveResolution max={QUALITY.pixelRatio} min={QUALITY.minPixelRatio} />
                  <Suspense fallback={null}>
                    <AdventureArena
                      characterId={charId}
                      accentColor={fighter?.accentColor || "#00f2ff"}
                    />
                  </Suspense>
                </Canvas>
                <AdventureHUD />
              </div>
              <AdventureTouchControls />
            </>
          );
        })()}

        {/* ⚡ STORY MODE - Adventure with narrative */}
        {gameState === 'story-mode' && <StoryModeScene />}

        {/* ⚡ BATTLE CANVAS - THE MAIN EVENT! */}
        {battleCanvasActive && (
          <>
            <div className="relative w-full h-screen">
              <Canvas
                shadows={QUALITY.shadowMap.enabled}
                dpr={QUALITY.pixelRatio}
                camera={{
                  position: [0, 3.5, 7],
                  fov: 50,
                  near: 0.1,
                  far: 1000
                }}
                onCreated={({ gl }) => {
                  gl.setPixelRatio(QUALITY.pixelRatio);
                  gl.outputColorSpace = THREE.SRGBColorSpace;
                  gl.toneMapping = QUALITY.toneMapping;
                  gl.toneMappingExposure = QUALITY.isMobile ? 1.0 : 0.98;
                  gl.shadowMap.enabled = QUALITY.shadowMap.enabled;
                  gl.shadowMap.type = QUALITY.shadowMap.type as THREE.ShadowMapType;
                }}
                gl={{
                  antialias: QUALITY.antialias,
                  powerPreference: "high-performance"
                }}
              >
                <AdaptiveResolution max={QUALITY.pixelRatio} min={QUALITY.minPixelRatio} />
                <Suspense fallback={null}>
                  <BattleScene />
                </Suspense>
              </Canvas>
            </div>
            
            {/* ⚡ LEGENDARY UI OVERLAYS */}
            <BattleUI />
            <TransformationOverlay />
            <ScreenEffects />
            <DialogueDisplay />
            <MobileControls />
            <DevFrameHud active={battleCanvasActive} />
          </>
        )}
      </KeyboardControls>
    </div>
  );
}

export default App;





