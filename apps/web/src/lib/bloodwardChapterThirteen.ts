export const CHAPTER_THIRTEEN_TITLE = 'School for Registered Blood';
export const SCHOOL_RULESET = 'bloodward-school-v1';

export type ChapterThirteenReceipt = { ruleset: typeof SCHOOL_RULESET; actions: string[] };
type Phase = 'active' | 'complete' | 'left' | 'defeat';
type Choice = { id: string; label: string };
type Scene = { place: string; scene: string; choices: Choice[] };

export interface SchoolRun {
  step: number;
  phase: Phase;
  actions: string[];
  message: string;
  records: {
    coverRead: boolean; permissionConfirmed: boolean; coverName: string | null;
    documentedGuardian: 'bird' | null; identitiesSeparate: boolean; frontArch: boolean;
  };
  intake: {
    amberRespected: boolean; kaiPlacement: 'provisional' | null; failedTerminal: boolean;
    symbols: string[]; teacher: 'Nemi' | null; studentOnly: boolean; guardianWait: 'fourth-bell' | null;
  };
  classroom: {
    assignmentQuestioned: boolean; appealReliable: false | null; corrections: number;
    kaiResult: 'advanced' | null; jaxAssessment: 'rail-routes' | null;
  };
  lunch: {
    segregated: boolean; intakeChildren: number; categories: string[]; chosenNamesCount: number;
    route: 'Ironvein' | null; memoryContact: boolean; unauthorizedReading: boolean;
    selectionEvidence: boolean; withdrawal: boolean; acknowledgment: boolean;
    tableMembers: string[]; ordinaryDignity: boolean;
  };
  compliance: {
    refusals: number; seventhRefused: boolean; panelFailure: boolean; doorsUnlocked: boolean;
    dividerRetracted: boolean; alarm: boolean; celebrationStopped: boolean; borynEntry: 'unlocked' | null;
    evidenceShown: boolean; risk: 'black' | null; relayRemoved: boolean; teacherPromise: boolean;
  };
  rescue: {
    memoryScope: 'mechanism-and-prior-handlers' | null; kaiThread: boolean; jaxSpark: boolean;
    collectiveWitnesses: number; neighbors: string[]; childrenRescued: number; vanEmpty: boolean;
    fourthBellReturn: boolean; expulsion: 'threatened' | null;
  };
  evidence: {
    codes: Record<string, string>; rationsConfirmed: boolean; highComplianceRejected: boolean;
    kaiCode: 'D-L' | null; jaxCode: 'D-L' | null;
    ownOnly: boolean; wrapped: boolean; volunteers: string[]; trayCount: number;
    namesPosted: boolean; reports: number; // Days of reports, not a count of documents.
  };
  aftermath: {
    memoryLaw: string | null; game: 'Name Everything Wrong' | null; kaiInitialRefusal: boolean;
    seliEntry: boolean; kaiEdited: boolean; assignments: string[]; jaxRefusal: boolean;
    kaiCup: boolean; earlyEnd: boolean;
  };
}

const choice = (id: string, label: string): Choice => ({ id, label });
const makeScene = (place: string, scene: string, id: string, label: string, ...alternatives: Choice[]): Scene =>
  ({ place, scene, choices: [choice(id, label), ...alternatives] });
const leave = choice('leave', 'End the school visit without a new chapter receipt');
const symbols = ['crossed-fang', 'storm-crown', 'ember-shield', 'open-web-eye'];
const categories = ['strength', 'endurance', 'docility', 'transfer-suitability'];
const tableMembers = ['Seli', 'Senn', 'Hollen', 'Jax', 'Kai', 'Orri'];
const neighbors = ['Auntie Venn', 'Tamo’s mother', 'four neighbors'];
const volunteers = ['Hollen', 'Senn', 'Orri'];
const assignments = ['Hollen: security collar', 'Senn: clay whistle', 'Rikka: scorched spoon'];
const memoryLaw = 'NECESSITY MUST BE EXPLAINED. GOOD RESULTS DO NOT ERASE THE COST.';
const same = (actual: readonly string[], expected: readonly string[]) =>
  actual.length === expected.length && actual.every((value, i) => value === expected[i]);

