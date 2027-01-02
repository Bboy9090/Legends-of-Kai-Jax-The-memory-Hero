import AshblockStoryAdventure from "./cinematic/AshblockStoryAdventure";
import { ASHBLOCK_STORY_ID } from "../../game/world/zones/AshblockHeights/AshblockStoryContext";
import { useState, useEffect, useCallback, useRef } from "react";
import { useAdventure } from "../../lib/stores/useAdventure";
import { useDuoCombat } from "../../lib/stores/useDuoCombat";
import { useStoryOverlay, isTapOverlayPhase } from "../../lib/stores/useStoryOverlay";
import { evaluateCampaignProgressionGating } from "../../lib/adventureEvaluator";
import { MISSION6_ID } from "../../lib/mission6";
import { normalizeWaveEnemies, getWaveDelaySeconds, advanceWaveDelayMs } from "../../lib/storyWaveRuntime";
import { shouldMarkChaseTargetEscaped, findCivilianAttack, CIVILIAN_ATTACK_DAMAGE } from "../../lib/adventureTelemetry";
import { getStoryMissionById, type StoryMission, type StoryDialogue } from "../../lib/story_missions";
import { captureMissionStats, formatMissionTime, gradeStoryMission, nextStoryMissionId, UNAVAILABLE_MISSION_STATS, type MissionStats } from "../../lib/missionResults";
import { useRunner, isStoryClearDurable, retryStoryClearSave } from "../../lib/stores/useRunner";
import { useMissions, type MissionRewardSummary } from "../../lib/stores/useMissions";

interface StoryAdventureProps {
  missionId: string;
  characterId: string;
  /** goNext: the player chose Continue to start the next campaign mission. */
  onComplete: (success: boolean, goNext?: boolean) => void;
  onBack: () => void;
}

type StoryPhase = "intro" | "playing" | "wave-transition" | "outro" | "results";

