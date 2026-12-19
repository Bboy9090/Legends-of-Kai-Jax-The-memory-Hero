export const CHAPTER_ELEVEN_TITLE = 'One Bowl, Three Spoons';
export const HOUSEHOLD_RULESET = 'bloodward-household-v1';

export type ChapterElevenReceipt = {
  ruleset: typeof HOUSEHOLD_RULESET;
  actions: string[];
};

type Phase = 'active' | 'complete' | 'left' | 'defeat';
type Brother = 'kai' | 'jax';
type Person = Brother | 'boryn';
type Bowl = 'green-rim' | 'fish-painted' | 'yellow-flowers';
type Cup = 'blue-repaired-handle' | 'dented-steel' | 'red-chipped-rim';
type RouteColor = 'green' | 'amber' | 'red' | 'black';
type RouteRisk =
  'ordinary-travel' | 'uncertain-danger' | 'active-pursuit' | 'covenant-surveillance';
type Choice = { id: string; label: string };
type Scene = { place: string; scene: string; choices: Choice[] };

interface HouseholdRun {
  step: number;
  phase: Phase;
  actions: string[];
  message: string;
  morning: {
    exitChecked: boolean;
    cupRetained: boolean;
    jaxLocated: boolean;
    canLeave: boolean;
    returned: boolean;
  };
  breakfast: {
    started: boolean;
    borynJoined: boolean;
    firstBite: boolean;
    secondBite: boolean;
    otherSide: boolean;
    observed: boolean;
    jaxAte: boolean;
    kaiAte: boolean;
  };
  supplies: { bowls: 3; cups: 3; blankets: 2; kettle: 1 } | null;
  bowls: Record<Person, Bowl | null>;
  dishesWashed: boolean;
  cleanCloth: boolean;
  drawer: { asked: boolean; unopened: boolean; furtherQuestionsAllowed: boolean };
  windowClear: boolean;
  routeBoardProposed: boolean;
  routeBoard: Partial<Record<RouteColor, RouteRisk>>;
  reinforcementFound: boolean;
  effortRecognized: boolean;
  credits: { kai: number | null; jax: number | null; luroBellSpent: number };
  purchases: { skyTrain: Brother | null; violetGlass: Brother | null; bell: 'household' | null };
  memoryBoundaryRespected: boolean;
  lockboxes: {
    kai: { controller: 'kai'; contents: string[] | null } | null;
    jax: { controller: 'jax'; contents: string[] | null } | null;
  };
  trainRepairedAndShelved: boolean;
  glassAndMapPlaced: boolean;
  borynKnocked: boolean;
  separateMeals: boolean;
  sleptByChoice: boolean;
  grayCupsDeclined: boolean;
  cups: Record<Person, Cup | null>;
  ownershipAcknowledged: boolean;
}
export type { HouseholdRun };

const leave: Choice = { id: 'leave', label: 'End the visit freely without a new chapter receipt' };
const choice = (id: string, label: string): Choice => ({ id, label });
const makeScene = (
  place: string,
  scene: string,
  id: string,
  label: string,
  ...alternatives: Choice[]
): Scene => ({ place, scene, choices: [choice(id, label), ...alternatives] });

