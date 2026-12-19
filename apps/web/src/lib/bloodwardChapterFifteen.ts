export const CHAPTER_FIFTEEN_TITLE = "Kai's Hidden Arms";
export const HIDDEN_ARMS_RULESET = 'bloodward-hidden-arms-v1';

export type HiddenArmsAction = string;
export type ChapterFifteenReceipt = { ruleset: typeof HIDDEN_ARMS_RULESET; actions: HiddenArmsAction[] };
export type HiddenArmsReceipt = ChapterFifteenReceipt;

type Choice = { id: HiddenArmsAction; label: string };
type Scene = { place: string; scene: string; choices: Choice[] };
type Phase = 'active' | 'complete' | 'left' | 'defeat';
type StairRole = 'folded' | 'rail-anchor' | 'stone-anchor' | 'beam-support' | 'senn-support';
type EvacuationRole = 'unassigned' | 'ceiling-brace' | 'dummy-shoulders' | 'medicine-and-identity' | 'door-frame';
type Four<T> = [T, T, T, T];

export interface HiddenArmsRun {
  step: number;
  phase: Phase;
  actions: HiddenArmsAction[];
  message: string;
  garment: {
    schoolSuspended: boolean; privateFitting: boolean; consent: boolean; measured: number;
    options: number; selected: 'concealed' | 'open' | null; openKept: boolean;
  };
  stairwell: {
    green: boolean; pressure: boolean; trigger: 'memory' | null; limbs: Four<StairRole>;
    handOffered: boolean; jaxRescued: boolean; nemiCleared: boolean; beamLowered: boolean;
    touchBoundary: boolean; blameRejected: boolean; included: boolean;
  };
  care: {
    examDeferred: boolean; lensCovered: boolean; voluntaryExam: boolean;
    assessment: 'stress-swelling-no-fracture' | null; dualInheritance: boolean; releaseSeams: boolean;
  };
  drill: {
    eggAttempts: number; eggsSurvived: number; heatError: boolean; windError: boolean;
    consent: 'light' | null; reflexTrigger: 'fear' | null; recalled: boolean;
    again: boolean; beads: boolean; beadRecovered: boolean; independentLimbs: number; keptBead: boolean;
  };
  visibility: {
    trigger: 'voluntary' | null; heldObjects: number; disclosure: boolean;
    openMarket: boolean; ordinaryRefusal: boolean;
  };
  evacuation: {
    cards: number; readDoor: boolean; limbs: Four<EvacuationRole>; jaxPulses: boolean; hollenLegs: boolean;
    firstExit: boolean; carrierMissed: boolean; secondHollen: boolean; secondJax: boolean;
    secondKai: boolean; secondExit: boolean; secondsFaster: number | null;
  };
  tailor: {
    declinedCompany: boolean; wingCoat: boolean; ringGift: boolean; ringWorn: boolean; cardShuffleFailed: boolean;
  };
}

const choice = (id: HiddenArmsAction, label: string): Choice => ({ id, label });
const makeScene = (place: string, scene: string, id: HiddenArmsAction, label: string, ...alternatives: Choice[]): Scene =>
  ({ place, scene, choices: [choice(id, label), ...alternatives] });
const leave = choice('leave', 'Leave the sequence without a new chapter receipt');
const stairRoles: Four<StairRole> = ['rail-anchor', 'stone-anchor', 'beam-support', 'senn-support'];
const evacRoles: Four<EvacuationRole> = ['ceiling-brace', 'dummy-shoulders', 'medicine-and-identity', 'door-frame'];

