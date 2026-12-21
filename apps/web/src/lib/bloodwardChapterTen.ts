export const CHAPTER_TEN_TITLE = "The Loft With an Unlocked Door";
export const LOFT_RULESET = "bloodward-loft-v1";
export type ChapterTenReceipt = {
  ruleset: typeof LOFT_RULESET;
  actions: string[];
};
type Option = [string, string];
type Scene = [string, string, ...Option[]];
const scenes: Scene[] = [
  [
    "Western Ashblock",
    "A stair climbs behind the warehouse vents. Three exits are visible. Upstairs Kai picks the repaired wall for his tools. Jax moves his maps beside them. A drawer glows along its seam.",
    ["seal", "Leave the ember seal intact"],
    ["drawer", "Break the seal"],
  ],
  [
    "District scanner",
    "Boryn pays three tokens, then steps back. The reader requests names. Each boy decides what to give.",
    ["kai", "Kai · Give your own name"],
    ["jax", "Jax · Give your own name"],
    ["proxy", "Boryn · Register both boys yourself"],
  ],
  [
    "Lineage required",
    "Kai declines. The machine rejects his answer. Jax backs him up.",
    ["record", "Supply their bloodlines"],
    ["token", "Boryn · Pay the extra token instead"],
  ],
  [
    "Beast-Kin Market",
    "Auntie Venn says thirty-two reached the southern shelter. Mara, the little ones and Tamo made it. Kai finds his old cup, its crack still visible beneath the repair.",
    ["cup", "Wrap the cup and pack it"],
  ],
  [
    "The fitting",
    "The tailor has violet cloth, a black jacket lined in blue, heavy boots and flexible rail shoes. Fit both boys without restricting their movement.",
    ["collars", "Kai · Reinforce four openings with flexible collars"],
    [
      "shoes",
      "Jax · Leave room for the stormmane and choose reinforced rail shoes",
    ],
    ["hide", "Bind Kai’s limbs beneath the jacket"],
  ],
  [
    "The loft at dusk",
    "Boryn leaves another loaf beside Kai’s hidden bread. Before training, locate the way out, the medical supplies and the unsafe floor.",
    ["roof", "Trace the roof exit"],
    ["aid", "Find the first-aid shelf"],
    ["boards", "Mark the weak boards near the training area"],
    ["jump", "Jump to test the floor"],
  ],
  [
    "Chalk on the wall",
    "Boryn requires route notices, containment for Covenant objects, no touching the marked drawer and no fighting near the west support. Take the chalk. Add the boys’ protections.",
    ["rooms", "Ask before entering rooms unless danger leaves no time"],
    [
      "voice",
      "Wake by voice first. If necessary remove the blanket, never throw the sleeper",
    ],
    [
      "consent",
      "Ask before touching fangs or limbs except in immediate medical danger",
    ],
    ["stop", "Anyone may stop training. Hear the reason before restarting"],
    ["override", "Let the instructor overrule a stop"],
  ],
  [
    "The landing",
    "Kai turns the handle. No key. The stairs run all the way to the street. Jax steps beside him. Behind them Boryn washes the pan without watching.",
    [
      "leave",
      "Take the stairs and end this visit without clearing the chapter",
    ],
    ["stay", "Come back inside and close the door without locking it"],
  ],
  [
    "Three knocks, then one",
    "Auntie Venn arrives with bread. She stops and asks whether she may enter. Boryn waits for the boys.",
    ["invite", "Jax · Invite Venn inside"],
    ["decide", "Boryn · Answer for them"],
  ],
  [
    "A working lock",
    "One bowl, one cup, three spoons. Venn surveys the kitchen and turns to the door. Is the lock broken? Check the bolt yourself.",
    ["bolt", "Kai · Slide the bolt home"],
    ["handle", "Try the handle"],
    ["unlock", "Draw the bolt back"],
  ],
  [
    "Rain on brick",
    "Venn leaves. Each boy can see the door from the floor. Boryn stays downstairs beside the stove.",
    [
      "tools",
      "Kai · Arrange the tools on the repaired wall and keep the cup close",
    ],
    [
      "maps",
      "Jax · Shelf the maps and keep the gold-stitched shoes within reach",
    ],
  ],
  [
    "One last check",
    "Rain taps the roof. Jax is breathing in the next room. Nobody is standing guard over the stairs.",
    ["open", "Kai · Open the door again"],
    ["leave", "Walk out and end this visit without clearing the chapter"],
  ],
  [
    "Six inches",
    "The way out is still open. The empty bed is where it was. Nobody is asking Kai to use it.",
    ["closer", "Move the blanket six inches toward the mattress"],
    ["leave", "Leave the loft without clearing the chapter"],
  ],
];
const tasks: Record<number, string[]> = {
  1: ["kai", "jax"],
  4: ["collars", "shoes"],
  5: ["roof", "aid", "boards"],
  6: ["rooms", "voice", "consent", "stop"],
  10: ["tools", "maps"],
};
const unsafe = new Set([
  "drawer",
  "proxy",
  "record",
  "hide",
  "jump",
  "override",
  "decide",
]);
export function newLoftRun() {
  return {
    step: 0,
    phase: "active" as "active" | "complete" | "defeat" | "left",
    actions: [] as string[],
    bolt: "free" as "free" | "locked" | "tested" | "released",
    message: "Bloodward Loft · Temporary shelter",
  };
}
export type LoftRun = ReturnType<typeof newLoftRun>;
export function loftScene(r: LoftRun) {
  const [place, scene, ...options] = scenes[r.step];
  const choices = options
    .filter(
      ([id]) =>
        !r.actions.includes(id) && (id !== "unlock" || r.bolt === "tested"),
    )
    .map(([id, label]) => ({ id, label }));
  return { place, scene, choices };
}
export function advanceLoft(r: LoftRun, a: string): LoftRun {
  if (r.phase !== "active" || !loftScene(r).choices.some((c) => c.id === a))
    return r;
  const n = { ...r, actions: [...r.actions, a], message: "" };
  if (a === "leave")
    return {
      ...n,
      phase: "left",
      message:
        "The stairs are clear. You leave freely. No progress was lost or awarded.",
    };
  if (unsafe.has(a))
    return {
      ...n,
      phase: "defeat",
      message: "The shelter agreement broke down at " + scenes[r.step][0] + ".",
    };
  if (a === "bolt")
    return {
      ...n,
      bolt: "locked",
      message: "The bolt seats in the frame. Check the handle.",
    };
  if (a === "handle") {
    if (r.bolt === "free")
      return {
        ...r,
        message:
          "The door opens. Test the bolt before checking the handle again.",
      };
    return {
      ...n,
      bolt: "tested",
      message: "The door holds. The lock works. Kai still controls it.",
    };
  }
  if (a === "unlock") n.bolt = "released";
  if (a === "open" && n.bolt !== "released") return r;
  const required = tasks[r.step];
  if (required && !required.every((id) => n.actions.includes(id)))
    return {
      ...n,
      message:
        required.filter((id) => n.actions.includes(id)).length +
        " of " +
        required.length +
        " completed",
    };
  if (++n.step === scenes.length) {
    n.phase = "complete";
    n.message =
      "The blanket stops six inches closer. Nobody sees Kai move it. The door stays unlocked.";
  }
  return n;
}
export const loftComplete = (r: LoftRun) => r.phase === "complete";
export function readChapterTenReceipt(
  value: unknown,
): ChapterTenReceipt | null {
  const v = value as Partial<ChapterTenReceipt> | null;
  if (
    v?.ruleset !== LOFT_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length !== 23
  )
    return null;
  let r = newLoftRun();
  for (const a of v.actions) {
    const next = advanceLoft(r, a);
    if (next === r || next.actions.length !== r.actions.length + 1) return null;
    r = next;
  }
  return loftComplete(r) ? { ruleset: LOFT_RULESET, actions: r.actions } : null;
}