// Bloodward manuscript PDF pp. 145–154 (printed pp. 141–150).
// This chapter is a bounded narrative adaptation: fictional scanners and lock
// releases are story decisions, not actual electrical/security instructions.
// The six refusals have only three expressly quoted statements in the source;
// the others intentionally remain unnamed. The tray-protest retrospective
// mentions the scanner again; it is not a second scanner event.
const scenes: readonly Scene[] = [
  makeScene('Bloodward Loft · Government-gray papers',
    'Kai’s papers contain the name KAISON QUILL and a claimed birthday he does not remember. Jax’s documented guardian is a bird. The invented records are cover, not a new identity or kinship.',
    'read-records', 'Both brothers · Distinguish cover records from their own identities',
    choice('claim-cover-truth', 'Treat these documents as their real history and parentage')),
  makeScene('A courier’s prior permission',
    'Boryn explains that the dead courier Lessa Quill gave permission before her death for the names to protect people the city would erase. That leaves the papers uncomfortable even with permission.',
    'permission-record', 'Acknowledge the permission without claiming a new family'),
  makeScene('Ashblock Civic School · Two entrances',
    'Three linked towers enclose a crowded courtyard. Registered families enter under banners at the front; unregistered children wait at the side intake by bins and furnace vents.',
    'front-arch', 'Follow Boryn through the front arch'),
  makeScene('A clerk and an alarm plate',
    'Primary lineage is demanded. Boryn declares mixed and undeclared; the clerk reaches for an alarm. Kai touches Boryn’s wrist and marks the danger amber. Boryn steps back.',
    'intake-amber', 'Kai · Give the amber signal; Boryn respects it'),
  makeScene('Kai’s provisional placement',
    'The terminal hesitates at Kai’s lineage field and accepts provisional placement. No verified bloodline is established.',
    'kai-provisional', 'Record provisional placement only'),
  makeScene('The four symbols',
    'Jax presents his thumb. Blue light crawls up his arm; Kai’s fangs answer. The screens flash a crossed fang, storm crown, ember shield and open web-eye, then go black. Boryn removes the smoking reader.',
    'jax-reader', 'Acknowledge the involuntary response and failed terminal'),
  makeScene('Instructor Nemi',
    'A sand-fox instructor intervenes before security arrives. Nemi offers an equipment-failure cover story, despite no train passing, and ushers the boys through the inner door.',
    'nemi-intervenes', 'Follow Instructor Nemi'),
  makeScene('Students only',
    'Nemi stops Boryn. Guardians return at fourth bell. He promises to wait across the street under the broken transit sign and leaves without arguing.',
    'respect-student-only', 'Boryn · Respect the student-only boundary and return time',
    choice('force-entry', 'Force Boryn into the school against the boundary')),
  makeScene('Civic lineage',
    'A class mural assigns approved blood families to work. Jax challenges the notion that a child’s blood can determine their occupation.',
    'question-assignment', 'Jax · Question assignment as destiny',
    choice('declare-destiny', 'Accept that a child’s blood determines their future')),
  makeScene('Appeal is not equal access',
    'The frightened instructor mentions appeals. Jax asks whether unregistered children can appeal. Nemi admits they cannot reliably do so.',
    'appeal-unreliable', 'Record the unequal access to appeal'),
  makeScene('Kai’s reading assessment',
    'Kai finishes in eleven minutes and corrects two errors in a wall diagram. The evaluator changes the label from difficult to advanced after Nemi observes the work.',
    'kai-reading', 'Kai · Correct both errors and record the assessment'),
  makeScene('Jax’s assessment',
    'Jax leaves the assigned sheet unfinished and instead maps rail routes and patrol-camera timing. He understands the questions, but challenges their demand for obedience.',
    'jax-assessment', 'Jax · Record his separate, unfinished assessment'),
  makeScene('Midday · The divider',
    'Registered students receive metal trays; provisional students receive paper. Seven intake children have numbered slates behind a divider. A clerk classifies them for strength, endurance, docility and transfer suitability.',
    'meal-segregation', 'Observe the seven children and their numbered slates'),
  makeScene('Nemi’s folded copy',
    'Nemi admits the district disguises labor evaluation as vocational placement. She supplies a folded list of seven numbers paired with seven chosen names and a vehicle route toward Ironvein; students are not under orders to act.',
    'nemi-list', 'Receive the voluntarily supplied evidence'),
  makeScene('The cost of contact',
    'Kai touches the paper. An involuntary memory impression of a clerk, purple seal wax and a hidden attendance ledger reveals that the Covenant selects children through school records. Kai pulls away; information remains, but permission was absent.',
    'memory-contact', 'Kai · Withdraw; distinguish the memory impression from consent'),
  makeScene('A violation is still a violation',
    'The information could protect children, but Kai recognizes that reading the paper without permission crossed the memory boundary.',
    'acknowledge-reading', 'Kai · Acknowledge the violation without excusing it',
    choice('justify-memory', 'Declare useful memory readings automatically permissible')),
  makeScene('Third bell · Compliance 1 of 6',
    'The wall scanner demands acceptance of assignment for public necessity.',
    'refuse-1', 'Jax · Refuse statement one'),
  makeScene('Third bell · Compliance 2 of 6',
    'The scanner demands trust in registered authority to interpret blood.',
    'refuse-2', 'Jax · Refuse statement two'),
  makeScene('Third bell · Compliance 3 of 6',
    'The scanner demands reporting undeclared abilities.',
    'refuse-3', 'Jax · Refuse statement three'),
  makeScene('Third bell · Compliance 4 of 6',
    'The assessment continues.',
    'refuse-4', 'Jax · Refuse statement four'),
  makeScene('Third bell · Compliance 5 of 6',
    'The assessment continues.',
    'refuse-5', 'Jax · Refuse statement five'),
  makeScene('Third bell · Compliance 6 of 6',
    'The sixth refusal completes the assessment. The system marks Jax noncompliant.',
    'refuse-6', 'Jax · Refuse statement six'),
  makeScene('A seventh statement for Jax alone',
    'Only Jax receives a separate request to consent to lineage resolution. Stormlight moves around the frame; Kai warns him that the machine does not understand refusal.',
    'reject-resolution', 'Jax · Refuse lineage resolution',
    choice('accept-resolution', 'Let the school resolve Jax’s lineage as an assigned identity')),
  makeScene('The compliance panels fail',
    'Jax’s narrow current reaches the scanner. All hallway compliance panels shut down, doors unlock, the intake divider retracts and the alarm sounds.',
    'scanner-current', 'Jax · Defy the scanner with a narrow current'),
  makeScene('An alarm is not a revolution',
    'Students cheer. Nemi stops the celebration as security arrives. Electrical failure alone has changed neither the transfer system nor the school’s authority.',
    'stop-celebration', 'Nemi · Stop the celebration and acknowledge the unresolved danger',
    choice('celebrate-victory', 'Declare the school and Covenant defeated')),
  makeScene('Through the unlocked entrance',
    'Boryn arrives from across the street and walks through the unlocked entrance rather than breaking the door. The clerk accuses Jax of sabotage.',
    'boryn-enters', 'Boryn · Enter without breaking the door or attacking anyone'),
  makeScene('What the system already endangered',
    'Kai holds up Nemi’s list. The clerk reacts, and Boryn’s expression turns dangerous. Kai touches his wrist again.',
    'show-list', 'Kai · Show the evidence rather than attack'),
  makeScene('Amber becomes black',
    'Boryn identifies black surveillance: purple light moves through the attendance terminal. The preceding household rule makes surveillance override lower risk markings.',
    'surveillance-black', 'Mark the observed surveillance black',
    choice('wrong-risk', 'Keep the risk amber despite observed surveillance')),
  makeScene('The Covenant’s hidden relay',
    'Nemi removes a hidden relay carrying the Covenant closed-eye seal. Dismantling the relay provides evidence, not proof the whole institution has been cleared.',
    'remove-relay', 'Nemi · Remove the closed-eye relay'),
  makeScene('Return tomorrow',
    'The clerk threatens expulsion. Nemi promises to document the failure and teach on the public steps if necessary. The administration has not conceded.',
    'teach-public', 'Nemi · Commit to documenting the failure and continuing class'),
  makeScene('The gray van',
    'The seven children are being moved toward a gray transport van. Kai and Jax share a direction, not a plan or a fused mind. Kai confines his thread to the van’s mechanism and the hands that used it, never to the children.',
    'lock-mechanism', 'Kai · Read only the mechanism and its prior handlers',
    choice('read-children', 'Read the children’s memories without permission')),
  makeScene('A separate contribution',
    'Jax contributes a precise spark to the release. The rear doors open. His contribution remains distinct from Kai’s thread.',
    'release-spark', 'Jax · Make the separate release contribution'),
  makeScene('Neighbors and public witnesses',
    'The seven children run toward the market crowd. Auntie Venn, Tamo’s mother and four neighbors are waiting with blankets and carts after Boryn’s signal. Forty residents demand names, warrants and camera witnesses.',
    'residents', 'Recognize the collective reception and witness protection'),
  makeScene('The van leaves empty',
    'Security cannot seize the children in front of the residents demanding evidence. The van leaves empty. Seven children escaped through a collective action, not a single hero’s victory.',
    'empty-van', 'Confirm all seven reached the public crowd and the van is empty'),
  makeScene('Fourth bell',
    'Boryn stands across the street beneath the transit sign as promised. The boys are threatened with expulsion, not expelled and not awarded permanent immunity.',
    'fourth-bell', 'Acknowledge Boryn’s return promise and the unresolved threat'),
  makeScene('The school’s first change · One table',
    'Over subsequent lunches Seli, Senn, Hollen, Jax and Kai share a table. Hollen finds a chair after his former companions avoid the social risk of discussing the van.',
    'lunch-table', 'Make space at the shared lunch table'),
  makeScene('Orri and the jacket',
    'Orri asks about Kai’s folded limbs. Their joking conversation lets him sit without treating Kai’s body as dangerous. During the week children find everyday uses for the limbs rather than calling them unnatural.',
    'orri-question', 'Kai · Welcome Orri without surrendering bodily dignity'),
  makeScene('Hidden lunch codes',
    'Paper trays reveal Senn’s Q-2, Hollen’s S-1 and Orri’s N-4. Jax sees no visible code at first. The classification symbols match the copied transfer sheet.',
    'tray-codes', 'Compare the visible codes without taking another person’s tray'),
  makeScene('Differentiated rations',
    'Nemi confirms the codes affect school food: strength lines receive more protein on assessment days, endurance lines more salt, and possible relocation lines portable meals. Kai touches only his own tray.',
    'confirm-rations', 'Kai · Ask about the ration evidence without touching another tray'),
  makeScene('High compliance is not consent',
    'Nemi tells Hollen that S-1 means strength and high compliance. Hollen protests that he never asked for it. A registered collar has not protected him from classification.',
    'reject-compliance', 'Hollen · Reject the equation of classification and agreement'),
  makeScene('Kai’s private code',
    'Kai turns over his own tray. Beneath the paper lining is a purple D-L mark, with no number: divided lineage. The school used the phrase privately before it became a public accusation.',
    'kai-dl', 'Kai · Reveal his own D-L evidence'),
  makeScene('Jax’s private code',
    'Jax finds the same purple D-L mark beneath his own lining. Matching labels do not collapse the brothers into a single identity.',
    'jax-dl', 'Jax · Reveal his own D-L evidence'),
  makeScene('Protect the copies',
    'Nemi urges the boys to retain the evidence. Kai wraps the two trays in cloth; nothing establishes that his right to collect objects extends to someone else’s property.',
    'keep-trays', 'Preserve the brothers’ two trays'),
  makeScene('Hollen’s choice',
    'Hollen’s father calls taking school property theft. Hollen chooses to give his own tray as evidence against a future claim that he agreed.',
    'hollen-volunteers', 'Hollen · Volunteer his own tray',
    choice('force-tray', 'Take Hollen’s tray without his agreement')),
  makeScene('Senn’s contribution',
    'Senn adds her own tray to those offered at the table.',
    'senn-volunteers', 'Senn · Volunteer her own tray'),
  makeScene('Orri’s contribution',
    'Orri adds his own tray. Evidence gathering depends on people choosing to participate, not on Kai reading minds or compelling agreement.',
    'orri-volunteers', 'Orri · Volunteer his own tray'),
  makeScene('From nine to fourteen to twenty-six',
    'The table’s voluntarily offered trays grow to nine, then fourteen, then twenty-six. A cafeteria worker quietly stops collecting them.',
    'collect-trays', 'Record the final count of twenty-six trays'),
  makeScene('A name beyond a category',
    'Students copy their chosen names and ordinary facts alongside the official codes. D-L appears separately for Kai and Jax. Nemi reads the charcoal copies and does not erase them.',
    'names-not-labels', 'Keep the chosen names and individual lives visible'),
  makeScene('Reports, not victory',
    'Nemi says the students created four days of reports, not a victory. Boryn expects the brothers to return to ordinary life and learn to navigate its difficulties.',
    'reports', 'Record the four days of reports; keep the institution’s threat unresolved'),
  makeScene('Bloodward Loft · The memory law',
    'Kai remembers the children’s numbered slates and Ironvein smoke. The useful knowledge helped seven escape, but it did not erase the violation. Kai adds a sentence to the memory law.',
    'memory-law', 'Kai · Record necessity must be explained; good results do not erase the cost'),
  makeScene('Name Everything Wrong',
    'The next morning children choose official categories and add three personal facts each that those categories cannot contain.',
    'name-game', 'Start the voluntary category-and-identity game'),
  makeScene('Kai can refuse',
    'Kai initially refuses to participate. The game does not give the group authority to require personal disclosures.',
    'kai-refuses', 'Kai · Preserve the freedom to decline',
    choice('force-identity', 'Make participation and personal disclosure mandatory')),
  makeScene('Seli’s entry',
    'Seli writes an entry for Kai: divided lineage, fixes things, dislikes being asked if he is fixing things, secretly likes pepper cake.',
    'seli-entry', 'Acknowledge Seli’s entry without treating it as mandatory truth'),
  makeScene('Kai’s edit',
    'Kai crosses out “secretly.” The class takes the correction as confirmation. His correction stands on his own terms, not the institution’s.',
    'kai-edit', 'Kai · Make his own correction'),
  makeScene('An object from home',
    'After school reopens, Nemi changes an assignment. Hollen brings a security collar, Senn her father’s clay whistle, and Rikka a scorched spoon. Each explains what adults misunderstand about it.',
    'objects-assignment', 'Hear the three voluntary object accounts'),
  makeScene('Jax’s refusal',
    'Jax brings nothing, and tells Nemi he refused because the assignment lacked scope. She makes a note and the lesson continues.',
    'jax-refuses', 'Jax · Decline the assignment',
    choice('force-object', 'Require Jax to surrender an object and explain it')),
  makeScene('Kai’s repaired blue cup',
    'Kai chooses to share the cup and black resin seam. Boryn neither confiscated it, demanded gratitude, made it a debt nor blamed Kai when the handle broke. The cup matters because nobody used it to trap him. Jax listens rather than teasing.',
    'kai-cup', 'Kai · Share the significance of his own cup'),
  makeScene('The lesson ends',
    'Nemi ends the assignment early. The account of the cup stands on its own. The Covenant’s threat and the school’s classifications remain unresolved.',
    'end-assignment', 'Close the chapter without claiming a larger victory'),
];

