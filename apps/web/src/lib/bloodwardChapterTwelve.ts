export const CHAPTER_TWELVE_TITLE = 'Terms of Shelter';
export const SHELTER_RULESET = 'bloodward-shelter-v1';

export type ChapterTwelveReceipt = { ruleset: typeof SHELTER_RULESET; actions: string[] };
type Phase = 'active' | 'complete' | 'left' | 'defeat';
type Choice = { id: string; label: string };
type Scene = { place: string; scene: string; choices: Choice[] };
type Risk = 'green' | 'amber' | 'red' | 'black';

export interface ShelterRun {
  step: number;
  phase: Phase;
  actions: string[];
  message: string;
  waking: { ankleReleased: boolean; apology: boolean; sleepLaw: boolean; nightmaresExcluded: boolean };
  lawWall: {
    columns: string[];
    sharedLaws: string[];
    knownEmergencyBlade: boolean;
    concealedBladesRemoved: number;
    careRequiresExplanation: boolean;
    rulesQuestionable: boolean;
    appliesToBoryn: boolean;
    personalUnanimity: boolean;
    personalSuspension: string[];
  };
  routePolicy: {
    purposeRefusable: boolean;
    appealAccepted: boolean;
    routeRequired: boolean;
    expectedReturnRequired: boolean;
    purposeRefusalRisk: Risk | null;
    activePursuitRisk: Risk | null;
    surveillanceOverride: Risk | null;
  };
  routeBoard: { bedroomKnockWait: boolean; mapped: boolean; corrections: number; dangerMarks: boolean };
  firstCare: { admittedByHousehold: boolean; permission: boolean; explainedAndChoiceRespected: boolean };
  brother: { goneNotDeclaredDead: boolean; ruleQuestioned: boolean };
  shelter: {
    householdConsent: boolean;
    location: 'floor-near-stove' | null;
    mattressVoluntary: boolean;
    breadOffered: boolean;
    departureFree: boolean;
    noFollowRefusal: boolean;
    roofRoute: Risk | null;
    companyAsked: boolean;
  };
  secondCare: {
    protectionExplained: boolean;
    householdAdmission: boolean;
    cubPermission: boolean;
    licenseTruthful: boolean;
    careExplained: boolean;
    valveRepaired: boolean;
    valveTests: number;
    barterOffered: 'two-potatoes' | null;
    voluntaryRuleCopy: boolean;
  };
  borynTrip: {
    route: string | null;
    expectedReturn: string | null;
    purposePrivate: boolean;
    risk: Risk | null;
    requestNotCommand: boolean;
    envelopeReviewed: boolean;
    controllingInstructionsRemoved: number;
    brothersDecideTogetherness: boolean;
    noAutomaticAdultAuthority: boolean;
    envelopeSigned: boolean;
    returned: string | null;
    dinnerSaved: boolean;
  };
  training: {
    interrupted: boolean;
    explained: boolean;
    separateAttempt: boolean;
    kaiAnchored: boolean;
    jaxReadDistance: boolean;
    separateAttemptFailed: boolean;
    coordinated: boolean;
    cupsReached: number;
    cooperation: 'inconsistent' | null;
    teacherExplanations: 'improving' | null;
  };
}

const choice = (id: string, label: string): Choice => ({ id, label });
const makeScene = (place: string, scene: string, id: string, label: string, ...alternatives: Choice[]): Scene =>
  ({ place, scene, choices: [choice(id, label), ...alternatives] });
const leave = choice('leave', 'End the visit freely without a new chapter receipt');
const columns = ['law', 'exception', 'consequence', 'appeal', 'who-proposed-it'];
const sharedLaws = [
  'outer-door-consent-or-explained-danger', 'no-answers-under-threat', 'no-person-as-property',
  'knock-before-bedroom-entry', 'no-food-confiscation', 'no-hidden-active-bleeding',
  'anyone-may-stop-training', 'anyone-may-appeal', 'no-weapons-on-meal-table',
];
const personalDomains = ['body', 'room', 'memory', 'name'];
const same = (actual: readonly string[], expected: readonly string[]) =>
  actual.length === expected.length && actual.every((value, i) => value === expected[i]);

