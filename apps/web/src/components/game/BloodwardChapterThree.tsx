import { CHAPTER_THREE_TITLE, HEARING_BEATS, hearingComplete } from "../../lib/bloodwardChapterThree";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterThree() {
  const run = useRunner(s => s.bloodwardChapterThreeRun);
  const act = useRunner(s => s.actBloodwardChapterThree);
  const retry = useRunner(s => s.retryBloodwardChapterThree);
  const exit = useRunner(s => s.setGameState);
  const complete = run && hearingComplete(run);
  const beat = run && HEARING_BEATS[run.actions.length];
  const previous = run && HEARING_BEATS[run.actions.length - 1];
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#090c15] text-white" data-testid="bloodward-chapter-three">
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(19,21,34,.88),rgba(8,8,15,.96)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-3xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button className="kj-vision-button self-start px-4 py-2" onClick={() => exit("story-hub")}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 3</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_THREE_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Council hearing and exile · Narrative encounter</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> :
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <div className="flex items-center gap-3 text-xs text-amber-200">
              <progress className="w-full accent-amber-400" value={run.actions.length} max={HEARING_BEATS.length} aria-label="Chapter objectives" />
              <span className="whitespace-nowrap">{run.actions.length} / {HEARING_BEATS.length}</span>
            </div>
            {previous && <p role="status" className="text-sm leading-relaxed text-emerald-200">{previous.result}</p>}
            {run.exclusion && <div className="border border-amber-400/40 p-3 text-sm text-amber-100" data-testid="shelter-exclusion">Shelter access suspended · Kai retains the wrapped tooth</div>}
            {run.actions.length >= 5 && run.actions.length <= 8 && <div className="grid grid-cols-2 gap-2 text-sm" data-testid="fang-resonance">
              {(["Kai", "Jax"] as const).map((hero, i) => <div key={hero} className={`border p-3 ${run.resonance ? i === 0 ? "border-violet-400 bg-violet-950/60 text-violet-200" : "border-sky-400 bg-sky-950/60 text-sky-200" : "border-slate-600 text-slate-300"}`}>
                <p>{hero}: {run.resonance ? "Faint glow" : "No glow"}</p><p className="text-xs">Last test: {run.distance}</p>
              </div>)}
            </div>}
            {run.routeMark && <p className="text-sm text-slate-200" data-testid="brother-route-mark">Shared route mark recorded: two crossed chalk lines.</p>}
            {run.kaiRolls > 0 && <p className="text-sm text-slate-200" data-testid="shared-provisions">Rolls shared: Kai {run.kaiRolls} · Jax {run.jaxRolls} · Remaining {run.rolls}</p>}
            {complete ? <>
              <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-three-cleared">Chapter 3 cleared</h2>
              <p className="text-slate-200">Next: The Village That Screamed Once. Return to the Story Hub to begin Chapter 4.</p>
              <button className="kj-vision-button p-4" onClick={() => exit("story-hub")}>Finish chapter</button>
            </> : run.failure ? <>
              <h2 className="text-xl font-semibold text-rose-300">Objective failed</h2>
              <p role="alert" className="text-slate-200">{run.failure}</p>
              <button className="kj-vision-button p-4" onClick={retry}>Retry hearing</button>
            </> : beat && <>
              <h2 className="text-xl font-semibold text-amber-200">{beat.location}</h2>
              <p className="leading-relaxed text-slate-100">{beat.scene}</p>
              <p className="text-sm font-medium text-sky-200">{beat.objective}</p>
              <div className="grid gap-3">
                {beat.choices.map(choice => <button key={choice.id} data-hearing-choice={choice.id} type="button"
                  className="kj-vision-button p-4 text-left leading-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                  onClick={() => act(choice.id)}>{choice.label}</button>)}
              </div>
            </>}
          </section>}
      </div>
    </main>
  );
}

