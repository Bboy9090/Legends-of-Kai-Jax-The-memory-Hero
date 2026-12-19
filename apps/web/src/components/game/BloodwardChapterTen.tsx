import {
  CHAPTER_TEN_TITLE,
  loftScene,
  loftComplete,
} from "../../lib/bloodwardChapterTen";
import { useRunner } from "../../lib/stores/useRunner";

export default function BloodwardChapterTen() {
  const run = useRunner((s) => s.bloodwardChapterTenRun);
  const act = useRunner((s) => s.actBloodwardChapterTen);
  const retry = useRunner((s) => s.retryBloodwardChapterTen);
  const exit = useRunner((s) => s.setGameState);
  const scene = run && run.phase === "active" ? loftScene(run) : null;
  return (
    <main
      className="kj-vision-shell fixed inset-0 z-50 overflow-y-auto bg-[#100b13] text-white"
      data-testid="bloodward-chapter-ten"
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
            Book I · Bloodward · Chapter 10
          </p>
          <h1 className="kj-vision-title mt-2 text-3xl sm:text-5xl">
            {CHAPTER_TEN_TITLE}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Ashblock Heights · Bloodward Loft
          </p>
        </header>
        {!run ? (
          <p role="alert">No active chapter. Return to the hub to begin.</p>
        ) : (
          <section className="kj-vision-panel space-y-5 p-4 sm:p-7">
            <p role="status" className="leading-relaxed text-slate-100">
              {run.message}
            </p>
            {run.phase === "left" ? (
              <button
                className="kj-vision-button p-4"
                onClick={() => exit("story-hub")}
              >
                End visit
              </button>
            ) : run.phase === "defeat" ? (
              <>
                <h2 className="text-2xl font-semibold text-rose-300">
                  Attempt failed
                </h2>
                <button className="kj-vision-button p-4" onClick={retry}>
                  Retry loft
                </button>
              </>
            ) : loftComplete(run) ? (
              <>
                <h2
                  className="text-2xl font-semibold"
                  data-testid="bloodward-chapter-ten-cleared"
                >
                  Chapter 10 cleared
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
                    {scene.choices.some((c) =>
                      ["bolt", "handle", "unlock"].includes(c.id),
                    )
                      ? `Door · ${run.bolt === "free" ? "Unlocked" : run.bolt === "locked" ? "Bolted" : "Bolt tested"}`
                      : null}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {scene.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        data-loft-action={choice.id}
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
