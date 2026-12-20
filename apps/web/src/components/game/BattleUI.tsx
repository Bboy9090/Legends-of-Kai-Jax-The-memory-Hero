import { useBattle } from "../../lib/stores/useBattle";
import { useGame } from "../../lib/stores/useGame";
import { useRunner } from "../../lib/stores/useRunner";
import { useMissions } from "../../lib/stores/useMissions";
import { getFighterById } from "../../lib/characters";
import { getPortraitPath } from "../../data/characterDesigns";
import MoveSetTooltip from "./MoveSetTooltip";
import { getMoveSet } from "../../lib/combatAbilities";
import { useState, useEffect, useRef } from "react";
import { isTouchDevice } from "../../lib/touchUtils";
import { Zap, RotateCcw, Home, Star, Sparkles, CheckCircle2, XCircle, Target, ChevronRight } from "../ui/icons";

// ⚡ LEGENDARY SYNERGY METER
function SynergyMeter({
  value,
  maxValue = 100,
  fighterColor,
  side = 'left'
}: {
  value: number;
  maxValue?: number;
  fighterColor: string;
  side?: 'left' | 'right';
}) {
  const percentage = (value / maxValue) * 100;
  const isFull = percentage >= 100;
  const isCharging = percentage >= 50;

  return (
    <div className={`flex items-center gap-2 ${side === 'right' ? 'flex-row-reverse' : ''}`}>
      {/* Synergy Icon */}
      <div
        className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isFull ? 'animate-pulse' : ''}`}
        style={{
          background: isFull
            ? 'linear-gradient(135deg, #FFD700, #FF6B6B)'
            : isCharging
              ? `linear-gradient(135deg, ${fighterColor}, #A855F7)`
              : '#374151',
          boxShadow: isFull
            ? '0 0 20px #FFD700, 0 0 40px #FFD70080'
            : isCharging
              ? `0 0 15px ${fighterColor}`
              : 'none',
        }}
      >
        <Zap className={`w-4 h-4 ${isFull ? 'text-white animate-bounce' : isCharging ? 'text-white' : 'text-gray-500'}`} />
      </div>

      {/* Synergy Bar */}
      <div className="relative w-24 h-3 bg-gray-800/80 rounded-full overflow-hidden border border-gray-600">
        <div
          className={`absolute inset-y-0 ${side === 'right' ? 'right-0' : 'left-0'} transition-all duration-300`}
          style={{
            width: `${percentage}%`,
            background: isFull
              ? 'linear-gradient(90deg, #FFD700, #FF6B6B, #A855F7)'
              : `linear-gradient(90deg, ${fighterColor}, #A855F7)`,
            boxShadow: isFull ? 'inset 0 0 10px rgba(255,255,255,0.5)' : 'none',
          }}
        />
        {isFull && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1s_infinite]" />
        )}
      </div>

      {/* Transform Ready Text */}
      {isFull && (
        <span className="mk-hud text-xs text-yellow-300 animate-pulse whitespace-nowrap">
          RESONANCE READY!
        </span>
      )}
    </div>
  );
}

// 🌌 OVERDRIVE / ULTIMATE METER — the super gauge that gates the ultimate
function OverdriveMeter({
  value,
  maxValue = 100,
  fighterColor,
  canUse,
}: {
  value: number;
  maxValue?: number;
  fighterColor: string;
  canUse: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / maxValue) * 100));
  const isFull = pct >= 100;
  const ready = isFull && canUse;

  return (
    <div className="absolute bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 w-[min(88vw,420px)] pointer-events-none z-20">
      <div className="flex items-center gap-2 mb-1 px-1">
        <span
          className="text-[10px] font-black uppercase tracking-[0.2em]"
          style={{ color: ready ? "#FDE047" : fighterColor }}
        >
          Overdrive
        </span>
        <span className="flex-1" />
        {ready ? (
          <span className="text-[11px] font-black uppercase tracking-widest text-yellow-300 animate-pulse">
            ▲ ULTIMATE READY — R ▲
          </span>
        ) : (
          <span className="text-[10px] font-mono text-slate-400">{Math.round(pct)}%</span>
        )}
      </div>
      <div
        className="relative h-3 rounded-full overflow-hidden border"
        style={{
          background: "rgba(2,6,23,0.75)",
          borderColor: ready ? "#FDE047" : `${fighterColor}66`,
          boxShadow: ready ? "0 0 18px #FDE04766" : "none",
        }}
      >
        <div
          className="absolute inset-y-0 left-0 transition-all duration-200"
          style={{
            width: `${pct}%`,
            background: ready
              ? "linear-gradient(90deg,#FDE047,#F59E0B,#A855F7)"
              : `linear-gradient(90deg,${fighterColor},#A855F7)`,
            boxShadow: ready ? "inset 0 0 10px rgba(255,255,255,0.5)" : "none",
          }}
        />
        {ready && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1s_infinite]" />
        )}
        {/* segment ticks at 25/50/75% for readability */}
        {[25, 50, 75].map((t) => (
          <div
            key={t}
            className="absolute top-0 bottom-0 w-px bg-black/40"
            style={{ left: `${t}%` }}
          />
        ))}
      </div>
    </div>
  );
}