// Bloodward manuscript PDF pp. 166–178, printed pp. 162–174.
// Scene decisions preserve the manuscript's limits. Automatic responses are
// observed, not player-selected new powers. The four role slots record distinct
// historical tasks, not a new anatomical assignment or live physics. Garments,
// gifts, injuries, and timed exercises are narrative-only; no global stats,
// new rig, entitlement, combat upgrade or fusion are awarded.
const scenes: readonly Scene[] = [
  makeScene('Ashblock Civic reopens',
    'Protest banners surround the school. The relay is gone, but the suspension of the labor transfer program is not proof that it has ended. Nemi explains the distinction; Jax records it in his workbook.',
    'reopen-school', 'Acknowledge that suspension is temporary'),
  makeScene('Siva’s shop · Private fitting',
    'Auntie Venn introduced Siva, an elderly spider-kin tailor with two natural arms and six mechanical sewing tools. The door is locked, the curtains drawn and Kai stands behind a screen. Boryn stays in the front room because he has not been invited behind the screen.',
    'private-fitting', 'Arrange privacy before fitting'),
  makeScene('Permission to unfold',
    'Siva waits for Kai to agree. Only with his permission do all four existing dorsal limbs open for examination of the jacket seams.',
    'unfold-for-siva', 'Kai · Agree to unfold for Siva',
    choice('force-unfold', 'Unfold the limbs without Kai’s permission')),
  makeScene('The seams follow the body',
    'Siva measures the range of each of the four limbs and corrects the independent openings. The upper arcs and lower braces reveal a deliberate shape: violet shell crossed by ember light. Siva makes three garments for privacy, readiness and pride.',
    'review-limb-ranges', 'Review four measurements and three garment purposes'),
  makeScene('Choose privacy',
    'Kai selects the concealed jacket for school. Privacy is a choice, not an admission of shame.',
    'choose-concealed', 'Kai · Choose the concealed school jacket'),
  makeScene('Preserve the other choice',
    'The quick-release garment serves readiness. The open one serves pride, with the joints deliberately framed and a split cape. Kai carries the open jacket home. These are narrative garment choices, not newly modeled or equipped game assets.',
    'retain-open', 'Keep the open jacket available by choice'),
  makeScene('Eastern stairwell · Provocation',
    'Hollen demands Kai display the limbs. Jax steps forward; Kai calls the situation green and catches Jax’s sleeve. Nemi prevents escalation. Neither brother needs to prove himself by fighting.',
    'deescalate-hollen', 'Kai · Keep the situation green',
    choice('escalate-hollen', 'Escalate the school confrontation to red')),
  makeScene('Old danger in the wall',
    'Keeping the limbs folded makes Kai’s balance and effort worse. He senses traces of old panic in brick and his lower pair twitches. The danger response is not a deliberate move or authorization to read other people.',
    'memory-danger', 'Observe the involuntary memory pressure'),
  makeScene('The broken beam · Automatic release',
    'A rotten beam cracks beneath Senn. Before Kai can decide, all four dorsal limbs release through the jacket: one anchors to the rail, one reaches stone through the plaster, and the lower pair together catch the beam and support Senn by its wood. Protection and preservation act together. This is an unchosen emergency response.',
    'involuntary-unfold', 'Record the four distinct protective responses'),
  makeScene('An offered hand',
    'Kai is suspended across the gap, the four limbs holding different loads. He asks Senn to look at him and offers an ordinary hand. She reaches for it.',
    'offer-hand', 'Kai · Offer Senn his free hand'),
  makeScene('Jax reaches Senn',
    'Jax crosses the stable beam and pulls Senn toward the landing. His decision and movement are separate from Kai’s four-limb support.',
    'jax-reaches', 'Jax · Bring Senn toward the landing'),
  makeScene('Nemi clears space',
    'Nemi moves the other students back while Jax brings Senn to safety. Preventing further danger is a collective action.',
    'nemi-clears-class', 'Nemi · Move the class away'),
  makeScene('Lower the broken section',
    'Only after the rescue and clearance does Kai guide the broken section down against the wall below. No extra limbs, strength upgrade or invulnerability follow.',
    'lower-beam', 'Kai · Lower the beam after Senn is safe'),
  makeScene('Ask before touching',
    'Senn touches a warm plate with a finger. Kai folds it away and asks her to obtain permission next time. She withdraws her hand and apologizes. The rescue does not waive his bodily boundaries.',
    'ask-before-touch', 'Acknowledge and respect Kai’s request',
    choice('authorize-touch', 'Assume the rescue gave everyone permission to touch Kai')),
  makeScene('The cause was rot',
    'Hollen blames the limbs for the collapse. Nemi identifies the exposed rot; Senn speaks for herself. Kai states that his body does not require Hollen’s agreement and restrains escalation again.',
    'reject-blame', 'Reject the false accusation without violence'),
  makeScene('Midday · Ordinary inclusion',
    'Senn sits beside Kai, trades food, complains about arithmetic and shares how mole families mark underground routes by scent. Being included without scrutiny matters; it is not an award for saving her.',
    'lunch', 'Share lunch without demanding an explanation'),
  makeScene('The public courtyard',
    'Boryn asks about pain and requests permission to examine Kai’s shoulder and lower left hinge. Kai answers that the examination should take place at home. Boryn agrees immediately without asking him to conceal the limbs.',
    'defer-exam', 'Kai · Defer the examination until home',
    choice('public-exam', 'Examine Kai in front of the watching students')),
  makeScene('The walk home',
    'Ashblock notices the four limbs. A Covenant poster attempts to scan Kai’s silhouette. Jax throws his jacket over the lens while passing, a separate protective action rather than a new technical ability.',
    'jax-shields-lens', 'Jax · Cover the lens'),
  makeScene('At home · Voluntary examination',
    'At the loft, Boryn waits for Kai to unfold the limbs voluntarily. The manuscript describes stress swelling of the lower left hinge and no fracture. This is a story observation, not clinical simulation or diagnosis of a player.',
    'voluntary-exam', 'Kai · Permit the private examination'),
  makeScene('Both inheritances',
    'The upper pair reach, anchor and thread; the lower pair brace, carry load and heat. Boryn describes four external limbs in surviving Myrr’Kai images and no spider limbs on Pyraxis. Myrr’Kai’s preservation and Pyraxis’s heat are equally part of Kai’s limbs; neither is a decorative lineage. Other records remain uncertain.',
    'acknowledge-two-inheritances', 'Recognize both equally, without inventing more limbs'),
  makeScene('Repair the clothing',
    'Boryn’s sewing goes badly. Kai takes the needle and they work together on flexible panels and release seams. Jax selects the lining. The charcoal jacket with violet stitching and ember marks is described, not created as a new game asset.',
    'repair-release-seams', 'Complete the narrative garment repair'),
  makeScene('Roof practice · Pressure',
    'Boryn places four eggs at different heights, one per limb. The upper right closes too hard on the first egg and breaks it. Failure is recorded, not converted to a success.',
    'egg-pressure', 'Record the first egg’s pressure failure'),
  makeScene('Roof practice · Heat',
    'The second egg rolls away; a lower limb catches it but heats in panic and cooks one side. This is a failed controlled transfer, not deliberate heat mastery.',
    'egg-heat', 'Record the second egg’s heat failure'),
  makeScene('Roof practice · Wind',
    'The third egg survives only until Boryn adds wind; Kai’s fourth limb strikes the stand instead of the egg. By sunrise none of the four eggs survive. These are genuine failed attempts rather than four independent successes.',
    'egg-wind', 'Record the wind and fourth-limb failures'),
  makeScene('Bounded distraction',
    'Boryn requests permission before introducing a padded staff distraction. Kai agrees only to light distraction. Consent to that request is limited and does not authorize force.',
    'light-distraction-consent', 'Kai · Permit light distraction only',
    choice('surprise-distraction', 'Introduce a surprise distraction without asking')),
  makeScene('Contact reflex',
    'Boryn lightly taps the lower right limb. It strikes back reflexively and stops inches from his throat. Everyone freezes. The response is involuntary and dangerous, not a successful new attack or technique.',
    'fear-reflex', 'Observe the involuntary contact response'),
  makeScene('Recall without restraint',
    'Boryn does not grab the limb. He quietly asks Kai to call it back; Kai concentrates and the claw retreats. A single successful recall does not establish reflex mastery.',
    'recall-limb', 'Kai · Concentrate and recall the limb',
    choice('grab-limb', 'Have Boryn seize and force the limb back')),
  makeScene('Continue by choice',
    'Boryn asks whether to try again. Jax waits without judgment. Kai chooses to continue; the original permission does not automatically cover new attempts.',
    'choose-again', 'Kai · Choose to try again'),
  makeScene('Replace the fragile eggs',
    'Venn objects to the wasted breakfast supply, so Boryn changes the task to wooden beads. Unlike eggs, a bead may slip and still be recovered.',
    'switch-beads', 'Accept recoverable wooden-bead practice'),
  makeScene('Recover a slip',
    'Kai’s upper limb catches a falling bead against the wall. He is learning that a test can permit recovery instead of demanding the only acceptable answer.',
    'recover-bead', 'Recover the dropped bead'),
  makeScene('Limited independent movement',
    'Kai practices until all four limbs can move independently without striking one another. Not perfectly, but enough for this task. This does not establish permanent control under fear or memory pressure.',
    'independent-beads', 'Recognize limited independence, not mastery'),
  makeScene('Keep a bead',
    'Kai keeps one wooden bead among his small treasured objects. No inventory or ability reward is granted outside this chapter.',
    'retain-bead', 'Keep the bead in the narrative'),
  makeScene('The open jacket',
    'The next morning Kai chooses the third, open-joint garment. He adjusts it with his ordinary hand while other limbs hold his schoolbag and tighten a strap. Boryn checks comfort and does not tell him to hide. Kai chooses to be seen.',
    'choose-open', 'Kai · Choose the open jacket voluntarily'),
  makeScene('Four everyday tasks',
    'When a child asks a question, Kai voluntarily holds a bread sack, Jax’s notebook, a loose market sign and the child’s glove with four limbs, then returns the glove. These ordinary tasks are separate from the previous emergency reaction.',
    'demonstrate-four-objects', 'Show four distinct ordinary tasks'),
  makeScene('Questions may be declined',
    'At school Hollen asks about pain and the heavier lower pair. Kai chooses to answer this time; he could have refused. The upper pair reach and thread, lower pair brace and heat, and both godlines belong to each limb.',
    'choose-disclosure', 'Kai · Choose how much to disclose'),
  makeScene('Mock apartment · Six cards',
    'Nemi prepares an evacuation lesson with cloth smoke, overturned furniture, a blocked doorway, a practice dummy, and six cards: medicine, identity records, food, family photo, pet carrier, tools. Kai, Jax and Hollen are the fourth group.',
    'register-evacuation', 'Review the simulated evacuation scenario'),
  makeScene('Read the unstable route first',
    'Jax approaches the warped door. Kai catches the back of Jax’s jacket and warns that blasting the hinge would drive the door toward them. The narrative records this action, not a permission to restrain Jax generally.',
    'read-door', 'Read the bent frame before applying pressure',
    choice('blast-door', 'Blast the warped door before checking the frame')),
  makeScene('Four simultaneous problems',
    'One limb braces the ceiling beam, another hooks beneath the dummy’s shoulders, a third lifts medicine and identity together, and a fourth holds the warped frame. Kai is not carrying the whole room or replacing the others.',
    'distribute-loads', 'Address the four distinct loads'),
  makeScene('Jax regulates pressure',
    'Jax bleeds pressure from the hinge in controlled blue pulses and opens the door. This is his separate, bounded contribution, not a speed or energy upgrade.',
    'jax-controlled-pulses', 'Jax · Open the route with limited pulses'),
  makeScene('Hollen carries the person',
    'Hollen takes the practice dummy’s legs. The boys cooperate rather than making Kai do every job alone.',
    'hollen-carries', 'Hollen · Carry the dummy’s legs'),
  makeScene('First exit',
    'The team exits with the dummy and the chosen medicine and identity items. Nemi judges them slow; Jax’s claim that they saved everything is not accepted.',
    'first-exit', 'Complete the first simulated exit'),
  makeScene('The missed carrier',
    'Senn notices the pet carrier beneath the table. The three boys turn back at the finding. The test is incomplete; Nemi resets the timer for another attempt, without inventing a precise first time or claiming every other object was saved.',
    'record-missed-carrier', 'Record the missed pet carrier honestly',
    choice('claim-all-saved', 'Claim all six objects were saved')),
  makeScene('Green route · Siva’s invitation',
    'Kai visits Siva alone and declares the route green. Boryn offers company, Kai declines, and Boryn accepts on the first request.',
    'decline-company', 'Kai · Decline company for the green route',
    choice('force-company', 'Insist on accompanying Kai despite his refusal')),
  makeScene('Cloth works for bodies',
    'Siva shows a wing coat, split-hoof boot, tail-opening shirt and three-arm harness. Standardized clothing had harmed people whose shapes did not fit those standards. Kai identifies strain points in the wing coat and helps redesign garments for other bodies. This is service, not prophecy or a game-wide tailoring ability.',
    'mark-wing-coat', 'Help Siva mark the wing coat for the wearer'),
  makeScene('A decorative silver ring',
    'Siva offers a small silver ring for the upper left joint. It is deliberately decorative and does nothing to strengthen the limb. Not every object needs to justify itself through survival.',
    'accept-decoration', 'Accept the decorative ring with no buff'),
  makeScene('Wear it openly',
    'Kai wears the ring the next day. When Senn asks whether it helps the limb, he says no. Her acceptance matters more than praise of its usefulness.',
    'wear-ring', 'Wear the ornament by choice'),
  makeScene('Second evacuation · Hollen’s job',
    'The team tries again. Hollen carries medicine and the carrier that the first attempt missed. This changes the group’s arrangement rather than obligating Kai to carry everything.',
    'second-hollen-load', 'Hollen · Take medicine and the carrier'),
  makeScene('Second evacuation · Jax’s job',
    'Jax opens the route on the second attempt. His independent work remains necessary.',
    'second-jax-route', 'Jax · Open the route'),
  makeScene('Second evacuation · Kai’s job',
    'Kai carries the dummy and braces the ceiling. He does not absorb Hollen or Jax’s responsibilities.',
    'second-kai-load', 'Kai · Support the ceiling and dummy'),
  makeScene('Second evacuation · Improvement',
    'They finish eleven seconds faster than the first attempt, according to the manuscript. The exercise improves their cooperation; neither absolute time nor a perfect score is provided. The other cards are not all claimed saved.',
    'second-exit', 'Record the observed eleven-second improvement'),
  makeScene('The card shuffle fails',
    'At lunch, Kai cannot shuffle cards with an upper limb; thirty-seven cards scatter. Hollen helps collect them without mocking the claws. This ordinary failure disproves the idea of unlimited dexterity.',
    'failed-card-shuffle', 'Acknowledge the unsuccessful shuffle'),
  makeScene('Market visibility',
    'Kai wears the open-joint jacket to market by choice. Some people fear the limbs; a child asks about holding ice treats and Kai demonstrates that six can be held. Jax asks for one, and Kai rejects the idea that capacity gives Jax ownership. No new limb or power is unlocked.',
    'choose-visible-market', 'Choose ordinary visibility without proving anything'),
  makeScene('Declining a favor',
    'A fruit seller asks Kai to reach a crate from a high shelf. Kai is not in the mood and declines. The seller accepts and gets a ladder. Visibility does not establish an obligation to be useful.',
    'decline-crate', 'Kai · Decline the requested favor'),
  makeScene('Choice does not require mastery',
    'Kai now recognizes voluntary visibility as another way of relating to the same four limbs. He still experiences unchosen responses and imperfect control; Jax remains separate. He keeps choosing when to be seen.',
    'finish-lesson', 'Close the chapter without claiming a new power',
    choice('claim-mastery', 'Claim permanent control or fused abilities')),
];