// Adaptation in manuscript order: Bloodward PDF pp. 123–133 (printed 119–129).
// These are chapter-local interactions, not a world inventory, currency, or risk simulator.
const scenes: readonly Scene[] = [
  makeScene(
    'Bloodward Loft · Morning',
    'Gray morning fills the loft. Kai wakes by the unlocked door as rain taps the roof.',
    'door',
    'Kai · Check that the way out is still unlocked'
  ),
  makeScene(
    "Kai's cup",
    'His cup is beside his blanket, untouched. What was given yesterday has not been taken back.',
    'cup',
    'Kai · Check and keep his own cup'
  ),
  makeScene(
    'The rooftop',
    'Jax is above the loft, on a familiar rail, overlooking the city as it wakes.',
    'roof',
    'Kai · Find Jax on the roof and sit beside him'
  ),
  makeScene(
    'Neither is held',
    'The boys know routes out and have food for a day. They can walk away. Neither moves yet.',
    'free-return',
    'Both brothers · Acknowledge that leaving remains their choice'
  ),
  makeScene(
    'Warm grain',
    'Breakfast scents drift through the roof hatch. Jax heads down. At the stove Boryn has one bowl and three spoons.',
    'breakfast',
    'Both brothers · Return through the hatch voluntarily',
    choice('force-breakfast', 'Boryn · Order the boys back and make them eat')
  ),
  makeScene(
    'The third spoon',
    'Boryn planned to eat afterward. Jax notices the cooking pot can serve as another bowl.',
    'offer-spoon',
    'Jax · Offer Boryn the third spoon; Boryn joins the table'
  ),
  makeScene(
    'Reassurance',
    'The brothers still watch for danger. Jax wants Boryn to eat first.',
    'first-bite',
    'Jax · Ask Boryn to take the first bite'
  ),
  makeScene(
    'Reassurance · Kai',
    'Kai needs another observation before deciding whether to eat.',
    'second-bite',
    'Kai · Request another bite'
  ),
  makeScene(
    'Reassurance · Jax',
    'Jax asks for a bite from a different side of the pot.',
    'other-side',
    'Jax · Ask Boryn to eat from the other side'
  ),
  makeScene(
    'Time to decide',
    'They wait while rain taps the roof. This observation does not scientifically establish food safety.',
    'wait',
    'Kai · Observe and wait before making his own choice',
    choice('force-breakfast', 'Boryn · Overrule the wait and force a decision')
  ),
  makeScene(
    'Jax chooses',
    'No one is making either boy eat. Jax takes one spoonful and jokes about the meal.',
    'jax-eat',
    'Jax · Choose to eat'
  ),
  makeScene(
    'Kai chooses',
    'Kai chooses separately, noticing the care Boryn took while preparing breakfast.',
    'kai-eat',
    'Kai · Choose to eat'
  ),
  makeScene(
    'Venn at the door',
    "Auntie Venn brings three bowls, three cups, two blankets and a kettle. She questions Boryn's supplies and how he treated the boys. A patrol has asked about them; Venn has not given them away.",
    'venn',
    "Receive Venn's supplies and hear her warning"
  ),
  makeScene(
    'Three mismatched bowls',
    'One bowl is brown clay with a fish painted inside; another has a green chipped rim; a third has yellow flowers.',
    'fish-bowl',
    'Jax · Choose the fish-painted bowl'
  ),
  makeScene(
    "Kai's bowl",
    'Jax has made his choice. The other bowls remain.',
    'green-bowl',
    'Kai · Choose the chipped green-rim bowl'
  ),
  makeScene(
    "Boryn's bowl",
    'Boryn takes a bowl of his own rather than separating himself from the household.',
    'flower-bowl',
    'Boryn · Choose the yellow-flowered bowl'
  ),
  makeScene(
    'Shared work',
    'All three prepare the new dishes, with Jax testing boundaries without anyone retaliating.',
    'wash',
    'Wash the new dishes together'
  ),
  makeScene(
    'A clean cloth',
    'Boryn starts drying dishes with a cloth once used for his blade.',
    'clean-cloth',
    'Kai · Replace it with a clean cloth'
  ),
  makeScene(
    'Daylight in the loft',
    'Weapons, medicines, maps and books line the room. The locked drawer holds something Boryn has not explained.',
    'ask-token',
    'Kai · Ask what is in the drawer',
    choice('open-drawer', 'Open the locked drawer without permission')
  ),
  makeScene(
    'The storm-marked token',
    'Boryn says it belonged to his brother. He permits questions, not touching the drawer. His answer does not establish whether his brother is alive or dead.',
    'respect-drawer',
    'Jax · Confirm that questions are allowed; leave the drawer unopened',
    choice('open-drawer', 'Open the locked drawer without permission')
  ),
  makeScene(
    'The western window',
    'Kai asks for a clear view of the roof route. Boryn moves the weapon cabinet.',
    'window',
    'Kai · Request an unobstructed western window'
  ),
  makeScene(
    'An agreement, not surveillance',
    'Jax asks to leave through the hatch without a spoken announcement. They negotiate a route board as a compromise.',
    'route-board',
    'Jax · Propose the shared route board'
  ),
  makeScene(
    'Green route marking',
    'Kai begins defining the board with a mark for everyday travel.',
    'green',
    'Kai · Mark ordinary travel green',
    choice('wrong-green', 'Mark ordinary travel red')
  ),
  makeScene(
    'Amber route marking',
    'The board must distinguish uncertain circumstances from an immediate pursuit.',
    'amber',
    'Kai · Mark uncertain danger amber',
    choice('wrong-amber', 'Mark uncertain danger green')
  ),
  makeScene(
    'Red route marking',
    'The board must also indicate active pursuit.',
    'red',
    'Kai · Mark active pursuit red',
    choice('wrong-red', 'Mark active pursuit amber')
  ),
  makeScene(
    'Black route marking',
    'Boryn accepts the board and adds another marking for the Covenant.',
    'black',
    'Boryn · Mark Covenant surveillance black',
    choice('wrong-black', 'Mark Covenant surveillance green')
  ),
  makeScene(
    'A small packet',
    'Boryn goes below. Bread is still in the cupboard. Kai finds thread, needles and four leather reinforcements cut to fit his jacket openings.',
    'reinforcement',
    'Kai · Examine the prepared reinforcement materials'
  ),
  makeScene(
    'Trust is not a declaration',
    'Jax wonders if the tiger can still turn them in. Kai sees present evidence of effort, not a guarantee of future safety.',
    'recognize-effort',
    "Kai · Recognize Boryn's effort without granting unconditional trust"
  ),
  makeScene(
    'Ashblock market',
    'Venn encourages the family to choose something they like. Each boy receives eight household credits that stay his even if he leaves.',
    'credits',
    'Accept eight separate credits for Kai and eight for Jax',
    choice('confiscate', 'Make the credits conditional on obedience')
  ),
  makeScene(
    'The wooden sky-train',
    'Jax finds a blue-roofed wooden train missing a wheel. The gold line reminds him of a place where he once slept. After negotiating, the price settles at four credits.',
    'train',
    'Jax · Buy the sky-train for four of his own credits',
    choice('confiscate', "Take Kai's credits instead of using Jax's own")
  ),
  makeScene(
    'Fire inside night',
    'Kai finds polished violet glass with an orange fracture. The glass serves no immediate survival purpose, and the seller asks two credits.',
    'glass',
    'Kai · Buy the violet glass for two of his own credits',
    choice('confiscate', "Take Jax's credits instead of using Kai's own")
  ),
  makeScene(
    'The brass bell',
    "A bell's note reminds Boryn of something unresolved. When the boys ask, he requests that they not discuss it publicly.",
    'respect-memory',
    'Both brothers · Respect the limit; do not press for the story'
  ),
  makeScene(
    'A new purpose',
    'The brass bell costs one credit. Kai chooses it for the household, using one of the credits Mr. Luro previously paid him. The bell will call them to meals rather than evacuation.',
    'bell',
    'Kai · Use one previously earned Luro credit for the household bell'
  ),
  makeScene(
    'Private space',
    'Jax asks for a lockbox. Kai wants one too. Boryn finds two tool cases and replaces their locks with ones controlled only by their respective owners.',
    'lockboxes',
    'Provide two independently controlled lockboxes',
    choice('inspect-private', 'Give Boryn an unrestricted master key')
  ),
  makeScene(
    "Kai's lockbox",
    'Kai places his broken tooth, two transit credits and wooden training bead into his own box.',
    'kai-private',
    'Kai · Secure his own belongings',
    choice('inspect-private', "Search or seize the contents without Kai's permission")
  ),
  makeScene(
    "Jax's lockbox",
    'Jax stores his route map, a pepper roll, three bent bolts and a private object he does not identify.',
    'jax-private',
    'Jax · Secure his own belongings; leave the private object unidentified',
    choice('inspect-private', 'Force Jax to disclose his private object')
  ),
  makeScene(
    "Jax's room",
    'Jax places his new sky-train on a shelf and rebuilds the missing wheel.',
    'place-train',
    'Jax · Repair and display his own sky-train'
  ),
  makeScene(
    "Kai's room",
    'Kai hangs his map above his bed and places the colored glass where the evening light can reach it.',
    'place-glass',
    'Kai · Arrange his map and violet glass'
  ),
  makeScene(
    'Room boundaries',
    'Boryn approaches each doorway and knocks before entering. Neither room belongs to him to inspect at will.',
    'knock',
    "Boryn · Knock before entering either boy's room",
    choice('inspect-private', 'Enter and inspect the rooms uninvited')
  ),
  makeScene(
    'Three separate bowls',
    'At dinner, the three bowls are each set out for their own person, without sharing by compulsion.',
    'separate-meal',
    'Eat from the three independently chosen bowls'
  ),
  makeScene(
    'The unlocked night',
    'Kai sleeps on the floor but no longer keeps his hand on the door. The distance to the bed is his to decide.',
    'sleep-free',
    'Kai · Sleep where he chooses without guarding the door'
  ),
  makeScene(
    'Coda · Cups at the market',
    'During a household market trip, Boryn selects identical gray military-surplus cups. The boys reject their clinic-like appearance, and he sets them back immediately.',
    'reject-gray',
    'Both brothers · Decline the identical gray cups'
  ),
  makeScene(
    'Kai chooses',
    'The merchant encourages them to pick for themselves. Kai wants a thick, repaired handle.',
    'kai-cup',
    'Kai · Choose the pale-blue cup with repaired black handle'
  ),
  makeScene(
    'Jax chooses',
    'Jax prefers metal and selects a cup that can endure his rough use.',
    'jax-cup',
    'Jax · Choose the dented brushed-steel cup'
  ),
  makeScene(
    'Boryn chooses',
    'Jax encourages Boryn to choose for himself, rather than taking the least noticeable cup.',
    'boryn-cup',
    'Boryn · Choose the dark-red cup with chipped rim'
  ),
  makeScene(
    'On the bridge',
    'Kai carries his cup inside his coat. This was chosen by him, given without debt, and belongs to him rather than being temporarily assigned.',
    'acknowledge-own',
    'Kai · Acknowledge that the cup is his'
  ),
];

