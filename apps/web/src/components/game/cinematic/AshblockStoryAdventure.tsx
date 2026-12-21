import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ARENA, buildAshblockStoryEnemies, ashblockWaveCleared } from "../../../game/world/zones/AshblockHeights/AshblockStoryContext";
import { ASHBLOCK_SCRIPTS, validateAshblockScript } from "../../../game/world/zones/AshblockHeights/AshblockHeightsScript";
import { AshblockBeatOverlay } from "./AshblockBeatOverlay";

export default function AshblockStoryAdventure({ onComplete, onBack }: { onComplete: (success: boolean) => void; onBack: () => void }) {
  const control = useRef<NonNullable<ComponentProps<typeof AshblockBeatOverlay>["controlRef"]>["current"]>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [complete, setComplete] = useState(false);
  const completedWave = useRef(0);

  useEffect(() => {
    validateAshblockScript(ASHBLOCK_SCRIPTS);
    const timer = window.setInterval(() => {
      const s = useAdventure.getState();
      if (s.missionId !== ASHBLOCK_STORY_ID || s.player.fighterId !== ASHBLOCK_STORY_HERO || s.duoEnabled || s.roamDistrictId) {
        setFailure("Ashblock story context invalid."); return;
      }
      if (s.player.health <= 0) {
        useAdventure.setState({ isPaused: true }); setFailure("Kai was defeated."); return;
      }
      if (control.current?.getState().phase === "combat" && s.waveCount > completedWave.current &&
          ashblockWaveCleared(s.waveCount - 1, s.enemies)) {
        completedWave.current = s.waveCount;
        useAdventure.setState({ isPaused: true });
        control.current.notifyCombatComplete();
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [attempt]);

  if (failure || complete) return (
    <div role="dialog" className="fixed inset-0 z-[10000] bg-black/90 text-white grid place-content-center gap-4 p-6 text-center">
      <h2>{failure || "Ashblock secured"}</h2>
      {failure ? <button onClick={() => {
        useAdventure.getState().initAdventure(ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA);
        completedWave.current = 0; setFailure(null); setAttempt(n => n + 1);
      }}>Retry</button> : <button onClick={() => onComplete(true)}>Continue</button>}
      <button onClick={onBack}>Return to story hub</button>
    </div>
  );

  return <AshblockBeatOverlay key={attempt} controlRef={control} scripts={ASHBLOCK_SCRIPTS}
    onEscalation={id => {
      try {
        const state = useAdventure.getState();
        const index = ASHBLOCK_SCRIPTS.findIndex(script => script.encounterId === id);
        if (index !== state.waveCount || state.missionId !== ASHBLOCK_STORY_ID) throw new Error("Out-of-order Ashblock encounter.");
        state.spawnEnemies(buildAshblockStoryEnemies(index));
      } catch (error) {
        useAdventure.setState({ isPaused: true });
        setFailure(error instanceof Error ? error.message : String(error));
      }
    }}
    onSliceComplete={() => {
      const s = useAdventure.getState();
      if (s.waveCount !== ASHBLOCK_SCRIPTS.length || completedWave.current !== ASHBLOCK_SCRIPTS.length ||
          !ashblockWaveCleared(s.waveCount - 1, s.enemies)) {
        setFailure("Ashblock completion rejected."); return;
      }
      useAdventure.setState({ isPaused: true, objectives: { ...s.objectives, status: "VICTORY" } });
      setComplete(true);
    }}
  />;
}