export function newHiddenArmsRun(): HiddenArmsRun {
  return {
    step: 0, phase: 'active', actions: [], message: 'The body belongs to Kai. Four existing dorsal limbs; responses differ by circumstance.',
    garment: { schoolSuspended: false, privateFitting: false, consent: false, measured: 0,
      options: 0, selected: null, openKept: false },
    stairwell: { green: false, pressure: false, trigger: null, limbs: ['folded', 'folded', 'folded', 'folded'],
      handOffered: false, jaxRescued: false, nemiCleared: false, beamLowered: false,
      touchBoundary: false, blameRejected: false, included: false },
    care: { examDeferred: false, lensCovered: false, voluntaryExam: false, assessment: null,
      dualInheritance: false, releaseSeams: false },
    drill: { eggAttempts: 0, eggsSurvived: 4, heatError: false, windError: false, consent: null,
      reflexTrigger: null, recalled: false, again: false, beads: false, beadRecovered: false,
      independentLimbs: 0, keptBead: false },
    visibility: { trigger: null, heldObjects: 0, disclosure: false, openMarket: false, ordinaryRefusal: false },
    evacuation: { cards: 0, readDoor: false, limbs: ['unassigned', 'unassigned', 'unassigned', 'unassigned'],
      jaxPulses: false, hollenLegs: false, firstExit: false, carrierMissed: false,
      secondHollen: false, secondJax: false, secondKai: false, secondExit: false, secondsFaster: null },
    tailor: { declinedCompany: false, wingCoat: false, ringGift: false, ringWorn: false, cardShuffleFailed: false },
  };
}