export function newSchoolRun(): SchoolRun {
  return {
    step: 0, phase: 'active', actions: [], message: 'No record, category or assignment has the right to replace a person.',
    records: { coverRead: false, permissionConfirmed: false, coverName: null, documentedGuardian: null,
      identitiesSeparate: false, frontArch: false },
    intake: { amberRespected: false, kaiPlacement: null, failedTerminal: false, symbols: [], teacher: null,
      studentOnly: false, guardianWait: null },
    classroom: { assignmentQuestioned: false, appealReliable: null, corrections: 0,
      kaiResult: null, jaxAssessment: null },
    lunch: { segregated: false, intakeChildren: 0, categories: [], chosenNamesCount: 0, route: null,
      memoryContact: false, unauthorizedReading: false, selectionEvidence: false, withdrawal: false,
      acknowledgment: false, tableMembers: [], ordinaryDignity: false },
    compliance: { refusals: 0, seventhRefused: false, panelFailure: false, doorsUnlocked: false,
      dividerRetracted: false, alarm: false, celebrationStopped: false, borynEntry: null,
      evidenceShown: false, risk: null, relayRemoved: false, teacherPromise: false },
    rescue: { memoryScope: null, kaiThread: false, jaxSpark: false, collectiveWitnesses: 0,
      neighbors: [], childrenRescued: 0, vanEmpty: false, fourthBellReturn: false, expulsion: null },
    evidence: { codes: {}, rationsConfirmed: false, highComplianceRejected: false, kaiCode: null, jaxCode: null,
      ownOnly: false, wrapped: false, volunteers: [], trayCount: 0, namesPosted: false, reports: 0 },
    aftermath: { memoryLaw: null, game: null, kaiInitialRefusal: false, seliEntry: false, kaiEdited: false,
      assignments: [], jaxRefusal: false, kaiCup: false, earlyEnd: false },
  };
}

