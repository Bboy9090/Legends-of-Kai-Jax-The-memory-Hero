import { CHAPTER_FIFTEEN_TITLE, hiddenArmsComplete, hiddenArmsScene, type HiddenArmsRun } from '../../lib/bloodwardChapterFifteen';
import { useRunner } from '../../lib/stores/useRunner';

function HiddenArmsDetails({ run }: { run: HiddenArmsRun }) {
  const { garment, stairwell, care, drill, visibility, evacuation, tailor } = run;
  return (
    <div className="space-y-3 text-sm text-slate-200">
      {(garment.schoolSuspended || garment.privateFitting || garment.options > 0) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-privacy" aria-label="Private fitting and garment choices">
          <h3 className="font-semibold text-amber-200">Privacy, readiness and pride</h3>
          {garment.schoolSuspended && <p>Labor transfer suspended, not ended.</p>}
          {garment.consent && <p>Kai consented to the private fitting.</p>}
          {garment.measured === 4 && <p>Siva measured all four dorsal limbs individually.</p>}
          {garment.options === 3 && <p>Three garment options: concealed, quick-release, open.</p>}
          {garment.selected && <p>Chosen jacket: {garment.selected}</p>}
          <p>Narrative choices; original game artwork unchanged.</p>
        </section>
      )}
      {stairwell.trigger && (
        <section className="rounded-lg border border-amber-500/50 p-3" data-testid="hidden-arms-stairwell" aria-label="Stairwell response">
          <h3 className="font-semibold text-amber-200">Stairwell rescue · Recorded roles</h3>
          <p>Involuntary response: remembered danger.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {stairwell.limbs.map((role, index) => (
              <li key={index} className="rounded bg-black/30 p-2">Limb {index + 1}: {role}</li>
            ))}
          </ul>
          {stairwell.handOffered && <p>Kai offered Senn his ordinary hand.</p>}
          {stairwell.jaxRescued && <p>Jax pulled Senn toward the landing.</p>}
          {stairwell.nemiCleared && <p>Nemi moved the class away from danger.</p>}
          {stairwell.beamLowered && <p>Kai lowered the broken beam safely.</p>}
          {stairwell.touchBoundary && <p>Senn apologized; ask before touching Kai.</p>}
        </section>
      )}
      {(care.examDeferred || care.dualInheritance) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-care" aria-label="Private examination and lineage">
          <h3 className="font-semibold text-amber-200">Consent and inheritance</h3>
          {care.examDeferred && <p>Kai chose examination at home.</p>}
          {care.lensCovered && <p>Jax covered the scanning lens.</p>}
          {care.voluntaryExam && <p>Kai unfolded the limbs voluntarily for examination.</p>}
          {care.assessment && <p>Boryn’s fictional assessment: stress swelling, no fracture.</p>}
          {care.dualInheritance && <p>Both Myrr’Kai and Pyraxis shape the limbs. Upper pair: reach and thread. Lower pair: load and heat.</p>}
        </section>
      )}
      {(drill.eggAttempts > 0 || drill.consent || drill.beads) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-training" aria-label="Limited independent limb practice">
          <h3 className="font-semibold text-amber-200">Practice, not mastery</h3>
          <p>Egg drill: {drill.eggAttempts} / 4 attempts recorded; eggs surviving: {drill.eggsSurvived}.</p>
          {drill.heatError && <p>Panic heat damaged an egg.</p>}
          {drill.windError && <p>Wind and the fourth limb hitting the stand ended the egg drill.</p>}
          {drill.consent === 'light' && <p>Kai agreed to light distraction only.</p>}
          {drill.reflexTrigger && <p>Involuntary defensive reflex after padded contact.</p>}
          {drill.recalled && <p>Kai consciously recalled the limb.</p>}
          {drill.again && <p>Kai chose to try again.</p>}
          {drill.beads && <p>Recoverable wooden beads replaced eggs.</p>}
          {drill.beadRecovered && <p>A slipping bead was recovered.</p>}
          {drill.independentLimbs > 0 && <p>Independent limb practice: {drill.independentLimbs} / 4. Not perfect; enough.</p>}
          {drill.keptBead && <p>Kai kept one bead.</p>}
        </section>
      )}
      {(visibility.trigger || visibility.heldObjects > 0) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-visibility" aria-label="Voluntary visibility">
          <h3 className="font-semibold text-amber-200">Conscious choice</h3>
          {visibility.trigger === 'voluntary' && <p>Kai chose the open jacket.</p>}
          {visibility.heldObjects > 0 && <p>Everyday objects held: {visibility.heldObjects}.</p>}
          {visibility.disclosure && <p>Kai chose what to tell Hollen.</p>}
          {visibility.ordinaryRefusal && <p>Kai declined to fetch the crate; the seller accepted.</p>}
        </section>
      )}
      {(evacuation.readDoor || evacuation.firstExit) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-evacuation" aria-label="Classroom evacuation simulation">
          <h3 className="font-semibold text-amber-200">Evacuation drill · Recorded roles</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {evacuation.limbs.map((role, index) => <li key={index} className="rounded bg-black/30 p-2">Limb {index + 1}: {role}</li>)}
          </ul>
          {evacuation.jaxPulses && <p>Jax independently released hinge pressure.</p>}
          {evacuation.hollenLegs && <p>Hollen carried the dummy’s legs.</p>}
          {evacuation.firstExit && <p>First evacuation completed with selected items.</p>}
          {evacuation.carrierMissed && <p>First attempt left the pet carrier behind; repeat required.</p>}
          {evacuation.secondHollen && <p>Second attempt: Hollen carried the medicine and pet carrier.</p>}
          {evacuation.secondJax && <p>Jax opened the route.</p>}
          {evacuation.secondKai && <p>Kai carried the dummy and braced the ceiling.</p>}
          {evacuation.secondExit && <p>Second evacuation completed, {evacuation.secondsFaster} seconds faster in the manuscript.</p>}
        </section>
      )}
      {(tailor.declinedCompany || tailor.ringGift) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="hidden-arms-tailor" aria-label="Tailoring and ordinary choice">
          <h3 className="font-semibold text-amber-200">Bodies and choice</h3>
          {tailor.declinedCompany && <p>Kai declined company; Boryn accepted.</p>}
          {tailor.wingCoat && <p>Kai helped redesign the wing coat.</p>}
          {tailor.ringGift && <p>Silver ring: decoration only, no gameplay buff.</p>}
          {tailor.ringWorn && <p>Kai wore the ring openly.</p>}
          {tailor.cardShuffleFailed && <p>Card shuffling failed; the students collected the cards.</p>}
        </section>
      )}
    </div>
  );
}

