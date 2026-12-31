import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO, ashblockWaveCleared } from "../game/world/zones/AshblockHeights/AshblockStoryContext";
import { ASHBLOCK_SCRIPTS } from "../game/world/zones/AshblockHeights/AshblockHeightsScript";
import { useAdventure } from "./stores/useAdventure";
import { useMissions, type MissionRewardSummary } from "./stores/useMissions";
import { isStoryClearDurable, retryStoryClearSave, useRunner } from "./stores/useRunner";

/** One settlement per mounted, profile-owned Ashblock attempt. The caller provides
 * the number of waves individually confirmed by the cinematic/combat director. */
export function createAshblockClearSettlement(ownerProfileIndex: number) {
  let attempted = false;
  let reward: MissionRewardSummary | null = null;

  const ownsRun = () => {
    const runner = useRunner.getState();
    const adventure = useAdventure.getState();
    return runner.activeProfileIndex === ownerProfileIndex &&
      runner.activeStoryMissionId === ASHBLOCK_STORY_ID &&
      runner.selectedCharacter === ASHBLOCK_STORY_HERO &&
      adventure.missionId === ASHBLOCK_STORY_ID &&
      adventure.player.fighterId === ASHBLOCK_STORY_HERO &&
      !adventure.duoEnabled && !adventure.roamDistrictId;
  };

  const isDurable = () => ownsRun() && attempted && reward !== null && isStoryClearDurable(ASHBLOCK_STORY_ID);

  return {
    ownsRun,
    settle(completedWaves: number): boolean {
      const adventure = useAdventure.getState();
      if (!ownsRun() || adventure.player.health <= 0 ||
          completedWaves !== ASHBLOCK_SCRIPTS.length || adventure.waveCount !== ASHBLOCK_SCRIPTS.length ||
          !ashblockWaveCleared(adventure.waveCount - 1, adventure.enemies)) return false;
      if (!attempted) {
        attempted = true;
        const missions = useMissions.getState();
        missions.startMission("story", ASHBLOCK_STORY_ID);
        missions.completeMission(true);
        reward = useMissions.getState().lastReward;
      }
      // A rejected/invalid reward cannot enter the successful-results state.
      return reward !== null;
    },
    getReward: () => reward,
    isDurable,
    retry(): boolean {
      if (!ownsRun() || !attempted || reward === null) return false;
      // Never settle again: only flush the same existing profile snapshot.
      return retryStoryClearSave(ASHBLOCK_STORY_ID);
    },
  };
}
