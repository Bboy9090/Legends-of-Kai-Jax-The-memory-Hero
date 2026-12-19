export const CHAPTER_FOURTEEN_TITLE = 'Eight Limbs, No Mercy';
export const TRAINING_RULESET = 'bloodward-training-v1';

export type TrainingAction = string;
export type TrainingReceipt = { ruleset: typeof TRAINING_RULESET; actions: TrainingAction[] };
export type ChapterFourteenReceipt = TrainingReceipt;

type LimbRole = 'folded' | 'anchor' | 'shield' | 'catch';
type LimbRoles = [LimbRole, LimbRole, LimbRole, LimbRole];
type Choice = { id: TrainingAction; label: string };
type Scene = { place: string; scene: string; choices: Choice[] };
type Phase = 'active' | 'complete' | 'left' | 'defeat';

export interface TrainingRun {
  step: number;
  phase: Phase;
  actions: TrainingAction[];
  message: string;
  drill: {
    chains: number; markers: number; jaxClipped: boolean; appealDenied: boolean;
    jaxBurstDisrupted: boolean; kaiInjured: boolean; stopIgnored: boolean; jaxSupported: boolean;
    limbs: LimbRoles; memoryPressure: boolean; stopped: boolean;
  };
  repair: {
    instructorFailure: boolean; sessionsTransferred: number; doctrineAcknowledged: boolean;
    springRemoved: boolean; visibleSignals: boolean; endedForDay: boolean;
    loftAvailable: boolean; vennAdvice: boolean; publicAdmission: boolean;
  };
  yard: {
    noWinner: boolean; sharedLoad: boolean; permissionAsked: boolean; webConsent: 'refused' | null;
    alternative: boolean; stopCalled: boolean; halted: boolean; resumed: boolean; crossed: number;
  };
  rescue: {
    historyHeard: boolean; studentTerms: boolean; testedBeam: number; limbsDistributing: number;
    jaxAnchors: boolean; borynFreed: boolean; allSafe: boolean; law: string | null;
  };
  evidence: {
    springGivenToNemi: boolean; objectScope: 'spring-only' | null; contextRecorded: boolean;
    blocksRescued: number; tableMoved: boolean; tableLimbs: number; lesson: string | null;
  };
}

const choice = (id: TrainingAction, label: string): Choice => ({ id, label });
const makeScene = (place: string, scene: string, id: TrainingAction, label: string, ...alternatives: Choice[]): Scene =>
  ({ place, scene, choices: [choice(id, label), ...alternatives] });
const leave = choice('leave', 'Leave the sequence without a new chapter receipt');
const law = 'NO MERCY IS NOT THE SAME AS NO WEAKNESS.';
const lesson = 'A SYSTEM CAN LOOK COMPLETE WHILE HIDING AN UNUSED ROUTE.';
const roles: LimbRoles = ['anchor', 'anchor', 'shield', 'catch'];

