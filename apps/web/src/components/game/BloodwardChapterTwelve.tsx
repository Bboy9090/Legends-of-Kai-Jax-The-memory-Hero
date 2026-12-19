import {
  CHAPTER_TWELVE_TITLE,
  shelterComplete,
  shelterScene,
  type ShelterRun,
} from '../../lib/bloodwardChapterTwelve';
import { useRunner } from '../../lib/stores/useRunner';

function ShelterDetails({ run }: { run: ShelterRun }) {
  const { lawWall, routePolicy, firstCare, shelter, secondCare, borynTrip, training } = run;
  return (
    <div className="space-y-3 text-sm text-slate-200">
      {run.waking.sleepLaw && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Sleeping boundaries">
          <h3 className="font-semibold">Sleeping boundaries</h3>
          <p>No touching sleepers outside an actual immediate emergency.</p>
          {run.waking.nightmaresExcluded && <p>Nightmares do not grant permission.</p>}
        </section>
      )}
      {lawWall.columns.length > 0 && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Household law wall">
          <h3 className="font-semibold">Household law wall</h3>
          <p>Law · Exception · Consequence · Appeal · Who proposed it</p>
          {lawWall.sharedLaws.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Outer doors remain unlocked unless everyone agrees or active danger is explained.</li>
              <li>No forced answers or treating people as property.</li>
              <li>Knock before entering bedrooms; never take another person’s food.</li>
              <li>Do not hide active bleeding.</li>
              <li>Everyone may stop training or appeal a rule.</li>
              <li>Keep weapons off the meal table.</li>
            </ul>
          )}
          {lawWall.knownEmergencyBlade && <p className="mt-2">One declared sheathed emergency blade.</p>}
          {lawWall.concealedBladesRemoved > 0 && <p>Undisclosed blades removed: {lawWall.concealedBladesRemoved}</p>}
          {lawWall.rulesQuestionable && <p className="mt-2">Every rule may be questioned.</p>}
          {lawWall.appliesToBoryn && <p>Boryn is subject to the same rules as Kai and Jax.</p>}
        </section>
      )}
      {routePolicy.purposeRefusable && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="shelter-route-policy" aria-label="Departure and route policy">
          <h3 className="font-semibold">Departure and route policy</h3>
          <p>Purpose may be requested or refused.</p>
          {routePolicy.routeRequired && <p>Route and expected return are required.</p>}
          {routePolicy.appealAccepted && <p>Appeal accepted.</p>}
          <ul className="mt-2 space-y-1">
            {routePolicy.purposeRefusalRisk === 'amber' && <li><span className="font-semibold text-amber-300">Amber</span> · Purpose withheld / uncertain risk</li>}
            {routePolicy.activePursuitRisk === 'red' && <li><span className="font-semibold text-rose-300">Red</span> · Active pursuit</li>}
            {routePolicy.surveillanceOverride === 'black' && <li><span className="rounded bg-black px-1 font-semibold">Black</span> · Covenant surveillance overrides other markings</li>}
          </ul>
        </section>
      )}
      {(run.routeBoard.bedroomKnockWait || run.routeBoard.mapped) && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Privacy and route board">
          <h3 className="font-semibold">Privacy and route board</h3>
          {run.routeBoard.bedroomKnockWait && <p>Knock-and-wait test respected.</p>}
          {run.routeBoard.mapped && <p>Roofs, bridges, tunnels and market corridors charted.</p>}
          {run.routeBoard.corrections > 0 && <p>Jax’s social-route corrections: {run.routeBoard.corrections}</p>}
          {run.routeBoard.dangerMarks && <p>Known dangers marked.</p>}
        </section>
      )}
      {(firstCare.admittedByHousehold || secondCare.householdAdmission) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="shelter-care" aria-label="Consent and care">
          <h3 className="font-semibold">Consent and care</h3>
          {firstCare.admittedByHousehold && <p>Tamo admitted with household consent.</p>}
          {firstCare.permission && <p>Tamo’s permission received before touch.</p>}
          {firstCare.explainedAndChoiceRespected && <p>Care explained and Tamo’s choice respected.</p>}
          {lawWall.careRequiresExplanation && <p>Explain care before touch whenever time allows.</p>}
          {secondCare.householdAdmission && <p>The hare visitor enters with Kai’s permission.</p>}
          {secondCare.cubPermission && <p>The cub grants permission after waiting.</p>}
          {secondCare.licenseTruthful && <p>Boryn discloses that he is not licensed.</p>}
          {secondCare.careExplained && <p>The cub’s care is explained.</p>}
        </section>
      )}
      {shelter.householdConsent && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Tamo's temporary shelter">
          <h3 className="font-semibold">Tamo’s temporary shelter</h3>
          {shelter.location && <p>Chosen sleeping place: floor near the stove.</p>}
          {shelter.mattressVoluntary && <p>Mattress taken by choice.</p>}
          {shelter.breadOffered && <p>Bread offered without conditions.</p>}
          {shelter.departureFree && <p>Leaving needs no permission. Refusal of a follower is respected except visible immediate danger, with explanation.</p>}
          {shelter.roofRoute && <p className="text-green-300">Green roof entry read.</p>}
          {shelter.companyAsked && <p>Kai asked before keeping Tamo company.</p>}
        </section>
      )}
      {secondCare.valveRepaired && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="shelter-valve-tests" aria-label="Narrative valve checks">
          <h3 className="font-semibold">Narrative valve checks</h3>
          <p className="text-lg tabular-nums">{secondCare.valveTests} / 3</p>
          {secondCare.barterOffered && <p>Offered exchange: two potatoes.</p>}
          {secondCare.voluntaryRuleCopy && <p>The visitor freely takes a copy of the household rules.</p>}
        </section>
      )}
      {borynTrip.route && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="shelter-envelope" aria-label="Boryn's departure and amended envelope">
          <h3 className="font-semibold">Boryn’s departure and amended envelope</h3>
          <p>{borynTrip.route} · {borynTrip.expectedReturn}</p>
          {borynTrip.purposePrivate && <p>Purpose remains private.</p>}
          {borynTrip.risk && <p className="font-semibold text-amber-300">Amber</p>}
          {borynTrip.requestNotCommand && <p>Request explained, not imposed.</p>}
          {borynTrip.envelopeReviewed && <p>Emergency instructions reviewed together.</p>}
          {borynTrip.controllingInstructionsRemoved > 0 && <p>Controlling instructions removed: {borynTrip.controllingInstructionsRemoved}</p>}
          {borynTrip.brothersDecideTogetherness && <p>Kai and Jax choose whether to remain together.</p>}
          {borynTrip.noAutomaticAdultAuthority && <p>No adult gains automatic authority if Boryn dies.</p>}
          {borynTrip.envelopeSigned && <p>Boryn signed the revised envelope.</p>}
          {borynTrip.returned && <p>Returned at {borynTrip.returned} · Dinner saved.</p>}
        </section>
      )}
      {training.interrupted && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="shelter-training" aria-label="Floor exercise observations">
          <h3 className="font-semibold">Floor exercise</h3>
          {!training.explained && <p>Interrupted: the reason for the exercise is still unanswered.</p>}
          {training.explained && <p>The seam rule has been explained.</p>}
          {training.kaiAnchored && <p>Kai: anchored a thread.</p>}
          {training.jaxReadDistance && <p>Jax: read distances.</p>}
          {training.separateAttemptFailed && <p>Separate attempts failed.</p>}
          {training.coordinated && <p>Routes and timing coordinated.</p>}
          <p className="tabular-nums">Cups reached: {training.cupsReached} / 3</p>
          {training.cooperation && <p>Cooperation: {training.cooperation}.</p>}
          {training.teacherExplanations && <p>Teacher explanations: {training.teacherExplanations}.</p>}
        </section>
      )}
      {lawWall.personalUnanimity && (
        <section className="rounded-lg border border-amber-500/50 p-3" data-testid="shelter-personal-rule" aria-label="Personal rules">
          <h3 className="font-semibold text-amber-200">Personal unanimity and suspension</h3>
          <p>Personal rules require unanimity to create. One person may suspend a rule governing their own {lawWall.personalSuspension.join(', ')}.</p>
        </section>
      )}
    </div>
  );
}

