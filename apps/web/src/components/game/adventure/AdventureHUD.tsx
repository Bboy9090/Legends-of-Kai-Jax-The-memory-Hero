import { useAdventure } from "../../../lib/stores/useAdventure";
import { isBossEngaged } from "../../../lib/combatMusic";
import { useRunner } from "../../../lib/stores/useRunner";
import { getFighterById } from "../../../lib/characters";
import { useGame } from "../../../lib/stores/useGame";
import { CombatState } from "../../../game/combat/stateEnums";
import { STAMINA_CONFIG } from "../../../game/tuning/adventureTuning";
import { getDistrictMeta } from "../../../lib/encounters";
import { useMissions } from "../../../lib/stores/useMissions";
import { ASHBLOCK_OBJECTIVE_BLURBS } from "../../../game/world/zones/AshblockHeights/AshblockHeightsNarrative";
import MoveListOverlay from "../MoveListOverlay";
import { useState, useEffect } from "react";
import { isTouchDevice } from "../../../lib/touchUtils";
import { MISSION6_ID, isMemoryInRange, findRecoverableMemory } from "../../../lib/mission6";
import DuoCombatHUD from "./DuoCombatHUD";
import { useDuoCombat } from "../../../lib/stores/useDuoCombat";
import { bindAdventurePauseKeyboard } from "../../../game/combat/adventurePauseInput";

import { useAudio } from "../../../lib/stores/useAudio";
import { ELEMENT_PROFILES } from "../../../game/combat/duoCombat";
import { signatureAbilityFor } from "../../../game/combat/duoAbilities";
import "./mobileDuel.css";
import "./adventureHudLayout.css";
import { counterCandidates } from "../../../game/combat/duoRuntime";
import { isCounterReady } from "../../../game/combat/duoCombat";

function HealthBar({
  current,
  max,
  color,
  label,
  flashLow,
}: {
  current: number;
  max: number;
  color: string;
  label: string;
  flashLow?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const isLow = flashLow && pct < 25;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-bold text-slate-400 w-6">{label}</span>
      <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div
          className={`h-full rounded-full transition-all duration-200 ${isLow ? "animate-pulse" : ""}`}
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}, ${color}aa)`,
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
      </div>
      <span className="text-xs font-mono text-slate-300 w-12 text-right">
        {Math.ceil(current)}
      </span>
    </div>
  );
}

function StaminaBar({ current, max }: { current: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const exhausted = current < STAMINA_CONFIG.exhaustedThreshold;
  const color = exhausted ? "#ef4444" : "#a855f7";
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-bold text-slate-400 w-6">SP</span>
      <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div
          className={`h-full rounded-full transition-all duration-200 ${exhausted ? "animate-pulse" : ""}`}
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}, ${color}aa)`,
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
      </div>
      <span className={`text-xs font-mono w-12 text-right ${exhausted ? "text-red-400" : "text-slate-300"}`}>
        {Math.ceil(current)}
      </span>
    </div>
  );
}

function ComboDisplay({ step, state, inFlow = false }: { step: number; state: CombatState; inFlow?: boolean }) {
  if (step <= 0 || state !== CombatState.ATTACKING) return null;
  const comboNum = step + 1;
  return (
    <div className={inFlow ? "text-left" : "absolute top-1/4 right-8 text-right"}>
      <div
        className="text-5xl font-black text-transparent bg-clip-text animate-pulse"
        style={{
          backgroundImage: "linear-gradient(135deg, #00f2ff, #7f00ff)",
        }}
      >
        {comboNum}x
      </div>
      <div className="text-sm font-bold text-cyan-300 tracking-widest">
        COMBO
      </div>
    </div>
  );
}