function DialogueOverlay({
  lines,
  onComplete,
}: {
  lines: StoryDialogue[];
  onComplete: () => void;
}) {
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [showFull, setShowFull] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentLine = lines[lineIndex];
  const fullText = currentLine?.text || "";
  const displayText = showFull ? fullText : fullText.slice(0, charIndex);
  const isTyping = !showFull && charIndex < fullText.length;
  const isLastLine = lineIndex >= lines.length - 1;

  useEffect(() => {
    setCharIndex(0);
    setShowFull(false);
  }, [lineIndex]);

  useEffect(() => {
    if (showFull) return;
    timerRef.current = setInterval(() => {
      setCharIndex((prev) => {
        if (prev >= fullText.length) {
          if (timerRef.current) clearInterval(timerRef.current);
          setShowFull(true);
          return prev;
        }
        return prev + 1;
      });
    }, 25);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fullText, showFull]);

  const handleClickRef = useRef<() => void>(() => {});
  handleClickRef.current = () => {
    console.log(`[DialogueOverlay] Click: isTyping=${isTyping}, isLastLine=${isLastLine}, lineIndex=${lineIndex}, totalLines=${lines.length}`);
    if (isTyping) {
      setShowFull(true);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    if (isLastLine) {
      console.log(`[DialogueOverlay] Last line reached, calling onComplete()`);
      onComplete();
    } else {
      setLineIndex((i) => i + 1);
    }
  };

  const handleClick = () => handleClickRef.current();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handleClickRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!currentLine) return null;

  const speakerColor = getSpeakerColor(currentLine.speaker);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pb-12 px-6"
      style={{ background: "linear-gradient(transparent 20%, rgba(5,5,10,0.8) 70%, rgba(5,5,10,0.95) 100%)" }}
      onClick={handleClick}
    >
      {/* Cinematic Bars */}
      <div className="absolute top-0 left-0 w-full h-[10vh] bg-black/80" />
      <div className="absolute bottom-0 left-0 w-full h-[10vh] bg-black/80" />

      <div className="w-full max-w-4xl relative">
        {/* Decorative elements */}
        <div className="absolute -top-4 -left-4 w-12 h-12 border-t-2 border-l-2 opacity-50" style={{ borderColor: speakerColor }} />
        <div className="absolute -bottom-4 -right-4 w-12 h-12 border-b-2 border-r-2 opacity-50" style={{ borderColor: speakerColor }} />

        <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-4 mb-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-black rotate-3 group-hover:rotate-0 transition-transform"
              style={{ 
                background: `linear-gradient(135deg, ${speakerColor}44, ${speakerColor}11)`, 
                color: speakerColor, 
                border: `1px solid ${speakerColor}60`,
                boxShadow: `0 0 15px ${speakerColor}22`
              }}
            >
              {currentLine.speaker[0]}
            </div>
            <div>
              <span className="font-black text-xl uppercase tracking-widest block" style={{ color: speakerColor, textShadow: `0 0 10px ${speakerColor}44` }}>
                {currentLine.speaker}
              </span>
              <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em]">Transmission Active</span>
            </div>
          </div>
          
          <p className="text-slate-100 text-xl font-medium leading-relaxed min-h-[4rem] tracking-wide">
            {displayText}
            {isTyping && <span className="w-2 h-5 inline-block bg-cyan-400 ml-1 animate-pulse" />}
          </p>
          
          <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
            <div className="flex gap-1">
              {lines.map((_, i) => (
                <div key={i} className={`h-1 rounded-full transition-all ${i === lineIndex ? 'w-6 bg-cyan-500' : 'w-2 bg-white/10'}`} />
              ))}
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest animate-pulse">
              {isTyping ? "Synchronizing..." : isLastLine ? "Click to engage" : "Ready for next phase"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function getSpeakerColor(speaker: string): string {
  const colors: Record<string, string> = {
    "Kai-Jax": "#00f2ff",
    "Kai-Jax Zenith": "#00f2ff",
    "Kai": "#ffc233",
    "Jax": "#a855f7",
    "Jaxon": "#a855f7",
    "Kaison": "#ffc233",
    "System": "#94a3b8",
    "Narrator": "#cbd5e1",
    "???": "#f43f5e",
  };
  return colors[speaker] || "#00f2ff";
}

function WaveTransition({ waveNum, total }: { waveNum: number; total: number }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
      <div className="text-center animate-pulse">
        <p className="text-amber-300 text-sm font-semibold tracking-[0.3em] uppercase mb-2">Incoming</p>
        <h2 className="text-4xl font-black text-white drop-shadow-[0_0_20px_rgba(255,180,0,0.4)]">
          Wave {waveNum} / {total}
        </h2>
        <p className="text-slate-400 text-sm mt-2">Prepare yourself...</p>
      </div>
    </div>
  );
}