export function hiddenArmsScene(run: HiddenArmsRun): Scene {
  const scene = run.phase === 'active' ? scenes[run.step] : undefined;
  return scene ? { ...scene, choices: [...scene.choices.map((c) => ({ ...c })), { ...leave }] } :
    { place: '', scene: '', choices: [] };
}

const unsafe = new Set(['force-unfold', 'escalate-hollen', 'authorize-touch', 'public-exam',
  'surprise-distraction', 'grab-limb', 'blast-door', 'claim-all-saved', 'force-company', 'claim-mastery']);
const sameRoles = <T>(actual: Four<T>, expected: Four<T>): boolean =>
  actual.length === 4 && actual.every((role, index) => role === expected[index]);

function settled(r: HiddenArmsRun): boolean {
  const { garment: g, stairwell: s, care: c, drill: d, visibility: v, evacuation: e, tailor: t } = r;
  return g.schoolSuspended && g.privateFitting && g.consent && g.measured === 4 && g.options === 3 &&
    g.selected === 'open' && g.openKept &&
    s.green && s.pressure && s.trigger === 'memory' && sameRoles(s.limbs, stairRoles) &&
    s.handOffered && s.jaxRescued && s.nemiCleared && s.beamLowered && s.touchBoundary && s.blameRejected && s.included &&
    c.examDeferred && c.lensCovered && c.voluntaryExam && c.assessment === 'stress-swelling-no-fracture' &&
    c.dualInheritance && c.releaseSeams &&
    d.eggAttempts === 4 && d.eggsSurvived === 0 && d.heatError && d.windError && d.consent === 'light' &&
    d.reflexTrigger === 'fear' && d.recalled && d.again && d.beads && d.beadRecovered && d.independentLimbs === 4 && d.keptBead &&
    v.trigger === 'voluntary' && v.heldObjects === 4 && v.disclosure && v.openMarket && v.ordinaryRefusal &&
    e.cards === 6 && e.readDoor && sameRoles(e.limbs, evacRoles) && e.jaxPulses && e.hollenLegs &&
    e.firstExit && e.carrierMissed && e.secondHollen && e.secondJax && e.secondKai && e.secondExit && e.secondsFaster === 11 &&
    t.declinedCompany && t.wingCoat && t.ringGift && t.ringWorn && t.cardShuffleFailed;
}

