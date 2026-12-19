export const CHAPTER_SIX_TITLE = "The Last Warning";
export const WARNING_RULESET = "last-warning-v1";
export type ChapterSixReceipt = {
  ruleset: typeof WARNING_RULESET;
  actions: string[];
};
type Beat = [string, string, string, string, string];
const beats: Beat[] = [
  [
    "web",
    "Drainage channel",
    "The crystal reported Boryn too. A hound searches the place where you first believed you could escape. A second lands ahead, glass beating behind its ribs.",
    "Kai · Pin its forelegs to the floor",
    "Mask your scent in runoff",
  ],
  [
    "jaw",
    "Under the jaw",
    "The web strains. Jax can reach the jaw from beneath Boryn’s grip.",
    "Jax · Send one short pulse through the jaw",
    "Pull against Kai’s web",
  ],
  [
    "heel",
    "Three breaths",
    "The glass cracks. Jax is still underneath.",
    "Boryn · Crush the exposed organ underfoot",
    "Swing wide through the channel",
  ],
  [
    "restraint",
    "Vharok’s law",
    "Jax wants down. Boryn feels his shoulder prepare the old lesson. Obedience first. Kai watches his hand.",
    "Lower the hand and hear them out",
    "Strike to enforce obedience",
  ],
  [
    "sacks",
    "The burned school",
    "The boys demand their belongings. Boryn gives them sixty breaths, then heads back alone. He knows the hounds’ speed because he trained them.",
    "Recover both sacks and the tool pouch",
    "Leave the lighter sack behind",
  ],
  [
    "hook",
    "A familiar voice",
    "A collector drives a blade into Boryn’s arm. From a mouthless face comes Borax’s voice. A glass hook waits in its other hand.",
    "Trap the blade and break away from the hook",
    "Lean in to hear his brother",
  ],
  [
    "north",
    "Sixty breaths",
    "Time is up. No tiger. Beyond the iron gate with three cuts the route turns east. The gate is still north of here.",
    "Move north together now",
    "Wait here for Boryn",
  ],
  [
    "junction",
    "First junction",
    "Three hounds block the way. Kai has silk for one overhead snare. Jax can crush two with separate bursts. Keep them off both brothers.",
    "",
    "",
  ],
  [
    "bandage",
    "The cost of coming back",
    "Boryn catches up and hands Kai his pouch. Blood darkens the tiger’s arm. A trail would lead the hunters straight to them.",
    "Kai · Stop the bleeding with a quick knot",
    "Save the cloth and keep moving",
  ],
  [
    "seam",
    "An earlier lesson · Siva’s workshop",
    "The dead hounds speak all three names. Kai’s wrapped tooth burns. At the tunnel wall he remembers Boryn granting permission to read the coat’s outer seam. Siva marked the edge.",
    "Follow the cloth to the cut",
    "Read the wearer through the lining",
  ],
  [
    "boundary",
    "Blue stitching",
    "Borax cut the bridge. The target escaped. Thirty-one people lived. The thread turns inward. Siva’s marker is beside your hand.",
    "Withdraw at the marker",
    "Follow the thread into private memory",
  ],
  [
    "taps",
    "Back in the tunnel",
    "Jax reminds Kai he can refuse. Kai takes one fragment from the stone. A cart. A worker looking away. A child tapping three times, then three again.",
    "Report one witness signal and leave the count unknown",
    "Report exactly three prisoners",
  ],
  [
    "chalk",
    "The old route",
    "Jax spots three chalk lines. Boryn knows the turn before open ground. He admits he once moved prisoners this way.",
    "Leave the marks intact. Kai leads, Jax follows, Boryn guards the rear",
    "Give Boryn command of the route",
  ],
  [
    "glass",
    "Four hundred metres later",
    "A sphere turns. A silent scream lifts Jax’s mane. Boryn smashes the nearest sphere. Purple fire rolls toward the boys.",
    "Boryn · Step between them and the wave",
    "Send the boys through first",
  ],
  [
    "fire",
    "Memory fire",
    "Kai loses his roof. Jax loses the rail car. Boryn cannot remember the colour of his brother’s mane. The bandage starts to burn.",
    "Boryn · Feed Pyraxis fire into the wave",
    "Rely on Kai’s flickering ember",
  ],
  [
    "pace",
    "Last warning",
    "The roof returns. Blue seats. Silver-blue. Boryn’s bandage is gone. “We do not stop again.”",
    "Run north at the brothers’ pace",
    "Take them up and carry them again",
  ],
];
export function newWarningRun() {
  return {
    phase: "active" as "active" | "defeat" | "complete",
    step: 0,
    silk: 1,
    pulses: 2,
    actions: [] as string[],
    message: "Boryn carries both boys into the channel.",
  };
}
export type WarningRun = ReturnType<typeof newWarningRun>;
export function warningScene(r: WarningRun) {
  const [id, place, scene, label, risk] = beats[r.step];
  const choices =
    id === "junction"
      ? ["left", "centre", "right"]
          .filter((lane) => !r.actions.some((a) => a.endsWith("/" + lane)))
          .flatMap((lane) =>
            ["silk", "pulse"].map((skill) => ({
              id: skill + "/" + lane,
              label:
                (skill === "silk" ? "Kai · Snare " : "Jax · Crush ") + lane,
            })),
          )
      : [
          { id, label },
          { id: id + "-risk", label: risk },
        ];
  return {
    place,
    scene,
    choices: r.step % 3 === 0 ? choices.reverse() : choices,
  };
}
export function advanceWarning(r: WarningRun, a: string): WarningRun {
  if (r.phase !== "active" || !warningScene(r).choices.some((c) => c.id === a))
    return r;
  const n = { ...r, actions: [...r.actions, a], message: "" };
  if (a.endsWith("-risk"))
    return {
      ...n,
      phase: "defeat",
      message:
        "Escape failed at " +
        warningScene(r).place +
        ". " +
        warningScene(r).scene,
    };
  if (a.includes("/")) {
    if (a.startsWith("silk/")) n.silk--;
    else n.pulses--;
    if (n.silk < 0 || n.pulses < 0)
      return {
        ...n,
        phase: "defeat",
        message:
          "The exhausted brother cannot cover that lane. A hound breaks through.",
      };
    if (n.silk + n.pulses) return n;
  }
  n.step++;
  if (n.step === beats.length) {
    n.phase = "complete";
    n.message = "They run north together. Boryn matches their pace.";
  }
  return n;
}
export const warningComplete = (r: WarningRun) => r.phase === "complete";
export function readChapterSixReceipt(
  value: unknown,
): ChapterSixReceipt | null {
  const v = value as Partial<ChapterSixReceipt> | null;
  if (
    v?.ruleset !== WARNING_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length !== beats.length + 2
  )
    return null;
  let r = newWarningRun();
  for (const a of v.actions) {
    const next = advanceWarning(r, a);
    if (next === r) return null;
    r = next;
  }
  return warningComplete(r)
    ? { ruleset: WARNING_RULESET, actions: r.actions }
    : null;
}