export default function BloodwardChapterFifteen() {
  const run = useRunner((s) => s.bloodwardChapterFifteenRun);
  const act = useRunner((s) => s.actBloodwardChapterFifteen);
  const retry = useRunner((s) => s.retryBloodwardChapterFifteen);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === 'active' ? hiddenArmsScene(run) : null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-fifteen">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button type="button" className="kj-vision-button self-start px-4 py-2" onClick={() => exit('story-hub')}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 15</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_FIFTEEN_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock Heights · Siva’s shop, Civic School and loft</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            {run.message && <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>}
            {run.phase === 'left' ? (
              <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>End visit</button>
            ) : run.phase === 'defeat' ? (
              <><h2 className="text-2xl font-semibold text-rose-300">Attempt failed</h2><button type="button" className="kj-vision-button p-4" onClick={retry}>Retry chapter</button></>
            ) : hiddenArmsComplete(run) ? (
              <>
                <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-fifteen-cleared">Chapter 15 cleared</h2>
                <HiddenArmsDetails run={run} />
                <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>Finish chapter</button>
              </>
            ) : scene && scene.choices.length > 0 ? (
              <>
                <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
                <p className="leading-relaxed text-slate-100">{scene.scene}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scene.choices.map((c) => (
                    <button key={c.id} type="button" data-hidden-arms-action={c.id} className="kj-vision-button min-h-12 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={() => act(c.id)}>{c.label}</button>
                  ))}
                </div>
                <HiddenArmsDetails run={run} />
              </>
            ) : <p role="alert">Chapter settlement is incomplete. Return to the hub to begin again.</p>}
          </section>
        )}
      </div>
    </main>
  );
}
