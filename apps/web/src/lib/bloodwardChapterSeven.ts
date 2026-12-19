export const CHAPTER_SEVEN_TITLE = "Fire, Food, and Fangs";
export const CAMP_RULESET = "routekeepers-v1";
export type ChapterSevenReceipt = {
  ruleset: typeof CAMP_RULESET;
  actions: string[];
};
const scenes = [
  [
    "serve",
    "Beyond the fire",
    "Kai wakes sore. Jax opens one eye at the smell of stew. The boys empty two bowls before the tiger can ask about their fangs.",
    "Offer more before asking questions",
    "Make the next bowl depend on answers",
  ],
  [
    "storm",
    "Four lines in the soil",
    "A gold stroke for Kar-Voth, hunger refusing to kneel. A blue spiral for Thryxen, restraint and return. Jax remembers Brask flying across the courtyard.",
    "Jax · Pair the drive to break free with a stopping point",
    "Jax · Treat every limit as an enemy",
  ],
  [
    "balance",
    "The split ember and the web",
    "Kai remembers the giant’s weakness and the wall he held. Myrr’Kai showed him where. Pyraxis gave him a reason to stay.",
    "Kai · Give memory and protection equal weight",
    "Kai · Bury memory to make room for fire",
  ],
  [
    "cup",
    "One cup",
    "The Hollow Fang Covenant wants what the fangs remember. The tiger admits he once had a brother. Then Kai chokes laughing at the salty stew. The tiger passes him water and drinks from the same rim. Jax drains the cup.",
    "Jax · Refill what you emptied",
    "Leave an empty cup for the next person",
  ],
  [
    "reserve",
    "Beneath the blanket",
    "“We are not a household.” Nobody laughs. Kai wraps half a piece of meat. He goes rigid when the tiger notices.",
    "Leave two more pieces within reach",
    "Take the hidden food and promise more tomorrow",
  ],
  [
    "train",
    "The eastern trail",
    "They can walk away. The hunters already know more about the four lines than the boys do. Kai wants to learn without losing Jax.",
    "Kai · Choose training together",
    "Agree on Jax’s behalf",
  ],
  [
    "terms",
    "Before sunrise",
    "Jax watches the open trail. A meal has bought the tiger a hearing. What does Jax offer?",
    "Jax · Agree temporarily and keep watch",
    "Swear lifelong obedience",
  ],
  [
    "repair",
    "Twelve bone chips",
    "“Boryn.” A name, at last. By morning the boys have made a game of his alarm system. Seven chips moved. Five still stand. Boryn lands a throw beside the eastern gully. Restore every disturbed post.",
    "",
    "",
  ],
  [
    "wheel",
    "The quarry road",
    "Jax lifts a scorched red wheel. Boryn snaps at him, then explains how children marked prisoner convoys so families could find them.",
    "Jax · Replace it exactly where it lay",
    "Keep it for the next game",
  ],
  [
    "privacy",
    "A child’s memorial",
    "Kai could try to learn the owner’s name. He remembers a dream of webs turning into cages.",
    "Kai · Leave the memory alone",
    "Read it because you can",
  ],
  [
    "roots",
    "Routekeepers · Kai",
    "At dusk Boryn hands each boy a spare chip. Find an overlooked refuge where Kai can brace his limbs against both sides.",
    "Mark the crawlspace between roots",
    "Mark the exposed wagon track",
  ],
  [
    "brush",
    "Routekeepers · Jax",
    "Find a second route. A short pressure burst must carry them over the road without closing the way behind them.",
    "Mark the uphill break in the brush",
    "Take the loose shale above Kai’s refuge",
  ],
];
const posts = [
  ["road", "Road", "Boot leather wore this broad hard surface smooth."],
  ["ridge", "Ridge", "The skyline runs along this high spine."],
  ["stream", "Streambed", "Water left round stones and a sour smell."],
  ["tree", "Dead tree", "A hollow trunk sheds bark."],
  ["shale", "Loose shale", "Thin flakes slide beneath your heels."],
  ["wagon", "Wagon track", "Two parallel ruts cut the mud."],
  [
    "gully",
    "Eastern gully",
    "Boryn’s throw split mud in this narrow cut at sunrise.",
  ],
];
export function newCampRun() {
  return {
    phase: "active" as "active" | "defeat" | "complete",
    step: 0,
    actions: [] as string[],
    board: [3, 5, 0, 6, 2, 1, 4],
    moves: 9,
    message: "The northern woods · One night’s shelter",
  };
}
export type CampRun = ReturnType<typeof newCampRun>;
export function campScene(r: CampRun) {
  const [id, place, scene, label, wrong] = scenes[r.step];
  if (id === "repair") {
    const target = r.board.findIndex((chip, i) => chip !== i);
    return {
      place,
      scene:
        scene +
        " " +
        posts[target][2] +
        " Choose the chip to swap into this post.",
      choices: r.board.flatMap((chip, i) =>
        i <= target || chip === i
          ? []
          : [{ id: "swap-" + posts[chip][0], label: posts[chip][1] + " chip" }],
      ),
    };
  }
  const choices = [
    { id, label },
    { id: id + "-risk", label: wrong },
  ];
  return { place, scene, choices: r.step % 2 ? choices.reverse() : choices };
}
export function advanceCamp(r: CampRun, a: string): CampRun {
  if (r.phase !== "active" || !campScene(r).choices.some((c) => c.id === a))
    return r;
  const n = { ...r, actions: [...r.actions, a], message: "" };
  if (a.endsWith("-risk"))
    return {
      ...n,
      phase: "defeat",
      message:
        "The group cannot continue. Reconsider your decision at " +
        scenes[r.step][1] +
        ".",
    };
  if (a.startsWith("swap-")) {
    const board = (n.board = [...r.board]);
    const target = board.findIndex((chip, i) => chip !== i);
    const from = board.findIndex((chip) => "swap-" + posts[chip][0] === a);
    [board[target], board[from]] = [board[from], board[target]];
    n.moves--;
    if (board.some((chip, i) => chip !== i)) {
      if (!n.moves)
        return {
          ...n,
          phase: "defeat",
          message: "Camp breaks with gaps in the alarm line.",
        };
      n.message =
        board[target] === target
          ? "Post restored."
          : "That chip does not match the ground. Check the clue again.";
      return n;
    }
    n.message = "All twelve posts restored before breaking camp.";
  }
  if (++n.step === scenes.length) {
    n.phase = "complete";
    n.message =
      "Boryn inspects both markers. “Good.” Each boy saw a way out that he had missed.";
  }
  return n;
}
export const campComplete = (r: CampRun) => r.phase === "complete";
export function readChapterSevenReceipt(
  value: unknown,
): ChapterSevenReceipt | null {
  const v = value as Partial<ChapterSevenReceipt> | null;
  if (
    v?.ruleset !== CAMP_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length > scenes.length - 1 + newCampRun().moves
  )
    return null;
  let r = newCampRun();
  for (const a of v.actions) {
    const next = advanceCamp(r, a);
    if (next === r) return null;
    r = next;
  }
  return campComplete(r) ? { ruleset: CAMP_RULESET, actions: r.actions } : null;
}
