import { useRunner } from "../../lib/stores/useRunner";
import { getFighterById } from "../../lib/characters";
import { VERSUS_FACTION_LABEL, VERSUS_ROSTER, type VersusFaction, type VersusRosterEntry } from "../../lib/versusRoster";

const FACTION_ORDER: VersusFaction[] = ["core", "first-sabertooths", "fracture-circle", "bloodward-antagonist", "covenant", "engineered-horror"];
const ROLE_LABEL: Record<VersusRosterEntry["role"], string> = { hero: "Hero", ally: "Ally", villain: "Villain", boss: "Boss" };

/** Same rule as Versus select: unlocked by default and backed by a combat profile. */
function isPlayable(entry: VersusRosterEntry): boolean {
  return entry.defaultUnlocked && Boolean(getFighterById(entry.combatProfileId ?? entry.id));
}

/** The canon roster, grouped by faction, in the game's own visual style. */
export default function CustomizationMenu() {
  const setGameState = useRunner((s) => s.setGameState);
  const playableCount = VERSUS_ROSTER.filter(isPlayable).length;

  return (
    <main className="kj-vision-shell kj-safe-screen fixed inset-0 z-50 overflow-y-auto bg-[#07080d] text-white" data-testid="fighters-roster">
      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-10">
        <button type="button" className="kj-vision-button kj-touch-target self-start px-4 py-2" onClick={() => setGameState("menu")}>
          Back to menu
        </button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Legends of Kai-Jax · Canon roster</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">Fighters</h1>
          <p className="mt-2 text-sm text-slate-300" data-testid="fighters-playable-count">
            {playableCount} of {VERSUS_ROSTER.length} playable now · the rest unlock through the story
          </p>
        </header>
        {FACTION_ORDER.map((faction) => {
          const members = VERSUS_ROSTER.filter((entry) => entry.faction === faction);
          if (members.length === 0) return null;
          return (
            <section key={faction} className="kj-vision-panel space-y-3 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-amber-200">{VERSUS_FACTION_LABEL[faction]}</h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {members.map((entry) => {
                  const playable = isPlayable(entry);
                  return (
                    <li
                      key={entry.id}
                      data-fighter-id={entry.id}
                      className={`border bg-black/40 p-3 ${playable ? "border-amber-300/60" : "border-slate-700 opacity-70"}`}
                    >
                      <span className="block font-semibold">{entry.displayName}</span>
                      <span className="block text-xs text-slate-300">{ROLE_LABEL[entry.role]}{entry.bossClass ? " · Boss class" : ""}</span>
                      <span className={`mt-1 block text-xs ${playable ? "text-emerald-300" : "text-slate-400"}`}>{playable ? "Playable" : "Locked"}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
