// Bloodward Ch. 3 (manuscript PDF pp. 37–47, printed 33–43).
// Versioned, local narrative interaction receipt; no entitlement to later chapters.
export const CHAPTER_THREE_TITLE = "Shame for Winning";
export const HEARING_RULESET = 1;
type Choice = { id: string; label: string; failure?: string };
type Beat = { location: string; scene: string; objective: string; choices: readonly Choice[]; result: string };
export const HEARING_BEATS: readonly Beat[] = [
  { location: "Shelter council · Waiting bench", scene: "Officer Dren claims Jax stole the district chain. Kai remembers Brask wielding it. A disturbing impression from touching the chain suggests earlier harm, but neither cub can verify that impression.",
    objective: "Distinguish direct testimony from an uncertain memory.",
    choices: [{ id: "claim-memory-proof", label: "Declare the memory conclusive evidence", failure: "An impression is not independent proof. The boys must not invent certainty." }, { id: "separate-testimony", label: "Report Brask held the chain; describe the memory as uncertain" }],
    result: "The boys maintain their own accounts. Dren's allegation is disputed, not magically disproven." },
  { location: "Shelter council · Pell's visit", scene: "Pell asks permission to clean Kai's wound. Jax can manage his own bruised jaw. The four dorsal limbs react to Kai's pain.",
    objective: "Accept care without surrendering bodily autonomy.",
    choices: [{ id: "permit-care", label: "Kai agrees to coat and wound care; Jax cleans his own jaw" }, { id: "force-care", label: "Make Pell handle the limbs without permission", failure: "The boys need consent and reassurance, not forced handling." }],
    result: "Pell bandages Kai's shoulder. Jax takes the cloth and tends his jaw himself." },
  { location: "Shelter council · Ruling", scene: "Ossa announces indefinite temporary exclusion from controlled sleeping routes, food lines and shelter crossings. Dren demands confiscation of Kai's tooth. Ossa notes that no licensed examiner has identified it.",
    objective: "Keep the tooth wrapped without escalating the confrontation.",
    choices: [{ id: "surrender-tooth", label: "Hand the ancestral tooth to Dren", failure: "The tooth would leave Kai's custody. That contradicts this chapter's outcome." }, { id: "wrap-tooth", label: "Keep the tooth wrapped and let Ossa enforce the examiner requirement" }, { id: "attack-dren", label: "Escalate the confrontation", failure: "The confrontation risks another forced separation. The objective is to leave together." }],
    result: "Dren backs down. The exclusion remains; Kai retains the wrapped tooth." },
  { location: "Ashblock · Shelter gate", scene: "Their belongings are pushed into the rain. Ossa places two travel tokens on the ledger. Jax takes one; Kai refuses to treat a token as a solution to exile.",
    objective: "Collect both sacks and leave the controlled shelter together.",
    choices: [{ id: "leave-together", label: "Gather both sets of belongings, accept one travel token and leave" }, { id: "leave-alone", label: "Leave the other cub behind", failure: "The chapter ends with both cubs together, not a second abandonment." }],
    result: "The gate closes. Food lines, sleeping routes and indoor shelter access are suspended for both." },
  { location: "Ashblock · Rail route map", scene: "Ironvein's night shelters require registration. Low Hearth is outside the district, with no registration scanners. Kai knows the pump there; Jax knows Mara's soup stall.",
    objective: "Choose a route both can travel.",
    choices: [{ id: "ironvein", label: "Head for the registered shelters of Ironvein", failure: "That route returns them to the registration barrier." }, { id: "low-hearth", label: "Take the longer service road toward Low Hearth" }],
    result: "They accept waxed cloth at the shrine and protect both sacks from rain." },
  { location: "Outer road · First resonance", scene: "The tooth warms when Kai remembers food. His fang glows faint violet; Jax's answers in blue while they stand close.",
    objective: "Test what happens at a distance instead of assuming mastery.",
    choices: [{ id: "step-apart", label: "Separate a few steps and observe" }, { id: "declare-fusion", label: "Declare a new fused form", failure: "They remain two distinct cubs. The response is only an unexplained resonance." }],
    result: "Both lights fade when the distance increases." },
  { location: "Outer road · Second resonance", scene: "The light disappeared when they moved apart. One observation cannot explain why it happened.",
    objective: "Repeat the observation by closing the distance.",
    choices: [{ id: "step-closer", label: "Move closer and observe both fangs" }, { id: "ignore-resonance", label: "Ignore the result and claim nothing changed", failure: "The repeated observation has not been made." }],
    result: "Violet and blue light return. This is proximity resonance, not fusion or a mastered ability." },
  { location: "Outer road · Confirm the observation", scene: "The lights returned when the two cubs came together. They still do not know the source of the response.",
    objective: "Confirm the lights fade again; make no claim about the cause.",
    choices: [{ id: "confirm-distance", label: "Step apart once more, then continue together" }, { id: "unlock-domain", label: "Treat the glow as mastery of an Energy Domain", failure: "No domain mastery has been demonstrated." }],
    result: "The lights fade again. The cubs continue together, uncertain of what the tooth means." },
  { location: "Ruined toll wall · A brother rule", scene: "Jax stops behind a ruin; Kai continues without realizing it. They agree to announce route changes when safe and leave a mark otherwise.",
    objective: "Make an observable shared route marker.",
    choices: [{ id: "cross-chalk", label: "Draw two intersecting chalk lines on the toll wall" }, { id: "no-mark", label: "Keep separate routes with no way to find one another", failure: "Their first shared rule needs a way to communicate a changed route." }],
    result: "The simple crossed chalk mark becomes their agreement. It is not a magical symbol." },
  { location: "Old toll booth · Provisions", scene: "Four pepper rolls remain. Hunger is a problem for both of them.",
    objective: "Share the remaining food equally.",
    choices: [{ id: "share-rolls", label: "Divide the four rolls: two each" }, { id: "hoard-rolls", label: "Keep all four rolls for one cub", failure: "The shared journey requires provisions for both." }],
    result: "They eat two rolls each and continue without deciding what comes after Low Hearth." },
  { location: "Roadside thorn · Red scarf", scene: "Kai senses panic from a child's scarf without touching it. Three adult tracks and a smaller set lead toward the wildlands. The evidence is uncertain.",
    objective: "Mark their direction, follow the prints together and check the next crossings.",
    choices: [{ id: "mark-and-follow", label: "Chalk an arrow, follow the tracks, check both crossings" }, { id: "claim-rescue", label: "Declare the missing child rescued without finding them", failure: "No rescue has been confirmed. Tracks alone do not prove an outcome." }],
    result: "The smaller prints disappear into wagon ruts. No child or other evidence is found; they continue toward Low Hearth." },
  { location: "High crest · Low Hearth", scene: "A dark column rises from the valley. The tooth grows painfully warm. Kai remembers the pump; Jax remembers Mara. They hear a scream.",
    objective: "Approach the village together, keeping the tooth and route agreement.",
    choices: [{ id: "approach-together", label: "Run toward Low Hearth side by side" }, { id: "split-up", label: "Separate without announcing the route", failure: "That breaks the agreement they just established." }],
    result: "Both cubs race toward Low Hearth. What happened inside the village remains unknown." },
];
export type HearingRun = {
  actions: string[]; failure: string | null; exclusion: boolean; toothWrapped: boolean;
  together: boolean; route: "low-hearth" | null; distance: "near" | "apart"; resonance: boolean;
  observations: number; routeMark: boolean; rolls: number; kaiRolls: number; jaxRolls: number; searched: boolean;
};
export type ChapterThreeReceipt = { ruleset: typeof HEARING_RULESET; actions: string[] };
export const newHearingRun = (): HearingRun => ({
  actions: [], failure: null, exclusion: false, toothWrapped: true, together: false, route: null,
  distance: "near", resonance: false, observations: 0, routeMark: false, rolls: 4, kaiRolls: 0, jaxRolls: 0, searched: false,
});
export function hearingComplete(run: HearingRun): boolean {
  return !run.failure && run.actions.length === HEARING_BEATS.length && run.exclusion && run.toothWrapped && run.together &&
    run.route === "low-hearth" && run.observations === 3 && run.routeMark && run.rolls === 0 && run.kaiRolls === 2 && run.jaxRolls === 2 && run.searched;
}
export function advanceHearing(run: HearingRun, action: unknown): HearingRun {
  if (run.failure || hearingComplete(run) || typeof action !== "string") return run;
  const choice = HEARING_BEATS[run.actions.length]?.choices.find(c => c.id === action);
  if (!choice) return run;
  if (choice.failure) return { ...run, failure: choice.failure };
  const next: HearingRun = { ...run, actions: [...run.actions, action] };
  switch (action) {
    case "wrap-tooth": next.exclusion = true; break;
    case "leave-together": next.together = true; break;
    case "low-hearth": next.route = "low-hearth"; next.resonance = true; break;
    case "step-apart": next.distance = "apart"; next.resonance = false; next.observations++; break;
    case "step-closer": next.distance = "near"; next.resonance = true; next.observations++; break;
    case "confirm-distance": next.distance = "apart"; next.resonance = false; next.observations++; break;
    case "cross-chalk": next.routeMark = true; break;
    case "share-rolls": next.kaiRolls = next.rolls / 2; next.jaxRolls = next.rolls / 2; next.rolls = 0; break;
    case "mark-and-follow": next.searched = true; break;
    case "approach-together": next.distance = "near"; break;
  }
  return next;
}
export function readChapterThreeReceipt(value: unknown): ChapterThreeReceipt | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { ruleset?: unknown; actions?: unknown };
  if (raw.ruleset !== HEARING_RULESET || !Array.isArray(raw.actions) || raw.actions.length !== HEARING_BEATS.length) return null;
  let run = newHearingRun();
  for (const action of raw.actions) {
    const next = advanceHearing(run, action);
    if (next === run || next.failure) return null;
    run = next;
  }
  return hearingComplete(run) ? { ruleset: HEARING_RULESET, actions: run.actions } : null;
}
