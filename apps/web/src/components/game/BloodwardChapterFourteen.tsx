import { CHAPTER_FOURTEEN_TITLE, trainingComplete, trainingScene, type TrainingRun } from '../../lib/bloodwardChapterFourteen';
import { useRunner } from '../../lib/stores/useRunner';

function TrainingDetails({ run }: { run: TrainingRun }) {
  const { drill, repair, yard, rescue, evidence } = run;
  return (
    <div className="space-y-3 text-sm text-slate-200">
      {drill.limbs.some((role) => role !== 'folded') && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="training-limbs" aria-label="Kai's four independent dorsal limbs">
          <h3 className="font-semibold text-amber-200">Kai · Chain drill limb roles</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {drill.limbs.map((role, index) => (
              <li key={index} className="rounded bg-black/30 p-2">Limb {index + 1}: {role}</li>
            ))}
          </ul>
          <p>Chapter-local control, not permanent mastery. Recorded positions, not live rig telemetry.</p>
        </section>
      )}
      {(drill.stopIgnored || repair.instructorFailure) && (
        <section className="rounded-lg border border-amber-500/50 p-3" data-testid="training-accountability" aria-label="Instructor accountability">
          <h3 className="font-semibold text-amber-200">Instructor accountability</h3>
          {drill.stopIgnored && <p>{"Boryn ignored Kai's stop call."}</p>}
          {repair.instructorFailure && <p>Instructor failure recorded.</p>}
          {repair.sessionsTransferred > 0 && <p>Student-controlled sessions granted: {repair.sessionsTransferred} / 3</p>}
          {repair.springRemoved && <p>Hidden acceleration spring removed.</p>}
          {repair.visibleSignals && <p>Visible signals replace misleading bells.</p>}
        </section>
      )}
      {(yard.sharedLoad || yard.webConsent || yard.stopCalled) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="training-consent" aria-label="Cooperative crossing and consent">
          <h3 className="font-semibold text-amber-200">Cooperation without coercion</h3>
          {yard.sharedLoad && <p>Jax and Boryn shared the load.</p>}
          {yard.webConsent === 'refused' && <p>Jax refused web assistance.</p>}
          {yard.alternative && <p>Alternative route chosen.</p>}
          {yard.halted && <p>Drill stopped immediately.</p>}
          {yard.resumed && <p>Jax chose to continue.</p>}
          {yard.crossed === 3 && <p>All three crossed together.</p>}
        </section>
      )}
      {(rescue.testedBeam > 0 || rescue.borynFreed || evidence.blocksRescued > 0) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="training-rescue" aria-label="Student-led rescue">
          <h3 className="font-semibold text-amber-200">Student-led rescue</h3>
          <p>Beam tested: {rescue.testedBeam} / 2</p>
          {rescue.limbsDistributing > 0 && <p>Kai distributes the load across four dorsal limbs.</p>}
          {rescue.jaxAnchors && <p>Jax moves between the anchors rather than sprinting.</p>}
          {rescue.borynFreed && <p>Boryn freed; both rescuers safe.</p>}
          {evidence.tableMoved && <p>Classroom table moved to reveal a safe route.</p>}
          {evidence.tableLimbs === 2 && <p>Kai stabilized the table with two dorsal limbs.</p>}
          <p>Simulated civilians rescued: {evidence.blocksRescued} / 6</p>
        </section>
      )}
      {evidence.springGivenToNemi && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="training-evidence" aria-label="Public evidence and its limits">
          <h3 className="font-semibold text-amber-200">Public evidence</h3>
          <p>Kai gave the spring to Nemi.</p>
          {evidence.contextRecorded && <p>Boryn recorded what happened and what changed.</p>}
          {evidence.objectScope && <p>Permission applies to this object, not every story about Kai.</p>}
        </section>
      )}
    </div>
  );
}

export default function BloodwardChapterFourteen() {
  const run = useRunner((s) => s.bloodwardChapterFourteenRun);
  const act = useRunner((s) => s.actBloodwardChapterFourteen);
  const retry = useRunner((s) => s.retryBloodwardChapterFourteen);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === 'active' ? trainingScene(run) : null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-fourteen">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button type="button" className="kj-vision-button self-start px-4 py-2" onClick={() => exit('story-hub')}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 14</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_FOURTEEN_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock Heights · Loft, sparring yard and Civic School</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            {run.message && <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>}
            {run.phase === 'left' ? (
              <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>End visit</button>
            ) : run.phase === 'defeat' ? (
              <><h2 className="text-2xl font-semibold text-rose-300">Attempt failed</h2><button type="button" className="kj-vision-button p-4" onClick={retry}>Retry training</button></>
            ) : trainingComplete(run) ? (
              <>
                <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-fourteen-cleared">Chapter 14 cleared</h2>
                <TrainingDetails run={run} />
                <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>Finish chapter</button>
              </>
            ) : scene && scene.choices.length > 0 ? (
              <>
                <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
                <p className="leading-relaxed text-slate-100">{scene.scene}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scene.choices.map((c) => (
                    <button key={c.id} type="button" data-training-action={c.id} className="kj-vision-button min-h-12 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={() => act(c.id)}>{c.label}</button>
                  ))}
                </div>
                <TrainingDetails run={run} />
              </>
            ) : <p role="alert">Chapter settlement is incomplete. Return to the hub to begin again.</p>}
          </section>
        )}
      </div>
    </main>
  );
}