export function advanceHiddenArms(r: HiddenArmsRun, action: HiddenArmsAction): HiddenArmsRun {
  if (typeof action !== 'string' || r.phase !== 'active' || r.actions.includes(action) ||
      !hiddenArmsScene(r).choices.some((c) => c.id === action)) return r;
  const next: HiddenArmsRun = { ...r, actions: [...r.actions, action], message: '' };
  if (action === 'leave') return { ...next, phase: 'left', message: 'The sequence has ended. This attempt earns no new chapter receipt.' };
  if (unsafe.has(action)) return { ...next, phase: 'defeat', message: 'That choice violates a boundary, rescue safety or the evidence of limited control. No new chapter receipt was earned.' };

  switch (action) {
    case 'reopen-school':
      next.garment = { ...r.garment, schoolSuspended: true }; break;
    case 'private-fitting':
      if (!r.garment.schoolSuspended) return r;
      next.garment = { ...r.garment, privateFitting: true }; break;
    case 'unfold-for-siva':
      if (!r.garment.privateFitting) return r;
      next.garment = { ...r.garment, consent: true }; break;
    case 'review-limb-ranges':
      if (!r.garment.consent || !r.garment.privateFitting) return r;
      next.garment = { ...r.garment, measured: 4, options: 3 }; break;
    case 'choose-concealed':
      if (r.garment.measured !== 4 || r.garment.options !== 3) return r;
      next.garment = { ...r.garment, selected: 'concealed' }; break;
    case 'retain-open':
      if (r.garment.selected !== 'concealed') return r;
      next.garment = { ...r.garment, openKept: true }; break;
    case 'deescalate-hollen':
      if (!r.garment.openKept || r.garment.selected !== 'concealed') return r;
      next.stairwell = { ...r.stairwell, green: true }; break;
    case 'memory-danger':
      if (!r.stairwell.green) return r;
      next.stairwell = { ...r.stairwell, pressure: true }; break;
    case 'involuntary-unfold':
      if (!r.stairwell.pressure || !sameRoles(r.stairwell.limbs, ['folded', 'folded', 'folded', 'folded'])) return r;
      next.stairwell = { ...r.stairwell, trigger: 'memory', limbs: [...stairRoles] }; break;
    case 'offer-hand':
      if (r.stairwell.trigger !== 'memory' || !sameRoles(r.stairwell.limbs, stairRoles)) return r;
      next.stairwell = { ...r.stairwell, handOffered: true }; break;
    case 'jax-reaches':
      if (!r.stairwell.handOffered) return r;
      next.stairwell = { ...r.stairwell, jaxRescued: true }; break;
    case 'nemi-clears-class':
      if (!r.stairwell.jaxRescued) return r;
      next.stairwell = { ...r.stairwell, nemiCleared: true }; break;
    case 'lower-beam':
      if (!r.stairwell.jaxRescued || !r.stairwell.nemiCleared) return r;
      next.stairwell = { ...r.stairwell, beamLowered: true }; break;
    case 'ask-before-touch':
      if (!r.stairwell.beamLowered) return r;
      next.stairwell = { ...r.stairwell, touchBoundary: true }; break;
    case 'reject-blame':
      if (!r.stairwell.touchBoundary) return r;
      next.stairwell = { ...r.stairwell, blameRejected: true }; break;
    case 'lunch':
      if (!r.stairwell.blameRejected) return r;
      next.stairwell = { ...r.stairwell, included: true }; break;
    case 'defer-exam':
      if (!r.stairwell.included) return r;
      next.care = { ...r.care, examDeferred: true }; break;
    case 'jax-shields-lens':
      if (!r.care.examDeferred) return r;
      next.care = { ...r.care, lensCovered: true }; break;
    case 'voluntary-exam':
      if (!r.care.examDeferred || !r.care.lensCovered) return r;
      next.care = { ...r.care, voluntaryExam: true, assessment: 'stress-swelling-no-fracture' }; break;
    case 'acknowledge-two-inheritances':
      if (!r.care.voluntaryExam || r.care.assessment !== 'stress-swelling-no-fracture') return r;
      next.care = { ...r.care, dualInheritance: true }; break;
    case 'repair-release-seams':
      if (!r.care.dualInheritance) return r;
      next.care = { ...r.care, releaseSeams: true }; break;
    case 'egg-pressure':
      if (!r.care.releaseSeams || r.drill.eggAttempts !== 0 || r.drill.eggsSurvived !== 4) return r;
      next.drill = { ...r.drill, eggAttempts: 1, eggsSurvived: 3 }; break;
    case 'egg-heat':
      if (r.drill.eggAttempts !== 1 || r.drill.eggsSurvived !== 3) return r;
      next.drill = { ...r.drill, eggAttempts: 2, eggsSurvived: 2, heatError: true }; break;
    case 'egg-wind':
      if (r.drill.eggAttempts !== 2 || r.drill.eggsSurvived !== 2 || !r.drill.heatError) return r;
      next.drill = { ...r.drill, eggAttempts: 4, eggsSurvived: 0, windError: true }; break;
    case 'light-distraction-consent':
      if (r.drill.eggAttempts !== 4 || r.drill.eggsSurvived !== 0 || !r.drill.windError) return r;
      next.drill = { ...r.drill, consent: 'light' }; break;
    case 'fear-reflex':
      if (r.drill.consent !== 'light') return r;
      next.drill = { ...r.drill, reflexTrigger: 'fear' }; break;
    case 'recall-limb':
      if (r.drill.reflexTrigger !== 'fear') return r;
      next.drill = { ...r.drill, recalled: true }; break;
    case 'choose-again':
      if (!r.drill.recalled) return r;
      next.drill = { ...r.drill, again: true }; break;
    case 'switch-beads':
      if (!r.drill.again || r.drill.eggsSurvived !== 0) return r;
      next.drill = { ...r.drill, beads: true }; break;
    case 'recover-bead':
      if (!r.drill.beads) return r;
      next.drill = { ...r.drill, beadRecovered: true }; break;
    case 'independent-beads':
      if (!r.drill.beadRecovered) return r;
      next.drill = { ...r.drill, independentLimbs: 4 }; break;
    case 'retain-bead':
      if (r.drill.independentLimbs !== 4) return r;
      next.drill = { ...r.drill, keptBead: true }; break;
    case 'choose-open':
      if (!r.drill.keptBead || !r.garment.openKept || r.garment.selected !== 'concealed') return r;
      next.garment = { ...r.garment, selected: 'open' };
      next.visibility = { ...r.visibility, trigger: 'voluntary' }; break;
    case 'demonstrate-four-objects':
      if (r.visibility.trigger !== 'voluntary' || r.garment.selected !== 'open') return r;
      next.visibility = { ...r.visibility, heldObjects: 4 }; break;
    case 'choose-disclosure':
      if (r.visibility.heldObjects !== 4) return r;
      next.visibility = { ...r.visibility, disclosure: true }; break;
    case 'register-evacuation':
      if (!r.visibility.disclosure) return r;
      next.evacuation = { ...r.evacuation, cards: 6 }; break;
    case 'read-door':
      if (r.evacuation.cards !== 6) return r;
      next.evacuation = { ...r.evacuation, readDoor: true }; break;
    case 'distribute-loads':
      if (!r.evacuation.readDoor || !sameRoles(r.evacuation.limbs, ['unassigned', 'unassigned', 'unassigned', 'unassigned'])) return r;
      next.evacuation = { ...r.evacuation, limbs: [...evacRoles] }; break;
    case 'jax-controlled-pulses':
      if (!sameRoles(r.evacuation.limbs, evacRoles)) return r;
      next.evacuation = { ...r.evacuation, jaxPulses: true }; break;
    case 'hollen-carries':
      if (!r.evacuation.jaxPulses) return r;
      next.evacuation = { ...r.evacuation, hollenLegs: true }; break;
    case 'first-exit':
      if (!r.evacuation.readDoor || !sameRoles(r.evacuation.limbs, evacRoles) ||
          !r.evacuation.jaxPulses || !r.evacuation.hollenLegs) return r;
      next.evacuation = { ...r.evacuation, firstExit: true }; break;
    case 'record-missed-carrier':
      if (!r.evacuation.firstExit) return r;
      next.evacuation = { ...r.evacuation, carrierMissed: true }; break;
    case 'decline-company':
      if (!r.evacuation.carrierMissed) return r;
      next.tailor = { ...r.tailor, declinedCompany: true }; break;
    case 'mark-wing-coat':
      if (!r.tailor.declinedCompany) return r;
      next.tailor = { ...r.tailor, wingCoat: true }; break;
    case 'accept-decoration':
      if (!r.tailor.wingCoat) return r;
      next.tailor = { ...r.tailor, ringGift: true }; break;
    case 'wear-ring':
      if (!r.tailor.ringGift) return r;
      next.tailor = { ...r.tailor, ringWorn: true }; break;
    case 'second-hollen-load':
      if (!r.evacuation.firstExit || !r.evacuation.carrierMissed || !r.tailor.ringWorn) return r;
      next.evacuation = { ...r.evacuation, secondHollen: true }; break;
    case 'second-jax-route':
      if (!r.evacuation.secondHollen) return r;
      next.evacuation = { ...r.evacuation, secondJax: true }; break;
    case 'second-kai-load':
      if (!r.evacuation.secondJax) return r;
      next.evacuation = { ...r.evacuation, secondKai: true }; break;
    case 'second-exit':
      if (!r.evacuation.secondHollen || !r.evacuation.secondJax || !r.evacuation.secondKai) return r;
      next.evacuation = { ...r.evacuation, secondExit: true, secondsFaster: 11 }; break;
    case 'failed-card-shuffle':
      if (!r.evacuation.secondExit || r.evacuation.secondsFaster !== 11) return r;
      next.tailor = { ...r.tailor, cardShuffleFailed: true }; break;
    case 'choose-visible-market':
      if (!r.tailor.cardShuffleFailed || r.garment.selected !== 'open' || r.visibility.trigger !== 'voluntary') return r;
      next.visibility = { ...r.visibility, openMarket: true }; break;
    case 'decline-crate':
      if (!r.visibility.openMarket) return r;
      next.visibility = { ...r.visibility, ordinaryRefusal: true }; break;
    case 'finish-lesson':
      if (!settled(next)) return { ...next, phase: 'defeat', message: 'The chapter sequence is incomplete. No chapter receipt was earned.' };
      next.phase = 'complete';
      next.message = 'Kai chose privacy, disclosure and visibility. Memory and contact reflexes remain involuntary; independent movement is limited practice. Jax and the others retain their separate roles. Being visible does not require service or mastery.';
      break;
    default: return r;
  }
  return { ...next, step: next.step + 1 };
}

