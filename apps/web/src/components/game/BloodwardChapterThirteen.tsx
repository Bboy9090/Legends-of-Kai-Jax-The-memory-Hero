import { CHAPTER_THIRTEEN_TITLE, schoolComplete, schoolScene, type SchoolRun } from '../../lib/bloodwardChapterThirteen';
import { useRunner } from '../../lib/stores/useRunner';

function SchoolDetails({ run }: { run: SchoolRun }) {
  const { records, intake, classroom, lunch, compliance, rescue, evidence, aftermath } = run;
  return (
    <div className="space-y-3 text-sm text-slate-200">
      {records.coverRead && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Provisional records">
          <h3 className="font-semibold text-amber-200">Provisional records</h3>
          <p>Cover documents do not replace Kai or Jax’s identities.</p>
          {records.permissionConfirmed && <p>Lessa Quill gave permission before her death.</p>}
          {intake.amberRespected && <p>Boryn stepped back at Kai’s amber warning.</p>}
          {intake.kaiPlacement && <p>Kai: provisional placement.</p>}
          {intake.failedTerminal && <p>Four symbols appeared; the terminal failed. No new ability was mastered.</p>}
          {intake.studentOnly && <p>Students only; Boryn waits outside until fourth bell.</p>}
        </section>
      )}
      {classroom.assignmentQuestioned && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Classroom">
          <h3 className="font-semibold text-amber-200">Classroom</h3>
          <p>Lineage is not destiny.</p>
          {classroom.appealReliable === false && <p>Appeals are not reliably available to unregistered children.</p>}
          {classroom.corrections > 0 && <p>Kai corrected {classroom.corrections} diagram mistakes.</p>}
          {classroom.jaxAssessment && <p>Jax redirected the assessment toward rail routes.</p>}
        </section>
      )}
      {lunch.segregated && (
        <section className="rounded-lg border border-slate-700 p-3" aria-label="Intake and memory evidence">
          <h3 className="font-semibold text-amber-200">Intake and memory evidence</h3>
          <p>Intake children are segregated and evaluated for transfer.</p>
          {lunch.chosenNamesCount > 0 && <p>{lunch.chosenNamesCount} chosen names recorded by Nemi.</p>}
          {lunch.unauthorizedReading && <p className="text-amber-200">Kai read memory without permission. The knowledge does not excuse the breach.</p>}
          {lunch.selectionEvidence && <p>A hidden attendance ledger is used to select children for the Covenant.</p>}
        </section>
      )}
      {(compliance.refusals > 0 || compliance.risk) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="school-compliance" aria-label="Compliance and surveillance">
          <h3 className="font-semibold text-amber-200">Compliance and surveillance</h3>
          <p>Compliance refusals: {compliance.refusals} / 6</p>
          {compliance.seventhRefused && <p>Jax refused lineage resolution.</p>}
          {compliance.panelFailure && <p>Panels failed; the school alarm sounded.</p>}
          {compliance.risk === 'black' && <p><span className="rounded bg-black px-1 font-semibold">Black</span> · Covenant surveillance</p>}
          {compliance.relayRemoved && <p>Nemi removed the hidden relay and undertook to document it.</p>}
        </section>
      )}
      {(rescue.kaiThread || rescue.jaxSpark || rescue.childrenRescued > 0) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="school-rescue" aria-label="Collective rescue">
          <h3 className="font-semibold text-amber-200">Collective rescue</h3>
          {rescue.kaiThread && <p>Kai: memory of the mechanism, not the children.</p>}
          {rescue.jaxSpark && <p>Jax: a separate, precise spark.</p>}
          {rescue.collectiveWitnesses > 0 && <p>Neighbors and public witnesses made the children’s disappearance difficult.</p>}
          <p className="tabular-nums">Children rescued: {rescue.childrenRescued} / 7</p>
          {rescue.childrenRescued === 7 && <p>Seven children reached the market crowd.</p>}
          {rescue.vanEmpty && <p>Van left empty.</p>}
          {rescue.fourthBellReturn && <p>Boryn returned at the promised fourth bell. Expulsion was threatened, not settled.</p>}
        </section>
      )}
      {(evidence.kaiCode || evidence.jaxCode || evidence.trayCount > 0) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="school-evidence" aria-label="Tray evidence">
          <h3 className="font-semibold text-amber-200">Tray evidence</h3>
          {evidence.kaiCode && <p>Kai: {evidence.kaiCode}</p>}
          {evidence.jaxCode && <p>Jax: {evidence.jaxCode}</p>}
          {evidence.highComplianceRejected && <p>Hollen rejects that a compliance label represents consent.</p>}
          {evidence.trayCount > 0 && <p>{evidence.trayCount} voluntary trays preserved.</p>}
          {evidence.namesPosted && <p>Children attached their chosen identities back to the codes.</p>}
        </section>
      )}
      {aftermath.memoryLaw && (
        <section className="rounded-lg border border-amber-500/50 p-3" data-testid="school-memory-law" aria-label="Memory law">
          <h3 className="font-semibold text-amber-200">Memory law</h3>
          <p>{aftermath.memoryLaw}</p>
        </section>
      )}
      {(aftermath.jaxRefusal || aftermath.kaiCup) && (
        <section className="rounded-lg border border-slate-700 p-3" data-testid="school-object-choices" aria-label="Voluntary object assignment">
          <h3 className="font-semibold text-amber-200">Voluntary object assignment</h3>
          {aftermath.jaxRefusal && <p>Jax refused the assignment.</p>}
          {aftermath.kaiCup && <p>Kai shared his repaired blue cup by choice.</p>}
          {aftermath.earlyEnd && <p>Nemi ended the assignment early.</p>}
        </section>
      )}
    </div>
  );
}