function AutoTargetIndicator({ targetId, enemies, inFlow = false }: { targetId: string | null; enemies: any[]; inFlow?: boolean }) {
  if (!targetId) return null;
  const target = enemies.find((e: any) => e.id === targetId);
  if (!target || target.isDead) return null;
  const hpPct = Math.max(0, (target.health / target.maxHealth) * 100);
  const isBoss = target.tier === "boss1" || target.tier === "boss2";
  const isTelegraphing = target.aiState === "telegraph";
  const label = isBoss ? "⚠ BOSS" : "TARGET";
  const accent = isBoss ? "#f59e0b" : "#ef4444";
  return (
    <div data-testid="adventure-target-indicator" className={`${inFlow ? "adventure-training-target" : "absolute top-20 left-1/2 -translate-x-1/2"} flex flex-col items-center gap-1 text-center`}>
      {/* Attack telegraph warning — enemy is winding up */}
      {isTelegraphing && (
        <div className="text-[11px] font-black uppercase tracking-widest text-amber-300 animate-pulse">
          ⚡ Incoming — dodge! <span className="block text-center">Space dodge · watch counter cue</span>
        </div>
      )}
      <div
        className="bg-black/60 backdrop-blur-sm rounded-lg px-4 py-1.5 flex items-center gap-3 min-w-[180px]"
        style={{ border: `1px solid ${accent}55` }}
      >
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: accent }} />
        <div className="flex-1">
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-0.5"
            style={{ color: accent }}
          >
            {label}
          </div>
          <div className={`h-1.5 bg-slate-800 rounded-full overflow-hidden ${isBoss ? "border border-amber-500/40" : ""}`}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${hpPct}%`,
                background: isBoss
                  ? "linear-gradient(90deg, #f59e0b, #dc2626)"
                  : "linear-gradient(90deg, #ef4444, #dc2626)",
              }}
            />
          </div>
        </div>
        <span className="text-[10px] font-mono" style={{ color: accent }}>{Math.ceil(target.health)}</span>
      </div>
    </div>
  );
}

function ImpactFlash({ color }: { color: string | null }) {
  if (!color) return null;
  return (
    <div
      className="absolute inset-0 pointer-events-none z-50"
      style={{
        background: `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
        animation: "fadeOut 0.15s ease-out forwards",
      }}
    />
  );
}

function CivilianStatus({ civilianRegistry }: { civilianRegistry: Record<string, any> }) {
  if (!civilianRegistry || Object.keys(civilianRegistry).length === 0) return null;
  const civilians = Object.values(civilianRegistry) as any[];
  const aliveCivilians = civilians.filter((c) => c.health > 0);
  return (
    <div className="kj-vision-hud min-w-[240px] max-w-[360px] px-4 py-3">
      <div className="text-[9px] font-bold uppercase tracking-[0.28em] text-pink-400 mb-2">
        Civilians at Risk
      </div>
      <div className="space-y-1.5">
        {aliveCivilians.map((civ: any, idx: number) => (
          <HealthBar
            key={civ.id}
            current={civ.health}
            max={civ.maxHealth || 100}
            color="#ec4899"
            label={`C${idx + 1}`}
          />
        ))}
      </div>
      <div className="mt-2 text-[9px] text-slate-400">
        {aliveCivilians.length}/{civilians.length} alive
      </div>
    </div>
  );
}

function CombatStateLabel({ state }: { state: CombatState }) {
  if (state === CombatState.FREE) return null;
  const labels: Record<CombatState, { text: string; color: string }> = {
    [CombatState.ATTACKING]: { text: "ATTACKING", color: "#00f2ff" },
    [CombatState.DODGING]: { text: "DODGE!", color: "#22c55e" },
    [CombatState.HITSTUN]: { text: "STUNNED", color: "#ef4444" },
    [CombatState.BLOCKING]: { text: "BLOCK", color: "#eab308" },
    [CombatState.FREE]: { text: "", color: "" },
  };
  const label = labels[state];
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      <div
        className="text-2xl font-black uppercase tracking-wider opacity-70"
        style={{ color: label.color, textShadow: `0 0 12px ${label.color}66` }}
      >
        {label.text}
      </div>
    </div>
  );
}

let hardQuitInProgress = false;

function forcePersistedRunnerHubState() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem("kai-jax-save");
    if (!raw) return;
    const saved = JSON.parse(raw) as { state?: Record<string, unknown>; version?: number };
    const next = {
      ...saved,
      state: {
        ...(saved.state ?? {}),
        gameState: "lore-hub",
        activeStoryMissionId: null,
        trainingSession: false,
      },
    };
    window.localStorage.setItem("kai-jax-save", JSON.stringify(next));
  } catch (error) {
    console.warn("[AdventureHUD] Failed to force persisted hub state", error);
  }
}