// Bloodward manuscript PDF pp. 134–144 (printed pp. 130–140).
// Choices model chapter-local consent and decisions. Repairs, care and training are narrative
// interactions rather than real-world treatment, mechanical proof or a new combat mechanic.
const scenes: readonly Scene[] = [
  makeScene('Bloodward Loft · A difficult awakening',
    'Boryn reaches toward Jax’s sleeping shoulder. Jax wakes in blue pressure and kicks out; Boryn catches his ankle. Kai’s limbs unfold. Everyone stops.',
    'release-ankle', 'Boryn · Release Jax first'),
  makeScene('Permission cannot be assumed',
    'Jax asks Boryn to use his voice. Boryn initially defends the touch by citing the wording of an older rule, then realizes that the argument was wrong.',
    'apologize', 'Boryn · Admit the mistake without arguing for permission'),
  makeScene('A new sleeping boundary',
    'Jax takes the charcoal. The limit is an actual immediate danger, not another person’s convenience.',
    'sleep-law', 'Jax · Write the rule against touching sleepers outside real emergencies',
    choice('touch-sleeping', 'Allow unwanted touch whenever someone does not answer')),
  makeScene('Nightmares',
    'Kai adds the distinction that a nightmare does not grant permission to touch someone.',
    'nightmares', 'Kai · Exclude nightmares as a justification'),
  makeScene('Five columns',
    'Boryn clears a wall. Kai lays out law, exception, consequence and appeal. Jax adds a fifth column about who proposed the rule; Boryn objects.',
    'law-wall', 'Both brothers · Keep all five columns'),
  makeScene('The shared wall',
    'They agree on door consent or explained danger; freedom from threats and being treated as property; knocking; no food confiscation; no hidden active bleeding; anyone can stop training or appeal; no weapons at meals.',
    'shared-laws', 'Agree on the nine shared boundaries'),
  makeScene('The meal table dispute',
    'Boryn argues for defense; Jax insists that the table is for food. Kai proposes a single emergency blade known to everyone, sheathed and not on the table.',
    'known-blade', 'Accept Kai’s disclosed compromise'),
  makeScene('Nothing concealed',
    'Jax forbids a secret second emergency blade. Boryn reveals two additional concealed blades and removes them.',
    'remove-blades', 'Boryn · Remove both undisclosed blades'),
  makeScene('Departure · The disputed purpose',
    'Boryn wants route, purpose and return time from anyone leaving. Jax crosses out purpose. Disclosure of a reason cannot be forced.',
    'refuse-purpose', 'Jax · Keep purpose voluntary',
    choice('force-purpose', 'Require an explanation as the price of leaving')),
  makeScene('Appeal',
    'The dispute tightens. Kai invokes the shared appeal rule, and Boryn opens his fist. Kai distinguishes route and expected return from private purpose.',
    'appeal', 'Kai · Invoke the appeal; retain route and return time'),
  makeScene('Risk policy · Uncertain purpose',
    'When someone declines to disclose purpose, the route remains known but the risk is uncertain.',
    'amber', 'Mark uncertain danger amber', choice('wrong-amber', 'Mark it green despite uncertainty')),
  makeScene('Risk policy · Active pursuit',
    'Jax points out that active pursuit changes the risk irrespective of personal preference.',
    'red', 'Mark active pursuit red', choice('wrong-red', 'Leave active pursuit amber')),
  makeScene('Risk policy · Surveillance',
    'Boryn asks about observed Covenant surveillance. The compromise makes its marking override the others.',
    'black', 'Mark surveillance black, overriding other risk marks', choice('wrong-black', 'Allow surveillance to be lowered to red')),
  makeScene('Privacy test',
    'Jax closes his bedroom door. Boryn knocks and receives no answer. Jax opens the door after waiting. The test is repeated until lunch.',
    'knock-wait', 'Boryn · Knock and wait without entering',
    choice('enter-without-knock', 'Enter because the loft belongs to Boryn')),
  makeScene('Ashblock route board',
    'Kai draws the local routes beside the door, marking roofs, bridges, tunnels and market corridors.',
    'route-map', 'Kai · Map the four types of route'),
  makeScene('Social routes',
    'Jax notices that some mechanically sound routes are socially disruptive. He corrects three, including Venn’s awning while sugar sheets dry.',
    'route-corrections', 'Jax · Correct the three routes'),
  makeScene('Danger on the map',
    'Boryn adds danger locations from prior knowledge: abandoned posts, a suspected Covenant listening point and a Syndicate-controlled street after dark. He marks the side street black.',
    'danger-marks', 'Boryn · Record the danger information'),
  makeScene('At dusk · Tamo',
    'Tamo arrives with a hurt palm. Venn told him Boryn has medical supplies. Boryn looks to the boys before approaching.',
    'admit-tamo', 'Kai · Agree that Tamo may enter'),
  makeScene('Before touch',
    'Boryn examines the situation without touching. He asks permission to look further. Tamo nods.',
    'ask-tamo', 'Boryn · Ask and wait for Tamo’s permission', choice('force-tamo', 'Treat permission as unnecessary')),
  makeScene('Care as a choice',
    'Boryn explains what he intends to do and offers Tamo a choice of care. Tamo accepts his chosen option. This scene does not teach a treatment procedure.',
    'explain-care', 'Respect the explanation and Tamo’s choice'),
  makeScene('The care clause',
    'Boryn adds explanation before touch when time allows. Kai underlines the qualification so that urgency cannot become a retrospective excuse.',
    'care-law', 'Write the care rule with its limited emergency exception'),
  makeScene('Midnight · The token',
    'Jax finds Boryn holding the storm-marked token. Boryn permits questions and says his brother is gone, not dead; they left each other.',
    'ask-brother', 'Jax · Ask without claiming any further revelation'),
  makeScene('Questionable laws',
    'Boryn remembers his brother’s principle: a law must be open to questions. Jax writes it on the wall.',
    'question-law', 'Jax · Establish that unquestionable rules are orders'),
  makeScene('Accountability',
    'Jax reminds Boryn that the same laws apply to him. Boryn accepts that this is not how he was trained, but says he is trying.',
    'apply-to-boryn', 'Boryn · Accept that household rules bind him too'),
  makeScene('Training · An unfinished question',
    'The next morning Boryn sets three clay cups beyond black seams in the mats. Jax asks why he must avoid the seams. Boryn answers only with authority. The story leaves the drill unresolved as another challenge arrives after dark.',
    'start-drill', 'Jax · Keep the question open; leave the drill unfinished'),
  makeScene('After dark · Tamo returns',
    'Tamo arrives with a blanket and a bruised cheek. His mother is on an emergency double shift and his usual care arrangements have failed. Boryn immediately says yes to shelter, then recognizes that the household must be asked.',
    'household-stay', 'Boryn · Correct himself and ask the household'),
  makeScene('A place of his choosing',
    'Kai asks Tamo whether he wants the upstairs room or the floor near the stove. Tamo chooses the floor, and Kai stops asking why.',
    'choose-floor', 'Kai · Accept Tamo’s own choice', choice('force-shelter', 'Assign the upstairs room against his choice')),
  makeScene('A mattress offered, not imposed',
    'Tamo refuses a mattress pad. Boryn places it nearby, not beneath him. Tamo takes it later on his own.',
    'mattress-choice', 'Leave the mattress available without forcing it'),
  makeScene('Food without explanation',
    'At dinner Tamo watches whether food remains. Kai recognizes the hesitation and moves the bread basket closer without comment.',
    'bread', 'Kai · Offer bread without demanding an explanation'),
  makeScene('A door that still opens',
    'Tamo asks if he needs permission to leave or can refuse being followed. Kai says no permission is needed; Boryn agrees to refusal, subject to visibly immediate danger with explanation afterward.',
    'leave-free', 'Explain free departure, voluntary route information and the danger exception'),
  makeScene('Three in the morning',
    'Kai sees Tamo’s empty blanket, then finds the route board entry. Tamo is on the roof, marked green, because he could not sleep.',
    'roof-note', 'Kai · Read the green roof entry before reacting'),
  makeScene('Company',
    'Kai finds Tamo by the chimney watching trains. He stops several steps away to ask if company is wanted. Tamo accepts his presence and later rests against his ordinary arm.',
    'ask-company', 'Kai · Ask before coming closer and stay without moving Tamo'),
  makeScene('A hard knock',
    'Three hard knocks startle the household. Boryn moves protectively. Jax calls for an explanation; Boryn stops, names the uncertainty, and Kai accepts it.',
    'explain-knock', 'Boryn · Explain the protective response before opening'),
  makeScene('At the threshold',
    'A hare woman arrives with a crying cub and a faulty heater valve. Venn referred her to Kai. Boryn steps aside for Kai to decide whether she enters.',
    'admit-hare', 'Kai · Agree to the visitor’s entry'),
  makeScene('The cub’s paw',
    'The cub initially holds the hurt paw close. Boryn remembers to ask and waits until the cub offers the paw voluntarily.',
    'cub-consent', 'Boryn · Wait for the cub’s permission', choice('force-cub', 'Take the paw without waiting')),
  makeScene('Truth before reassurance',
    'The mother calls Boryn a medic. Boryn corrects her: he is not licensed. Accuracy matters even when inconvenient.',
    'unlicensed', 'Boryn · Disclose that he is not licensed'),
  makeScene('Explained care',
    'The cub allows care. Boryn explains it rather than concealing what he is doing. The narrative does not present an actual treatment instruction.',
    'care-cub', 'Respect the cub’s permission and explanation'),
  makeScene('The faulty valve',
    'Kai repairs the damaged valve at the table. This is a chapter-local narrative repair, not a functioning physical valve simulator.',
    'repair-valve', 'Kai · Complete the repair'),
  makeScene('Cold-water check · One',
    'Kai does not treat repair as proof of success. He performs the first of three checks in the story.',
    'test-valve-1', 'Kai · Record the first check'),
  makeScene('Cold-water check · Two',
    'A single check is not the full sequence.',
    'test-valve-2', 'Kai · Record the second check'),
  makeScene('Cold-water check · Three',
    'Kai completes the three checks described in the manuscript before handing back the valve.',
    'test-valve-3', 'Kai · Record the third check'),
  makeScene('An affordable exchange',
    'Kai sees the mother’s few coins. He first asks for one onion if available; she has potatoes instead.',
    'potato-barter', 'Kai · Ask for two potatoes instead of the coins'),
  makeScene('Rules travel by choice',
    'The woman takes the repaired valve and a copy of the touching clause. Venn and Old Moss add rules of their own, and someone in Tower Eight revises the sleeping rule. Nobody imposes a doctrine.',
    'share-laws', 'Let neighbors copy and adapt the rules voluntarily'),
  makeScene('Boryn’s private trip',
    'A coded strip arrives. Boryn intends to leave without explaining. Kai and Jax remind him that purpose may be private but route and expected return cannot be withheld.',
    'boryn-route', 'Boryn · Record west tram, Red Foundry stairs, return before midnight',
    choice('conceal-route', 'Leave without recording route or expected return')),
  makeScene('Boryn’s risk mark',
    'The person Boryn may meet has tried to kill him and saved him twice. His declared risk is amber; he does not reveal the private matter.',
    'boryn-amber', 'Boryn · Mark the trip amber'),
  makeScene('A request, not an order',
    'Boryn says not to follow if he does not return, and to tell Venn about an envelope. Kai challenges the command. Boryn reframes it as a strong request with a reason: following could expose the boys to his past.',
    'request-not-command', 'Boryn · Explain the request rather than impose a command'),
  makeScene('Emergency instructions',
    'Kai asks to see the death-contingency instructions now. Boryn takes off his coat and opens the envelope together with the boys before leaving.',
    'open-envelope', 'Review the emergency envelope together'),
  makeScene('Two controlling instructions',
    'Most instructions are useful, but two are controlling. Kai crosses them out.',
    'remove-control', 'Kai · Remove the two controlling instructions'),
  makeScene('The brothers decide',
    'One instruction told Venn to separate the brothers under severe pursuit. Jax rejects it. They write a new condition: Kai and Jax choose whether to remain together, and no adult gains automatic authority from Boryn’s death.',
    'no-separation', 'Jax · Reject forced separation and automatic adult authority',
    choice('keep-separation', 'Retain the instruction that separates the boys against their wishes')),
  makeScene('The amended envelope',
    'The argument costs Boryn his first tram. He signs the revised instruction, then leaves on the next tram.',
    'sign-envelope', 'Boryn · Sign the amended, non-controlling instructions'),
  makeScene('Eleven thirty-seven',
    'Boryn returns before midnight, with blood on one sleeve that is not his and no further explanation beyond amber. The boys have saved dinner. Jax rings the little brass bell once.',
    'return-dinner', 'Welcome Boryn back; acknowledge the recorded return and shared dinner'),
  makeScene('Training · The reason at last',
    'The unresolved mat exercise returns. Boryn explains that the black seams represent unstable terrain, trip wires or memory fractures, and routes must be seen before power is used.',
    'explain-seams', 'Boryn · Explain why avoiding the seams matters'),
  makeScene('Separate solutions',
    'The boys first attempt to solve the exercise independently, faster than one another.',
    'separate-attempt', 'Start the separate attempt'),
  makeScene('Kai’s thread',
    'Kai anchors a thread to the first column. His technique is not the same as Jax’s.',
    'kai-anchor', 'Kai · Anchor the thread'),
  makeScene('Jax’s distance',
    'Jax shifts his weight and reads distances. Moving separately, both fail the initial exercise.',
    'jax-read', 'Jax · Read the distances and acknowledge the failed separate attempt'),
  makeScene('Calling routes',
    'They begin calling routes and timing their steps together, without losing their separate roles.',
    'cooperate', 'Both brothers · Coordinate routes and timing'),
  makeScene('The first cup',
    'The first cup reaches them. Their fangs hum faintly, but nothing summons the gods. Boryn does not tell them what he privately senses.',
    'first-cup', 'Reach the first cup together without crossing the seams'),
  makeScene('An honest teaching result',
    'Boryn marks cooperation inconsistent. Jax adds that the teacher’s explanations are improving. Neither result claims mastery or a new power.',
    'record-results', 'Record the two actual training observations'),
  makeScene('A law can be wrong',
    'Jax asks whether a rule can be stupid. Boryn allows revision by vote, but Kai notes that two can always overrule one. Some rules require unanimity to create; one person can suspend a rule governing their body, room, memory or name.',
    'unanimity', 'Kai · Add the personal unanimity and suspension clause beneath appeal',
    choice('override-personal', 'Allow majority vote to override someone’s body, room, memory or name')),
];

