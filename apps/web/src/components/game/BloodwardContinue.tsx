import type { LinearStep } from "../../lib/bloodwardLinear";

/**
 * The Bloodward chapters are a linear story: each beat shows what happens next and
 * one Continue button, instead of a list of options to pick from.
 */
export default function BloodwardContinue<A>({ step, onContinue }: { step: LinearStep<A> | null; onContinue: (action: A) => void }) {
  if (!step) return null;
  return (
    <div className="space-y-3">
      <p className="border-l-2 border-amber-300/70 pl-3 italic leading-relaxed text-amber-100" data-story-beat>
        {step.label}
      </p>
      <button
        type="button"
        data-story-continue
        className="kj-vision-button w-full p-4 text-center text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        onClick={() => onContinue(step.action)}
      >
        Continue
      </button>
    </div>
  );
}