export function schoolScene(run: SchoolRun): Scene {
  const scene = run.phase === 'active' ? scenes[run.step] : undefined;
  return scene ? { ...scene, choices: [...scene.choices.map((c) => ({ ...c })), { ...leave }] } :
    { place: '', scene: '', choices: [] };
}

const unsafe = new Set(['claim-cover-truth', 'force-entry', 'declare-destiny', 'justify-memory', 'accept-resolution',
  'celebrate-victory', 'read-children', 'force-tray', 'force-identity', 'force-object']);

function settled(r: SchoolRun): boolean {
  const { records: a, intake: i, classroom: c, lunch: l, compliance: p, rescue: s, evidence: e, aftermath: f } = r;
  return a.coverRead && a.permissionConfirmed && a.coverName === 'KAISON QUILL' &&
    a.documentedGuardian === 'bird' && a.identitiesSeparate && a.frontArch &&
    i.amberRespected && i.kaiPlacement === 'provisional' && i.failedTerminal && same(i.symbols, symbols) &&
    i.teacher === 'Nemi' && i.studentOnly && i.guardianWait === 'fourth-bell' &&
    c.assignmentQuestioned && c.appealReliable === false && c.corrections === 2 && c.kaiResult === 'advanced' &&
    c.jaxAssessment === 'rail-routes' && l.segregated && l.intakeChildren === 7 && same(l.categories, categories) &&
    l.chosenNamesCount === 7 && l.route === 'Ironvein' && l.memoryContact && l.unauthorizedReading &&
    l.selectionEvidence && l.withdrawal && l.acknowledgment && same(l.tableMembers, tableMembers) && l.ordinaryDignity &&
    p.refusals === 6 && p.seventhRefused && p.panelFailure && p.doorsUnlocked && p.dividerRetracted &&
    p.alarm && p.celebrationStopped && p.borynEntry === 'unlocked' && p.evidenceShown && p.risk === 'black' &&
    p.relayRemoved && p.teacherPromise && s.memoryScope === 'mechanism-and-prior-handlers' && s.kaiThread &&
    s.jaxSpark && s.collectiveWitnesses === 40 && same(s.neighbors, neighbors) && s.childrenRescued === 7 &&
    s.vanEmpty && s.fourthBellReturn && s.expulsion === 'threatened' &&
    Object.keys(e.codes).length === 3 && e.codes.Senn === 'Q-2' && e.codes.Hollen === 'S-1' && e.codes.Orri === 'N-4' &&
    e.rationsConfirmed && e.highComplianceRejected && e.kaiCode === 'D-L' && e.jaxCode === 'D-L' && e.ownOnly &&
    e.wrapped && same(e.volunteers, volunteers) && e.trayCount === 26 && e.namesPosted && e.reports === 4 &&
    f.memoryLaw === memoryLaw && f.game === 'Name Everything Wrong' && f.kaiInitialRefusal && f.seliEntry &&
    f.kaiEdited && same(f.assignments, assignments) && f.jaxRefusal && f.kaiCup && f.earlyEnd;
}