export function newShelterRun(): ShelterRun {
  return {
    step: 0, phase: 'active', actions: [], message: 'Household rules must be answerable to everyone they govern.',
    waking: { ankleReleased: false, apology: false, sleepLaw: false, nightmaresExcluded: false },
    lawWall: { columns: [], sharedLaws: [], knownEmergencyBlade: false, concealedBladesRemoved: 0,
      careRequiresExplanation: false, rulesQuestionable: false, appliesToBoryn: false,
      personalUnanimity: false, personalSuspension: [] },
    routePolicy: { purposeRefusable: false, appealAccepted: false, routeRequired: false,
      expectedReturnRequired: false, purposeRefusalRisk: null, activePursuitRisk: null, surveillanceOverride: null },
    routeBoard: { bedroomKnockWait: false, mapped: false, corrections: 0, dangerMarks: false },
    firstCare: { admittedByHousehold: false, permission: false, explainedAndChoiceRespected: false },
    brother: { goneNotDeclaredDead: false, ruleQuestioned: false },
    shelter: { householdConsent: false, location: null, mattressVoluntary: false, breadOffered: false,
      departureFree: false, noFollowRefusal: false, roofRoute: null, companyAsked: false },
    secondCare: { protectionExplained: false, householdAdmission: false, cubPermission: false,
      licenseTruthful: false, careExplained: false, valveRepaired: false, valveTests: 0,
      barterOffered: null, voluntaryRuleCopy: false },
    borynTrip: { route: null, expectedReturn: null, purposePrivate: false, risk: null,
      requestNotCommand: false, envelopeReviewed: false, controllingInstructionsRemoved: 0,
      brothersDecideTogetherness: false, noAutomaticAdultAuthority: false, envelopeSigned: false,
      returned: null, dinnerSaved: false },
    training: { interrupted: false, explained: false, separateAttempt: false, kaiAnchored: false,
      jaxReadDistance: false, separateAttemptFailed: false, coordinated: false, cupsReached: 0,
      cooperation: null, teacherExplanations: null },
  };
}