export function newHouseholdRun(): HouseholdRun {
  return {
    step: 0,
    phase: 'active',
    actions: [],
    message: 'The loft is shelter, not a locked obligation.',
    morning: {
      exitChecked: false,
      cupRetained: false,
      jaxLocated: false,
      canLeave: false,
      returned: false,
    },
    breakfast: {
      started: false,
      borynJoined: false,
      firstBite: false,
      secondBite: false,
      otherSide: false,
      observed: false,
      jaxAte: false,
      kaiAte: false,
    },
    supplies: null,
    bowls: { kai: null, jax: null, boryn: null },
    dishesWashed: false,
    cleanCloth: false,
    drawer: { asked: false, unopened: true, furtherQuestionsAllowed: false },
    windowClear: false,
    routeBoardProposed: false,
    routeBoard: {},
    reinforcementFound: false,
    effortRecognized: false,
    credits: { kai: null, jax: null, luroBellSpent: 0 },
    purchases: { skyTrain: null, violetGlass: null, bell: null },
    memoryBoundaryRespected: false,
    lockboxes: { kai: null, jax: null },
    trainRepairedAndShelved: false,
    glassAndMapPlaced: false,
    borynKnocked: false,
    separateMeals: false,
    sleptByChoice: false,
    grayCupsDeclined: false,
    cups: { kai: null, jax: null, boryn: null },
    ownershipAcknowledged: false,
  };
}

