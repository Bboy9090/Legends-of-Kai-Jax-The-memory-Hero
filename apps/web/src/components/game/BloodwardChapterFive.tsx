import { CHAPTER_FIVE_TITLE, HIGH_ROAD_SCENES, highRoadChoices, highRoadComplete } from "../../lib/bloodwardChapterFive";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterFive() {
  const run=useRunner(s=>s.bloodwardChapterFiveRun);
  const act=useRunner(s=>s.actBloodwardChapterFive);
  const retry=useRunner(s=>s.retryBloodwardChapterFive);
  const exit=useRunner(s=>s.setGameState);
  const scene=run&&run.phase!=="complete"&&run.phase!=="defeat"?HIGH_ROAD_SCENES[run.phase]:null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-five">
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button className="kj-vision-button self-start px-4 py-2" onClick={()=>exit("story-hub")}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 5</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_FIVE_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Low Hearth · Protection and containment</p>
        </header>
        {!run?<p role="alert">No active chapter. Return to the hub to begin.</p>:
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>
            <p className="text-xs text-slate-300">Chapter-local effort reserves (not healed stamina or permanent power unlocks).</p>
            <div className="grid grid-cols-3 gap-2">
              {(["kai","jax","boryn"] as const).map(hero=><div key={hero} className="border border-slate-600 bg-black/40 p-2 sm:p-3">
                <div className="flex flex-col text-sm capitalize sm:flex-row sm:justify-between"><span>{hero==="boryn"&&!run.identityRevealed?"Tiger":hero}</span><span data-testid={`high-road-${hero}-effort`}>{run[hero]} / {hero==="kai"?44:hero==="jax"?48:100}</span></div>
                <progress className={`mt-2 w-full ${hero==="kai"?"accent-violet-400":hero==="jax"?"accent-sky-400":"accent-orange-400"}`} value={run[hero]} max={hero==="kai"?44:hero==="jax"?48:100} aria-label={`${hero} effort`} />
              </div>)}
            </div>
            <div className="grid gap-2 border border-amber-400/35 bg-black/40 p-3 text-sm sm:grid-cols-2" data-testid="high-road-outcomes">
              <span>Family: {run.familyClear?"Cleared drainage opening":"Evacuation pending"}</span>
              <span>Containment: {run.contained?"Secured":"Not secured"}</span>
              <span>Emerging ember: {run.emberObserved?"Observed, not mastered":"Not observed"}</span>
              <span>Hunter signal: {run.signalSent?"Transmitted":"Not yet observed"}</span>
              {run.refusalRecorded&&<span className="text-amber-200">Refusal recorded · trust not established</span>}
            </div>
            {run.phase==="intervention"&&<p className="text-sm text-rose-200" data-testid="giant-guard">Giant guard: {run.giantGuard} / 6</p>}
            {run.phase==="collapse"&&<p className="text-sm text-sky-200" data-testid="wall-support">Wall support: {run.wallSupport} / 4</p>}
            {run.phase==="containment"&&<p className="text-sm text-rose-200" data-testid="blast-pressure">Uncontained blast pressure: {run.blastPressure} / 6</p>}
            {run.phase==="defeat"?<>
              <h2 className="text-2xl font-semibold text-rose-300">Protection attempt failed</h2>
              <button className="kj-vision-button p-4" onClick={retry}>Retry high road</button>
            </>:highRoadComplete(run)?<>
              <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-five-cleared">Chapter 5 cleared</h2>
              <p className="text-slate-200">The family cleared the opening. The boys have been carried north, but the pursuing collectors and their relationship with Boryn remain unresolved.</p>
              <p className="text-sm text-slate-300">Earlier memory: in their rooftop game, the brothers learned to go back for anyone who fell behind. Neither could win alone.</p>
              <p className="text-slate-200">Next: The Last Warning. Return to the story hub to continue.</p>
              <button className="kj-vision-button p-4" onClick={()=>exit("story-hub")}>Finish chapter</button>
            </>:scene&&<>
              <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
              <p className="leading-relaxed text-slate-100">{scene.scene}</p>
              <p className="text-sm font-medium text-sky-200">{scene.objective}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {highRoadChoices(run).map(choice=><button key={choice.id} type="button" data-high-road-action={choice.id}
                  className="kj-vision-button p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={()=>act(choice.id)}>{choice.label}</button>)}
              </div>
            </>}
          </section>}
      </div>
    </main>
  );
}
