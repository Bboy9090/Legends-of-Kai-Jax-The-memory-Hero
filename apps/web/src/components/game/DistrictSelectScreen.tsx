import { useRunner, type CampaignNodeId, isCampaignNodeUnlocked } from "../../lib/stores/useRunner";
import { DISTRICTS, getDistrictMeta } from "../../lib/encounters";
import { useAdventure } from "../../lib/stores/useAdventure";
import { useMissions } from "../../lib/stores/useMissions";
import { ASHBLOCK_TAGLINE } from "../../game/world/zones/AshblockHeights/AshblockHeightsNarrative";
import { ArrowLeft, MapPin } from "../ui/icons";

const ORDER: (keyof typeof DISTRICTS)[] = [
  "district-1",
  "district-2",
  "district-3",
  "district-4",
  "district-5",
];

// Patrol owns its district id in useAdventure, not a second campaign pointer.
export function launchDistrictPatrol(nodeId: CampaignNodeId): boolean {
  const runner = useRunner.getState();
  if (runner.gameState !== "district-select" || !getDistrictMeta(nodeId) ||
      !isCampaignNodeUnlocked(runner.campaignCompletedNodes, nodeId)) return false;
  useAdventure.getState().startDistrictRoam(nodeId, runner.selectedCharacter || "kai-jax");
  useMissions.getState().abandonMission();
  runner.setActiveStoryMission(null);
  runner.setTrainingSession(false);
  runner.setGameState("adventure");
  return true;
}

export default function DistrictSelectScreen() {
  const setGameState = useRunner((s) => s.setGameState);
  const completed = useRunner((s) => s.campaignCompletedNodes);

  return (
    <div
      data-layout="district-select"
      className="kj-vision-shell kj-vision-city-vignette h-[100dvh] w-full overflow-auto p-6 text-white"
      style={{ backgroundColor: "#05070b" }}
    >
      <div className="max-w-2xl mx-auto">
        <header className="kj-route-header">
        <button
          type="button"
          onClick={() => setGameState("menu")}
          className="kj-route-back kj-vision-button kj-touch-target mb-6 flex items-center gap-2 px-4 py-2.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="kj-route-heading text-center mb-8">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.3em] text-[#a68e68]">Open World</p>
          <h1 className="kj-vision-title text-3xl font-black">
            District patrol
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            Scripted encounters per district — clear all to finish the patrol. First clear grants XP + currency as score (see each district).
          </p>
        </div>

        </header>

        <div className="kj-route-list space-y-3">
          {ORDER.map((id) => {
            const meta = DISTRICTS[id];
            const unlocked = isCampaignNodeUnlocked(completed, id);
            return (
              <button
                key={id}
                type="button"
                disabled={!unlocked}
                onClick={() => launchDistrictPatrol(id)}
                className={`kj-route-card w-full text-left p-4 rounded-xl border-2 transition-all flex gap-3 ${
                  unlocked
                    ? "kj-vision-panel hover:border-[#c69b55]"
                    : "kj-vision-panel kj-route-locked cursor-not-allowed"
                }`}
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-[#8d6d3c] bg-black/45">
                  <MapPin className="w-5 h-5 text-[#e4bd73]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-bold text-white">{meta.name}{!unlocked && <span className="kj-route-lock-label">Locked</span>}</div>
                  <div className="text-xs text-slate-400 line-clamp-2">
                    {id === "district-1" ? `${meta.theme} — ${ASHBLOCK_TAGLINE}` : meta.theme}
                  </div>
                  <div className="kj-route-reward text-[10px] text-slate-400 mt-1">
                    {meta.encounters.length} encounters · first clear +{meta.rewards.xp} XP +{meta.rewards.currency} score
                    {!unlocked && " — requires previously earned legacy campaign progress"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
