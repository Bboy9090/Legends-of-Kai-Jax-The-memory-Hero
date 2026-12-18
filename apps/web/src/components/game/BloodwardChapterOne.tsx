import { CHAPTER_ONE_BEATS, CHAPTER_ONE_TITLE, isChapterOneReceipt } from "../../lib/bloodwardChapterOne";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterOne() {
  const run = useRunner(s => s.bloodwardChapterOneRun);
  const choose = useRunner(s => s.chooseBloodwardChapterOne);
  const retry = useRunner(s => s.retryBloodwardChapterOne);
  const exit = useRunner(s => s.setGameState);
  const complete = isChapterOneReceipt(run?.choices);
  const beat = run && CHAPTER_ONE_BEATS[run.choices.length];
  const previous = run && CHAPTER_ONE_BEATS[run.choices.length - 1];
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#090c15] text-white" data-testid="bloodward-chapter-one">
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(11,23,38,.8),rgba(8,8,15,.96)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-6 px-5 py-8 sm:px-12">
        <button className="kj-vision-button self-start px-4 py-2" onClick={() => exit("story-hub")}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 1</p>
          <h1 className="kj-vision-title mt-3 text-3xl sm:text-5xl">{CHAPTER_ONE_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Playable narrative encounter</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> : (
          <section className="kj-vision-panel space-y-5 p-5 sm:p-8">
            <div className="flex items-center gap-3 text-xs text-amber-200">
              <progress className="w-full accent-amber-400" value={run.choices.length} max={CHAPTER_ONE_BEATS.length} aria-label="Chapter objectives" />
              <span className="whitespace-nowrap">{run.choices.length} / {CHAPTER_ONE_BEATS.length}</span>
            </div>
            {previous && <p className="text-sm text-emerald-200" role="status">{previous.success}</p>}
            {complete ? <>
              <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-cleared">Chapter 1 cleared</h2>
              <p className="text-slate-200">Next: The Other Stray. Return to the Story Hub to begin Chapter 2.</p>
              <button className="kj-vision-button px-5 py-3" onClick={() => exit("story-hub")}>Finish chapter</button>
            </> : run.failure ? <>
              <h2 className="text-xl font-semibold text-rose-300">Objective failed</h2>
              <p role="alert" className="text-slate-200">{run.failure}</p>
              <button className="kj-vision-button px-5 py-3" onClick={retry}>Retry chapter</button>
            </> : beat && <>
              <h2 className="text-xl font-semibold text-amber-200">{beat.place}</h2>
              <p className="leading-relaxed text-slate-100">{beat.scene}</p>
              <p className="text-sm font-medium text-sky-200">{beat.objective}</p>
              <div className="grid gap-3">
                {beat.choices.map(choice => <button key={choice.id} data-choice-id={choice.id} type="button"
                  className="kj-vision-button p-4 text-left leading-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                  onClick={() => choose(choice.id)}>{choice.label}</button>)}
              </div>
            </>}
          </section>
        )}
      </div>
    </main>
  );
}