// Bloodward manuscript PDF pp. 155–165, printed pp. 151–161.
// The opening injury and ignored stop are narrated wrongdoing, not a player
// achievement. The rescue and spring removal are revisited retrospectively in
// the manuscript; each is counted once here. The four separately assigned roles
// represent the existing dorsal limbs, not new limbs, a power unlock or mastery.
// The slot order is a game interaction abstraction, not new anatomical canon.
const scenes: readonly Scene[] = [
  makeScene('Bloodward Loft · Training chains',
    'With school closed for two days, Boryn sets twelve weighted chains with bells and three clay markers. Kai has four dorsal limbs folded under his modified jacket. Jax’s bruised shoulder has not healed fully.',
    'inspect-chains', 'Inspect the twelve chains and three markers'),
  makeScene('Jax’s first attempt',
    'The moving chains change each other’s arcs. Jax crosses two seams before a weight clips his hip. Kai pulls him clear with a thread. Boryn declares the exercise individual only after they have begun.',
    'jax-first-crossing', 'Record the interrupted crossing'),
  makeScene('The changed rule',
    'Kai invokes the wall law and requests an immediate appeal: the requirement changed after movement began. Boryn denies the appeal. The law has not failed; the instructor has failed to observe it.',
    'appeal-changed-rule', 'Kai · Appeal the rule changed mid-drill',
    choice('demand-obedience', 'Treat the instructor’s changed rule as beyond question')),
  makeScene('A displacement has consequences',
    'Jax tries a short displacement burst. The pressure shifts four chain arcs; one catches his ankle and another heads toward his skull. This is not a speed upgrade.',
    'jax-displacement', 'Jax · Recognize the disrupted burst'),
  makeScene('Protection is not failure',
    'Kai’s upper right limb blocks the approaching weight. The impact bruises the chitin and strains his shoulder. Boryn again calls for a restart and repeats an old doctrine that treats care as weakness.',
    'kai-blocks', 'Kai · Protect Jax and acknowledge the injury'),
  makeScene('A stop call must be honored',
    'Boryn accelerates the chains. Kai calls stop. Boryn holds the lever and dismisses the fear. This violation is already occurring; the boys are entitled to end the drill.',
    'kai-stop', 'Kai · Insist on the stop call',
    choice('ignore-stop', 'Accept continuing the drill despite the stop call')),
  makeScene('Jax’s independent refusal',
    'Jax steps beside Kai and repeats that Kai called stop. Boryn recalls how Vharok punished him and Borax for showing mercy. The chains are still moving.',
    'jax-supports-stop', 'Jax · Support Kai’s stop without surrendering his own voice'),
  makeScene('Four independent dorsal limbs · First anchor',
    'Kai releases his folded dorsal limbs to protect both of them. Two must anchor him into the mats; the exercise is ending, not becoming a test of endurance.',
    'anchor-first', 'Kai · Anchor one dorsal limb into the mat'),
  makeScene('Four independent dorsal limbs · Second anchor',
    'The first anchor is holding. A separate second limb establishes a second support point while two remain free.',
    'anchor-second', 'Kai · Plant a second, independent anchor'),
  makeScene('Four independent dorsal limbs · Shield',
    'The two anchored limbs remain planted. The third dorsal limb shields Jax rather than striking Boryn.',
    'shield-jax', 'Kai · Use a third limb to shield Jax'),
  makeScene('Four independent dorsal limbs · Catch',
    'Kai catches a chain with the remaining limb. Violet threads reach old dents and marks in the loft. Memory pressure confronts Boryn with how the boys see him; this troubling pressure is not a new mind-reading permission or an ability unlock.',
    'catch-chain', 'Kai · Catch the chain with the fourth limb and repeat stop'),
  makeScene('The lever is released',
    'Boryn finally releases the lever. The chains slow. Nobody moves to resume the drill.',
    'release-lever', 'Boryn · Release the lever and end the motion'),
  makeScene('The instructor names his failure',
    'Boryn writes that the instructor ignored a stop call. This is his failure, not a consequence earned by the boys.',
    'name-failure', 'Boryn · Record the ignored stop call'),
  makeScene('Authority changes hands',
    'Boryn forfeits control of the next three sessions. Students set the drills and may end them without appeal. The transfer is a consequence, not a claim all three sessions have already happened.',
    'transfer-sessions', 'Transfer control of the next three sessions to the students'),
  makeScene('The old doctrine',
    'Boryn admits his training treated care as weakness and that it made him dangerous, not strong enough to protect what mattered. Jax does not accept danger as an answer to whether the method worked.',
    'explain-doctrine', 'Boryn · Admit the harm without defending the method'),
  makeScene('Done for today',
    'Kai ends the session. The brothers leave through the roof hatch. His injury and their fear are not erased by the admission.',
    'end-day', 'Kai · Close the session for the day'),
  makeScene('Change the mechanism',
    'Boryn dismantles the lever, removes its undisclosed acceleration spring, pads the west column, and replaces bells with visible cloth signals. The chapter later revisits these repairs in public; the spring is removed once.',
    'repair-mechanism', 'Record the removed spring and visible signals'),
  makeScene('Auntie Venn’s question',
    'Venn asks what repairs being frightened at home, beyond repairing the training equipment. She urges Boryn to stay present when someone is angry rather than turn their hurt into a mechanical problem.',
    'hear-venn', 'Boryn · Hear Venn’s distinction between procedure and repair'),
  makeScene('The loft remains available',
    'The boys return after dark having eaten at Venn’s bakery. Kai’s shoulder is wrapped. Boryn stands clear of the door and promises no training until they request it. Jax proposes Boryn become a padded rescue weight.',
    'preserve-loft-choice', 'Preserve both students’ power to request or decline training'),
  makeScene('Ashblock sparring yard · Public accountability',
    'Kett, a scarred boar, recognizes Boryn. Jax tells the yard Boryn violated stop; Boryn stays and admits it. Jax recalls the rescue-weight drill, whose details are revisited later in the chapter.',
    'public-admission', 'Boryn · Confirm the failure publicly'),
  makeScene('Kett’s crossing drill',
    'Three participants must cross swinging pads, low rails and weighted doors. No winner, no abandoned participant. Boryn participates rather than instructing.',
    'no-winner', 'Accept the collective crossing objective'),
  makeScene('First door · Shared load',
    'Boryn’s shoulder remains damaged. Kai questions whether being strongest makes him the best choice for the heavy position. Jax steps under the other side.',
    'shared-load', 'Jax · Share the load with Boryn'),
  makeScene('Second obstacle · Ask',
    'Kai could solve the obstacle using his limbs alone. He asks before putting a web around Jax’s waist. Permission is awaited, not presumed.',
    'ask-before-web', 'Kai · Ask Jax before webbing his waist'),
  makeScene('Second obstacle · Jax decides',
    'Jax says no. His refusal is an independent decision; the team cannot overrule it for a faster crossing.',
    'jax-refuses-web', 'Jax · Refuse the web',
    choice('force-web', 'Web Jax anyway to save time')),
  makeScene('Second obstacle · Another method',
    'They choose another method. It takes longer. The manuscript does not specify the precise maneuver; no new traversal skill is granted.',
    'find-alternative', 'Continue by a method that respects Jax’s refusal'),
  makeScene('Third obstacle · Pressure near a gate',
    'Jax feels blue pressure rising too fast near a closed gate. He calls stop before a burst. The goal remains reaching the far line together.',
    'jax-stop', 'Jax · Call stop'),
  makeScene('Third obstacle · Immediate halt',
    'Everything stops; Boryn stops first. Nobody argues with Jax or treats the safety boundary as wasted time.',
    'halt-immediately', 'Boryn · Stop immediately; keep the drill halted'),
  makeScene('Third obstacle · Await Jax',
    'The crossing does not resume until Jax explicitly says continue. There is no new control over the pressure and no shortcut through his refusal.',
    'jax-continue', 'Jax · Choose when to continue',
    choice('continue-without-jax', 'Resume before Jax gives the signal')),
  makeScene('The far line',
    'All three cross together. Kett notes they are slow and alive. The result is measured in people reaching safety, not a speed award or combat rank.',
    'cross-together', 'Confirm Kai, Jax and Boryn reached the far line'),
  makeScene('The bells · An earlier history',
    'Boryn cannot sleep. In White Ravine Vharok used misleading bells, and young Boryn and Borax learned to rely on each other. Jax tells Boryn that both brothers were frightened by him; surviving does not vindicate coercion.',
    'hear-history', 'Jax · Tell Boryn the effect of his behavior; hear his account'),
  makeScene('Practice after an apology',
    'Jax sets terms: students control the drill, stop is immediate, the plan may change if danger changes, and the goal is to get everyone out. Boryn recognizes his instinct to refuse and accepts.',
    'terms-of-practice', 'Confirm the student-controlled rescue terms'),
  makeScene('Fallen-beam simulation · Before lifting',
    'Boryn lies under the padded simulation. The boys discuss options and test the beam twice. Boryn tries to advise them, and Jax points to the wall law; the students retain control.',
    'test-beam', 'Test the beam twice before committing to the lift',
    choice('rush-beam', 'Rush the lift to prove strength')),
  makeScene('Fallen-beam simulation · Distribute load',
    'Kai uses his four existing dorsal limbs to distribute the simulated load. The technique stays limited to this bounded practice; no general strength increase or new ability is earned.',
    'distribute-four-limbs', 'Kai · Distribute the load across all four separate limbs'),
  makeScene('Fallen-beam simulation · Separate route',
    'Jax moves between anchor points instead of sprinting ahead. His contribution remains separate from Kai’s work.',
    'jax-anchor-route', 'Jax · Move between the anchor points'),
  makeScene('Fallen-beam simulation · Get everyone out',
    'The boys free Boryn without striking a chain or sacrificing either rescuer. His observation changes: attachment adds objectives, and also strength, information and reasons to survive.',
    'free-boryn', 'Complete the simulated rescue with all three safe'),
  makeScene('A new line on the law wall',
    'Kai records that refusing mercy is not the same as refusing weakness. Boryn reads the new line twice.',
    'record-law', 'Kai · Add the lesson to the wall'),
  makeScene('The spring becomes evidence',
    'Boryn makes the repairs visible, including the shortened dangerous arc and floor marks. He offers the old spring to Kai without an obligation to keep it. Kai chooses to give it to Nemi instead.',
    'donate-spring', 'Kai · Give the spring to Nemi as evidence'),
  makeScene('Evidence with context',
    'Nemi displays the spring in a clear box. Jax adds an annotation. Boryn leaves it and supplies the drill, ignored stop and procedure revision as context. Removing the evidence would not remove the harm.',
    'contextualize-evidence', 'Boryn · Preserve the evidence and record its context'),
  makeScene('Consent has scope',
    'Hollen asks whether Kai gets to decide. Kai clarifies that he chose to give Nemi this object, not permission to use every story about him. The evidence remains displayed.',
    'object-scope', 'Kai · Limit permission to this object'),
  makeScene('School rescue course · The unused route',
    'Students must move six wooden blocks representing injured civilians across the classroom without entering red zones. The existing routes are poor. Kai notices the table can move if the students agree.',
    'move-table', 'Make a collective decision to move the table'),
  makeScene('School rescue course · Stabilize',
    'An unmarked corridor appears beneath the table. Kai uses two of his four dorsal limbs to stabilize it as smaller students pass beneath with the blocks.',
    'stabilize-table', 'Kai · Stabilize the table with two limbs'),
  makeScene('School rescue course · Six blocks',
    'Hollen carries the final block. The students rescue all six simulated civilians collectively; they have not defeated the Covenant or changed bloodline status.',
    'rescue-six', 'Confirm six blocks delivered through the safe route'),
  makeScene('A system with an unused route',
    'Nemi writes that a system can appear complete while hiding an unused route. Kai considers Covenant, Boryn, school and household systems: can people within them still move the table?',
    'finish-lesson', 'Close on the lesson without claiming mastery',
    choice('claim-mastery', 'Declare unlimited limb mastery or fused abilities earned')),
];

