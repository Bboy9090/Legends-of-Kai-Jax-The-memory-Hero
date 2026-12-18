import {
  CHAPTER_ELEVEN_TITLE,
  householdComplete,
  householdScene,
  type HouseholdRun,
} from '../../lib/bloodwardChapterEleven';
import { useRunner } from '../../lib/stores/useRunner';

const markings = [
  { id: 'green', label: 'Ordinary travel', color: 'bg-green-500' },
  { id: 'amber', label: 'Uncertain danger', color: 'bg-amber-400' },
  { id: 'red', label: 'Active pursuit', color: 'bg-red-500' },
  { id: 'black', label: 'Covenant surveillance', color: 'bg-black border-slate-500' },
] as const;

function HouseholdDetails({ run }: { run: HouseholdRun }) {
  return (
    <div className="space-y-3">
      {run.routeBoardProposed && (
        <section
          className="rounded-lg border border-slate-700 p-3"
          aria-label="Household route board"
        >
          <h3 className="mb-2 text-sm font-semibold text-slate-200">Shared route board</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {markings
              .filter((mark) => run.routeBoard[mark.id])
              .map((mark) => (
                <div
                  data-testid={`household-route-${mark.id}`}
                  key={mark.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <span
                    className={`h-4 w-4 shrink-0 rounded border ${mark.color}`}
                    aria-hidden="true"
                  />
                  {mark.label}
                </div>
              ))}
            {Object.keys(run.routeBoard).length === 0 && (
              <span className="text-sm text-slate-300">Agree on the markings.</span>
            )}
          </div>
        </section>
      )}
      {run.credits.kai !== null && run.credits.jax !== null && (
        <section
          className="rounded-lg border border-slate-700 p-3"
          data-testid="household-ledger"
          aria-label="Chapter-local household credits"
        >
          <h3 className="mb-2 text-sm font-semibold text-slate-200">Personal market credits</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded bg-violet-950/50 p-3">
              <span className="text-sm text-violet-200">Kai</span>
              <p
                className="text-2xl font-semibold tabular-nums"
                data-testid="household-kai-credits"
              >
                {run.credits.kai}
              </p>
              {run.purchases.violetGlass === 'kai' && (
                <p className="text-xs text-violet-200">Violet glass · 2 credits</p>
              )}
            </div>
            <div className="rounded bg-blue-950/50 p-3">
              <span className="text-sm text-sky-200">Jax</span>
              <p
                className="text-2xl font-semibold tabular-nums"
                data-testid="household-jax-credits"
              >
                {run.credits.jax}
              </p>
              {run.purchases.skyTrain === 'jax' && (
                <p className="text-xs text-sky-200">Sky-train · 4 credits</p>
              )}
            </div>
          </div>
          {run.purchases.bell === 'household' && (
            <p className="mt-2 text-sm text-amber-200" data-testid="household-luro-bell-spent">
              Brass bell · {run.credits.luroBellSpent} previously earned Luro credit (separate from
              household credits)
            </p>
          )}
        </section>
      )}
      {run.lockboxes.kai && run.lockboxes.jax && (
        <section
          className="rounded-lg border border-slate-700 p-3"
          aria-label="Private lockbox controls"
        >
          <h3 className="mb-2 text-sm font-semibold text-slate-200">Private belongings</h3>
          <p className="text-sm">Kai's lockbox · controlled by Kai</p>
          <p className="text-sm">Jax's lockbox · controlled by Jax</p>
        </section>
      )}
    </div>
  );
}

export default function BloodwardChapterEleven() {
  const run = useRunner((s) => s.bloodwardChapterElevenRun);
  const act = useRunner((s) => s.actBloodwardChapterEleven);
  const retry = useRunner((s) => s.retryBloodwardChapterEleven);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === 'active' ? householdScene(run) : null;
  return (
    <main
      className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white"
      data-testid="bloodward-chapter-eleven"
    >
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button
          type="button"
          className="kj-vision-button self-start px-4 py-2"
          onClick={() => exit('story-hub')}
        >
          Return to story hub
        </button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">
            Book I · Bloodward · Chapter 11
          </p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_ELEVEN_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock Heights · Bloodward Loft</p>
        </header>
        {!run ? (
          <p role="alert">No active chapter. Return to the hub to begin.</p>
        ) : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            {run.message && (
              <p role="status" className="leading-relaxed text-slate-100">
                {run.message}
              </p>
            )}
            {run.phase === 'left' ? (
              <button
                type="button"
                className="kj-vision-button p-4"
                onClick={() => exit('story-hub')}
              >
                End visit
              </button>
            ) : run.phase === 'defeat' ? (
              <>
                <h2 className="text-2xl font-semibold text-rose-300">Attempt failed</h2>
                <button type="button" className="kj-vision-button p-4" onClick={retry}>
                  Retry household
                </button>
              </>
            ) : householdComplete(run) ? (
              <>
                <h2
                  className="text-2xl font-semibold"
                  data-testid="bloodward-chapter-eleven-cleared"
                >
                  Chapter 11 cleared
                </h2>
                <HouseholdDetails run={run} />
                <button
                  type="button"
                  className="kj-vision-button p-4"
                  onClick={() => exit('story-hub')}
                >
                  Finish chapter
                </button>
              </>
            ) : scene ? (
              <>
                <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
                <p className="leading-relaxed text-slate-100">{scene.scene}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scene.choices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      data-household-action={choice.id}
                      className="kj-vision-button p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                      onClick={() => act(choice.id)}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
                <HouseholdDetails run={run} />
              </>
            ) : (
              <p role="alert">
                Chapter settlement is incomplete. Return to the hub to begin again.
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
