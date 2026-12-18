export const CHAPTER_NINE_TITLE = "Sharp Early Morning";
export const DRILL_RULESET = "ridge-v1";
export type ChapterNineReceipt = {
  ruleset: typeof DRILL_RULESET;
  actions: string[];
};
const lessons = [
  [
    "branches",
    "Before sunrise",
    "The ashes are scattered and the needles lie flat. A strip of cloth still carries scent overhead.",
    "Clear the branches",
    "Leave at once",
  ],
  [
    "ridge",
    "Three roads",
    "Kai catches a hound memory in thornwood. The stream promises easy concealment. A second track leads toward exposed stone. The hunters expect a road.",
    "Cut across the unmarked ridge",
    "Follow the stream",
  ],
  [
    "cup",
    "Four stones",
    "Hold the cup in both hands. Touch the rear and both side stones with separate limbs. Keep the fourth limb raised. Warm the water without flame.",
  ],
  [
    "catch",
    "The shelf",
    "A blue burst lifts Jax off the outer edge. Thirty body lengths of air open beneath him.",
    "Kai · Catch his jacket",
    "Wait for a second burst",
  ],
  [
    "current",
    "Third attempt",
    "After a longer second try, Jax feels wind lifting his feet. He needs contact with the edge.",
    "Release small currents into the wind",
    "Launch over the shelf",
  ],
  [
    "scout",
    "Toll house",
    "Boryn says one person is inside. Check both openings before entering from opposite sides.",
  ],
  [
    "door",
    "Ceiling hooks",
    "Two stuffed figures fall. Kai binds one and Jax hits the other. Boryn sweeps their legs from behind. Both rise, watching his feet.",
    "Kai · Web the door behind him",
    "Rush together down the middle",
  ],
  [
    "drive",
    "The opening",
    "The line is set. Boryn has space to either side.",
    "Jax · Pressure him toward the doorway",
    "Push him clear of the line",
  ],
  [
    "shift",
    "A single ankle",
    "Boryn sees the web and steps around it.",
    "Kai · Move the anchor across his new path",
    "Hold the original angle",
  ],
  [
    "food",
    "At the pines",
    "Half a step. That is all they move Boryn. Later, three lean adults and two pups approach the meal. These are wild fang-hounds.",
    "Kai and Jax · Toss meat away from camp and back toward rock",
    "Surround the pack",
  ],
  [
    "guard",
    "The fallen trunk",
    "One pup drags a wired foreleg. Boryn offers a plan. Retreat if an adult crosses the trunk.",
    "Boryn · Hold the adults back without striking",
    "Pursue the largest hound",
  ],
  [
    "lure",
    "On the rocks",
    "The adults hold their ground. The pup is still too far away.",
    "Jax · Draw the pup closer with food",
    "Drag it by the injured leg",
  ],
  [
    "cut",
    "Wire",
    "The wire bites into the right foreleg. The pup snaps at Kai.",
    "Kai · Cut the wire and let the pup return",
    "Keep the pup restrained after cutting",
  ],
  [
    "release",
    "The dream",
    "All five disappear into the trees. That night Kai dreams of catching Jax and never letting go. He wakes with four limbs wrapped around his brother.",
    "Release Jax immediately",
    "Hold tighter to keep him safe",
  ],
  [
    "rope",
    "One rope",
    "At breakfast Boryn scrapes away the burnt food. Nobody has to eat his mistake. At the ravine Kai gives Jax the line. Pick a landing before applying force.",
    "Jax · Carry the high line across and loop the stone tooth",
    "Tie low against loose scree",
  ],
  [
    "check",
    "The crossing",
    "The rope spans the ravine. Kai is about to cross.",
    "Kai · Test tension with two limbs",
    "Leap onto the line",
  ],
  [
    "rescue",
    "Old stone lies",
    "The tooth shifts. Jax locks down with gold pressure. Kai braces against the wall. Pulling will tear the anchor free. Give one handspan per move. Replant lower, then climb. Ease pressure only once Kai is secure.",
  ],
  [
    "debrief",
    "The last to cross",
    "Kai reaches the far side. Boryn crosses last. Force caught Kai, then almost trapped him. Boryn nearly intervened.",
    "Boryn · Admit you assumed the rescue required you",
    "Claim the rescue as your own",
  ],
];
export function newDrillRun() {
  return {
    phase: "active" as "active" | "complete" | "defeat",
    step: 0,
    actions: [] as string[],
    slack: 0,
    height: 0,
    pressure: 2,
    message: "Boryn wakes the brothers before dawn.",
  };
}
export type DrillRun = ReturnType<typeof newDrillRun>;
const groups: Record<string, string[][]> = {
  cup: [
    ["rear", "Rear stone"],
    ["left", "Left stone"],
    ["right", "Right stone"],
    ["raised", "Lower fourth limb"],
    ["warm", "Apply gentle heat"],
    ["flame", "Ignite the cup"],
  ],
  scout: [
    ["window", "Kai · Read the upper shutter with silk"],
    ["dust", "Jax · Pulse beneath the door"],
    ["enter", "Enter immediately"],
  ],
  rescue: [
    ["give", "Jax · Give one handspan"],
    ["plant", "Kai · Swing and plant lower"],
    ["climb", "Kai · Climb to the lip"],
    ["ease", "Jax · Ease pressure one level"],
    ["pull", "Jax · Haul on the rope"],
  ],
};
export function drillScene(r: DrillRun) {
  const [id, place, scene, yes, no] = lessons[r.step];
  const options =
    groups[id] ??
    (r.step % 2
      ? [
          [id, yes],
          [id + "-risk", no],
        ]
      : [
          [id + "-risk", no],
          [id, yes],
        ]);
  return {
    place,
    scene,
    choices: options
      .filter(([key]) => id === "rescue" || !r.actions.includes(key))
      .map(([id, label]) => ({ id, label })),
  };
}
export function advanceDrill(r: DrillRun, a: string): DrillRun {
  if (r.phase !== "active" || !drillScene(r).choices.some((c) => c.id === a))
    return r;
  const n = { ...r, actions: [...r.actions, a], message: "" };
  const fail = (message: string): DrillRun => ({
    ...n,
    phase: "defeat",
    message,
  });
  if (a.endsWith("-risk"))
    return fail("The attempt broke down at " + lessons[r.step][1] + ".");
  switch (lessons[r.step][0]) {
    case "cup":
      if (a === "raised" || a === "flame")
        return fail(
          "The cup drill needs one free limb and warmth without fire.",
        );
      if (
        !["rear", "left", "right", "warm"].every((k) => n.actions.includes(k))
      )
        return { ...n, message: "Holding · " + n.actions.slice(2).join(" · ") };
      n.message =
        "For one second, warmth and independent movement hold together.";
      break;
    case "scout":
      if (a === "enter")
        return fail("You entered before both scouts reported.");
      n.message =
        a === "window"
          ? "Loose shutter, nest, no breathing."
          : "Dust curls around two pairs of boots.";
      if (!n.actions.includes("dust") || !n.actions.includes("window"))
        return n;
      n.message =
        "Two pairs of boots. No breath at the shutter. The boys enter from opposite sides.";
      break;
    case "rescue":
      if (a === "pull")
        return fail("The stone tears free under the extra load.");
      if (a === "give") {
        if (n.slack || n.height === 2)
          return fail("Too much slack. Kai loses contact.");
        n.slack++;
        return n;
      }
      if (a === "plant" || a === "climb") {
        if (!n.slack || n.height !== (a === "plant" ? 0 : 1))
          return fail("The line or the foothold is not ready.");
        n.slack--;
        n.height++;
        return n;
      }
      if (n.height !== 2)
        return fail("Pressure fell before Kai reached the lip.");
      if (--n.pressure) return n;
      break;
  }
  if (++n.step === lessons.length) {
    n.phase = "complete";
    n.message =
      "Jax asks for points. Boryn refuses. Kai laughs before he can stop himself.";
  }
  return n;
}
export const drillComplete = (r: DrillRun) => r.phase === "complete";
export function readChapterNineReceipt(
  value: unknown,
): ChapterNineReceipt | null {
  const v = value as Partial<ChapterNineReceipt> | null;
  if (
    v?.ruleset !== DRILL_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length !== lessons.length + 9
  )
    return null;
  let r = newDrillRun();
  for (const a of v.actions) {
    const next = advanceDrill(r, a);
    if (next === r) return null;
    r = next;
  }
  return drillComplete(r)
    ? { ruleset: DRILL_RULESET, actions: r.actions }
    : null;
}