// 🔥 LEGENDARY COMBO COUNTER
function ComboCounter({
  combo,
  maxCombo: _maxCombo,
  damage
}: {
  combo: number;
  maxCombo: number;
  damage: number;
}) {
  void _maxCombo;
  const [displayCombo, setDisplayCombo] = useState(combo);
  const [isPopping, setIsPopping] = useState(false);
  const prevComboRef = useRef(combo);

  useEffect(() => {
    if (combo > prevComboRef.current) {
      setIsPopping(true);
      setDisplayCombo(combo);
      setTimeout(() => setIsPopping(false), 200);
    } else if (combo === 0 && prevComboRef.current > 0) {
      // Combo dropped
      setTimeout(() => setDisplayCombo(0), 500);
    }
    prevComboRef.current = combo;
  }, [combo]);

  if (displayCombo === 0) return null;

  const comboLevel = displayCombo >= 20 ? 'LEGENDARY' : displayCombo >= 10 ? 'SUPER' : displayCombo >= 5 ? 'GREAT' : '';
  const glowColor = displayCombo >= 20 ? '#FFD700' : displayCombo >= 10 ? '#A855F7' : displayCombo >= 5 ? '#3B82F6' : '#10B981';

  return (
    <div
      className={`fixed left-8 top-1/3 text-center transition-all duration-200 ${isPopping ? 'scale-125' : 'scale-100'}`}
      style={{
        filter: `drop-shadow(0 0 20px ${glowColor})`,
      }}
    >
      {/* Combo Level Label */}
      {comboLevel && (
        <div
          className="mk-hud text-sm mb-1 animate-pulse"
          style={{ color: glowColor, textShadow: `0 0 10px ${glowColor}` }}
        >
          {comboLevel}!
        </div>
      )}

      {/* Combo Number */}
      <div
        className={`text-6xl font-black ${isPopping ? 'animate-bounce' : ''}`}
        style={{
          color: glowColor,
          textShadow: `0 0 20px ${glowColor}, 0 0 40px ${glowColor}99, 0 2px 4px rgba(0,0,0,0.8)`,
        }}
      >
        {displayCombo}
      </div>

      {/* Combo Label */}
      <div className="mk-hud text-lg text-white/85">
        COMBO
      </div>

      {/* Damage */}
      <div className="text-sm text-red-400 font-bold mt-1">
        {damage}% DMG
      </div>
    </div>
  );
}