export default function BloodwardChapterThirteen() {
  const run = useRunner((s) => s.bloodwardChapterThirteenRun);
  const act = useRunner((s) => s.actBloodwardChapterThirteen);
  const retry = useRunner((s) => s.retryBloodwardChapterThirteen);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === 'active' ? schoolScene(run) : null;
  return (
    <main className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white" data-testid="bloodward-chapter-thirteen">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button type="button" className="kj-vision-button self-start px-4 py-2" onClick={() => exit('story-hub')}>Return to story hub</button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">Book I · Bloodward · Chapter 13</p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">{CHAPTER_THIRTEEN_TITLE}</h1>
          <p className="mt-2 text-sm text-slate-300">Ashblock Heights · Ashblock Civic School</p>
        </header>
        {!run ? <p role="alert">No active chapter. Return to the hub to begin.</p> : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            {run.message && <p role="status" className="leading-relaxed text-slate-100">{run.message}</p>}
            {run.phase === 'left' ? (
              <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>End visit</button>
            ) : run.phase === 'defeat' ? (
              <><h2 className="text-2xl font-semibold text-rose-300">Attempt failed</h2><button type="button" className="kj-vision-button p-4" onClick={retry}>Retry school</button></>
            ) : schoolComplete(run) ? (
              <>
                <h2 className="text-2xl font-semibold" data-testid="bloodward-chapter-thirteen-cleared">Chapter 13 cleared</h2>
                <SchoolDetails run={run} />
                <button type="button" className="kj-vision-button p-4" onClick={() => exit('story-hub')}>Finish chapter</button>
              </>
            ) : scene && scene.choices.length > 0 ? (
              <>
                <h2 className="text-xl font-semibold text-amber-200">{scene.place}</h2>
                <p className="leading-relaxed text-slate-100">{scene.scene}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scene.choices.map((c) => (
                    <button key={c.id} type="button" data-school-action={c.id} className="kj-vision-button min-h-12 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" onClick={() => act(c.id)}>{c.label}</button>
                  ))}
                </div>
                <SchoolDetails run={run} />
              </>
            ) : <p role="alert">Chapter settlement is incomplete. Return to the hub to begin again.</p>}
          </section>
        )}
      </div>
    </main>
  );
}