function MissionBriefing({ mission, onStart, onBack }: { mission: StoryMission; onStart: () => void; onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex overflow-y-auto p-6 backdrop-blur-xl" data-testid="mission-briefing" style={{ background: "radial-gradient(circle at center, rgba(10,15,30,0.9), rgba(2,2,5,0.98))" }}>
      {/* m-auto centres the card when it fits and lets it scroll from the top when it does not
          (short landscape phones); flex centring would clip both ends with no way to scroll. */}
      <div className="m-auto max-w-xl w-full animate-in zoom-in-95 duration-500">
        <div className="relative p-8 rounded-3xl border border-white/10 bg-black/40 overflow-hidden">
          {/* Animated Background Shards */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/20 blur-[100px] animate-pulse" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/20 blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
          </div>

          <div className="relative z-10">
            <button
              onClick={onBack}
              className="mb-4 text-slate-500 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
            >
              ← Back to Campaign
            </button>
            <div className="flex flex-col items-center text-center mb-8">
              <div className="px-4 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] font-black uppercase tracking-[0.4em] mb-4">
                Sector Protocol {mission.actNumber}-{mission.missionNumber}
              </div>
              <h1 className="text-4xl font-black text-white mb-3 tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400">
                {mission.title}
              </h1>
              <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                {mission.description}
              </p>
            </div>

            <div className="space-y-4 mb-10">
              <div className="p-5 rounded-2xl bg-white/5 border border-white/5">
                <h3 className="text-white font-black text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_10px_cyan]" />
                  Mission Objectives
                </h3>
                <ul className="space-y-3">
                  {mission.objectives.map((obj, i) => (
                    <li key={i} className="text-slate-300 text-xs flex items-start gap-3">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-slate-600 flex-shrink-0" />
                      {obj}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-4">
                <div className="flex-1 p-3 rounded-xl bg-white/5 border border-white/5 text-center">
                  <p className="text-[8px] text-slate-500 uppercase font-black mb-1">XP Reward</p>
                  <p className="text-lg font-black text-amber-400">+{mission.rewards.xp}</p>
                </div>
                <div className="flex-1 p-3 rounded-xl bg-white/5 border border-white/5 text-center">
                  <p className="text-[8px] text-slate-500 uppercase font-black mb-1">Currency</p>
                  <p className="text-lg font-black text-emerald-400">+{mission.rewards.currency}</p>
                </div>
                <div className="flex-1 p-3 rounded-xl bg-white/5 border border-white/5 text-center">
                  <p className="text-[8px] text-slate-500 uppercase font-black mb-1">Difficulty</p>
                  <p className="text-lg font-black text-red-500">{mission.difficulty}</p>
                </div>
              </div>
            </div>

            <button
              onClick={onStart}
              className="group relative w-full h-16 rounded-2xl bg-white text-black font-black text-sm uppercase tracking-[0.2em] transition-all hover:scale-[1.02] active:scale-95"
            >
              <div className="absolute inset-0 rounded-2xl bg-cyan-400 opacity-0 group-hover:opacity-100 blur-xl transition-opacity" />
              <span className="relative z-10">Engage Mission</span>
            </button>
          </div>
        </div>
        
        <p className="text-center mt-6 text-[10px] text-slate-600 uppercase tracking-widest">
          Memory Synchronized • All Systems Nominal
        </p>
      </div>
    </div>
  );
}

function ResultsScreen({ mission, success, stats, reward, durable, nextTitle, onContinue, onCampaign, onRetry, onRetrySave }: {
  mission: StoryMission; success: boolean; stats: MissionStats; nextTitle: string | null;
  reward: MissionRewardSummary | null; durable: boolean; onRetrySave: () => void;
  onContinue: () => void; onCampaign: () => void; onRetry: () => void;
}) {
  const narrativeOnly = mission.enemyWaves.length === 0;
  const { grade, score } = gradeStoryMission(mission, stats);
  const count = (value: number, suffix = "") =>
    Number.isSafeInteger(value) && value >= 0 ? `${value}${suffix}` : "Unavailable";
  const cells: Array<[string, string]> = [
    ["Time", formatMissionTime(stats.timeSec)],
    ["Enemies defeated", count(stats.enemiesDefeated)],
    ["Health kept", Number.isFinite(stats.healthKept) && stats.healthKept >= 0 && stats.healthKept <= 1 ? `${Math.round(stats.healthKept * 100)}%` : "Unavailable"],
    ["Best combo", count(stats.bestCombo, " hits")],
  ];
  return (
    <div className="fixed inset-0 z-50 flex overflow-y-auto p-3" style={{ background: "radial-gradient(ellipse at center, rgba(10,10,30,0.95), rgba(0,0,0,0.98))" }}>
      <div className="m-auto max-w-lg w-full text-center" data-testid="story-mission-results">
        <h1 className={`text-[clamp(1.5rem,6vh,2.25rem)] leading-tight font-black mb-1 ${success ? "text-green-400" : "text-red-400"}`}>
          {success ? "Mission Complete" : "Mission Failed"}
        </h1>
        <p className="text-slate-300 text-sm mb-2">
          {success ? `You completed "${mission.title}".` : `You were defeated. Train harder and try again.`}
        </p>
        {success && grade !== null && (
          <div className="mb-2" data-testid="story-mission-grade" data-grade={grade}>
            <div className="text-[clamp(1.75rem,8vh,3rem)] font-black italic text-amber-400 drop-shadow-[0_0_24px_rgba(251,191,36,0.5)]">RANK {grade}</div>
            <div className="text-xs text-slate-400 mt-1">Score {score} / 100 · health 50% · pace 30% · combo 20%</div>
          </div>
        )}
        {success && grade === null && (
          <p className="mb-2 text-sm text-slate-300" data-testid="story-mission-unrated">
            {narrativeOnly ? "Story completed — no combat ranking." : "Combat ranking unavailable: incomplete or invalid measurements."}
          </p>
        )}
        {!narrativeOnly && <dl className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3 text-left" data-testid="story-mission-stats">
          {cells.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-white/5 border border-white/10 p-2">
              <dt className="text-[10px] uppercase tracking-widest text-slate-400">{label}</dt>
              <dd className="text-lg font-bold text-white">{value}</dd>
            </div>
          ))}
        </dl>}
        {success && (!durable || !reward) && (
          <div role="alert" className="mb-2 text-sm text-amber-200" data-testid="story-mission-save-warning">
            Completion was not confirmed in the saved profile. Do not close the game.
            <button onClick={onRetrySave} className="block mx-auto min-h-11 px-4 underline">Retry save</button>
          </div>
        )}
        {success && durable && reward?.granted && reward.loot.length > 0 && (
          <div data-testid="story-mission-loot-reward" className="mb-2 text-sm text-cyan-200">
            Memory recovered: {reward.loot.join(", ")}
          </div>
        )}
        {success && durable && reward && (
          <p data-testid="story-mission-reward-status" className="mb-3 text-sm text-amber-200">
            {reward.granted ? `Saved +${reward.totalPoints} score · ${reward.xp} XP + ${reward.currency} currency contribution`
              : "Previously completed — no additional first-clear reward."}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          {!success && (
            <button onClick={onRetry} className="w-full py-4 rounded-xl font-bold text-lg transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-r from-yellow-600 to-amber-600 text-white">
              Retry Mission
            </button>
          )}
          {success ? (
            <>
              <button onClick={onContinue} disabled={!durable || !reward} className="w-full min-h-11 py-2 rounded-xl font-bold text-base disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-r from-green-600 to-cyan-600 text-white">
                Continue
                {nextTitle && <span className="block text-xs font-medium opacity-80">Next: {nextTitle}</span>}
              </button>
              <button onClick={onCampaign} disabled={!durable || !reward} className="w-full min-h-11 py-2 rounded-xl font-semibold disabled:opacity-50 border border-white/20 text-slate-200">
                Campaign map
              </button>
            </>
          ) : (
            <button onClick={onCampaign} className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-red-600 to-red-700 text-white">
              Return to Campaign
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StoryAdventure(props: StoryAdventureProps) {
  if (props.missionId === ASHBLOCK_STORY_ID) return <AshblockStoryAdventure onComplete={props.onComplete} onBack={props.onBack} />;
  return <CampaignStoryAdventure key={props.missionId} {...props} />;
}

function CampaignStoryAdventure({ missionId, characterId, onComplete, onBack }: StoryAdventureProps) {
  const mission = getStoryMissionById(missionId);
  const [phase, setPhase] = useState<StoryPhase | "briefing">("briefing");
  // Let App hide the gameplay touch controls while a tap-driven overlay is open.
  useEffect(() => {
    useStoryOverlay.getState().setOpen(isTapOverlayPhase(phase));
  }, [phase]);
  useEffect(() => () => useStoryOverlay.getState().setOpen(false), []);
  const [currentWave, setCurrentWave] = useState(0);
  const [success, setSuccess] = useState(false);
  const [reward, setReward] = useState<MissionRewardSummary | null>(null);
  const [durable, setDurable] = useState(false);
  const settledRef = useRef(false);
  const spawnedWaves = useRef(new Set<number>());
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const waveDelayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const civilianAttackTimes = useRef(new Map<string, number>());
  // Measured play for the results screen: active time (pauses excluded) and best combo.
  const playStats = useRef({ activeMs: 0, lastTickMs: 0, bestCombo: 0 });
  const resultStats = useRef<Readonly<MissionStats> | null>(null);
  const finishMission = useCallback((completed: boolean) => {
    // Record once at the outcome transition, not after dialogue or a later render.
    if (resultStats.current !== null) return;
    resultStats.current = captureMissionStats(playStats.current, useAdventure.getState());
    setSuccess(completed);
    setPhase("outro");
  }, []);
  const completedStoryMissionIds = useRunner((s) => s.completedStoryMissionIds);
  // Campaign hits are counted by the duo combat runtime (applyDuoAttackHits), not
  // useAdventure.player.combo; track the best of both.
  useEffect(() => {
    const unsubDuo = useDuoCombat.subscribe((state) => {
      if (state.comboCount > playStats.current.bestCombo) playStats.current.bestCombo = state.comboCount;
    });
    const unsubAdventure = useAdventure.subscribe((state) => {
      if (state.player.combo > playStats.current.bestCombo) playStats.current.bestCombo = state.player.combo;
    });
    return () => { unsubDuo(); unsubAdventure(); };
  }, []);

  const initAdventure = useAdventure((s) => s.initAdventure);
  const spawnEnemies = useAdventure((s) => s.spawnEnemies);
  const retryMissionAction = useAdventure((s) => s.retryMission);

  useEffect(() => {
    console.log(`[StoryAdventure] Loaded with missionId=${missionId}, mission found=${!!mission}, phase=${phase}`);
    if (mission && phase === "intro") {
      console.log(`[StoryAdventure] Intro phase - introCutscene exists=${!!mission.introCutscene}, lines=${mission.introCutscene?.length || 0}`);
    }
  }, [missionId, mission, phase]);

  const spawnWave = useCallback((waveIndex: number) => {
    if (!mission || waveIndex >= mission.enemyWaves.length) return;
    if (spawnedWaves.current.has(waveIndex)) return;
    spawnedWaves.current.add(waveIndex);

    const waveEnemies = normalizeWaveEnemies(mission, waveIndex);
    if (waveEnemies.length === 0) {
      console.warn(`[StoryAdventure] Mission ${mission.id} wave ${waveIndex} has no enemies. Skipping wave.`);
      return;
    }

    const existingEnemies = useAdventure.getState().enemies;

    const newEnemies = waveEnemies.map((e, i) => {
      const angle = (i / waveEnemies.length) * Math.PI * 2;
      const radius = 8 + waveIndex * 3;
      const isBoss = mission.bossId === e.fighterId;
      return {
        id: `w${waveIndex}-${i}-${e.fighterId}`,
        fighterId: e.fighterId,
        tier: (isBoss ? (mission.id === "story_act1_m5" ? "boss2" : "boss1") :
          mission.id === MISSION6_ID && waveIndex === 1 ? "minion2" : "minion1") as "minion1" | "minion2" | "boss1" | "boss2",
        posX: Math.sin(angle) * radius,
        posY: 0,
        posZ: Math.cos(angle) * radius,
        rotY: 0,
        health: isBoss ? (mission.id === "story_act1_m5" ? 1200 : 500) : 80 + mission.difficulty * 20,
        maxHealth: isBoss ? (mission.id === "story_act1_m5" ? 1200 : 500) : 80 + mission.difficulty * 20,
        isAggro: false,
        isAttacking: false,
        isDead: false,
        aiState: "idle" as const,
        telegraphTimer: 0,
        patrolTargetX: Math.sin(angle) * radius + (Math.random() - 0.5) * 8,
        patrolTargetZ: Math.cos(angle) * radius + (Math.random() - 0.5) * 8,
        stunTimer: 0,
      };
    });

    spawnEnemies([...existingEnemies, ...newEnemies]);
    useAdventure.setState({ waveCount: waveIndex + 1 });
  }, [mission, spawnEnemies]);

  const startPlaying = useCallback(() => {
    console.log(`[StoryAdventure] startPlaying called, mission=${mission?.id}, enemyWaves=${mission?.enemyWaves.length}`);
    if (!mission) return;
    initAdventure(characterId, missionId, mission.arena || "cross_point_arena");
    setCurrentWave(0);
    if (waveDelayTimerRef.current) clearInterval(waveDelayTimerRef.current);
    waveDelayTimerRef.current = null;
    spawnedWaves.current.clear();
    civilianAttackTimes.current.clear();
    playStats.current = { activeMs: 0, lastTickMs: performance.now(), bestCombo: 0 };
    resultStats.current = null;
    settledRef.current = false; setReward(null); setDurable(false);
    console.log(`[StoryAdventure] Spawning wave 0 with ${mission.enemyWaves[0]?.count} enemies`);

    // Narrative-only missions (for example the epilogue) must resolve
    // without waiting for enemies that will never spawn.
    if (mission.enemyWaves.length === 0) {
      finishMission(true);
      return;
    }

    spawnWave(0);
    setPhase("playing");
  }, [mission, characterId, missionId, initAdventure, spawnWave, finishMission]);

  const handleRetry = useCallback(() => {
    retryMissionAction();
    setCurrentWave(0);
    if (waveDelayTimerRef.current) clearInterval(waveDelayTimerRef.current);
    waveDelayTimerRef.current = null;
    spawnedWaves.current.clear();
    civilianAttackTimes.current.clear();
    playStats.current = { activeMs: 0, lastTickMs: performance.now(), bestCombo: 0 };
    resultStats.current = null;
    settledRef.current = false; setReward(null); setDurable(false);
    setSuccess(false);
    spawnWave(0);
    setPhase("playing");
  }, [retryMissionAction, spawnWave]);

  useEffect(() => {
    if (phase !== "playing" || !mission) return;

    checkIntervalRef.current = setInterval(() => {
      const state = useAdventure.getState();
      const { enemies, player, isPaused } = state;
      const tickNow = performance.now();
      if (!isPaused && playStats.current.lastTickMs > 0) playStats.current.activeMs += tickNow - playStats.current.lastTickMs;
      playStats.current.lastTickMs = tickNow;
      if (isPaused) return;
      if (shouldMarkChaseTargetEscaped(mission.id, state.objectives.milestones.stalkerIntercepted, player, enemies)) {
        state.markChaseTargetEscaped();
      }
      if (mission.id === "story_act1_m5" && !isPaused) {
        const nowMs = Date.now();
        const attacks = findCivilianAttack(enemies, state.objectives.civilianRegistry, nowMs, civilianAttackTimes.current);
        for (const attack of attacks) {
          useAdventure.getState().damageCivilian(attack.civilianId, CIVILIAN_ATTACK_DAMAGE);
          civilianAttackTimes.current.set(attack.enemyId, nowMs);
        }
      }
      const updated = useAdventure.getState();
      const outcome = evaluateCampaignProgressionGating({
        ...updated, currentWaveIndex: currentWave, totalWavesCount: mission.enemyWaves.length,
      });
      if (player.health <= 0 || outcome === "FAILED") {
        finishMission(false);
        if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
        return;
      }

      const allDead = enemies.length > 0 && enemies.every((e) =>
        e.isDead || (mission.id === "story_act1_m4" && e.fighterId === "void-stalker" && state.objectives.milestones.stalkerIntercepted)
      );
      if (allDead) {
        const nextWave = currentWave + 1;
        if (nextWave < mission.enemyWaves.length) {
          setCurrentWave(nextWave);
          const delay = getWaveDelaySeconds(mission, nextWave);
          setPhase("wave-transition");
          // Account for actual elapsed time, not the nominal callback period.
          // Headless WebGL, background tabs and low-end mobile GPUs can throttle
          // setInterval far beyond 100ms. Pause consumes no mission time.
          let remainingMs = delay * 1000;
          let lastTickMs = performance.now();
          if (waveDelayTimerRef.current) clearInterval(waveDelayTimerRef.current);
          waveDelayTimerRef.current = setInterval(() => {
            const nowMs = performance.now();
            const elapsedMs = nowMs - lastTickMs;
            lastTickMs = nowMs;
            const transitionPaused = useAdventure.getState().isPaused;
            remainingMs = advanceWaveDelayMs(remainingMs, elapsedMs, transitionPaused);
            // Count unpaused transition time and keep the play clock current, so a
            // pause during the transition is never added to mission time.
            if (!transitionPaused) playStats.current.activeMs += elapsedMs;
            playStats.current.lastTickMs = nowMs;
            if (remainingMs > 0) return;
            if (waveDelayTimerRef.current) clearInterval(waveDelayTimerRef.current);
            waveDelayTimerRef.current = null;
            spawnWave(nextWave);
            setPhase("playing");
          }, 100);
        } else if (outcome === "VICTORY") {
          finishMission(true);
        } else {
          return; // Fail closed until the mission's actual objective is satisfied.
        }
        if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
      }
    }, 500);

    return () => {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
    };
  }, [phase, mission, currentWave, spawnWave, finishMission]);

  useEffect(() => () => {
    if (waveDelayTimerRef.current) clearInterval(waveDelayTimerRef.current);
  }, []);

  if (!mission) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black text-white">
        <p>Mission not found.</p>
        <button onClick={onBack} className="ml-4 text-cyan-400 underline">Back</button>
      </div>
    );
  }

  return (
    <>
      {phase === "briefing" && (
        <MissionBriefing mission={mission} onStart={() => setPhase("intro")} onBack={onBack} />
      )}

      {phase === "intro" && (
        <DialogueOverlay
          lines={mission.introCutscene}
          onComplete={startPlaying}
        />
      )}

      {phase === "wave-transition" && (
        <WaveTransition
          waveNum={currentWave + 1}
          total={mission.enemyWaves.length}
        />
      )}

      {phase === "outro" && (
        <DialogueOverlay
          lines={success ? mission.outroCutscene : [
            { speaker: "Kai-Jax", text: "No... I can't fall here. Not yet..." },
            { speaker: "???", text: "The Memory Hero crumbles. How disappointing." },
          ]}
          onComplete={() => {
            if (success && !settledRef.current) {
              settledRef.current = true;
              const missions = useMissions.getState();
              missions.startMission("story", mission.id);
              missions.completeMission(true);
              setReward(useMissions.getState().lastReward);
              setDurable(isStoryClearDurable(mission.id));
            }
            setPhase("results");
          }}
        />
      )}

      {phase === "results" && (
        <ResultsScreen
          mission={mission}
          success={success}
          stats={resultStats.current ?? UNAVAILABLE_MISSION_STATS}
          reward={reward}
          durable={durable}
          onRetrySave={() => setDurable(retryStoryClearSave(mission.id))}
          nextTitle={(() => {
            const next = success ? nextStoryMissionId(mission.id, completedStoryMissionIds) : null;
            return next ? getStoryMissionById(next)?.title ?? null : null;
          })()}
          onContinue={() => onComplete(success, true)}
          onCampaign={() => onComplete(success, false)}
          onRetry={handleRetry}
        />
      )}
    </>
  );
}