// ⚡ LEGENDARY HEALTH BAR
function LegendaryHealthBar({
  health,
  maxHealth,
  fighter,
  side,
  wins,
  synergy = 0,
  isTransformed = false,
  dread,
  resonance,
}: {
  health: number;
  maxHealth: number;
  fighter: { id?: string; name: string; displayName: string; color: string; accentColor: string };
  side: 'left' | 'right';
  wins: number;
  synergy?: number;
  isTransformed?: boolean;
  dread?: number;
  resonance?: number;
}) {
  const percentage = (health / maxHealth) * 100;
  const isLow = percentage < 30;
  const isCritical = percentage < 15;
  const portraitPath = fighter.id ? getPortraitPath(fighter.id) : null;
  const dreadVal = dread ?? 0;
  const resVal = resonance ?? 100;

  // Glitch intensity based on dread
  const portraitGlitch = dreadVal > 70 ? `hue-rotate(${dreadVal}deg) contrast(150%)` : 'none';

  return (
    <div
      className={`flex-1 min-w-0 animate-[${side === 'left' ? 'slideInLeft' : 'slideInRight'}_0.5s_ease-out]`}
    >
      <div
        className={`
          kj-vision-hud relative bg-[linear-gradient(180deg,rgba(12,12,17,.94),rgba(3,4,7,.96))] backdrop-blur-md
          p-2 sm:p-2.5
          border
          transition-all duration-300
          shadow-[0_10px_30px_rgba(0,0,0,0.48)]
          ${isCritical
            ? 'border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.8)] animate-pulse'
            : isLow
              ? 'border-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.6)]'
              : ''
          }
          ${isTransformed ? 'border-yellow-400 shadow-[0_0_50px_rgba(255,215,0,0.8)]' : ''}
        `}
        style={{
          borderColor: !isLow && !isCritical && !isTransformed ? fighter.accentColor : undefined,
          boxShadow:
            !isLow && !isCritical && !isTransformed
              ? `0 4px 24px rgba(0,0,0,0.5), 0 0 20px ${fighter.accentColor}40`
              : undefined,
        }}
      >
        {/* Fighter Info Row */}
        <div className={`flex items-center gap-2 mb-2 ${side === 'right' ? 'flex-row-reverse' : ''}`}>
          {/* Fighter Avatar — design-driven portrait when available */}
          <div
            className={`
              relative w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10
              rounded-full flex items-center justify-center overflow-hidden
              font-black text-base sm:text-lg md:text-xl text-white
              flex-shrink-0 border-2 border-white/30
              ${isCritical ? 'animate-pulse' : ''}
            `}
            style={{
              background: portraitPath ? "transparent" : `linear-gradient(135deg, ${fighter.color}, ${fighter.accentColor})`,
              boxShadow: portraitPath ? undefined : `0 0 20px ${fighter.color}80, inset 0 0 15px rgba(255,255,255,0.3)`,
              filter: side === 'left' ? portraitGlitch : 'none',
              transform: dreadVal > 85 && Math.random() > 0.8 ? `translate(${(Math.random()-0.5)*4}px, 0)` : 'none'
            }}
          >
            {portraitPath ? (
              <img src={portraitPath} alt="" className="w-full h-full object-cover" />
            ) : (
              fighter.name.charAt(0)
            )}

            {/* Transform Indicator */}
            {isTransformed && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce">
                <Sparkles className="w-3 h-3 text-yellow-900" />
              </div>
            )}
          </div>

          {/* Fighter Name & Wins */}
          <div className={`min-w-0 ${side === 'right' ? 'text-right' : ''}`}>
            <h3
              className="text-white font-bold text-xs sm:text-sm md:text-base truncate"
              style={{ textShadow: `0 0 10px ${fighter.accentColor}` }}
            >
              {fighter.displayName}
              {isTransformed && <span className="text-yellow-400 ml-1">⚡</span>}
            </h3>

            {/* Win Stars */}
            <div className={`flex gap-0.5 ${side === 'right' ? 'justify-end' : ''}`}>
              {[...Array(3)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 sm:w-4 sm:h-4 ${i < wins ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Health Bar */}
        <div
          className={`
            relative h-3.5 sm:h-4 md:h-5
            bg-black/80 overflow-hidden
            border border-[#6f5a38]/70 shadow-[inset_0_2px_8px_rgba(0,0,0,0.72)]
            ${isCritical ? 'shadow-[0_0_20px_rgba(239,68,68,0.9)_inset]' : ''}
          `}
        >
          {/* Health Fill */}
          <div
            className={`
              absolute inset-y-0 ${side === 'right' ? 'right-0' : 'left-0'}
              transition-all duration-300 ease-out
              ${isCritical
                ? 'bg-gradient-to-r from-red-600 via-red-500 to-red-400'
                : isLow
                  ? 'bg-gradient-to-r from-orange-600 via-orange-500 to-yellow-500'
                  : 'bg-gradient-to-r from-green-600 via-emerald-500 to-cyan-400'
              }
            `}
            style={{ width: `${percentage}%` }}
          />

          {/* Shimmer Effect */}
          {health > 0 && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-[shimmer_2s_infinite]" />
          )}

          {/* Health Text */}
          <div
            className="absolute inset-0 flex items-center justify-center text-white font-black text-xs sm:text-sm md:text-base"
            style={{
              textShadow: '0 1px 2px rgba(0,0,0,1), 0 0 8px rgba(0,0,0,0.8), 0 0 2px rgba(255,255,255,0.3)'
            }}
          >
            {Math.ceil(health)}
          </div>
        </div>

        {/* Synergy Meter */}
        <div className={`mt-1 ${side === 'right' ? 'flex justify-end' : ''}`}>
          <SynergyMeter value={synergy} fighterColor={fighter.color} side={side} />
        </div>
      </div>
    </div>
  );
}

// ⏱️ LEGENDARY TIMER
function LegendaryTimer({ time }: { time: number }) {
  const isCritical = time < 10;
  const isUrgent = time < 5;

  return (
    <div
      className={`
        kj-vision-hud relative bg-[linear-gradient(180deg,rgba(13,12,16,.94),rgba(2,3,6,.96))] backdrop-blur-md
        p-1.5 sm:p-2.5
        min-w-[54px] sm:min-w-[68px]
        border
        transition-all duration-300
        ${isUrgent
          ? 'border-red-500 shadow-[0_0_50px_rgba(239,68,68,1)] animate-pulse'
          : isCritical
            ? 'border-orange-500 shadow-[0_0_40px_rgba(249,115,22,0.8)]'
            : 'border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.6)]'
        }
      `}
    >
      {/* Timer Display */}
      <div className="text-center">
        <div
          className={`
            text-2xl sm:text-3xl font-black
            ${isUrgent ? 'text-red-400 animate-bounce' : isCritical ? 'text-orange-400' : 'text-white'}
          `}
          style={{
            textShadow: isUrgent
              ? '0 0 30px rgba(248,113,113,1), 0 0 60px rgba(239,68,68,0.8)'
              : isCritical
                ? '0 0 20px rgba(251,146,60,0.9)'
                : '0 0 15px rgba(255,255,255,0.5)',
          }}
        >
          {Math.ceil(time)}
        </div>
        <div className="text-xs font-bold text-yellow-400/80 tracking-widest mt-1">
          TIME
        </div>
      </div>

      {/* Urgency Ring */}
      {isUrgent && (
        <div className="absolute inset-0 border border-red-400 animate-ping opacity-50" />
      )}
    </div>
  );
}