export function householdScene(r: HouseholdRun): Scene {
  const scene = r.phase === 'active' ? scenes[r.step] : undefined;
  return scene
    ? { ...scene, choices: [...scene.choices, leave] }
    : { place: '', scene: '', choices: [] };
}

const unsafe = new Set(['force-breakfast', 'open-drawer', 'confiscate', 'inspect-private']);
const wrongRouteMarks = new Set(['wrong-green', 'wrong-amber', 'wrong-red', 'wrong-black']);

const bowlsAssigned = (r: HouseholdRun) =>
  r.bowls.kai === 'green-rim' &&
  r.bowls.jax === 'fish-painted' &&
  r.bowls.boryn === 'yellow-flowers';

const kaiContents = ['broken-tooth', 'two-transit-credits', 'wooden-training-bead'];
const jaxContents = ['route-map', 'pepper-roll', 'three-bent-bolts', 'unidentified-private-object'];
const sameContents = (actual: string[] | null, expected: string[]) =>
  actual !== null &&
  actual.length === expected.length &&
  actual.every((value, i) => value === expected[i]);

// Completion is a conjunction of independently observable, chapter-local postconditions.
// Neither the terminal scene nor receipt length alone satisfies this predicate.
function householdSettled(r: HouseholdRun): boolean {
  return (
    r.morning.exitChecked &&
    r.morning.cupRetained &&
    r.morning.jaxLocated &&
    r.morning.canLeave &&
    r.morning.returned &&
    r.breakfast.started &&
    r.breakfast.borynJoined &&
    r.breakfast.firstBite &&
    r.breakfast.secondBite &&
    r.breakfast.otherSide &&
    r.breakfast.observed &&
    r.breakfast.jaxAte &&
    r.breakfast.kaiAte &&
    r.supplies?.bowls === 3 &&
    r.supplies.cups === 3 &&
    r.supplies.blankets === 2 &&
    r.supplies.kettle === 1 &&
    bowlsAssigned(r) &&
    r.dishesWashed &&
    r.cleanCloth &&
    r.drawer.asked &&
    r.drawer.unopened &&
    r.drawer.furtherQuestionsAllowed &&
    r.windowClear &&
    r.routeBoardProposed &&
    r.routeBoard.green === 'ordinary-travel' &&
    r.routeBoard.amber === 'uncertain-danger' &&
    r.routeBoard.red === 'active-pursuit' &&
    r.routeBoard.black === 'covenant-surveillance' &&
    r.reinforcementFound &&
    r.effortRecognized &&
    r.credits.kai === 6 &&
    r.credits.jax === 4 &&
    r.credits.luroBellSpent === 1 &&
    r.purchases.skyTrain === 'jax' &&
    r.purchases.violetGlass === 'kai' &&
    r.purchases.bell === 'household' &&
    r.memoryBoundaryRespected &&
    r.lockboxes.kai?.controller === 'kai' &&
    sameContents(r.lockboxes.kai.contents, kaiContents) &&
    r.lockboxes.jax?.controller === 'jax' &&
    sameContents(r.lockboxes.jax.contents, jaxContents) &&
    r.trainRepairedAndShelved &&
    r.glassAndMapPlaced &&
    r.borynKnocked &&
    r.separateMeals &&
    r.sleptByChoice &&
    r.grayCupsDeclined &&
    r.cups.kai === 'blue-repaired-handle' &&
    r.cups.jax === 'dented-steel' &&
    r.cups.boryn === 'red-chipped-rim' &&
    r.ownershipAcknowledged
  );
}