export function shelterScene(run: ShelterRun): Scene {
  const scene = run.phase === 'active' ? scenes[run.step] : undefined;
  return scene ? { ...scene, choices: [...scene.choices, leave] } : { place: '', scene: '', choices: [] };
}

const unsafe = new Set(['touch-sleeping', 'force-purpose', 'enter-without-knock', 'force-tamo', 'force-shelter',
  'force-cub', 'conceal-route', 'keep-separation', 'override-personal']);
const incorrectRisk = new Set(['wrong-amber', 'wrong-red', 'wrong-black']);

function settled(r: ShelterRun): boolean {
  const { waking: w, lawWall: l, routePolicy: p, routeBoard: b, firstCare: c, brother: q,
    shelter: s, secondCare: v, borynTrip: t, training: d } = r;
  return w.ankleReleased && w.apology && w.sleepLaw && w.nightmaresExcluded &&
    same(l.columns, columns) && same(l.sharedLaws, sharedLaws) && l.knownEmergencyBlade &&
    l.concealedBladesRemoved === 2 && l.careRequiresExplanation && l.rulesQuestionable && l.appliesToBoryn &&
    p.purposeRefusable && p.appealAccepted && p.routeRequired && p.expectedReturnRequired &&
    p.purposeRefusalRisk === 'amber' && p.activePursuitRisk === 'red' && p.surveillanceOverride === 'black' &&
    b.bedroomKnockWait && b.mapped && b.corrections === 3 && b.dangerMarks &&
    c.admittedByHousehold && c.permission && c.explainedAndChoiceRespected && q.goneNotDeclaredDead && q.ruleQuestioned &&
    s.householdConsent && s.location === 'floor-near-stove' && s.mattressVoluntary && s.breadOffered &&
    s.departureFree && s.noFollowRefusal && s.roofRoute === 'green' && s.companyAsked &&
    v.protectionExplained && v.householdAdmission && v.cubPermission && v.licenseTruthful && v.careExplained &&
    v.valveRepaired && v.valveTests === 3 && v.barterOffered === 'two-potatoes' && v.voluntaryRuleCopy &&
    t.route === 'west tram / Red Foundry stairs' && t.expectedReturn === 'before midnight' && t.purposePrivate &&
    t.risk === 'amber' && t.requestNotCommand && t.envelopeReviewed && t.controllingInstructionsRemoved === 2 &&
    t.brothersDecideTogetherness && t.noAutomaticAdultAuthority && t.envelopeSigned && t.returned === '23:37' && t.dinnerSaved &&
    d.interrupted && d.explained && d.separateAttempt && d.kaiAnchored && d.jaxReadDistance && d.separateAttemptFailed &&
    d.coordinated && d.cupsReached === 1 && d.cooperation === 'inconsistent' && d.teacherExplanations === 'improving' &&
    l.personalUnanimity && same(l.personalSuspension, personalDomains);
}