// 🎮 ROUND ANNOUNCER
function RoundAnnouncer({
  phase,
  winner,
  playerName,
  opponentName
}: {
  phase: string;
  winner: string | null;
  playerName: string;
  opponentName: string;
}) {
  const [_showText, setShowText] = useState(true);

  useEffect(() => {
    if (phase === 'preRound' || phase === 'ko') {
      setShowText(true);
    }
  }, [phase]);

  if (phase === 'preRound') {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black/60 pointer-events-none z-50">
        <div className="text-center animate-[zoomIn_0.5s_ease-out]">
          {/* VS Splash */}
          <div className="flex items-center justify-center gap-4 sm:gap-8 mb-4">
            <span className="text-3xl sm:text-5xl font-black text-cyan-400 animate-[slideInLeft_0.5s_ease-out]">
              {playerName}
            </span>
            <div
              className="text-5xl sm:text-7xl font-black text-yellow-400 animate-pulse"
              style={{ textShadow: '0 0 30px rgba(250,204,21,0.8)' }}
            >
              VS
            </div>
            <span className="text-3xl sm:text-5xl font-black text-red-400 animate-[slideInRight_0.5s_ease-out]">
              {opponentName}
            </span>
          </div>

          {/* Ready Text */}
          <h1
            className="text-5xl sm:text-7xl md:text-8xl font-black text-white animate-pulse"
            style={{
              textShadow: '0 0 40px rgba(255,215,0,1), 0 0 80px rgba(255,215,0,0.6)',
            }}
          >
            GET READY!
          </h1>

          {/* Fight Subtitle */}
          <p className="text-xl sm:text-2xl text-cyan-300 mt-4 tracking-widest">
            ⚔️ ROUND START ⚔️
          </p>
        </div>

        <style>{`
          @keyframes zoomIn {
            from { transform: scale(0.5); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  if (phase === 'ko') {
    const isPlayerWin = winner === 'player';

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black/70 pointer-events-none z-50">
        <div className="text-center">
          {/* KO Text */}
          <h1
            className="text-7xl sm:text-8xl md:text-9xl font-black text-red-500 mb-4 animate-[koSlam_0.5s_ease-out]"
            style={{
              textShadow: '0 0 50px rgba(239,68,68,1), 0 0 100px rgba(239,68,68,0.7)',
              filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.5))',
            }}
          >
            K.O.!
          </h1>

          {/* Winner */}
          <div className="animate-[fadeInUp_0.5s_ease-out_0.3s_both]">
            <p
              className={`text-3xl sm:text-4xl md:text-5xl font-bold ${isPlayerWin ? 'text-yellow-300' : 'text-red-300'}`}
              style={{ textShadow: `0 0 20px ${isPlayerWin ? 'rgba(253,224,71,0.8)' : 'rgba(252,165,165,0.8)'}` }}
            >
              {isPlayerWin ? playerName : opponentName}
            </p>
            <p className="text-2xl sm:text-3xl text-white mt-2 tracking-wider">
              WINS!
            </p>
          </div>
        </div>

        <style>{`
          @keyframes koSlam {
            0% { transform: scale(3) rotate(-10deg); opacity: 0; }
            50% { transform: scale(1.2) rotate(5deg); }
            100% { transform: scale(1) rotate(0deg); opacity: 1; }
          }
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(30px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    );
  }

  return null;
}

function formatObjectiveProgress(progress: number, target: number) {
  const p = Math.min(target, progress);
  // survival objectives store fractional seconds; clamp display to integers.
  if (target > 5) return `${Math.floor(p)} / ${Math.floor(target)}`;
  return `${Math.round(p)} / ${Math.round(target)}`;
}

function MissionHUD() {
  const { active, objectives, result } = useMissions();
  if (!active) return null;

  const banner =
    result === "success" ? (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-900/60 border border-green-400/60 mb-2">
        <CheckCircle2 className="w-4 h-4 text-green-300" />
        <span className="mk-hud text-sm text-green-200">MISSION COMPLETE</span>
      </div>
    ) : result === "fail" ? (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-900/60 border border-red-400/60 mb-2">
        <XCircle className="w-4 h-4 text-red-300" />
        <span className="mk-hud text-sm text-red-200">MISSION FAILED</span>
      </div>
    ) : null;

  return (
    <div className="absolute top-24 right-3 sm:right-6 pointer-events-none w-[280px] sm:w-[340px] z-40">
      {banner}
      <div className="kj-vision-hud bg-black/70 backdrop-blur-md border border-[#8a6d3f]/70 shadow-[0_14px_34px_rgba(0,0,0,.45)] p-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <div className="mk-hud text-[10px] uppercase tracking-[0.24em] text-[#c69b55] flex items-center gap-2">
              <Target className="w-3.5 h-3.5" />
              ACTIVE MISSION
            </div>
            <div className="text-white font-bold truncate">{active.title}</div>
          </div>
        </div>

        <div className="space-y-2">
          {objectives.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-2 h-2 rounded-full ${o.completed ? "bg-green-400" : "bg-cyan-300/70"}`}
                  style={{ boxShadow: o.completed ? "0 0 10px rgba(34,197,94,0.6)" : "0 0 8px rgba(34,211,238,0.35)" }}
                />
                <div className={`text-sm truncate ${o.completed ? "text-green-200" : "text-white/90"}`}>
                  {o.label}
                </div>
              </div>
              <div className={`text-xs font-bold tabular-nums ${o.completed ? "text-green-300" : "text-cyan-200"}`}>
                {o.completed ? "✓" : formatObjectiveProgress(o.progress, o.target)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 🏆 RESULTS SCREEN
function ResultsScreen({
  winner,
  playerFighter: _playerFighter,
  opponentFighter,
  playerWins,
  opponentWins,
  score,
  onRematch,
  onMenu,
  onCampaignContinue,
}: {
  winner: string | null;
  playerFighter: { displayName: string; color: string; accentColor: string };
  opponentFighter: { displayName: string };
  playerWins: number;
  opponentWins: number;
  score: number;
  onRematch: () => void;
  onMenu: () => void;
  onCampaignContinue?: () => void;
}) {
  const { active: activeMission, result: missionResult, lastReward } = useMissions();
  const isPlayerWin = winner === 'player';

  return (
    <div
      className="fixed inset-0 flex flex-col items-center pointer-events-auto z-50 overflow-y-auto touch-pan-y"
      data-testid="duel-results"
      style={{
        padding:"max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))",
        background: isPlayerWin
          ? 'linear-gradient(135deg, rgba(79,70,229,0.95), rgba(67,56,202,0.95), rgba(59,130,246,0.95))'
          : 'linear-gradient(135deg, rgba(127,29,29,0.95), rgba(153,27,27,0.95), rgba(185,28,28,0.95))',
      }}
    >
      <div className="relative bg-[#080f21]/95 rounded-xl border border-amber-200/60 p-4 max-w-xl w-full text-center my-auto shrink-0">
        {/* Mission Banner */}
        {activeMission && missionResult && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 ${
              missionResult === "success"
                ? "bg-green-900/40 border-green-400/60"
                : "bg-red-900/40 border-red-400/60"
            }`}
          >
            <div className="flex items-center justify-center gap-2 font-black">
              {missionResult === "success" ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-300" />
                  <span className="text-green-200">MISSION COMPLETE</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-300" />
                  <span className="text-red-200">MISSION FAILED</span>
                </>
              )}
            </div>
            <div className="text-sm text-white/85 mt-1">{activeMission.title}</div>
            {missionResult === "success" && lastReward && (
              <div className="text-xs text-white/75 mt-2">
                Rewards: +{lastReward.xp} XP, +{lastReward.currency} currency
                {lastReward.granted ? " (granted)" : " (already claimed)"}
              </div>
            )}
          </div>
        )}

        <h1 className="font-black text-2xl text-amber-200">{isPlayerWin ? "VICTORY!" : "DEFEATED"}</h1>
        <p className="text-sm text-white">{isPlayerWin ? "You defeated " + opponentFighter.displayName : opponentFighter.displayName + " won this time"}</p>
        <div className="flex justify-around gap-3 text-sm font-bold my-2 text-white">
          <span>Score {score}</span><span>{playerWins}W · {opponentWins}L</span>
        </div>
        <div className="flex flex-row gap-2 justify-center flex-wrap">
          {isPlayerWin && onCampaignContinue && (
            <button
              onClick={onCampaignContinue}
              className="
                flex items-center justify-center gap-2
                px-3 min-h-[44px] rounded-xl
                font-bold text-sm text-white
                bg-gradient-to-r from-cyan-500 to-blue-600
                hover:from-cyan-400 hover:to-blue-500
                focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black/40
                transform hover:scale-105 active:scale-[0.98] transition-all duration-200
                border-2 border-white/30
                shadow-lg hover:shadow-xl
              "
            >
              <ChevronRight className="w-5 h-5" />
              CONTINUE CAMPAIGN
            </button>
          )}
          <button
            onClick={onRematch}
            className="
              flex items-center justify-center gap-2
              px-3 min-h-[44px] rounded-xl
              font-bold text-sm text-white
              bg-gradient-to-r from-green-500 to-emerald-600
              hover:from-green-400 hover:to-emerald-500
              focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black/40
              transform hover:scale-105 active:scale-[0.98] transition-all duration-200
              border-2 border-white/30
              shadow-lg hover:shadow-xl
            "
          >
            <RotateCcw className="w-5 h-5" />
            REMATCH
          </button>

          <button
            onClick={onMenu}
            className="
              flex items-center justify-center gap-2
              px-3 min-h-[44px] rounded-xl
              font-bold text-sm text-white
              bg-gradient-to-r from-purple-500 to-pink-600
              hover:from-purple-400 hover:to-pink-500
              focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black/40
              transform hover:scale-105 active:scale-[0.98] transition-all duration-200
              border-2 border-white/30
              shadow-lg hover:shadow-xl
            "
          >
            <Home className="w-5 h-5" />
            MAIN MENU
          </button>
        </div>
        <div id="duel-quotes" className="mt-2 space-y-1 text-sm text-white/90" />
      </div>
    </div>
  );
}

