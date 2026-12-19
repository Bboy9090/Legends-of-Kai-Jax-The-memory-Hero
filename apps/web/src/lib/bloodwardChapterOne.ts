// Chapter 1 narrative adaptation: Bloodward manuscript, printed pp. 14–22.
// The encounter owns only Chapter 1; no legacy mission or Book I unlock authority.
export const CHAPTER_ONE_TITLE = "Two Cubs Nobody Claimed";
type Choice = { id: string; label: string; failure?: string };
type Beat = { place: string; scene: string; objective: string; choices: Choice[]; success: string };

export const CHAPTER_ONE_BEATS: readonly Beat[] = [
  {
    place: "Ashblock Heights · Third-line pump",
    scene: "Rain rattles the service tower. Mr. Luro offers Kai half a ration for restoring water to the building. The gauge is low and the filter is packed with debris; a child's bracelet is caught inside.",
    objective: "Clear the obstruction before restoring pressure.",
    choices: [
      { id: "raise-pressure", label: "Increase pressure with the filter blocked", failure: "The blockage remains. The gauge climbs without restoring water." },
      { id: "clear-filter", label: "Clean the filter and set the bracelet aside" },
    ],
    success: "The filter is clear. Three yellow beads spell TAM.",
  },
  {
    place: "Ashblock Heights · Pump housing",
    scene: "The filter is open, but the old pressure teeth are out of alignment and the seal is cracked.",
    objective: "Finish the repair before restarting the pump.",
    choices: [
      { id: "reset-and-seal", label: "Reset the pressure teeth and rebuild the seal with wire and resin" },
      { id: "restart-unsealed", label: "Restart without repairing the seal", failure: "The cracked seal leaks. The tower still has no reliable water." },
    ],
    success: "Water rushes through the building. Luro pays Kai and warns him of tonight's shelter inspection.",
  },
  {
    place: "Ashblock Heights · Service landing",
    scene: "Luro recognizes the bracelet as Tamar's. The missing beads are no reason to keep something that belongs to someone else.",
    objective: "Return the recovered keepsake without exposing Kai's shelter.",
    choices: [
      { id: "sell-bracelet", label: "Trade the bracelet for more food", failure: "Tamar's keepsake would be lost again. The repair is not the whole job." },
      { id: "return-bracelet", label: "Give the bracelet to Luro for Tamar" },
    ],
    success: "Luro takes the bracelet and tells Kai which route the inspectors are using.",
  },
  {
    place: "Ashblock Heights · Upper balconies",
    scene: "The inspectors are ascending the service stair. A young neighbor warns Kai that officers have already reached the roof. His utility room is no longer safe.",
    objective: "Reach the utility room unnoticed and gather Kai's belongings.",
    choices: [
      { id: "use-service-stair", label: "Walk straight through the inspection route", failure: "That route leads directly into the registration check." },
      { id: "climb-and-vent", label: "Use the exterior route and enter through the vent behind the water tanks" },
    ],
    success: "Kai reaches his shelter, but Brask's crew has ransacked it.",
  },
  {
    place: "Ashblock Heights · Western roofs",
    scene: "Brask's crew is heading toward the courtyard with Kai's pale tooth wrapped in oilcloth. The tooth is the one possession he has never traded. Across the rooftops, Jax notices the procession.",
    objective: "Follow the stolen tooth without starting the courtyard confrontation early.",
    choices: [
      { id: "follow-brask", label: "Take the tool sack and follow Brask toward the courtyard" },
      { id: "attack-on-roof", label: "Rush Brask before he reaches the courtyard", failure: "Kai would face the entire crew alone on the roof. The encounter's objective is to reach the courtyard." },
    ],
    success: "Kai follows. Across Ashblock, Jax starts to walk away, then feels an unfamiliar warmth in his fangs.",
  },
];

export type ChapterOneRun = { choices: string[]; failure: string | null };
export const newChapterOneRun = (): ChapterOneRun => ({ choices: [], failure: null });

export function isChapterOneReceipt(value: unknown): boolean {
  return Array.isArray(value) && value.length === CHAPTER_ONE_BEATS.length &&
    CHAPTER_ONE_BEATS.every((beat, index) =>
      beat.choices.some(choice => choice.id === value[index] && !choice.failure));
}

export function advanceChapterOne(run: ChapterOneRun, choiceId: string): ChapterOneRun {
  if (run.failure || isChapterOneReceipt(run.choices)) return run;
  const beat = CHAPTER_ONE_BEATS[run.choices.length];
  const choice = beat?.choices.find(candidate => candidate.id === choiceId);
  if (!choice) return run;
  if (choice.failure) return { ...run, failure: choice.failure };
  return { choices: [...run.choices, choice.id], failure: null };
}