export function newTrainingRun(): TrainingRun {
  return {
    step: 0, phase: 'active', actions: [], message: 'Protection is not failure. A stop call must be honored.',
    drill: { chains: 0, markers: 0, jaxClipped: false, appealDenied: false,
      jaxBurstDisrupted: false, kaiInjured: false, stopIgnored: false, jaxSupported: false,
      limbs: ['folded', 'folded', 'folded', 'folded'], memoryPressure: false, stopped: false },
    repair: { instructorFailure: false, sessionsTransferred: 0, doctrineAcknowledged: false,
      springRemoved: false, visibleSignals: false, endedForDay: false, loftAvailable: false,
      vennAdvice: false, publicAdmission: false },
    yard: { noWinner: false, sharedLoad: false, permissionAsked: false, webConsent: null,
      alternative: false, stopCalled: false, halted: false, resumed: false, crossed: 0 },
    rescue: { historyHeard: false, studentTerms: false, testedBeam: 0, limbsDistributing: 0,
      jaxAnchors: false, borynFreed: false, allSafe: false, law: null },
    evidence: { springGivenToNemi: false, objectScope: null, contextRecorded: false,
      blocksRescued: 0, tableMoved: false, tableLimbs: 0, lesson: null },
  };
}

export function trainingScene(run: TrainingRun): Scene {
  const scene = run.phase === 'active' ? scenes[run.step] : undefined;
  return scene ? { ...scene, choices: [...scene.choices.map((c) => ({ ...c })), { ...leave }] } :
    { place: '', scene: '', choices: [] };
}