// 🎮 MAIN BATTLE UI
export default function BattleUI() {
  const {
    playerFighterId,
    opponentFighterId,
    playerHealth,
    opponentHealth,
    maxHealth,
    roundTime,
    battlePhase,
    winner,
    playerWins,
    opponentWins,
    battleScore,
    playerDread,
    playerResonance,
    battleBanter,
    resetRound,
    returnToMenu
  } = useBattle();

  const { reset } = useGame();
  const {
    setGameState,
    addScore,
    campaignCurrentNode,
    setCampaignCompleted,
    setCampaignCurrentNode,
    trainingSession,
  } = useRunner();
  const playerFighter = getFighterById(playerFighterId);
  const opponentFighter = getFighterById(opponentFighterId);
  const [touchCapable, setTouchCapable] = useState(false);
  useEffect(() => {
    setTouchCapable(isTouchDevice() || window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // Get actual synergy and combo from battle store
  const {
    playerSynergy,
    playerTransformed,
    comboCount,
    comboDamage,
    playerStamina,
    maxPlayerStamina,
    playerCombatState,
    playerGuardPressure,
    playerOverdrive,
    maxOverdrive,
  } = useBattle();

  // Ultimate is usable when the meter is full and the fighter can channel it
  // (native ultimate roster or currently transformed) — mirrors useBattle gate.
  const hasNativeUltimate = ["kai-jax", "kaijax", "kai_jax", "kai", "jax", "boryn"].includes(playerFighterId);
  const canUseUltimate = playerTransformed || hasNativeUltimate;

  // Transient "ULTIMATE READY" banner on the moment the meter fills.
  const [ultReadyFlash, setUltReadyFlash] = useState(false);
  const wasUltReadyRef = useRef(false);
  useEffect(() => {
    const nowReady = playerOverdrive >= maxOverdrive && canUseUltimate;
    if (nowReady && !wasUltReadyRef.current) {
      setUltReadyFlash(true);
      const t = setTimeout(() => setUltReadyFlash(false), 1400);
      wasUltReadyRef.current = true;
      return () => clearTimeout(t);
    }
    if (!nowReady) wasUltReadyRef.current = false;
  }, [playerOverdrive, maxOverdrive, canUseUltimate]);

  // Critical low-health state drives a pulsing red vignette.
  const playerHealthPct = maxHealth > 0 ? (playerHealth / maxHealth) * 100 : 100;
  const isCritical = battlePhase === "fighting" && playerHealthPct > 0 && playerHealthPct < 25;

  const activeMission = useMissions((s) => s.active);
  const [showMoves, setShowMoves] = useState(false);
  const playerMoveSet = getMoveSet(playerFighterId);

  const handleReturnToMenu = () => {
    if (!trainingSession) addScore(battleScore);
    returnToMenu();
    useMissions.getState().abandonMission();
    reset();
    setGameState('menu');
  };

  const handleCampaignContinue = () => {
    if (!campaignCurrentNode) return;
    if (!trainingSession) addScore(battleScore);
    returnToMenu();
    useMissions.getState().abandonMission();
    setCampaignCompleted(campaignCurrentNode);
    setCampaignCurrentNode(null);
    reset();
    setGameState('campaign-map');
  };

  const handleRematch = () => {
    const m = useMissions.getState().active;
    if (m) useMissions.getState().startMission(m.source, m.id);
    resetRound();
  };

  if (!playerFighter || !opponentFighter) return null;

  return (
    // In-battle overlay: kj-vision-overlay, NOT the menu shell. The shell paints an opaque
    // full-screen #05070b fill that hid the whole 3D battle canvas (same defect as #482).
    <div className="kj-vision-overlay fixed inset-0 pointer-events-none">
      {/* Critical low-health vignette */}
      {isCritical && (
        <div
          className="absolute inset-0 pointer-events-none z-10 animate-pulse"
          style={{
            boxShadow: "inset 0 0 40px rgba(239,68,68,0.45)",
          }}
        />
      )}

      {/* Ultimate-ready banner (transient) */}
      {ultReadyFlash && !touchCapable && (
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 pointer-events-none z-30">
          <div
            className="px-6 py-2 rounded-full font-black uppercase tracking-[0.25em] text-yellow-200 animate-bounce"
            style={{
              background: "linear-gradient(135deg, rgba(253,224,71,0.25), rgba(168,85,247,0.25))",
              border: "2px solid rgba(253,224,71,0.8)",
              boxShadow: "0 0 30px rgba(253,224,71,0.5)",
            }}
          >
            ⚡ Ultimate Ready — Press R
          </div>
        </div>
      )}

      {touchCapable && battlePhase !== "results" && (
        <section data-testid="duel-hud" className="absolute z-20 mx-auto max-w-2xl font-sans text-xs text-white"
          style={{top:"max(8px,env(safe-area-inset-top))",left:"max(10px,env(safe-area-inset-left))",right:"max(10px,env(safe-area-inset-right))"}}>
          <div className="rounded-xl bg-[#071121]/95 border border-[#d8b373]/50 px-2 py-1">
            <div className="grid grid-cols-[1fr_48px_1fr] gap-2 items-center font-bold">
              {[playerFighter,opponentFighter].map((fighter,i) => {
                const hp = i ? opponentHealth : playerHealth;
                return <div key={i} className={i ? "min-w-0 text-right col-start-3 row-start-1" : "min-w-0"}>
                  <div className="truncate">{i ? "CPU" : "YOU"} · {fighter.displayName}</div>
                  <div className="rounded h-2 bg-slate-700 my-1 overflow-hidden">
                    <div className={i ? "h-full bg-rose-400 ml-auto" : "h-full bg-cyan-300"}
                      style={{width:Math.min(100,Math.max(0, hp/Math.max(maxHealth,1)*100))+"%"}} />
                  </div>
                  <div className="text-[11px] truncate">{Math.ceil(hp)} HP · {i ? opponentWins : playerWins}W</div>
                </div>;
              })}
              <div className="col-start-2 row-start-1 text-center text-lg tabular-nums">{Math.ceil(roundTime)}</div>
            </div>
            <div className="flex gap-1 justify-between text-[11px] text-amber-100">
              <span>SP {Math.round(playerStamina)}</span>
              <span>{canUseUltimate && playerOverdrive >= maxOverdrive ? "Ult ready" : "Drive "+Math.round(100*playerOverdrive/Math.max(1,maxOverdrive))+"%"}</span>
              <span>{trainingSession ? "Practice" : comboCount > 1 ? comboCount+" hits" : playerCombatState.replace(/_/g," ")}</span>
            </div>
          </div>
          {battleBanter && battlePhase === "fighting" && (
            <div className="mx-auto mt-1 w-fit max-w-full rounded bg-black/80 px-2 py-1 text-center">
              <b className="text-amber-100">{battleBanter.source === 'player' ? playerFighter.displayName : opponentFighter.displayName}</b> · {battleBanter.text}
            </div>
          )}
        </section>
      )}
      {!touchCapable && <>
      {/* Top HUD */}
      <div className="absolute top-0 left-0 right-0 p-2 sm:p-3">
        <div className="mx-auto max-w-5xl px-1 py-1 sm:px-2">
          {trainingSession && (
            <div className="text-center mb-1 pointer-events-none">
              <span className="inline-block text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase px-3 py-1 rounded-full border border-emerald-500/40 bg-emerald-950/50 text-emerald-200/95">
                Training — score not saved to profile
              </span>
            </div>
          )}
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            {/* Player Health */}
             <LegendaryHealthBar
               health={playerHealth}
               maxHealth={maxHealth}
               fighter={playerFighter}
               side="left"
               wins={playerWins}
               synergy={playerSynergy}
               isTransformed={playerTransformed}
               dread={playerDread}
               resonance={playerResonance}
             />

             {/* Timer */}
             <LegendaryTimer time={roundTime} />

             {/* Opponent Health */}
             <LegendaryHealthBar
               health={opponentHealth}
               maxHealth={maxHealth}
               fighter={opponentFighter}
               side="right"
               wins={opponentWins}
               synergy={0}
             />
           </div>
         </div>
       </div>

       {/* Banter Feed Sidebar */}
       {battleBanter && battlePhase === "fighting" && (
         <div className="absolute left-6 top-[40%] max-w-[240px] animate-in fade-in slide-in-from-left-4 duration-500">
            <div className={`p-4 rounded-xl border-2 backdrop-blur-md shadow-2xl ${
              battleBanter.source === 'player' ? 'border-cyan-400 bg-cyan-950/40 text-cyan-50' : 'border-red-500 bg-red-950/40 text-red-50'
            }`}>
              <div className="text-[10px] font-bold uppercase tracking-widest mb-1 opacity-70">
                {battleBanter.source} :: {battleBanter.type}
              </div>
              <div className="text-sm font-black italic">"{battleBanter.text}"</div>
            </div>
         </div>
       )}

      {/* Overdrive / Ultimate meter — visible super gauge */}
      {battlePhase === "fighting" && (
        <OverdriveMeter
          value={playerOverdrive}
          maxValue={maxOverdrive}
          fighterColor={playerFighter.accentColor || "#22d3ee"}
          canUse={canUseUltimate}
        />
      )}

      {/* Combo Counter */}
      <ComboCounter combo={comboCount} maxCombo={50} damage={comboDamage} />

      </>}
      {/* Wave 2 move-set reference (expanded combos + ultimate) */}
      {playerMoveSet && battlePhase === "fighting" && (
        <button
          type="button"
          onClick={() => setShowMoves(true)}
          className={touchCapable ? "absolute left-1/2 -translate-x-1/2 z-20 min-h-[44px] pointer-events-auto px-2 rounded-xl bg-slate-950/90 border border-amber-200/60 text-xs" : "kj-vision-button absolute bottom-24 right-4 z-20 min-h-[42px] pointer-events-auto px-4 py-2 text-[10px]"}
          style={touchCapable ? {bottom:"max(12px,env(safe-area-inset-bottom))"} : undefined}
        >
          Moves
        </button>
      )}
      {playerMoveSet && (
        <MoveSetTooltip
          moveSet={playerMoveSet}
          isOpen={showMoves && battlePhase === "fighting"} isTouch={touchCapable}
          onClose={() => setShowMoves(false)}
        />
      )}

      {/* Stamina + combat state (Phase 3) */}
      {!touchCapable && battlePhase === "fighting" && (
        <div className="absolute left-4 bottom-24 sm:bottom-28 pointer-events-none max-w-[min(90vw,280px)]">
          <div className="kj-vision-hud px-3 py-2">
            <div className="flex justify-between items-center gap-2 mb-1">
              <span className="mk-hud text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider">Stamina</span>
              <span className="text-[10px] sm:text-xs text-[#d9c29a] font-mono">
                {Math.round(playerStamina)} / {maxPlayerStamina}
              </span>
            </div>
            <div className="h-2 bg-black/80 overflow-hidden border border-[#6f5a38]/65">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (playerStamina / Math.max(1, maxPlayerStamina)) * 100))}%`,
                  background:
                    playerStamina < 18
                      ? "linear-gradient(90deg, #ef4444, #f97316)"
                      : "linear-gradient(90deg, #c69b55, #9d4edd)",
                }}
              />
            </div>
            {playerGuardPressure > 8 && (
              <div className="mt-1.5 h-1 rounded-full bg-gray-800/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500"
                  style={{ width: `${Math.min(100, playerGuardPressure)}%` }}
                />
              </div>
            )}
            <div className="mt-1.5 text-[10px] sm:text-xs text-slate-400 font-mono truncate">
              {playerCombatState.replace(/_/g, " ")}
            </div>
          </div>
        </div>
      )}

      {/* Mission HUD */}
      {activeMission && <MissionHUD />}

      {/* Controls Guide */}
      {battlePhase === 'fighting' && !touchCapable && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex justify-center px-2 w-full max-w-2xl">
          <div className="kj-vision-hud px-3 py-1.5 sm:px-4 sm:py-2 opacity-90">
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-white text-xs sm:text-sm">
              <div className="flex items-center gap-1.5">
                <kbd className="bg-white/25 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">←→</kbd>
                <span className="text-slate-300">Move</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-emerald-500/40 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">ALT</kbd>
                <span className="text-emerald-200/90">Block</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-white/25 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">SPACE</kbd>
                <span className="text-slate-300">Jump</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-cyan-500/50 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">J</kbd>
                <span className="text-[#d9c29a]">Punch</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-orange-500/50 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">K</kbd>
                <span className="text-[#d9c29a]">Kick</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-purple-500/50 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">L</kbd>
                <span className="text-purple-300">Memory</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-amber-500/50 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">T</kbd>
                <span className="text-amber-200">Transform</span>
              </div>
              <div className="flex items-center gap-1.5">
                <kbd className="bg-white/25 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold">Y</kbd>
                <span className="text-slate-400">Taunt</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Round Announcer */}
      {touchCapable && battlePhase === "preRound" ? (
        <div className="fixed inset-0 grid place-items-center text-2xl font-bold text-amber-100">Get ready</div>
      ) : <RoundAnnouncer
        phase={battlePhase}
        winner={winner}
        playerName={playerFighter.displayName}
        opponentName={opponentFighter.displayName}
      />}

      {/* Results Screen */}
      {battlePhase === 'results' && (
        <ResultsScreen
          winner={winner}
          playerFighter={playerFighter}
          opponentFighter={opponentFighter}
          playerWins={playerWins}
          opponentWins={opponentWins}
          score={battleScore}
          onRematch={handleRematch}
          onMenu={handleReturnToMenu}
          onCampaignContinue={campaignCurrentNode && winner === 'player' ? handleCampaignContinue : undefined}
        />
      )}

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes slideInLeft {
          from { transform: translateX(-50px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideInRight {
          from { transform: translateX(50px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