export default function BloodwardChapterTwelve() {
  const run = useRunner((s) => s.bloodwardChapterTwelveRun);
  const act = useRunner((s) => s.actBloodwardChapterTwelve);
  const retry = useRunner((s) => s.retryBloodwardChapterTwelve);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === 'active' ? shelterScene(run) : null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-twelve">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button type="button" className="kj-vision-button self-start px-4 py-2" onClick={() => exit('story-hub')}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 12</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_TWELVE_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock Heights · Bloodward Loft</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            {run.message && <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>}
            {run.phase === 'left' ? (
              <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>End visit</button>
            ) : run.phase === 'defeat' ? (
              <><h2 className="text-2xl font-semibold text-rose-300">Attempt failed</h2><button type="button" className="kj-vision-button p-4" onClick={retry}>Retry shelter</button></>
            ) : shelterComplete(run) ? (
              <>
                <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-twelve-cleared">Chapter 12 cleared</h2>
                <ShelterDetails run={run} />
                <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>Finish chapter</button>
              </>
            ) : scene ? (
              <>
                <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
                <p className="leading-relaxed text-slate-100">{scene.scene}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scene.choices.map((c) => (
                    <button key={c.id} type="button" data-shelter-action={c.id} className="kj-vision-button p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={() => act(c.id)}>{c.label}</button>
                  ))}
                </div>
                <ShelterDetails run={run} />
              </>
            ) : <p role="alert">Chapter settlement is incomplete. Return to the hub to begin again.</p>}
          </section>
        )}
      </div>
    </main>
  );
}