function hardQuitAdventureSession() {
  if (hardQuitInProgress) return;
  hardQuitInProgress = true;

  useAdventure.getState().reset();
  useGame.getState().reset();
  useRunner.getState().setActiveStoryMission(null);
  useRunner.getState().setTrainingSession(false);
  useRunner.getState().setGameState("lore-hub");

  // Belt-and-suspenders: force the persisted runner state to the landing hub too.
  useRunner.setState({
    gameState: "lore-hub",
    activeStoryMissionId: null,
    trainingSession: false,
  });
  forcePersistedRunnerHubState();

  // Final emergency exit for stuck overlays/canvases. The state above is saved first.
  window.setTimeout(() => {
    window.location.assign("/");
  }, 75);
}

export default function AdventureHUD() {
  const player = useAdventure((s) => s.player);
  const enemies = useAdventure((s) => s.enemies);
  const waveCount = useAdventure((s) => s.waveCount);
  const enemiesDefeated = useAdventure((s) => s.enemiesDefeated);
  const roamDistrictId = useAdventure((s) => s.roamDistrictId);
  const encounterIndex = useAdventure((s) => s.encounterIndex);
  const districtCompleted = useAdventure((s) => s.districtCompleted);
  const missionId = useAdventure((s) => s.missionId);
  const objectives = useAdventure((s) => s.objectives);
  const trainingSession = useRunner((s) => s.trainingSession);
  const selectedCharacter = useRunner((s) => s.selectedCharacter);
  const isPaused = useAdventure((s) => s.isPaused);
  const duoEnabled = useAdventure((s) => s.duoEnabled);
  const duoBanter = useAdventure((s) => s.duoBanter);
  const duoPartner = useDuoCombat((s) => s.partner);
  const duoElement = useDuoCombat((s) => s.element);
  const duoBanterTimer = useAdventure((s) => s.duoBanterTimer);
  const nearbyPizzaId = useAdventure((s) => s.nearbyPizzaId);
  const counterLockout = useDuoCombat((s) => s.counterLockout);
  const lastCounter = useDuoCombat((s) => s.lastCounter);
  const duoFinisherTimer = useAdventure((s) => s.duoFinisherTimer);
  const meter=useDuoCombat(s=>s.meter);
  const hits=useDuoCombat(s=>s.comboCount);
  const muted = useAudio(s=>s.isMuted);
  // Boss track while a boss-tier enemy is engaged; back to the battle track once it falls.
  const bossEngaged = useAdventure((s) => isBossEngaged(s.enemies));
  useEffect(()=>{
    const audio=useAudio.getState();
    if (isPaused || muted) return;
    const start=()=>{
      if (document.hidden) return;
      if (bossEngaged) { if (audio.bossMusic?.paused) audio.startBossMusic(); }
      else if (audio.battleMusic?.paused) audio.startBattleMusic();
    };
    start();
    window.addEventListener("touchend",start);
    window.addEventListener("keydown",start);
    return ()=>{ window.removeEventListener("touchend",start);window.removeEventListener("keydown",start);audio.stopBattleMusic();audio.stopBossMusic(); };
  },[isPaused,muted,bossEngaged]);
  const [showMoves, setShowMoves] = useState(trainingSession);
  const [touchCapable] = useState(() => isTouchDevice());

  useEffect(() => bindAdventurePauseKeyboard(window), []);

  useEffect(() => {
    const handleRescue = (event: KeyboardEvent) => {
      if (event.code !== "KeyE" || event.repeat) return;
      const state = useAdventure.getState();
      if (state.missionId !== MISSION6_ID || state.isPaused) return;
      const next = findRecoverableMemory(
        state.objectives.memoryRescues, state.player.posX, state.player.posZ);
      if (next) {
        event.preventDefault();
        state.rescueMemory(next.id);
      }
    };
    window.addEventListener("keydown", handleRescue);
    return () => window.removeEventListener("keydown", handleRescue);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Tab") {
        e.preventDefault();
        setShowMoves((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isPaused) return;
    const handlePausedKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyQ" || e.code === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        hardQuitAdventureSession();
      }
    };
    window.addEventListener("keydown", handlePausedKeyDown, true);
    return () => window.removeEventListener("keydown", handlePausedKeyDown, true);
  }, [isPaused]);

  const districtMeta = roamDistrictId ? getDistrictMeta(roamDistrictId) : null;
  const lastReward = useMissions((s) => s.lastReward);

  const aliveEnemies = enemies.filter((e) => !e.isDead).length;
  const activeFighter = getFighterById(duoEnabled ? player.fighterId : selectedCharacter || player.fighterId || "kai-jax");
  const heroName = activeFighter?.displayName || "KAI-JAX";

  if (isPaused) {
    return (
      <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-[9999] pointer-events-auto">
        <div className="text-center space-y-4 pointer-events-auto duel-pause">
          <h2 className="text-4xl font-black text-white tracking-tight">
            PAUSED
          </h2>
          <p>{heroName} · {enemiesDefeated} KO · {Math.ceil(player.health)} HP</p>
          <div className="space-y-3">
            <button
              onClick={() => useAdventure.getState().togglePause()}
              className="block w-48 mx-auto px-6 py-4 rounded-2xl bg-cyan-500 border-2 border-cyan-300 text-white font-bold hover:bg-cyan-600 active:bg-cyan-700 transition-all shadow-lg shadow-cyan-500/50 hover:shadow-cyan-500/75 min-h-12"
            >
              Resume
            </button>
            <button
              onPointerDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                hardQuitAdventureSession();
              }}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                hardQuitAdventureSession();
              }}
              className="block w-56 mx-auto px-6 py-4 rounded-2xl bg-red-600 border-2 border-red-400 text-white font-black hover:bg-red-700 active:bg-red-800 transition-all shadow-lg shadow-red-600/50 hover:shadow-red-600/75 min-h-12"
            >
              Return to Hub
            </button>
            <button type="button" onClick={()=>useAudio.getState().setMuted(!muted)} className="min-h-12 text-amber-200">{muted ? "Enable audio" : "Mute audio"}</button>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Returning ends this encounter.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const playerHpPct = player.maxHealth > 0 ? (player.health / player.maxHealth) * 100 : 100;
  const isCritical = !trainingSession && playerHpPct > 0 && playerHpPct < 25;
  const counterReady = player.health > 0 && duoFinisherTimer === 0 && isCounterReady({ partner: duoPartner, counterLockout }, counterCandidates(enemies, player));

  if (touchCapable) {
    const target=enemies.find(e=>!e.isDead && e.id===player.autoTargetId);
    const incoming=enemies.some(e=>!e.isDead && e.aiState==="telegraph" &&
      (e===target || Math.hypot(e.posX-player.posX,e.posZ-player.posZ)<6));
    const lead=duoPartner;
    const rescue=missionId===MISSION6_ID ? findRecoverableMemory(objectives.memoryRescues,player.posX,player.posZ) : undefined;
    return <div className="duel-screen">
      <ImpactFlash color={player.impactFlash} />
      <div className="duel-top-group">
      <div data-testid="adventure-touch-stats" className="duel-stats">
        <div className="duel-row"><strong style={{color:isCritical?"#ff8982":"#ffdc95"}}>{heroName}</strong>
          <span>{trainingSession?"Training · Immortal":districtCompleted?"Cleared":districtMeta?.name||"Wave "+waveCount}</span>
          <span data-testid="story-active-enemy-count">{aliveEnemies} {aliveEnemies===1?"foe":"foes"}</span></div>
        <div className="duel-row">
          <span>HP {Math.ceil(player.health)}</span><progress value={player.health} max={player.maxHealth}/>
          <span>SP {Math.ceil(player.stamina)}</span><progress className="duel-sp" value={player.stamina} max={player.maxStamina}/>
        </div>
        {duoEnabled && <div className="duel-row" data-testid="duo-combat-hud" data-partner={duoPartner} data-element={duoElement} data-meter={Math.round(meter)} data-combo={hits} data-last-counter={lastCounter ?? ""} data-counter-ready={counterReady ? "true" : "false"}>
          <span data-testid="duo-active-partner">{lead.toUpperCase()} · {ELEMENT_PROFILES[duoElement].label}</span>
          <span data-testid="duo-signature-ability">{signatureAbilityFor(lead,duoElement).name}</span>
          <span>Duo {Math.round(meter)}%</span></div>}
        <div className="duel-row">
          {target && <span>Target {Math.ceil(target.health)} HP</span>}
          <span>{enemiesDefeated} KO</span>
          {hits>1 && <strong>{hits} hits</strong>}
          {missionId===MISSION6_ID && <span data-testid="mission6-memory-hud">Memories {objectives.memoryRescues.filter(n=>n.rescued).length}/3</span>}
        </div>
      </div>
      <div data-testid="adventure-touch-alert" className="duel-alert" aria-live="polite">
        {counterReady ? <span data-testid="counter-ready-prompt">Parry now</span> : incoming ? "Incoming · Dodge" :
        lastCounter ? <span data-testid="duo-counter-feedback">{lastCounter === "success" ? "Counter landed" : lastCounter === "early" ? "Too early" : "Nothing to counter"}</span> :
        duoFinisherTimer>0 ? "Double Down" :
        rescue ? <button data-testid={'rescue-'+rescue.id} aria-label={'Rescue '+rescue.label} onClick={()=>useAdventure.getState().rescueMemory(rescue.id)}>Rescue {rescue.label}</button> :
        districtCompleted && lastReward?.granted ? "+"+lastReward.totalPoints+" score" :
        duoBanter && duoBanterTimer>0 ? <span data-testid="duo-banter-subtitle">{duoBanter}</span> :
        nearbyPizzaId ? <span data-testid="pizza-pickup-prompt">Pizza · Health + mystery bonus</span> : null}
      </div>
      </div>
    </div>;
  }

  return (
    <div className="kj-vision-overlay absolute inset-0 pointer-events-none z-40">
      <ImpactFlash color={player.impactFlash} />

      {/* Critical low-health vignette (mirrors versus danger feedback) */}
      {isCritical && (
        <div
          className="absolute inset-0 pointer-events-none z-10 animate-pulse"
          style={{ boxShadow: "inset 0 0 120px 40px rgba(239,68,68,0.4)" }}
        />
      )}

      <div className={trainingSession ? "adventure-training-layout" : "contents"}>
        <div data-testid={trainingSession ? "adventure-training-grid" : undefined} className={trainingSession ? "adventure-training-grid" : "contents"}>
          <div className={trainingSession ? "adventure-training-left" : "contents"}>
          <div data-testid="adventure-health-card" className={`kj-vision-hud p-2.5 sm:p-3 ${trainingSession ? "adventure-training-card" : "absolute left-4 top-4 w-[min(390px,42vw)] min-w-[250px]"}`}>
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#c69b55]/70 bg-[radial-gradient(circle,rgba(157,78,221,.46),rgba(5,7,11,.96)_68%)] text-xl text-purple-200 shadow-[0_0_22px_rgba(157,78,221,.28)]">
                ✦
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-black uppercase tracking-[0.28em] text-[#e7c98d]">{heroName}</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-purple-300/75">Memory Hero · Raging City</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] uppercase tracking-[0.2em] text-[#8f8371]">{trainingSession ? "Training" : "Combat"}</div>
                <div className="text-xs font-black text-[#d2b375]">{enemiesDefeated} KO</div>
              </div>
            </div>
            <div className="space-y-1.5">
              <HealthBar
                current={player.health}
                max={player.maxHealth}
                color="#3f9f45"
                label="HP"
                flashLow
              />
              <StaminaBar current={player.stamina} max={player.maxStamina} />
            </div>
          </div>
            <DuoCombatHUD showKeys={!touchCapable} inFlow={trainingSession} counterReady={counterReady} />
            <ComboDisplay step={player.comboStep} state={player.combatState} inFlow={trainingSession} />
          </div>
          <div className={trainingSession ? "adventure-training-center" : "contents"}>
      {trainingSession && (
        <div data-testid="adventure-training-banner" className="flex flex-col items-center gap-2 text-center">
          <div className="bg-amber-500/80 text-white px-4 py-1 rounded-full font-black text-xs tracking-[0.2em] border border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.5)]">
            TRAINING MODE - IMMORTAL
          </div>
          <div className="text-[10px] text-amber-200/60 font-bold uppercase tracking-widest animate-pulse">
            Press [TAB] to toggle move list
          </div>
        </div>
      )}
            <AutoTargetIndicator targetId={player.autoTargetId} enemies={enemies} inFlow={trainingSession} />
            {counterReady && <div data-testid="counter-ready-prompt" className={`${trainingSession ? "text-center" : "absolute left-1/2 top-[14rem] -translate-x-1/2"} rounded-full border border-amber-400/80 bg-black/85 px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200`}>F / L1 · COUNTER NOW</div>}
      {duoEnabled && nearbyPizzaId && (
        <div data-testid="pizza-pickup-prompt" className={`${trainingSession ? "text-center" : "absolute left-1/2 top-[12rem] -translate-x-1/2"} rounded-full border border-amber-300/70 bg-black/80 px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200`}>
          P · GRAB HOT PIZZA SLICE
        </div>
      )}
      {duoFinisherTimer > 0 && (
        <div data-testid="duo-finisher-prompt" className={`${trainingSession ? "text-center" : "absolute left-1/2 top-[14rem] -translate-x-1/2"} rounded-full border border-amber-300/90 bg-black/90 px-5 py-2 text-xs font-black uppercase tracking-[0.25em] text-amber-100`}>
          DOUBLE DOWN
        </div>
      )}
      {duoEnabled && duoBanter && duoBanterTimer > 0 && (
        <div data-testid="duo-banter-subtitle" aria-live="polite" className={`${trainingSession ? "text-center" : "absolute left-1/2 bottom-[5.5rem] -translate-x-1/2"} rounded-lg border border-[#c69b55]/60 bg-black/85 px-5 py-2 text-center text-[11px] font-black uppercase tracking-[0.12em] text-[#f7e7c1] shadow-[0_0_24px_rgba(198,155,85,.22)]`}>
          {duoBanter}
        </div>
      )}
          </div>
          <div className={trainingSession ? "adventure-training-right" : "contents"}>
          <div data-testid="adventure-objective-stack" className={`flex flex-col items-end gap-2 ${trainingSession ? "adventure-training-objectives" : "absolute right-4 top-4 max-w-[390px] pointer-events-auto"}`}>
            <div className="kj-vision-hud min-w-[240px] max-w-[360px] px-4 py-3 text-right">
              <div className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#c69b55]">
                {districtMeta?.name || "The Raging City"}
              </div>
              <div className="mt-1 text-sm font-black uppercase tracking-[0.12em] text-[#efe5cf]">
                {districtCompleted ? "District Cleared" : roamDistrictId === "district-1"
                  ? "Clear the Fang Syndicate forces"
                  : districtMeta?.theme || "Hold the district"}
              </div>
              {districtMeta && roamDistrictId === "district-1" && !districtCompleted && districtMeta.encounters[encounterIndex] ? (
                <div className="mt-1.5 text-[10px] leading-4 text-[#aaa093]">
                  {ASHBLOCK_OBJECTIVE_BLURBS[Math.min(encounterIndex, ASHBLOCK_OBJECTIVE_BLURBS.length - 1)]}
                </div>
              ) : null}
            </div>

            {missionId === "story_act1_m5" && objectives?.civilianRegistry ? (
              <CivilianStatus civilianRegistry={objectives.civilianRegistry} />
            ) : (
              <div className="kj-vision-hud flex items-center gap-3 px-3 py-1.5 text-[9px] uppercase tracking-[0.16em]">
                <span className="text-[#8f8371]">{districtMeta ? "Encounter" : "Wave"}</span>
                <strong className="text-[#d2b375]">
                  {districtMeta
                    ? districtCompleted
                      ? "DONE"
                      : `${Math.min(encounterIndex + 1, districtMeta.encounters.length)}/${districtMeta.encounters.length}`
                    : waveCount}
                </strong>
                <span className="text-[#6f6558]">•</span>
                <span className="text-[#8f8371]">Enemies</span>
                <strong data-testid="story-active-enemy-count" className="text-red-300">{aliveEnemies}</strong>
              </div>
            )}
          </div>
          {showMoves && (
            <div data-testid="adventure-command-list" className={trainingSession ? "adventure-training-moves pointer-events-auto" : "absolute top-1/2 left-8 -translate-y-1/2 pointer-events-auto"}>
              <MoveListOverlay partner={duoPartner} element={duoElement} />
            </div>
          )}
          </div>
        </div>
      {!touchCapable && (
        <div data-testid="adventure-keyboard-help" className={trainingSession ? "adventure-training-help text-center" : "absolute bottom-4 left-0 right-0 text-center"}>
          <div className="kj-vision-hud inline-flex flex-wrap justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-[#8f8371] text-[10px] uppercase tracking-[0.12em] opacity-80">
            <span>WASD move</span>
            <span className="text-slate-600">|</span>
            <span>J·K·U combo &amp; uppercut</span>
            <span className="text-slate-600">|</span>
            <span>L ability</span>
            <span className="text-slate-600">|</span>
            <span>Space dodge</span>
            <span className="text-slate-600">|</span>
            <span>F counter</span>
            <span className="text-slate-600">|</span>
            <span>T/Q tag</span>
            <span className="text-slate-600">|</span>
            <span>1-4/G element</span>
            <span className="text-slate-600">|</span>
            <span>R finisher</span>
            <span className="text-slate-600">|</span>
            <span>P pizza</span>
            <span className="text-slate-600">|</span>
            <span>Esc pause</span>
          </div>
        </div>
      )}

      </div>

      {missionId === MISSION6_ID && (
        <div data-testid="mission6-memory-hud" className="kj-vision-hud absolute right-4 top-40 w-[min(310px,42vw)] p-3 pointer-events-auto text-slate-100">
          <div className="text-[11px] font-black uppercase tracking-[0.15em] text-cyan-200">
            Trapped Memories {objectives.memoryRescues.filter(node => node.rescued).length}/3
          </div>
          <div className="mt-2 space-y-1">
            {objectives.memoryRescues.map(node => {
              const near = isMemoryInRange(node, player.posX, player.posZ);
              const canRescue = node.unlocked && !node.rescued && near;
              return (
                <div key={node.id} className="flex items-center justify-between gap-2 text-[10px]">
                  <span>{node.label}</span>
                  <span className={node.rescued ? "text-emerald-300" : node.unlocked ? "text-cyan-200" : "text-slate-500"}>
                    {node.rescued ? "RECOVERED" : !node.unlocked ? "SEALED" : near ? "IN RANGE" : "FIND NODE"}
                  </span>
                  {canRescue && (
                    <button
                      type="button"
                      data-testid={'rescue-' + node.id}
                      className="rounded border border-cyan-300 bg-cyan-800 px-2 py-2 font-bold"
                      onClick={() => useAdventure.getState().rescueMemory(node.id)}
                      aria-label={'Rescue ' + node.label}
                    >RESCUE</button>
                  )}
                </div>
              );
            })}
          </div>
          <div
            data-testid="mission6-ai-telemetry"
            data-aggro={enemies.filter(e => !e.isDead && e.isAggro).length}
            data-telegraphs={enemies.filter(e => !e.isDead && e.aiState === "telegraph").length}
            data-chasing={enemies.filter(e => !e.isDead && e.aiState === "chase").length}
            data-nearest-distance={Math.min(999, ...enemies.filter(e => !e.isDead).map(e => Math.hypot(e.posX - player.posX, e.posZ - player.posZ))).toFixed(2)}
            className="mt-2 text-[9px] text-purple-200/75"
          >
            Void pressure: {enemies.filter(e => !e.isDead && e.isAggro).length} active threats
          </div>
          <div className="mt-2 text-[9px] text-slate-400">Defeat Void guards to unseal nodes. Move close: press E, R3 (right-stick click), or tap Rescue.</div>
        </div>
      )}

      {districtCompleted && lastReward?.granted && lastReward.totalPoints > 0 && (
        <div className="kj-vision-hud absolute right-4 top-36 px-3 py-2 text-[10px] font-bold text-emerald-300">
          +{lastReward.totalPoints} score · first clear
        </div>
      )}

      <CombatStateLabel state={player.combatState} />

      <style>{`
        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