export const hiddenArmsComplete = (r: HiddenArmsRun): boolean =>
  r.phase === 'complete' && r.step === scenes.length && r.actions.length === scenes.length &&
  r.actions.every((action, index) => action === scenes[index].choices[0].id) && settled(r);

export function readChapterFifteenReceipt(value: unknown): ChapterFifteenReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<ChapterFifteenReceipt>;
  if (v.ruleset !== HIDDEN_ARMS_RULESET || !Array.isArray(v.actions) || v.actions.length !== scenes.length) return null;
  let run = newHiddenArmsRun();
  for (const action of v.actions) {
    const next = advanceHiddenArms(run, action);
    if (next === run || next.actions.length !== run.actions.length + 1 || next.phase === 'left' || next.phase === 'defeat') return null;
    run = next;
  }
  return hiddenArmsComplete(run) ? { ruleset: HIDDEN_ARMS_RULESET, actions: [...run.actions] } : null;
}

export const validateHiddenArmsReceipt = readChapterFifteenReceipt;

export function hiddenArmsReceipt(run: HiddenArmsRun): ChapterFifteenReceipt | null {
  return hiddenArmsComplete(run) ? readChapterFifteenReceipt({ ruleset: HIDDEN_ARMS_RULESET, actions: run.actions }) : null;
}