export function advanceSchool(r: SchoolRun, action: string): SchoolRun {
  if (typeof action !== 'string' || r.phase !== 'active' || r.actions.includes(action) ||
      !schoolScene(r).choices.some((c) => c.id === action)) return r;
  if (action === 'wrong-risk') return { ...r, message: 'Observed Covenant surveillance overrides amber. Record black before continuing.' };
  const next: SchoolRun = { ...r, actions: [...r.actions, action], message: '' };
  if (action === 'leave') return { ...next, phase: 'left', message: 'You end the visit. This attempt earns no new chapter receipt.' };
  if (unsafe.has(action)) return { ...next, phase: 'defeat', message: 'That choice violates the chapter’s boundaries or claims an unearned victory. No new chapter receipt was earned.' };

  switch (action) {
    case 'read-records':
      next.records = { ...r.records, coverRead: true, coverName: 'KAISON QUILL', documentedGuardian: 'bird', identitiesSeparate: true }; break;
    case 'permission-record':
      if (!r.records.coverRead || !r.records.identitiesSeparate) return r;
      next.records = { ...r.records, permissionConfirmed: true }; break;
    case 'front-arch':
      if (!r.records.permissionConfirmed) return r;
      next.records = { ...r.records, frontArch: true }; break;
    case 'intake-amber':
      if (!r.records.frontArch) return r;
      next.intake = { ...r.intake, amberRespected: true }; break;
    case 'kai-provisional':
      if (!r.intake.amberRespected) return r;
      next.intake = { ...r.intake, kaiPlacement: 'provisional' }; break;
    case 'jax-reader':
      if (r.intake.kaiPlacement !== 'provisional') return r;
      next.intake = { ...r.intake, failedTerminal: true, symbols: [...symbols] }; break;
    case 'nemi-intervenes':
      if (!r.intake.failedTerminal || !same(r.intake.symbols, symbols)) return r;
      next.intake = { ...r.intake, teacher: 'Nemi' }; break;
    case 'respect-student-only':
      if (r.intake.teacher !== 'Nemi') return r;
      next.intake = { ...r.intake, studentOnly: true, guardianWait: 'fourth-bell' }; break;
    case 'question-assignment':
      if (!r.intake.studentOnly) return r;
      next.classroom = { ...r.classroom, assignmentQuestioned: true }; break;
    case 'appeal-unreliable':
      if (!r.classroom.assignmentQuestioned) return r;
      next.classroom = { ...r.classroom, appealReliable: false }; break;
    case 'kai-reading':
      if (r.classroom.appealReliable !== false) return r;
      next.classroom = { ...r.classroom, corrections: 2, kaiResult: 'advanced' }; break;
    case 'jax-assessment':
      if (r.classroom.kaiResult !== 'advanced') return r;
      next.classroom = { ...r.classroom, jaxAssessment: 'rail-routes' }; break;
    case 'meal-segregation':
      if (r.classroom.jaxAssessment !== 'rail-routes') return r;
      next.lunch = { ...r.lunch, segregated: true, intakeChildren: 7, categories: [...categories] }; break;
    case 'nemi-list':
      if (r.lunch.intakeChildren !== 7 || !same(r.lunch.categories, categories)) return r;
      next.lunch = { ...r.lunch, chosenNamesCount: 7, route: 'Ironvein' }; break;
    case 'memory-contact':
      if (r.lunch.chosenNamesCount !== 7 || r.lunch.route !== 'Ironvein') return r;
      next.lunch = { ...r.lunch, memoryContact: true, unauthorizedReading: true, selectionEvidence: true, withdrawal: true }; break;
    case 'acknowledge-reading':
      if (!r.lunch.unauthorizedReading || !r.lunch.withdrawal) return r;
      next.lunch = { ...r.lunch, acknowledgment: true }; break;
    case 'refuse-1': case 'refuse-2': case 'refuse-3': case 'refuse-4': case 'refuse-5': case 'refuse-6': {
      const n = Number(action.slice(-1));
      if (!r.lunch.acknowledgment || n !== r.compliance.refusals + 1) return r;
      next.compliance = { ...r.compliance, refusals: n }; break;
    }
    case 'reject-resolution':
      if (r.compliance.refusals !== 6) return r;
      next.compliance = { ...r.compliance, seventhRefused: true }; break;
    case 'scanner-current':
      if (!r.compliance.seventhRefused) return r;
      next.compliance = { ...r.compliance, panelFailure: true, doorsUnlocked: true, dividerRetracted: true, alarm: true }; break;
    case 'stop-celebration':
      if (!r.compliance.alarm || !r.compliance.panelFailure) return r;
      next.compliance = { ...r.compliance, celebrationStopped: true }; break;
    case 'boryn-enters':
      if (!r.compliance.doorsUnlocked || !r.compliance.celebrationStopped) return r;
      next.compliance = { ...r.compliance, borynEntry: 'unlocked' }; break;
    case 'show-list':
      if (r.compliance.borynEntry !== 'unlocked' || r.lunch.chosenNamesCount !== 7 || !r.lunch.selectionEvidence) return r;
      next.compliance = { ...r.compliance, evidenceShown: true }; break;
    case 'surveillance-black':
      if (!r.compliance.evidenceShown) return r;
      next.compliance = { ...r.compliance, risk: 'black' }; break;
    case 'remove-relay':
      if (r.compliance.risk !== 'black') return r;
      next.compliance = { ...r.compliance, relayRemoved: true }; break;
    case 'teach-public':
      if (!r.compliance.relayRemoved) return r;
      next.compliance = { ...r.compliance, teacherPromise: true }; break;
    case 'lock-mechanism':
      if (!r.compliance.teacherPromise || !r.lunch.acknowledgment || r.lunch.intakeChildren !== 7) return r;
      next.rescue = { ...r.rescue, memoryScope: 'mechanism-and-prior-handlers', kaiThread: true }; break;
    case 'release-spark':
      if (!r.rescue.kaiThread || r.rescue.memoryScope !== 'mechanism-and-prior-handlers') return r;
      next.rescue = { ...r.rescue, jaxSpark: true }; break;
    case 'residents':
      if (!r.rescue.kaiThread || !r.rescue.jaxSpark || r.lunch.intakeChildren !== 7) return r;
      next.rescue = { ...r.rescue, collectiveWitnesses: 40, neighbors: [...neighbors], childrenRescued: 7 }; break;
    case 'empty-van':
      if (r.rescue.childrenRescued !== 7 || r.rescue.collectiveWitnesses !== 40 || !same(r.rescue.neighbors, neighbors)) return r;
      next.rescue = { ...r.rescue, vanEmpty: true }; break;
    case 'fourth-bell':
      if (!r.rescue.vanEmpty || r.intake.guardianWait !== 'fourth-bell') return r;
      next.rescue = { ...r.rescue, fourthBellReturn: true, expulsion: 'threatened' }; break;
    case 'lunch-table':
      if (!r.rescue.fourthBellReturn || r.rescue.expulsion !== 'threatened') return r;
      next.lunch = { ...r.lunch, tableMembers: tableMembers.slice(0, 5) }; break;
    case 'orri-question':
      if (!same(r.lunch.tableMembers, tableMembers.slice(0, 5))) return r;
      next.lunch = { ...r.lunch, tableMembers: [...tableMembers], ordinaryDignity: true }; break;
    case 'tray-codes':
      if (!r.lunch.ordinaryDignity || !same(r.lunch.tableMembers, tableMembers)) return r;
      next.evidence = { ...r.evidence, codes: { Senn: 'Q-2', Hollen: 'S-1', Orri: 'N-4' }, ownOnly: true }; break;
    case 'confirm-rations':
      if (!r.evidence.ownOnly || Object.keys(r.evidence.codes).length !== 3) return r;
      next.evidence = { ...r.evidence, rationsConfirmed: true }; break;
    case 'reject-compliance':
      if (!r.evidence.rationsConfirmed || r.evidence.codes.Hollen !== 'S-1') return r;
      next.evidence = { ...r.evidence, highComplianceRejected: true }; break;
    case 'kai-dl':
      if (!r.evidence.highComplianceRejected || !r.evidence.ownOnly) return r;
      next.evidence = { ...r.evidence, kaiCode: 'D-L' }; break;
    case 'jax-dl':
      if (r.evidence.kaiCode !== 'D-L') return r;
      next.evidence = { ...r.evidence, jaxCode: 'D-L' }; break;
    case 'keep-trays':
      if (r.evidence.kaiCode !== 'D-L' || r.evidence.jaxCode !== 'D-L') return r;
      next.evidence = { ...r.evidence, wrapped: true, trayCount: 2 }; break;
    case 'hollen-volunteers':
      if (!r.evidence.wrapped || !r.evidence.highComplianceRejected || r.evidence.trayCount !== 2 ||
          r.evidence.volunteers.length !== 0) return r;
      next.evidence = { ...r.evidence, volunteers: ['Hollen'], trayCount: 3 }; break;
    case 'senn-volunteers':
      if (!same(r.evidence.volunteers, volunteers.slice(0, 1)) || r.evidence.trayCount !== 3) return r;
      next.evidence = { ...r.evidence, volunteers: ['Hollen', 'Senn'], trayCount: 4 }; break;
    case 'orri-volunteers':
      if (!same(r.evidence.volunteers, volunteers.slice(0, 2)) || r.evidence.trayCount !== 4) return r;
      next.evidence = { ...r.evidence, volunteers: [...volunteers], trayCount: 5 }; break;
    case 'collect-trays':
      if (!same(r.evidence.volunteers, volunteers) || r.evidence.trayCount !== 5) return r;
      next.evidence = { ...r.evidence, trayCount: 26 }; break;
    case 'names-not-labels':
      if (r.evidence.trayCount !== 26 || !same(r.evidence.volunteers, volunteers)) return r;
      next.evidence = { ...r.evidence, namesPosted: true }; break;
    case 'reports':
      if (!r.evidence.namesPosted || r.rescue.expulsion !== 'threatened') return r;
      next.evidence = { ...r.evidence, reports: 4 }; break;
    case 'memory-law':
      if (r.evidence.reports !== 4 || !r.lunch.unauthorizedReading || !r.lunch.acknowledgment || r.rescue.childrenRescued !== 7) return r;
      next.aftermath = { ...r.aftermath, memoryLaw }; break;
    case 'name-game':
      if (r.aftermath.memoryLaw !== memoryLaw) return r;
      next.aftermath = { ...r.aftermath, game: 'Name Everything Wrong' }; break;
    case 'kai-refuses':
      if (r.aftermath.game !== 'Name Everything Wrong') return r;
      next.aftermath = { ...r.aftermath, kaiInitialRefusal: true }; break;
    case 'seli-entry':
      if (!r.aftermath.kaiInitialRefusal) return r;
      next.aftermath = { ...r.aftermath, seliEntry: true }; break;
    case 'kai-edit':
      if (!r.aftermath.seliEntry) return r;
      next.aftermath = { ...r.aftermath, kaiEdited: true }; break;
    case 'objects-assignment':
      if (!r.aftermath.kaiEdited) return r;
      next.aftermath = { ...r.aftermath, assignments: [...assignments] }; break;
    case 'jax-refuses':
      if (!same(r.aftermath.assignments, assignments)) return r;
      next.aftermath = { ...r.aftermath, jaxRefusal: true }; break;
    case 'kai-cup':
      if (!r.aftermath.jaxRefusal) return r;
      next.aftermath = { ...r.aftermath, kaiCup: true }; break;
    case 'end-assignment':
      next.aftermath = { ...r.aftermath, earlyEnd: true };
      if (!settled(next)) return { ...next, phase: 'defeat', message: 'The school visit is incomplete. No chapter receipt was earned.' };
      next.phase = 'complete';
      next.message = 'Seven children escaped through collective protection. Labels do not replace identities, and useful knowledge does not erase the cost of violating memory boundaries.';
      break;
    default: return r;
  }
  return { ...next, step: next.step + 1 };
}

export const schoolComplete = (r: SchoolRun): boolean =>
  r.phase === 'complete' && r.step === scenes.length && r.actions.length === scenes.length &&
  r.actions.every((action, index) => action === scenes[index].choices[0].id) && settled(r);

export function readChapterThirteenReceipt(value: unknown): ChapterThirteenReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<ChapterThirteenReceipt>;
  if (v.ruleset !== SCHOOL_RULESET || !Array.isArray(v.actions) || v.actions.length !== scenes.length) return null;
  let r = newSchoolRun();
  for (const action of v.actions) {
    const next = advanceSchool(r, action);
    if (next === r || next.actions.length !== r.actions.length + 1 || next.phase === 'left' || next.phase === 'defeat') return null;
    r = next;
  }
  return schoolComplete(r) ? { ruleset: SCHOOL_RULESET, actions: [...r.actions] } : null;
}