export function advanceShelter(r: ShelterRun, action: string): ShelterRun {
  if (typeof action !== 'string' || r.phase !== 'active' || r.actions.includes(action) ||
      !shelterScene(r).choices.some((c) => c.id === action)) return r;
  if (incorrectRisk.has(action)) return { ...r, message: 'That marking does not describe the agreed risk. Choose the correct mark.' };
  const next: ShelterRun = { ...r, actions: [...r.actions, action], message: '' };
  if (action === 'leave') return { ...next, phase: 'left', message: 'You leave freely. This visit earns no new chapter receipt.' };
  if (unsafe.has(action)) return { ...next, phase: 'defeat', message: 'That choice violates a household boundary. No new chapter receipt was earned.' };

  switch (action) {
    case 'release-ankle': next.waking = { ...r.waking, ankleReleased: true }; break;
    case 'apologize':
      if (!r.waking.ankleReleased) return r;
      next.waking = { ...r.waking, apology: true }; break;
    case 'sleep-law':
      if (!r.waking.apology) return r;
      next.waking = { ...r.waking, sleepLaw: true }; break;
    case 'nightmares':
      if (!r.waking.sleepLaw) return r;
      next.waking = { ...r.waking, nightmaresExcluded: true }; break;
    case 'law-wall': next.lawWall = { ...r.lawWall, columns: [...columns] }; break;
    case 'shared-laws':
      if (!same(r.lawWall.columns, columns)) return r;
      next.lawWall = { ...r.lawWall, sharedLaws: [...sharedLaws] }; break;
    case 'known-blade': next.lawWall = { ...r.lawWall, knownEmergencyBlade: true }; break;
    case 'remove-blades':
      if (!r.lawWall.knownEmergencyBlade) return r;
      next.lawWall = { ...r.lawWall, concealedBladesRemoved: 2 }; break;
    case 'refuse-purpose': next.routePolicy = { ...r.routePolicy, purposeRefusable: true }; break;
    case 'appeal':
      if (!r.routePolicy.purposeRefusable || !r.lawWall.sharedLaws.includes('anyone-may-appeal')) return r;
      next.routePolicy = { ...r.routePolicy, appealAccepted: true, routeRequired: true, expectedReturnRequired: true }; break;
    case 'amber':
      if (!r.routePolicy.appealAccepted) return r;
      next.routePolicy = { ...r.routePolicy, purposeRefusalRisk: 'amber' }; break;
    case 'red':
      if (r.routePolicy.purposeRefusalRisk !== 'amber') return r;
      next.routePolicy = { ...r.routePolicy, activePursuitRisk: 'red' }; break;
    case 'black':
      if (r.routePolicy.activePursuitRisk !== 'red') return r;
      next.routePolicy = { ...r.routePolicy, surveillanceOverride: 'black' }; break;
    case 'knock-wait': next.routeBoard = { ...r.routeBoard, bedroomKnockWait: true }; break;
    case 'route-map': next.routeBoard = { ...r.routeBoard, mapped: true }; break;
    case 'route-corrections':
      if (!r.routeBoard.mapped) return r;
      next.routeBoard = { ...r.routeBoard, corrections: 3 }; break;
    case 'danger-marks':
      if (r.routeBoard.corrections !== 3 || r.routePolicy.surveillanceOverride !== 'black') return r;
      next.routeBoard = { ...r.routeBoard, dangerMarks: true }; break;
    case 'admit-tamo': next.firstCare = { ...r.firstCare, admittedByHousehold: true }; break;
    case 'ask-tamo':
      if (!r.firstCare.admittedByHousehold) return r;
      next.firstCare = { ...r.firstCare, permission: true }; break;
    case 'explain-care':
      if (!r.firstCare.permission) return r;
      next.firstCare = { ...r.firstCare, explainedAndChoiceRespected: true }; break;
    case 'care-law':
      if (!r.firstCare.explainedAndChoiceRespected) return r;
      next.lawWall = { ...r.lawWall, careRequiresExplanation: true }; break;
    case 'ask-brother': next.brother = { ...r.brother, goneNotDeclaredDead: true }; break;
    case 'question-law':
      if (!r.brother.goneNotDeclaredDead) return r;
      next.brother = { ...r.brother, ruleQuestioned: true };
      next.lawWall = { ...r.lawWall, rulesQuestionable: true }; break;
    case 'apply-to-boryn':
      if (!r.lawWall.rulesQuestionable) return r;
      next.lawWall = { ...r.lawWall, appliesToBoryn: true }; break;
    case 'start-drill': next.training = { ...r.training, interrupted: true }; break;
    case 'household-stay': next.shelter = { ...r.shelter, householdConsent: true }; break;
    case 'choose-floor':
      if (!r.shelter.householdConsent) return r;
      next.shelter = { ...r.shelter, location: 'floor-near-stove' }; break;
    case 'mattress-choice':
      if (r.shelter.location !== 'floor-near-stove') return r;
      next.shelter = { ...r.shelter, mattressVoluntary: true }; break;
    case 'bread': next.shelter = { ...r.shelter, breadOffered: true }; break;
    case 'leave-free':
      if (!r.routePolicy.purposeRefusable) return r;
      next.shelter = { ...r.shelter, departureFree: true, noFollowRefusal: true }; break;
    case 'roof-note':
      if (!r.shelter.departureFree) return r;
      next.shelter = { ...r.shelter, roofRoute: 'green' }; break;
    case 'ask-company':
      if (r.shelter.roofRoute !== 'green') return r;
      next.shelter = { ...r.shelter, companyAsked: true }; break;
    case 'explain-knock': next.secondCare = { ...r.secondCare, protectionExplained: true }; break;
    case 'admit-hare':
      if (!r.secondCare.protectionExplained) return r;
      next.secondCare = { ...r.secondCare, householdAdmission: true }; break;
    case 'cub-consent':
      if (!r.secondCare.householdAdmission) return r;
      next.secondCare = { ...r.secondCare, cubPermission: true }; break;
    case 'unlicensed': next.secondCare = { ...r.secondCare, licenseTruthful: true }; break;
    case 'care-cub':
      if (!r.secondCare.cubPermission || !r.secondCare.licenseTruthful || !r.lawWall.careRequiresExplanation) return r;
      next.secondCare = { ...r.secondCare, careExplained: true }; break;
    case 'repair-valve': next.secondCare = { ...r.secondCare, valveRepaired: true }; break;
    case 'test-valve-1': case 'test-valve-2': case 'test-valve-3': {
      const expectedCheck = Number(action.slice(-1));
      if (!r.secondCare.valveRepaired || r.secondCare.valveTests + 1 !== expectedCheck) return r;
      next.secondCare = { ...r.secondCare, valveTests: expectedCheck }; break;
    }
    case 'potato-barter':
      if (r.secondCare.valveTests !== 3) return r;
      next.secondCare = { ...r.secondCare, barterOffered: 'two-potatoes' }; break;
    case 'share-laws':
      if (r.secondCare.barterOffered !== 'two-potatoes') return r;
      next.secondCare = { ...r.secondCare, voluntaryRuleCopy: true }; break;
    case 'boryn-route':
      if (!r.routePolicy.routeRequired || !r.routePolicy.expectedReturnRequired || !r.routePolicy.purposeRefusable) return r;
      next.borynTrip = { ...r.borynTrip, route: 'west tram / Red Foundry stairs', expectedReturn: 'before midnight', purposePrivate: true }; break;
    case 'boryn-amber':
      if (!r.borynTrip.route) return r;
      next.borynTrip = { ...r.borynTrip, risk: 'amber' }; break;
    case 'request-not-command': next.borynTrip = { ...r.borynTrip, requestNotCommand: true }; break;
    case 'open-envelope':
      if (!r.borynTrip.requestNotCommand) return r;
      next.borynTrip = { ...r.borynTrip, envelopeReviewed: true }; break;
    case 'remove-control':
      if (!r.borynTrip.envelopeReviewed) return r;
      next.borynTrip = { ...r.borynTrip, controllingInstructionsRemoved: 2 }; break;
    case 'no-separation':
      if (r.borynTrip.controllingInstructionsRemoved !== 2) return r;
      next.borynTrip = { ...r.borynTrip, brothersDecideTogetherness: true, noAutomaticAdultAuthority: true }; break;
    case 'sign-envelope':
      if (!r.borynTrip.brothersDecideTogetherness || !r.borynTrip.noAutomaticAdultAuthority) return r;
      next.borynTrip = { ...r.borynTrip, envelopeSigned: true }; break;
    case 'return-dinner':
      if (!r.borynTrip.envelopeSigned || r.borynTrip.risk !== 'amber') return r;
      next.borynTrip = { ...r.borynTrip, returned: '23:37', dinnerSaved: true }; break;
    case 'explain-seams':
      if (!r.training.interrupted || !r.borynTrip.dinnerSaved) return r;
      next.training = { ...r.training, explained: true }; break;
    case 'separate-attempt':
      if (!r.training.explained) return r;
      next.training = { ...r.training, separateAttempt: true }; break;
    case 'kai-anchor':
      if (!r.training.separateAttempt) return r;
      next.training = { ...r.training, kaiAnchored: true }; break;
    case 'jax-read':
      if (!r.training.kaiAnchored || !r.training.separateAttempt) return r;
      next.training = { ...r.training, jaxReadDistance: true, separateAttemptFailed: true }; break;
    case 'cooperate':
      if (!r.training.separateAttemptFailed || !r.training.kaiAnchored || !r.training.jaxReadDistance) return r;
      next.training = { ...r.training, coordinated: true }; break;
    case 'first-cup':
      if (!r.training.coordinated || r.training.cupsReached !== 0) return r;
      next.training = { ...r.training, cupsReached: 1 }; break;
    case 'record-results':
      if (r.training.cupsReached !== 1) return r;
      next.training = { ...r.training, cooperation: 'inconsistent', teacherExplanations: 'improving' }; break;
    case 'unanimity':
      next.lawWall = { ...r.lawWall, personalUnanimity: true, personalSuspension: [...personalDomains] };
      if (!settled(next)) return { ...next, phase: 'defeat', message: 'The required household decisions are incomplete. No chapter receipt was earned.' };
      next.phase = 'complete';
      next.message = 'Power is answerable in this shelter. Each person can question rules and defend their own personal boundaries.';
      break;
    default: return r;
  }
  return { ...next, step: next.step + 1 };
}

export const shelterComplete = (r: ShelterRun) => r.phase === 'complete' && settled(r);

export function readChapterTwelveReceipt(value: unknown): ChapterTwelveReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<ChapterTwelveReceipt>;
  if (v.ruleset !== SHELTER_RULESET || !Array.isArray(v.actions) || v.actions.length !== scenes.length) return null;
  let r = newShelterRun();
  for (const action of v.actions) {
    const next = advanceShelter(r, action);
    if (next === r || next.actions.length !== r.actions.length + 1 || next.phase === 'left' || next.phase === 'defeat') return null;
    r = next;
  }
  return shelterComplete(r) ? { ruleset: SHELTER_RULESET, actions: [...r.actions] } : null;
}
