import { useRunner } from "../../lib/stores/useRunner";
import { CHAPTER_ONE_TITLE } from "../../lib/bloodwardChapterOne";
import { CHAPTER_TWO_TITLE } from "../../lib/bloodwardChapterTwo";
import { CHAPTER_THREE_TITLE } from "../../lib/bloodwardChapterThree";
import { CHAPTER_FOUR_TITLE } from "../../lib/bloodwardChapterFour";
import { CHAPTER_FIVE_TITLE } from "../../lib/bloodwardChapterFive";
import { CHAPTER_SIX_TITLE } from "../../lib/bloodwardChapterSix";
import { CHAPTER_SEVEN_TITLE } from "../../lib/bloodwardChapterSeven";
import { CHAPTER_EIGHT_TITLE } from "../../lib/bloodwardChapterEight";
import { CHAPTER_NINE_TITLE } from "../../lib/bloodwardChapterNine";
import { CHAPTER_TEN_TITLE } from "../../lib/bloodwardChapterTen";
import { CHAPTER_ELEVEN_TITLE } from "../../lib/bloodwardChapterEleven";
import { CHAPTER_TWELVE_TITLE } from "../../lib/bloodwardChapterTwelve";
import { CHAPTER_THIRTEEN_TITLE } from "../../lib/bloodwardChapterThirteen";
import { CHAPTER_FOURTEEN_TITLE } from "../../lib/bloodwardChapterFourteen";
import { CHAPTER_FIFTEEN_TITLE } from "../../lib/bloodwardChapterFifteen";

const NAMES = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen"] as const;
export const BLOODWARD_CHAPTER_TITLES = [
  CHAPTER_ONE_TITLE, CHAPTER_TWO_TITLE, CHAPTER_THREE_TITLE, CHAPTER_FOUR_TITLE, CHAPTER_FIVE_TITLE,
  CHAPTER_SIX_TITLE, CHAPTER_SEVEN_TITLE, CHAPTER_EIGHT_TITLE, CHAPTER_NINE_TITLE, CHAPTER_TEN_TITLE,
  CHAPTER_ELEVEN_TITLE, CHAPTER_TWELVE_TITLE, CHAPTER_THIRTEEN_TITLE, CHAPTER_FOURTEEN_TITLE, CHAPTER_FIFTEEN_TITLE,
] as const;

/**
 * End-of-chapter totals with a Continue that starts the next chapter directly.
 * Bloodward is linear (no choices), so there is no performance grade to award;
 * the summary reports what actually happened: story beats played and progress.
 */
export default function BloodwardChapterSummary({ chapter, beats }: { chapter: number; beats: number }) {
  const exit = useRunner((s) => s.setGameState);
  const next = chapter < NAMES.length ? chapter + 1 : null;
  const startNext = () => {
    if (!next) return;
    exit("story-hub");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic chapter start action name
    (useRunner.getState() as any)[`startBloodwardChapter${NAMES[next - 1]}`]();
  };
  return (
    <div className="space-y-4" data-chapter-summary={chapter}>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="border border-[#8b6e3d]/50 bg-black/40 p-3">
          <dt className="text-[10px] uppercase tracking-[.2em] text-slate-400">Chapter</dt>
          <dd className="text-xl font-semibold text-amber-200">{chapter} / {NAMES.length}</dd>
        </div>
        <div className="border border-[#8b6e3d]/50 bg-black/40 p-3">
          <dt className="text-[10px] uppercase tracking-[.2em] text-slate-400">Story beats</dt>
          <dd className="text-xl font-semibold text-amber-200" data-testid="chapter-summary-beats">{beats}</dd>
        </div>
        <div className="border border-[#8b6e3d]/50 bg-black/40 p-3">
          <dt className="text-[10px] uppercase tracking-[.2em] text-slate-400">Book I progress</dt>
          <dd className="text-xl font-semibold text-amber-200">{Math.round((chapter / NAMES.length) * 100)}%</dd>
        </div>
      </dl>
      <div className="grid gap-3 sm:grid-cols-2">
        {next ? (
          <button type="button" data-chapter-continue={next} className="kj-vision-button p-4 text-left font-semibold" onClick={startNext}>
            Continue · Chapter {next}: {BLOODWARD_CHAPTER_TITLES[next - 1]}
          </button>
        ) : (
          <p className="border border-amber-300/50 p-4 text-amber-100">Book I complete. More of the Bloodward saga is coming.</p>
        )}
        <button type="button" className="kj-vision-button p-4" onClick={() => exit("story-hub")}>Story hub</button>
      </div>
    </div>
  );
}
