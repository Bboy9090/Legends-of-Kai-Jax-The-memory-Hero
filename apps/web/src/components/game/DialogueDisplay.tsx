import { createPortal } from "react-dom";
import { useEffect, useState, useRef } from "react";
import { useBattle } from "../../lib/stores/useBattle";
import { getFighterById } from "../../lib/characters";
import { getPreFightTaunt, getPreFightResponse, getVictoryQuote, getDefeatQuote } from "../../lib/dialogue";
import { playDialogueAudio, stopDialogueAudio } from "../../lib/voiceActing";

export default function DialogueDisplay() {
  const { battlePhase, playerFighterId, opponentFighterId, winner } = useBattle();
  const [playerDialogue, setPlayerDialogue] = useState("");
  const [opponentDialogue, setOpponentDialogue] = useState("");
  const [showDialogue, setShowDialogue] = useState(false);
  
  // FIXED: Track timers to prevent race conditions
  const timersRef = useRef<NodeJS.Timeout[]>([]);
  const lastSequenceKeyRef = useRef<string>("");

  const playerFighter = getFighterById(playerFighterId);
  const opponentFighter = getFighterById(opponentFighterId);
  
  // Helper: Clear all timers
  const clearAllTimers = () => {
    timersRef.current.forEach(timer => clearTimeout(timer));
    timersRef.current = [];
  };
  
  // Helper: Queue a timer
  const queueTimer = (callback: () => void, delay: number) => {
    const id = setTimeout(callback, delay);
    timersRef.current.push(id);
  };

  useEffect(() => {
    // FIXED: Composite sequence key prevents duplicates while allowing mid-phase fighter swaps
    const sequenceKey = `${battlePhase}:${playerFighterId}:${opponentFighterId}:${winner ?? ''}`;
    
    // Only run sequence when key changes
    if (sequenceKey === lastSequenceKeyRef.current) return;
    lastSequenceKeyRef.current = sequenceKey;
    
    // FIXED: Clear timers and reset state immediately
    clearAllTimers();
    setPlayerDialogue("");
    setOpponentDialogue("");
    setShowDialogue(false);
    
    // PRE-FIGHT BANTER
    if (battlePhase === 'preRound') {
      setShowDialogue(true);

      // Show taunts sequentially using helper
      queueTimer(() => {
        const opponentTaunt = getPreFightTaunt(opponentFighterId);
        setOpponentDialogue(opponentTaunt);
        playDialogueAudio({
          characterId: opponentFighterId,
          text: opponentTaunt,
          emotion: 'confident',
        });
      }, 500);

      queueTimer(() => {
        const playerResponse = getPreFightResponse(playerFighterId);
        setPlayerDialogue(playerResponse);
        playDialogueAudio({
          characterId: playerFighterId,
          text: playerResponse,
          emotion: 'determined',
        });
      }, 2000);

      queueTimer(() => {
        stopDialogueAudio();
        setShowDialogue(false);
      }, 3500);
    }
    
    // POST-FIGHT DIALOGUE
    if (battlePhase === 'results') {
      setShowDialogue(true);

      let winnerDialogue = "";
      let loserDialogue = "";

      if (winner === 'player') {
        winnerDialogue = getVictoryQuote(playerFighterId);
        loserDialogue = getDefeatQuote(opponentFighterId);
        setPlayerDialogue(winnerDialogue);
        setOpponentDialogue(loserDialogue);

        queueTimer(() => {
          playDialogueAudio({
            characterId: playerFighterId,
            text: winnerDialogue,
            emotion: 'confident',
          });
        }, 200);

        queueTimer(() => {
          playDialogueAudio({
            characterId: opponentFighterId,
            text: loserDialogue,
            emotion: 'sad',
          });
        }, 1500);
      } else if (winner === 'opponent') {
        loserDialogue = getDefeatQuote(playerFighterId);
        winnerDialogue = getVictoryQuote(opponentFighterId);
        setPlayerDialogue(loserDialogue);
        setOpponentDialogue(winnerDialogue);

        queueTimer(() => {
          playDialogueAudio({
            characterId: opponentFighterId,
            text: winnerDialogue,
            emotion: 'confident',
          });
        }, 200);

        queueTimer(() => {
          playDialogueAudio({
            characterId: playerFighterId,
            text: loserDialogue,
            emotion: 'sad',
          });
        }, 1500);
      }

      queueTimer(() => {
        stopDialogueAudio();
        setShowDialogue(false);
      }, 4000);
    }
    
    // FIXED: Cleanup function
    return () => {
      clearAllTimers();
      lastSequenceKeyRef.current = "";
      stopDialogueAudio();
    };
  }, [battlePhase, playerFighterId, opponentFighterId, winner]);

  if (!showDialogue || (battlePhase !== "preRound" && battlePhase !== "results")) return null;
  const lines = (
    <>
      {playerDialogue && <p><b className="text-cyan-200">{playerFighter?.displayName}</b> · {playerDialogue}</p>}
      {opponentDialogue && <p><b className="text-rose-200">{opponentFighter?.displayName}</b> · {opponentDialogue}</p>}
    </>
  );
  if (battlePhase === "results") {
    const slot = document.getElementById("duel-quotes");
    return slot ? createPortal(lines, slot) : null;
  }
  return (
    <div className="fixed left-1/2 -translate-x-1/2 w-[80%] max-w-md pointer-events-none z-[51] text-white text-center bg-black/75 text-sm rounded-lg p-2"
      style={{bottom:"max(12px, env(safe-area-inset-bottom))"}}>
      {lines}
    </div>
  );
}
