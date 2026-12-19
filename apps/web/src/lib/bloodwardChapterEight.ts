export const CHAPTER_EIGHT_TITLE = "The Brother He Does Not Name";
export const OATH_RULESET = "paired-oath-v1";
export type ChapterEightReceipt = {
  ruleset: typeof OATH_RULESET;
  actions: string[];
};
const beats = [
  [
    "account",
    "A line through the ashes",
    "Jax asks what standing together cost Boryn. Under Vharok, protecting one another earned both boys punishment. Boryn starts to explain the bruises he left on Kai and Jax.",
    "Boryn · Admit you struck them for disobedience and were wrong",
    "Blame the danger at Low Hearth",
  ],
  [
    "witness",
    "The mill",
    "One brother demanded witnesses and opened an escape route for families. Boryn attacked on schedule. People died. Each thought the other had abandoned him. Neither killed the other.",
    "Kai · Ask why Boryn wants to teach you",
    "Declare the absent brother a traitor",
  ],
  [
    "limit",
    "The right to refuse",
    "Boryn went to Low Hearth to kill a commander. Kai hears the difference between that and saving people. The boys may refuse a lesson. Boryn agrees never to strike them as punishment. When can force come before an explanation?",
    "Kai · Only when harm begins before there is time to explain",
    "Whenever a student might choose badly",
  ],
  [
    "review",
    "After an emergency",
    "A real evacuation cannot wait. Jax touches his cheek. Who gets to question the decision afterward?",
    "Jax · Require an explanation and let both boys challenge it",
    "Give the trainer the final word",
  ],
  [
    "terms",
    "Conditions",
    "Kai tightens the oilcloth around the broken tooth. Boryn waits for the boys to finish setting their terms.",
    "Stay together unless safety demands otherwise. Separate shelters only by individual choice. No touching sleeping fangs.",
    "Let the trainer choose separate shelters",
  ],
  [
    "oath",
    "Ash-Face and Storm-Rat",
    "The nicknames finally make them laugh. Later Kai holds out the tooth. Boryn explains that he and Borax each carried half a ceremonial fang. Breaking it never made separation easier.",
    "Remember the oath to bring each other back",
    "Treat the fang as a claim of ownership",
  ],
  [
    "watch",
    "Silent travel",
    "After two false starts the boys reach a checkpoint. No speech, obvious powers or crossing paths. Three mirrors hang above the gate. Dust outlines a different angle behind the middle one. Wet earth clings to the hinge.",
    "",
    "",
  ],
  [
    "detour",
    "Two fingers, then one",
    "Kai indicates the shifted mirror. Jax signals fresh mud. Boryn estimates one person ahead. The gate looks empty.",
    "Skirt the checkpoint in separate lanes",
    "Open the gate to verify the count",
  ],
  [
    "quiet",
    "A hundred steps",
    "Behind you a scavenger with a crossbow curses at the empty road. Jax grins. You can still hear him.",
    "Keep silent for another hundred steps",
    "Call back to distract him",
  ],
  [
    "alarm",
    "Two cords, six rings",
    "Each boy has three rings. Kai needs a continuous silk line to his wrist. Jax needs three rings hovering one finger-width apart between branches. Configure both before testing.",
    "",
    "",
  ],
];
export function newOathRun() {
  return {
    step: 0,
    phase: "active" as "active" | "complete" | "defeat",
    actions: [] as string[],
    kai: 0,
    jax: 0,
    gap: 0,
    message: "The fire is low. Jax is still awake.",
  };
}
export type OathRun = ReturnType<typeof newOathRun>;
export function oathScene(r: OathRun) {
  const [id, place, scene, label, wrong] = beats[r.step];
  let choices = [
    { id, label },
    { id: id + "-risk", label: wrong },
  ];
  if (id === "watch")
    choices = [
      { id: "mirror", label: "Kai · Point to the centre mirror" },
      { id: "hinge", label: "Jax · Signal the hinge" },
      { id: "shout", label: "Call out a warning" },
      { id: "cross", label: "Switch sides to compare tracks" },
    ].filter((c) => !r.actions.includes(c.id));
  else if (id === "alarm")
    choices = [
      ...(r.kai < 3
        ? [{ id: "thread", label: "Kai · Thread a ring onto the wrist line" }]
        : []),
      ...(r.jax < 3
        ? [{ id: "hang", label: "Jax · Suspend a ring on the branch cord" }]
        : []),
      ...(r.jax === 3
        ? [{ id: "space", label: "Jax · Cycle spacing (0 → 1 → 2 → 0)" }]
        : []),
      { id: "test", label: "Boryn · Disturb both cords" },
    ];
  else if (r.step % 2) choices.reverse();
  return { place, scene, choices };
}
export function advanceOath(r: OathRun, a: string): OathRun {
  if (r.phase !== "active" || !oathScene(r).choices.some((c) => c.id === a))
    return r;
  const n = { ...r, actions: [...r.actions, a], message: "" };
  const fail = (message: string): OathRun => ({
    ...n,
    phase: "defeat",
    message,
  });
  if (a.endsWith("-risk"))
    return fail(
      "The agreement or the silent route broke down at " +
        beats[r.step][1] +
        ".",
    );
  if (a === "cross" || a === "shout")
    return fail(
      "The watcher sees movement at the gate. The checkpoint is compromised.",
    );
  if (a === "mirror" || a === "hinge") {
    if (!r.actions.includes(a === "mirror" ? "hinge" : "mirror"))
      return {
        ...n,
        message: "One signal received. Hold position for the other brother.",
      };
  }
  if (a === "thread") return { ...n, kai: r.kai + 1 };
  if (a === "hang") return { ...n, jax: r.jax + 1 };
  if (a === "space") {
    n.gap = (r.gap + 1) % 3;
    if (!n.gap) n.actions = n.actions.filter((x) => x !== "space");
    return n;
  }
  if (a === "test") {
    if (r.kai !== 3 || r.jax !== 3)
      return fail("An unfinished line missed the disturbance.");
    if (r.gap !== 1)
      return fail(
        r.gap === 0
          ? "The rings already touch. There is no change to sense."
          : "The movement cannot close the wide gap.",
      );
    return {
      ...n,
      phase: "complete",
      message:
        "Kai feels the first tug at his wrist. Static answers across Jax’s paws. Boryn hears neither alarm. Two different methods kept the same watch.",
    };
  }
  n.step++;
  return n;
}
export const oathComplete = (r: OathRun) => r.phase === "complete";
export function readChapterEightReceipt(
  value: unknown,
): ChapterEightReceipt | null {
  const v = value as Partial<ChapterEightReceipt> | null;
  if (
    v?.ruleset !== OATH_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length !== 18
  )
    return null;
  let r = newOathRun();
  for (const a of v.actions) {
    const next = advanceOath(r, a);
    if (next === r) return null;
    r = next;
  }
  return oathComplete(r) ? { ruleset: OATH_RULESET, actions: r.actions } : null;
}