const unsafe = new Set(['demand-obedience', 'ignore-stop', 'force-web', 'continue-without-jax', 'rush-beam', 'claim-mastery']);
const sameRoles = (actual: LimbRoles, expected: LimbRoles): boolean =>
  actual.length === 4 && actual.every((role, index) => role === expected[index]);

function settled(r: TrainingRun): boolean {
  const { drill: d, repair: p, yard: y, rescue: s, evidence: e } = r;
  return d.chains === 12 && d.markers === 3 && d.jaxClipped && d.appealDenied &&
    d.jaxBurstDisrupted && d.kaiInjured && d.stopIgnored && d.jaxSupported && sameRoles(d.limbs, roles) &&
    d.memoryPressure && d.stopped &&
    p.instructorFailure && p.sessionsTransferred === 3 && p.doctrineAcknowledged &&
    p.springRemoved && p.visibleSignals && p.endedForDay && p.loftAvailable && p.vennAdvice && p.publicAdmission &&
    y.noWinner && y.sharedLoad && y.permissionAsked && y.webConsent === 'refused' && y.alternative &&
    y.stopCalled && y.halted && y.resumed && y.crossed === 3 &&
    s.historyHeard && s.studentTerms && s.testedBeam === 2 && s.limbsDistributing === 4 &&
    s.jaxAnchors && s.borynFreed && s.allSafe && s.law === law &&
    e.springGivenToNemi && e.contextRecorded && e.objectScope === 'spring-only' &&
    e.tableMoved && e.tableLimbs === 2 && e.blocksRescued === 6 && e.lesson === lesson;
}

