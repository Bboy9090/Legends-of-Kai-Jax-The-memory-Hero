import { CHAPTER_FOUR_TITLE, RESCUE_SCENES, rescueChoices, rescueComplete } from "../../lib/bloodwardChapterFour";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterFour() {
  const run = useRunner(s => s.bloodwardChapterFourRun);
  const act = useRunner(s => s.actBloodwardChapterFour);
  const retry = useRunner(s => s.retryBloodwardChapterFour);
  const exit = useRunner(s => s.setGameState);
  const scene = run && run.phase !== "complete" && run.phase !== "defeat" ? RESCUE_SCENES[run.phase] : null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-four">
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(35,19,22,.90),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button className="kj-vision-button self-start px-4 py-2" onClick={() => exit("story-hub")}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 4</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_FOUR_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Low Hearth · Tactical rescue encounter</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> :
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>
            <div className="grid grid-cols-2 gap-3">
              {(["kai","jax"] as const).map(hero => <div key={hero} className="border border-slate-600 bg-black/40 p-3">
                <div className="flex justify-between text-sm capitalize"><span>{hero}</span><span data-testid={`rescue-${hero}-stamina`}>{run[hero]} / {hero==="kai"?82:88}</span></div>
                <progress className={`mt-2 w-full ${hero==="kai"?"accent-violet-400":"accent-sky-400"}`} value={run[hero]} max={hero==="kai"?82:88} aria-label={`${hero} stamina`} />
              </div>)}
            </div>
            <div className="grid gap-2 border border-amber-400/35 bg-black/40 p-3 text-sm sm:grid-cols-2" data-testid="rescue-outcomes">
              <span>Family freed: {run.familyFreed} / 4</span><span>Waiting survivors directed: {run.channelDirected} / 3</span>
              <span>Stall children at channel: {run.stallEscorted} / 3</span><span>Tamo: {run.tamoDirected?"Directed to drainage lane":run.tamoFreed?"Freed":"Not yet located or freed"}</span>
              <span>Cart children freed: {run.cartFreed} / 3</span><span className="text-amber-200">Final evacuation: unconfirmed</span>
            </div>
            {run.phase==="collector" && <div className="text-sm text-rose-200" data-testid="collector-balance">Collector balance: {run.collectorBalance} / 4</div>}
            {run.phase==="enforcer" && <div className="text-sm text-rose-200">Enforcer balance: {run.enforcerBalance} / 6</div>}
            {run.phase==="defeat" ? <>
              <h2 className="text-2xl font-semibold text-rose-300">Rescue attempt failed</h2>
              <button className="kj-vision-button p-4" onClick={retry}>Retry Low Hearth</button>
            </> : rescueComplete(run) ? <>
              <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-four-cleared">Chapter 4 cleared</h2>
              <p className="text-slate-200">Next: Take the High Road. Return to the Story Hub to begin Chapter 5.</p>
              <button className="kj-vision-button p-4" onClick={()=>exit("story-hub")}>Finish chapter</button>
            </> : scene && <>
              <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
              <p className="leading-relaxed text-slate-100">{scene.scene}</p>
              <p className="text-sm font-medium text-sky-200">{scene.objective}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {rescueChoices(run).map(choice=><button key={choice.id} type="button" data-rescue-action={choice.id}
                  className="kj-vision-button p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={()=>act(choice.id)}>{choice.label}</button>)}
              </div>
            </>}
          </section>}
      </div>
    </main>
  );
}