export function advanceHousehold(r: HouseholdRun, action: string): HouseholdRun {
  if (
    typeof action !== 'string' ||
    r.phase !== 'active' ||
    r.actions.includes(action) ||
    !householdScene(r).choices.some((c) => c.id === action)
  )
    return r;

  const next: HouseholdRun = { ...r, actions: [...r.actions, action], message: '' };
  if (action === 'leave') {
    return {
      ...next,
      phase: 'left',
      message: 'You leave freely. This visit earns no new chapter receipt.',
    };
  }
  if (unsafe.has(action)) {
    // The violating action is not enacted; the attempted route is simply not qualified.
    return {
      ...next,
      phase: 'defeat',
      message: 'That choice crosses a household boundary. The attempt ends without a new receipt.',
    };
  }
  if (wrongRouteMarks.has(action)) {
    // Let the player correct the selection. An incorrect mark never enters the settlement record.
    return {
      ...r,
      message: 'That marking does not describe the agreed risk. Choose the correct mark.',
    };
  }

  switch (action) {
    case 'door':
      next.morning = { ...r.morning, exitChecked: true };
      break;
    case 'cup':
      next.morning = { ...r.morning, cupRetained: true };
      break;
    case 'roof':
      next.morning = { ...r.morning, jaxLocated: true };
      break;
    case 'free-return':
      if (!r.morning.exitChecked || !r.morning.jaxLocated) return r;
      next.morning = { ...r.morning, canLeave: true };
      break;
    case 'breakfast':
      if (!r.morning.canLeave || !r.morning.cupRetained) return r;
      next.morning = { ...r.morning, returned: true };
      next.breakfast = { ...r.breakfast, started: true };
      break;
    case 'offer-spoon':
      next.breakfast = { ...r.breakfast, borynJoined: true };
      break;
    case 'first-bite':
      next.breakfast = { ...r.breakfast, firstBite: true };
      break;
    case 'second-bite':
      next.breakfast = { ...r.breakfast, secondBite: true };
      break;
    case 'other-side':
      next.breakfast = { ...r.breakfast, otherSide: true };
      break;
    case 'wait':
      if (
        !r.breakfast.borynJoined ||
        !r.breakfast.firstBite ||
        !r.breakfast.secondBite ||
        !r.breakfast.otherSide
      )
        return r;
      next.breakfast = { ...r.breakfast, observed: true };
      break;
    case 'jax-eat':
      if (!r.breakfast.observed) return r;
      next.breakfast = { ...r.breakfast, jaxAte: true };
      break;
    case 'kai-eat':
      if (!r.breakfast.observed || !r.breakfast.jaxAte) return r;
      next.breakfast = { ...r.breakfast, kaiAte: true };
      break;
    case 'venn':
      next.supplies = { bowls: 3, cups: 3, blankets: 2, kettle: 1 };
      break;
    case 'fish-bowl':
      if (!r.supplies || r.bowls.jax !== null) return r;
      next.bowls = { ...r.bowls, jax: 'fish-painted' };
      break;
    case 'green-bowl':
      if (!r.supplies || r.bowls.kai !== null) return r;
      next.bowls = { ...r.bowls, kai: 'green-rim' };
      break;
    case 'flower-bowl':
      if (!r.supplies || r.bowls.boryn !== null) return r;
      next.bowls = { ...r.bowls, boryn: 'yellow-flowers' };
      break;
    case 'wash':
      if (!bowlsAssigned(r)) return r;
      next.dishesWashed = true;
      break;
    case 'clean-cloth':
      next.cleanCloth = true;
      break;
    case 'ask-token':
      next.drawer = { ...r.drawer, asked: true };
      break;
    case 'respect-drawer':
      if (!r.drawer.asked || !r.drawer.unopened) return r;
      next.drawer = { ...r.drawer, furtherQuestionsAllowed: true };
      break;
    case 'window':
      next.windowClear = true;
      break;
    case 'route-board':
      if (!r.windowClear) return r;
      next.routeBoardProposed = true;
      break;
    case 'green':
      next.routeBoard = { ...r.routeBoard, green: 'ordinary-travel' };
      break;
    case 'amber':
      next.routeBoard = { ...r.routeBoard, amber: 'uncertain-danger' };
      break;
    case 'red':
      next.routeBoard = { ...r.routeBoard, red: 'active-pursuit' };
      break;
    case 'black':
      if (!r.routeBoardProposed || !r.routeBoard.green || !r.routeBoard.amber || !r.routeBoard.red)
        return r;
      next.routeBoard = { ...r.routeBoard, black: 'covenant-surveillance' };
      break;
    case 'reinforcement':
      next.reinforcementFound = true;
      break;
    case 'recognize-effort':
      if (!r.reinforcementFound) return r;
      next.effortRecognized = true;
      break;
    case 'credits':
      if (r.credits.kai !== null || r.credits.jax !== null) return r;
      next.credits = { ...r.credits, kai: 8, jax: 8 };
      break;
    case 'train':
      if (r.credits.jax === null || r.credits.jax < 4 || r.purchases.skyTrain !== null) return r;
      next.credits = { ...r.credits, jax: r.credits.jax - 4 };
      next.purchases = { ...r.purchases, skyTrain: 'jax' };
      break;
    case 'glass':
      if (r.credits.kai === null || r.credits.kai < 2 || r.purchases.violetGlass !== null) return r;
      next.credits = { ...r.credits, kai: r.credits.kai - 2 };
      next.purchases = { ...r.purchases, violetGlass: 'kai' };
      break;
    case 'respect-memory':
      next.memoryBoundaryRespected = true;
      break;
    case 'bell':
      if (!r.memoryBoundaryRespected || r.credits.luroBellSpent !== 0 || r.purchases.bell !== null)
        return r;
      // Source establishes this one expenditure, not Luro's original balance.
      next.credits = { ...r.credits, luroBellSpent: 1 };
      next.purchases = { ...r.purchases, bell: 'household' };
      break;
    case 'lockboxes':
      next.lockboxes = {
        kai: { controller: 'kai', contents: null },
        jax: { controller: 'jax', contents: null },
      };
      break;
    case 'kai-private':
      if (r.lockboxes.kai?.controller !== 'kai') return r;
      next.lockboxes = { ...r.lockboxes, kai: { ...r.lockboxes.kai, contents: [...kaiContents] } };
      break;
    case 'jax-private':
      if (r.lockboxes.jax?.controller !== 'jax') return r;
      next.lockboxes = { ...r.lockboxes, jax: { ...r.lockboxes.jax, contents: [...jaxContents] } };
      break;
    case 'place-train':
      if (r.purchases.skyTrain !== 'jax') return r;
      next.trainRepairedAndShelved = true;
      break;
    case 'place-glass':
      if (r.purchases.violetGlass !== 'kai') return r;
      next.glassAndMapPlaced = true;
      break;
    case 'knock':
      next.borynKnocked = true;
      break;
    case 'separate-meal':
      if (!bowlsAssigned(r) || !r.cleanCloth) return r;
      next.separateMeals = true;
      break;
    case 'sleep-free':
      if (!r.morning.canLeave || !r.borynKnocked) return r;
      next.sleptByChoice = true;
      break;
    case 'reject-gray':
      next.grayCupsDeclined = true;
      break;
    case 'kai-cup':
      next.cups = { ...r.cups, kai: 'blue-repaired-handle' };
      break;
    case 'jax-cup':
      next.cups = { ...r.cups, jax: 'dented-steel' };
      break;
    case 'boryn-cup':
      next.cups = { ...r.cups, boryn: 'red-chipped-rim' };
      break;
    case 'acknowledge-own':
      next.ownershipAcknowledged = true;
      if (!householdSettled(next)) {
        return {
          ...next,
          phase: 'defeat',
          message:
            "The household's required choices are incomplete. No chapter receipt was earned.",
        };
      }
      next.phase = 'complete';
      next.message =
        'Kai recognizes what belongs to him by choice, with no debt or threat attached. The door remains unlocked.';
      break;
    default:
      return r;
  }

  return { ...next, step: next.step + 1 };
}

export const householdComplete = (r: HouseholdRun) => r.phase === 'complete' && householdSettled(r);

export function readChapterElevenReceipt(value: unknown): ChapterElevenReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<ChapterElevenReceipt>;
  if (
    v.ruleset !== HOUSEHOLD_RULESET ||
    !Array.isArray(v.actions) ||
    v.actions.length > scenes.length
  )
    return null;
  let r = newHouseholdRun();
  for (const action of v.actions) {
    const next = advanceHousehold(r, action);
    if (
      next === r ||
      next.actions.length !== r.actions.length + 1 ||
      next.phase === 'left' ||
      next.phase === 'defeat'
    )
      return null;
    r = next;
  }
  return householdComplete(r) ? { ruleset: HOUSEHOLD_RULESET, actions: [...r.actions] } : null;
}
