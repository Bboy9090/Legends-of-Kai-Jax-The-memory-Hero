// Bloodward Ch. 2, PDF pp. 27–36. A nonlethal tactical adaptation.
// This versioned battle contract is separate from legacy adventure/Versus.
export const CHAPTER_TWO_TITLE = "The Other Stray";
export const COURTYARD_RULESET = 1;
const MAX_ACTIONS = 80;
export const COURTYARD_ROSTER = [
  { id: "brask", name: "Brask", maxHealth: 54, damage: 14, target: "kai", tell: "Brask winds up his chain." },
  { id: "tell", name: "Tell", maxHealth: 36, damage: 12, target: "jax", tell: "Tell raises his pipe." },
  { id: "hyena-one", name: "Shelter hyena I", maxHealth: 28, damage: 8, target: "kai", tell: "A hyena rushes Kai." },
  { id: "hyena-two", name: "Shelter hyena II", maxHealth: 28, damage: 8, target: "jax", tell: "A hyena lunges at Jax." },
  { id: "goat", name: "Horned cub", maxHealth: 42, damage: 13, target: "kai", tell: "The horned cub lowers his head." },
] as const;
export type EnemyId = typeof COURTYARD_ROSTER[number]["id"];
export type Hero = "kai" | "jax";
export type BattleAction =
  | { kind: "intervene" | "leave" | "give-statements" }
  | { kind: "kai-strike" | "jax-strike" | "kai-bind" | "jax-counter"; target: EnemyId };
export type ChapterTwoReceipt = { ruleset: typeof COURTYARD_RULESET; actions: BattleAction[] };
export type CourtyardRun = {
  phase: "decision" | "battle" | "aftermath" | "complete" | "defeat";
  kai: number; jax: number;
  enemies: { id: EnemyId; health: number }[];
  turn: number;
  mark: EnemyId | null;
  synchronized: number;
  actions: BattleAction[];
  message: string;
};
export function newCourtyardRun(): CourtyardRun {
  return {
    phase: "decision", kai: 76, jax: 90, enemies: COURTYARD_ROSTER.map(e => ({ id: e.id, health: e.maxHealth })),
    turn: 0, mark: null, synchronized: 0, actions: [],
    message: "Under the service stair, Jax watches five older cubs surround Kai. His fangs answer a warmth he cannot explain.",
  };
}
export function nextCourtyardThreat(run: CourtyardRun) {
  const alive = COURTYARD_ROSTER.filter(e => run.enemies.some(s => s.id === e.id && s.health > 0));
  return alive.length ? alive[run.turn % alive.length] : undefined;
}
function canonicalAction(value: unknown): BattleAction | null {
  if (!value || typeof value !== "object") return null;
  const input = value as { kind?: unknown; target?: unknown };
  if (input.kind === "intervene" || input.kind === "leave" || input.kind === "give-statements") {
    return Object.keys(input).length === 1 ? { kind: input.kind } : null;
  }
  if (input.kind !== "kai-strike" && input.kind !== "jax-strike" && input.kind !== "kai-bind" && input.kind !== "jax-counter") return null;
  const target = COURTYARD_ROSTER.find(e => e.id === input.target)?.id;
  return target && Object.keys(input).length === 2 ? { kind: input.kind, target } : null;
}
export function advanceCourtyard(run: CourtyardRun, input: unknown): CourtyardRun {
  const action = canonicalAction(input);
  if (!action || run.actions.length >= MAX_ACTIONS || run.phase === "complete" || run.phase === "defeat") return run;
  if (run.phase === "decision") {
    if (action.kind !== "intervene" && action.kind !== "leave") return run;
    return { ...run, actions: [...run.actions, action],
      phase: action.kind === "intervene" ? "battle" : "defeat",
      message: action.kind === "intervene" ? "Jax steps into the courtyard. Kai's four dorsal limbs unfold; their fangs begin to resonate." : "Jax walks away. Kai is still surrounded." };
  }
  if (run.phase === "aftermath") {
    if (action.kind !== "give-statements") return run;
    return { ...run, phase: "complete", actions: [...run.actions, action], message: "Ossa keeps their separate accounts and allows them to stay together. The council's judgment lies ahead." };
  }
  if (!("target" in action)) return run;
  const target = run.enemies.find(e => e.id === action.target);
  if (!target || target.health <= 0 || (action.kind === "jax-counter" && run.mark !== target.id)) return run;
  const threat = nextCourtyardThreat(run);
  const sync = action.kind === "jax-counter";
  const bind = action.kind === "kai-bind";
  const damage = sync ? 36 : bind ? 4 : action.kind === "kai-strike" ? 12 : 15;
  // Brask's guarded stance cannot be fully broken by an uncoordinated strike.
  // The finishing paired counter against him teaches the chapter's cooperation mechanic.
  const floor = target.id === "brask" && !sync ? 1 : 0;
  const remaining = Math.max(floor, target.health - damage);
  const enemies = run.enemies.map(e => e.id === target.id ? { ...e, health: remaining } : e);
  const interrupted = threat?.id === target.id && (bind || sync || remaining === 0);
  let kai = run.kai, jax = run.jax;
  if (threat && !interrupted) {
    if (threat.target === "kai") kai = Math.max(0, kai - threat.damage);
    else jax = Math.max(0, jax - threat.damage);
  }
  const actions = [...run.actions, action];
  const synchronized = run.synchronized + (sync ? 1 : 0);
  const defeated = kai === 0 || jax === 0;
  const won = !defeated && enemies.every(e => e.health === 0) && synchronized > 0;
  const phase = defeated ? "defeat" : won ? "aftermath" : actions.length >= MAX_ACTIONS - 1 ? "defeat" : "battle";
  const name = COURTYARD_ROSTER.find(e => e.id === target.id)!.name;
  const pairedMove = target.id === "brask" ? remaining === 0 ? "Jax answers Kai's pain with a brief pressure surge" : "Kai draws the line taut and Jax counters"
    : target.id === "tell" ? "Kai redirects the pipe and Jax counters"
    : target.id === "goat" ? "Kai turns the charge and Jax rebounds from the wall"
    : "Jax follows Kai's opening";
  const move = sync ? pairedMove : bind ? "Kai catches an opening with silk" : action.kind === "kai-strike" ? "Kai strikes" : "Jax strikes";
  const response = threat ? interrupted ? " The incoming attack is interrupted." : ` ${threat.name} hits ${threat.target === "kai" ? "Kai" : "Jax"} for ${threat.damage}.` : "";
  return { ...run, phase, kai, jax, enemies, turn: run.turn + 1, actions, synchronized,
    mark: bind && remaining > 0 && phase === "battle" ? target.id : null,
    message: defeated ? "One of the cubs cannot keep fighting. The courtyard encounter is lost."
      : won ? "All five opponents are subdued. Kai and Jax stand together as the adults arrive."
      : phase === "defeat" ? "The encounter timed out before the courtyard was secured."
      : `${move}: ${name} loses ${target.health - remaining} stamina.${response}` };
}
export function readChapterTwoReceipt(value: unknown): ChapterTwoReceipt | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { ruleset?: unknown; actions?: unknown };
  if (raw.ruleset !== COURTYARD_RULESET || !Array.isArray(raw.actions) || raw.actions.length > MAX_ACTIONS) return null;
  let run = newCourtyardRun();
  for (const action of raw.actions) {
    const next = advanceCourtyard(run, action);
    if (next === run) return null;
    run = next;
  }
  return run.phase === "complete" ? { ruleset: COURTYARD_RULESET, actions: run.actions } : null;
}
