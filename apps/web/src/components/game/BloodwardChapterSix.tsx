import {
  CHAPTER_SIX_TITLE,
  warningScene,
  warningComplete,
} from "../../lib/bloodwardChapterSix";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterSix() {
  const run = useRunner((s) => s.bloodwardChapterSixRun);
  const act = useRunner((s) => s.actBloodwardChapterSix);
  const retry = useRunner((s) => s.retryBloodwardChapterSix);
  const exit = useRunner((s) => s.setGameState);
  const scene =
    run && run.phase !== "complete" && run.phase !== "defeat"
      ? warningScene(run)
      : null;
  return (
    <main
      className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white"
      data-testid="bloodward-chapter-six"
    >
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(145deg,rgba(35,19,22,.92),rgba(8,8,15,.97)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="relative mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-4 py-7 sm:px-10">
        <button
          className="kj-vision-button self-start px-4 py-2"
          onClick={() => exit("story-hub")}
        >
          Return to story hub
        </button>
        <header>
          <p className="text-xs uppercase tracking-[.25em] text-amber-300">
            Book I · Bloodward · Chapter 6
          </p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">
            {CHAPTER_SIX_TITLE}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Northern passage · Pursuit and trust
          </p>
        </header>
        {!run ? (
          <p role="alert">No active chapter. Return to the hub to begin.</p>
        ) : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <p role="status" className="leading-relaxed text-slate-100">
              {run.message}
            </p>
            {run.phase === "defeat" ? (
              <>
                <h2 className="text-2xl font-semibold text-rose-300">
                  Protection attempt failed
                </h2>
                <button className="kj-vision-button p-4" onClick={retry}>
                  Retry pursuit
                </button>
              </>
            ) : warningComplete(run) ? (
              <>
                <h2
                  className="text-2xl font-semibold"
                  data-testid="bloodward-chapter-six-cleared"
                >
                  Chapter 6 cleared
                </h2>
                <button
                  className="kj-vision-button p-4"
                  onClick={() => exit("story-hub")}
                >
                  Finish chapter
                </button>
              </>
            ) : (
              scene && (
                <>
                  <h2 className="text-xl font-semibold text-amber-200">
                    {scene.place}
                  </h2>
                  <p className="leading-relaxed text-slate-100">
                    {scene.scene}
                  </p>
                  <p className="text-sm font-medium text-sky-200">
                    {scene.choices.length > 0 &&
                    scene.choices[0].id.includes("/")
                      ? `Silk remaining · ${run.silk} | Pressure bursts · ${run.pulses}`
                      : null}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {scene.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        data-warning-action={choice.id}
                        className="kj-vision-button p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                        onClick={() => act(choice.id)}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </>
              )
            )}
          </section>
        )}
      </div>
    </main>
  );
}
