import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { useRunner } from "../../../lib/stores/useRunner";
import { createAshblockClearSettlement } from "../../../lib/ashblockClearSettlement";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ARENA, buildAshblockStoryEnemies, ashblockWaveCleared } from "../../../game/world/zones/AshblockHeights/AshblockStoryContext";
import { ASHBLOCK_SCRIPTS, validateAshblockScript } from "../../../game/world/zones/AshblockHeights/AshblockHeightsScript";
import { AshblockBeatOverlay } from "./AshblockBeatOverlay";

export default function AshblockStoryAdventure({ onComplete, onBack }: { onComplete: (success: boolean) => void; onBack: () => void }) {
  const control = useRef<NonNullable<ComponentProps<typeof AshblockBeatOverlay>["controlRef"]>["current"]>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [complete, setComplete] = useState(false);
  const [durable, setDurable] = useState(false);
  const completedWave = useRef(0);
  const activeProfileIndex = useRunner(s => s.activeProfileIndex);
  const ownerProfile = useRef(activeProfileIndex);
  const settlement = useRef(createAshblockClearSettlement(ownerProfile.current));

  useEffect(() => {
    if (complete) return;
    validateAshblockScript(ASHBLOCK_SCRIPTS);
    const timer = window.setInterval(() => {
      const s = useAdventure.getState();
      if (!settlement.current.ownsRun()) {
        setFailure("Ashblock story context invalid. Return to the story hub."); return;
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
  }, [attempt, complete]);

  if (complete) {
    const reward = settlement.current.getReward();
    const canExit = durable && settlement.current.isDurable() && activeProfileIndex === ownerProfile.current;
    // The disabled state alone is not authority: re-check primary storage at click time.
    const exitIfSaved = (action: () => void) => {
      if (settlement.current.isDurable()) action();
      else setDurable(false);
    };
    return (
      <div role="dialog" className="fixed inset-0 z-[10000] bg-black/90 text-white grid place-content-center gap-4 p-6 text-center">
        <h2>Ashblock secured</h2>
        {!canExit && (
          <div role="alert" data-testid="ashblock-mission-save-warning">
            Completion was not confirmed in the saved profile. Do not close the game.
            <button type="button" className="block mx-auto min-h-11 px-4 underline" onClick={() => setDurable(settlement.current.retry())}>Retry save</button>
          </div>
        )}
        {canExit && reward && (
          <p data-testid="ashblock-mission-reward-status">
            {reward.granted ? `Saved +${reward.totalPoints} score · ${reward.xp} XP + ${reward.currency} currency contribution`
              : "Previously completed — no additional first-clear reward."}
          </p>
        )}
        <button type="button" className="min-h-11 disabled:opacity-50" disabled={!canExit} onClick={() => exitIfSaved(() => onComplete(true))}>Continue</button>
        <button type="button" className="min-h-11 disabled:opacity-50" disabled={!canExit} onClick={() => exitIfSaved(onBack)}>Return to story hub</button>
      </div>
    );
  }

  if (failure) return (
    <div role="dialog" className="fixed inset-0 z-[10000] bg-black/90 text-white grid place-content-center gap-4 p-6 text-center">
      <h2>{failure}</h2>
      <button type="button" className="min-h-11 disabled:opacity-50" disabled={!settlement.current.ownsRun()} onClick={() => {
        if (!settlement.current.ownsRun()) return;
        useAdventure.getState().initAdventure(ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA);
        settlement.current = createAshblockClearSettlement(ownerProfile.current);
        completedWave.current = 0; setFailure(null); setAttempt(n => n + 1);
      }}>Retry</button>
      <button type="button" className="min-h-11" onClick={onBack}>Return to story hub</button>
    </div>
  );

  return <AshblockBeatOverlay key={attempt} controlRef={control} scripts={ASHBLOCK_SCRIPTS}
    onEscalation={id => {
      try {
        const state = useAdventure.getState();
        const index = ASHBLOCK_SCRIPTS.findIndex(script => script.encounterId === id);
        if (index !== state.waveCount || !settlement.current.ownsRun()) throw new Error("Out-of-order Ashblock encounter.");
        state.spawnEnemies(buildAshblockStoryEnemies(index));
      } catch (error) {
        useAdventure.setState({ isPaused: true });
        setFailure(error instanceof Error ? error.message : String(error));
      }
    }}
    onSliceComplete={() => {
      const s = useAdventure.getState();
      if (!settlement.current.settle(completedWave.current)) {
        setFailure("Ashblock completion rejected."); return;
      }
      useAdventure.setState({ isPaused: true, objectives: { ...s.objectives, status: "VICTORY" } });
      setDurable(settlement.current.isDurable());
      setComplete(true);
    }}
  />;
}