export function advanceTraining(r: TrainingRun, action: TrainingAction): TrainingRun {
  if (typeof action !== 'string' || r.phase !== 'active' || r.actions.includes(action) ||
      !trainingScene(r).choices.some((c) => c.id === action)) return r;
  const next: TrainingRun = { ...r, actions: [...r.actions, action], message: '' };
  if (action === 'leave') return { ...next, phase: 'left', message: 'The sequence has ended. This attempt earns no new chapter receipt.' };
  if (unsafe.has(action)) return { ...next, phase: 'defeat', message: 'That choice violates the training boundaries or claims unearned mastery. No new chapter receipt was earned.' };

  switch (action) {
    case 'inspect-chains':
      next.drill = { ...r.drill, chains: 12, markers: 3 }; break;
    case 'jax-first-crossing':
      if (r.drill.chains !== 12 || r.drill.markers !== 3) return r;
      next.drill = { ...r.drill, jaxClipped: true }; break;
    case 'appeal-changed-rule':
      if (!r.drill.jaxClipped) return r;
      next.drill = { ...r.drill, appealDenied: true }; break;
    case 'jax-displacement':
      if (!r.drill.appealDenied) return r;
      next.drill = { ...r.drill, jaxBurstDisrupted: true }; break;
    case 'kai-blocks':
      if (!r.drill.jaxBurstDisrupted) return r;
      next.drill = { ...r.drill, kaiInjured: true }; break;
    case 'kai-stop':
      if (!r.drill.kaiInjured) return r;
      next.drill = { ...r.drill, stopIgnored: true }; break;
    case 'jax-supports-stop':
      if (!r.drill.stopIgnored) return r;
      next.drill = { ...r.drill, jaxSupported: true }; break;
    case 'anchor-first':
      if (!r.drill.jaxSupported || !sameRoles(r.drill.limbs, ['folded', 'folded', 'folded', 'folded'])) return r;
      next.drill = { ...r.drill, limbs: ['anchor', 'folded', 'folded', 'folded'] }; break;
    case 'anchor-second':
      if (!sameRoles(r.drill.limbs, ['anchor', 'folded', 'folded', 'folded'])) return r;
      next.drill = { ...r.drill, limbs: ['anchor', 'anchor', 'folded', 'folded'] }; break;
    case 'shield-jax':
      if (!sameRoles(r.drill.limbs, ['anchor', 'anchor', 'folded', 'folded'])) return r;
      next.drill = { ...r.drill, limbs: ['anchor', 'anchor', 'shield', 'folded'] }; break;
    case 'catch-chain':
      if (!sameRoles(r.drill.limbs, ['anchor', 'anchor', 'shield', 'folded'])) return r;
      next.drill = { ...r.drill, limbs: [...roles], memoryPressure: true }; break;
    case 'release-lever':
      if (!r.drill.stopIgnored || !r.drill.memoryPressure || !sameRoles(r.drill.limbs, roles)) return r;
      next.drill = { ...r.drill, stopped: true }; break;
    case 'name-failure':
      if (!r.drill.stopped || !r.drill.stopIgnored) return r;
      next.repair = { ...r.repair, instructorFailure: true }; break;
    case 'transfer-sessions':
      if (!r.repair.instructorFailure) return r;
      next.repair = { ...r.repair, sessionsTransferred: 3 }; break;
    case 'explain-doctrine':
      if (r.repair.sessionsTransferred !== 3) return r;
      next.repair = { ...r.repair, doctrineAcknowledged: true }; break;
    case 'end-day':
      if (!r.repair.doctrineAcknowledged || !r.drill.stopped) return r;
      next.repair = { ...r.repair, endedForDay: true }; break;
    case 'repair-mechanism':
      if (!r.repair.endedForDay) return r;
      next.repair = { ...r.repair, springRemoved: true, visibleSignals: true }; break;
    case 'hear-venn':
      if (!r.repair.springRemoved || !r.repair.visibleSignals) return r;
      next.repair = { ...r.repair, vennAdvice: true }; break;
    case 'preserve-loft-choice':
      if (!r.repair.vennAdvice || r.repair.sessionsTransferred !== 3) return r;
      next.repair = { ...r.repair, loftAvailable: true }; break;
    case 'public-admission':
      if (!r.repair.instructorFailure || !r.repair.loftAvailable) return r;
      next.repair = { ...r.repair, publicAdmission: true }; break;
    case 'no-winner':
      if (!r.repair.publicAdmission) return r;
      next.yard = { ...r.yard, noWinner: true }; break;
    case 'shared-load':
      if (!r.yard.noWinner) return r;
      next.yard = { ...r.yard, sharedLoad: true }; break;
    case 'ask-before-web':
      if (!r.yard.sharedLoad) return r;
      next.yard = { ...r.yard, permissionAsked: true }; break;
    case 'jax-refuses-web':
      if (!r.yard.permissionAsked) return r;
      next.yard = { ...r.yard, webConsent: 'refused' }; break;
    case 'find-alternative':
      if (r.yard.webConsent !== 'refused') return r;
      next.yard = { ...r.yard, alternative: true }; break;
    case 'jax-stop':
      if (!r.yard.alternative || r.yard.webConsent !== 'refused') return r;
      next.yard = { ...r.yard, stopCalled: true }; break;
    case 'halt-immediately':
      if (!r.yard.stopCalled) return r;
      next.yard = { ...r.yard, halted: true }; break;
    case 'jax-continue':
      if (!r.yard.stopCalled || !r.yard.halted) return r;
      next.yard = { ...r.yard, resumed: true }; break;
    case 'cross-together':
      if (!r.yard.resumed || !r.yard.halted || !r.yard.alternative ||
          r.yard.webConsent !== 'refused' || !r.yard.sharedLoad) return r;
      next.yard = { ...r.yard, crossed: 3 }; break;
    case 'hear-history':
      if (r.yard.crossed !== 3) return r;
      next.rescue = { ...r.rescue, historyHeard: true }; break;
    case 'terms-of-practice':
      if (!r.rescue.historyHeard || r.repair.sessionsTransferred !== 3) return r;
      next.rescue = { ...r.rescue, studentTerms: true }; break;
    case 'test-beam':
      if (!r.rescue.studentTerms) return r;
      next.rescue = { ...r.rescue, testedBeam: 2 }; break;
    case 'distribute-four-limbs':
      if (r.rescue.testedBeam !== 2 || !sameRoles(r.drill.limbs, roles)) return r;
      next.rescue = { ...r.rescue, limbsDistributing: 4 }; break;
    case 'jax-anchor-route':
      if (r.rescue.limbsDistributing !== 4) return r;
      next.rescue = { ...r.rescue, jaxAnchors: true }; break;
    case 'free-boryn':
      if (r.rescue.testedBeam !== 2 || r.rescue.limbsDistributing !== 4 || !r.rescue.jaxAnchors) return r;
      next.rescue = { ...r.rescue, borynFreed: true, allSafe: true }; break;
    case 'record-law':
      if (!r.rescue.borynFreed || !r.rescue.allSafe) return r;
      next.rescue = { ...r.rescue, law }; break;
    case 'donate-spring':
      if (r.rescue.law !== law || !r.repair.springRemoved) return r;
      next.evidence = { ...r.evidence, springGivenToNemi: true }; break;
    case 'contextualize-evidence':
      if (!r.evidence.springGivenToNemi || !r.repair.publicAdmission) return r;
      next.evidence = { ...r.evidence, contextRecorded: true }; break;
    case 'object-scope':
      if (!r.evidence.contextRecorded) return r;
      next.evidence = { ...r.evidence, objectScope: 'spring-only' }; break;
    case 'move-table':
      if (r.evidence.objectScope !== 'spring-only') return r;
      next.evidence = { ...r.evidence, tableMoved: true }; break;
    case 'stabilize-table':
      if (!r.evidence.tableMoved || r.rescue.limbsDistributing !== 4) return r;
      next.evidence = { ...r.evidence, tableLimbs: 2 }; break;
    case 'rescue-six':
      if (!r.evidence.tableMoved || r.evidence.tableLimbs !== 2) return r;
      next.evidence = { ...r.evidence, blocksRescued: 6 }; break;
    case 'finish-lesson':
      next.evidence = { ...r.evidence, lesson };
      if (!settled(next)) return { ...next, phase: 'defeat', message: 'The training sequence is incomplete. No chapter receipt was earned.' };
      next.phase = 'complete';
      next.message = 'Four existing dorsal limbs served distinct protective roles. Jax’s refusal and stop were respected. All three crossed safely, and the class rescued six simulated civilians. Repair continues through behavior, not a claim of mastery.';
      break;
    default: return r;
  }
  return { ...next, step: next.step + 1 };
}

export const trainingComplete = (r: TrainingRun): boolean =>
  r.phase === 'complete' && r.step === scenes.length && r.actions.length === scenes.length &&
  r.actions.every((action, index) => action === scenes[index].choices[0].id) && settled(r);

export function readChapterFourteenReceipt(value: unknown): TrainingReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<TrainingReceipt>;
  if (v.ruleset !== TRAINING_RULESET || !Array.isArray(v.actions) || v.actions.length !== scenes.length) return null;
  let run = newTrainingRun();
  for (const action of v.actions) {
    const next = advanceTraining(run, action);
    if (next === run || next.actions.length !== run.actions.length + 1 || next.phase === 'left' || next.phase === 'defeat') return null;
    run = next;
  }
  return trainingComplete(run) ? { ruleset: TRAINING_RULESET, actions: [...run.actions] } : null;
}

export const validateTrainingReceipt = readChapterFourteenReceipt;

export function trainingReceipt(run: TrainingRun): TrainingReceipt | null {
  return trainingComplete(run) ? readChapterFourteenReceipt({ ruleset: TRAINING_RULESET, actions: run.actions }) : null;
}
