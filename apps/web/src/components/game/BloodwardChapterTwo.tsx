import BloodwardChapterSummary from "./BloodwardChapterSummary";
import { CHAPTER_TWO_TITLE, COURTYARD_ROSTER, nextCourtyardThreat } from "../../lib/bloodwardChapterTwo";
import { bloodwardNextStep } from "../../lib/bloodwardLinear";
import BloodwardContinue from "./BloodwardContinue";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterTwo() {
  const run = useRunner(s => s.bloodwardChapterTwoRun);
  const act = useRunner(s => s.actBloodwardChapterTwo);
  const retry = useRunner(s => s.retryBloodwardChapterTwo);
  const exit = useRunner(s => s.setGameState);
  const next = bloodwardNextStep("two", run);
  const target = next && "target" in next.action ? next.action.target : null;
  const threat = run && nextCourtyardThreat(run);
  const cleared = run?.enemies.filter(e => e.health === 0).length ?? 0;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#090c15] text-white" data-testid="bloodward-chapter-two">
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(12,19,35,.85),rgba(8,8,15,.96)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button className="kj-vision-button self-start px-4 py-2" onClick={() => exit("story-hub")}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 2</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_TWO_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock courtyard · Turn-based encounter</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> :
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <p role="status" className="text-slate-100 leading-relaxed">{run.message}</p>
            {run.phase === "decision" && <>
              <h2 className="text-xl font-semibold text-sky-200">Jax · beneath the service stair</h2>
              <p className="text-slate-300">He saved part of his morning's food. He could keep moving, but Kai is alone and the fight is unfair.</p>
              <BloodwardContinue step={next} onContinue={act} />
            </>}
            {run.phase === "battle" && <>
              <div className="grid grid-cols-2 gap-3">
                {(["kai", "jax"] as const).map(hero => <div key={hero} className="border border-slate-600 bg-black/40 p-3">
                  <div className="flex justify-between text-sm capitalize"><span>{hero}</span><span data-testid={`${hero}-stamina`}>{run[hero]} / {hero === "kai" ? 76 : 90}</span></div>
                  <progress className={`mt-2 w-full ${hero === "kai" ? "accent-violet-400" : "accent-sky-400"}`} value={run[hero]} max={hero === "kai" ? 76 : 90} aria-label={`${hero} stamina`} />
                </div>)}
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-sm text-amber-200">
                <span>Opponents subdued: <strong data-testid="courtyard-subdued">{cleared} / 5</strong></span>
                <span>Paired counters: <strong data-testid="courtyard-sync">{run.synchronized}</strong></span>
              </div>
              {threat && <p className="rounded border border-rose-400/50 bg-rose-950/30 p-3 text-sm text-rose-200" data-testid="courtyard-threat">
                {threat.tell} Incoming: {threat.damage} against {threat.target === "kai" ? "Kai" : "Jax"}.
              </p>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Opponents">
                {COURTYARD_ROSTER.map(enemy => {
                  const health = run.enemies.find(e => e.id === enemy.id)!.health;
                  return <div key={enemy.id} data-enemy-id={enemy.id}
                    className={`border bg-black/40 p-3 text-left text-xs ${health === 0 ? "opacity-40" : ""} ${target === enemy.id ? "border-amber-300" : "border-slate-600"}`}>
                    <span className="block font-semibold">{enemy.name}</span>
                    <progress className="mt-2 w-full accent-rose-400" value={health} max={enemy.maxHealth} aria-label={`${enemy.name} stamina`} />
                    <span className="block">{health === 0 ? "Subdued" : `${health} / ${enemy.maxHealth}`}</span>
                    {run.mark === enemy.id && <span className="text-violet-200">Opening ready</span>}
                  </div>;
                })}
              </div>
              <BloodwardContinue step={next} onContinue={act} />
            </>}
            {run.phase === "defeat" && <>
              <h2 className="text-2xl font-semibold text-rose-300">Encounter failed</h2>
              <button className="kj-vision-button p-4" onClick={retry}>Retry courtyard</button>
            </>}
            {run.phase === "aftermath" && <>
              <h2 className="text-2xl font-semibold text-emerald-200" data-testid="courtyard-victory">Courtyard victory</h2>
              <p className="text-slate-200">Kai's tooth is recovered. Matron Ossa takes their names; Officer Dren sees only the damaged courtyard. Ossa asks them for separate accounts rather than a single forced version.</p>
              <BloodwardContinue step={next} onContinue={act} />
            </>}
            {run.phase === "complete" && <>
              <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-two-cleared">Chapter 2 cleared</h2>
              <p className="text-slate-200">Next: Shame for Winning. Return to the Story Hub to begin Chapter 3.</p>
              <BloodwardChapterSummary chapter={2} beats={run.actions.length} />
            </>}
          </section>}
      </div>
    </main>
  );
}

