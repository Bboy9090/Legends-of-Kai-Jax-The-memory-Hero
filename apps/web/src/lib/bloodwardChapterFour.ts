// Bloodward Chapter 4, manuscript PDF pp. 48–57 (printed 44–53).
// Tactical adaptation: stamina, enemy balance, support and escort objectives.
// Civilians freed/directed are NOT confirmed safe outside Low Hearth.
export const CHAPTER_FOUR_TITLE = "The Village That Screamed Once";
export const RESCUE_RULESET = 1;
export const MAX_RESCUE_ACTIONS = 48;
type Phase = "overlook" | "collector" | "jar" | "beam" | "channel" | "diversion" | "stall" | "tamo" | "cart" | "enforcer" | "stand" | "aftershock" | "complete" | "defeat";
type Choice = { id: string; label: string };
export type RescueRun = {
  phase: Phase; kai: number; jax: number; collectorBalance: number; enforcerBalance: number;
  collectorBound: boolean; jarWrapped: boolean; beamBraced: boolean; beamLifted: boolean;
  familyFreed: number; familyMovedTowardChannel: boolean; channelDirected: number;
  decoy: boolean; chainRedirected: boolean; stallAnchored: boolean; stallEscorted: number;
  panelLifted: boolean; tamoFreed: boolean; tamoDirected: boolean; cartBraced: boolean; cartFreed: number;
  tethered: boolean; chainBroken: boolean; kaiGuard: boolean; jaxGuard: boolean;
  intervention: boolean; route: "drainage" | null; actions: string[]; message: string;
};
export type ChapterFourReceipt = { ruleset: typeof RESCUE_RULESET; actions: string[] };
export const RESCUE_SCENES: Record<Exclude<Phase,"complete"|"defeat">, { place: string; scene: string; objective: string }> = {
  overlook: { place: "Low Hearth · Overlook", scene: "Smoke covers the village. White-masked collectors work beneath a hollow crown and open jaw. A grafted rhinoceros, a metal-braced reptilian giant and a towering fang-mantled giant block the main routes.", objective: "Jax knows the drainage lane beneath Mara's stall. Choose an approach that avoids the giants." },
  collector: { place: "Eastern oven · Collector", scene: "A white mask turns toward Kai. The collector holds a jar of extracted ancestral fangs.", objective: "Use Jax's controlled pressure to disrupt its balance, then Kai's silk to restrain it." },
  jar: { place: "Eastern oven · The jar", scene: "Kai catches the jar. The fangs press impressions against his memory; he cannot know what touching them might trigger.", objective: "Protect the contents without invading those memories." },
  beam: { place: "Collapsed home · Family", scene: "A mother, two cubs and an injured elder are trapped beneath a beam.", objective: "Brace the load with Jax, lift with Kai, then help all four toward the channel." },
  channel: { place: "Drainage entrance", scene: "A fox woman, a bird elder and a ram are waiting beside the damaged support.", objective: "Mark the route and direct the three waiting survivors south. Their arrival beyond Low Hearth is not confirmed." },
  diversion: { place: "Central well · Collector pursuit", scene: "Six collectors and grafted giants search the village. Jax can draw the collectors away while Kai redirects a hooked chain. The reptile-legged giant blocks the lane.", objective: "Distract, interrupt the pursuit, then evade the giant. Do not try to defeat it." },
  stall: { place: "Mara's stall · Three children", scene: "Three children are hiding below the counter. One asks about Tamo at the chalk wall.", objective: "Anchor the damaged rear door and escort all three to the drainage channel before returning." },
  tamo: { place: "Chalk wall · Tamo", scene: "Tamo is alive, trapped behind a fallen greenhouse panel. The fang-mantled giant approaches.", objective: "Lift the panel, pull Tamo free, and direct him toward the drainage lane." },
  cart: { place: "Overturned cart", scene: "Three more children are pinned behind a cart as the raiders converge. Jax draws an enforcer away.", objective: "Kai braces and frees the children before leaving the cart." },
  enforcer: { place: "Well · Horned enforcer", scene: "Jax cannot overpower the adult. The enforcer's chain and the well post offer an opening.", objective: "Use Jax's movement and Kai's tool bar to break the chain and disable the threat." },
  stand: { place: "Cellar lane · Last stand", scene: "The giant closes the lane with the collectors behind it. Mara rings the bell once: people are still alive. Kai and Jax cannot beat this enemy.", objective: "Both cubs must take protective positions. End this chapter by holding the lane, not defeating the giant." },
  aftershock: { place: "Low Hearth · Orange-white light", scene: "An orange-white line crosses the road before the axe lands. The giant's weapon arm falls. Someone else has intervened. The village remains in danger.", objective: "Acknowledge the interruption together. The family beyond the channel and the final escape remain unresolved." },
};
export function newRescueRun(): RescueRun {
  return { phase:"overlook", kai: 82, jax: 88, collectorBalance:4, enforcerBalance:6, collectorBound:false, jarWrapped:false,
    beamBraced:false, beamLifted:false, familyFreed:0, familyMovedTowardChannel:false, channelDirected:0, decoy:false, chainRedirected:false,
    stallAnchored:false, stallEscorted:0, panelLifted:false, tamoFreed:false, tamoDirected:false, cartBraced:false, cartFreed:0,
    tethered:false, chainBroken:false, kaiGuard:false, jaxGuard:false, intervention:false, route:null, actions:[],
    message:"Kai and Jax reach the crest. Low Hearth is burning." };
}
export function rescueChoices(r: RescueRun): Choice[] {
  switch(r.phase) {
    case "overlook": return [{id:"drainage",label:"Approach through the drainage route"},{id:"main-road",label:"Rush the blocked main road"}];
    case "collector": return [{id:"pressure",label:"Jax · Narrow pressure burst"},{id:"bind",label:"Kai · Bind collector to oven support"}];
    case "jar": return [{id:"wrap-jar",label:"Wrap and hide the jar"},{id:"open-memory",label:"Force the captured memories open"}];
    case "beam": return [...(!r.beamBraced?[{id:"brace-beam",label:"Jax · Wedge support beneath the beam"}]:[]),...(!r.beamLifted?[{id:"lift-beam",label:"Kai · Lift the beam"}]:[]),{id:"escort-family",label:"Escort the freed family toward the channel"}];
    case "channel": return [{id:"mark-channel",label:"Kai · Mark the route; Jax · direct the three survivors south"}];
    case "diversion": return [...(!r.decoy?[{id:"decoy",label:"Jax · Draw pursuit to the well"}]:[]),...(!r.chainRedirected?[{id:"redirect",label:"Kai · Redirect the hooked chain"}]:[]),{id:"evade",label:"Kai · Pull Jax away from the giant"},{id:"fight-giant",label:"Attack the giant directly"}];
    case "stall": return [...(!r.stallAnchored?[{id:"anchor-stall",label:"Kai · Anchor the broken rear door"}]:[]),{id:"escort-stall",label:"Jax · Escort the three children to the channel"}];
    case "tamo": return [...(!r.panelLifted?[{id:"lift-panel",label:"Kai · Raise greenhouse panel"}]:[]),...(!r.tamoFreed?[{id:"pull-tamo",label:"Jax · Pull Tamo free"}]:[]),{id:"direct-tamo",label:"Jax · Direct Tamo into the drainage lane"}];
    case "cart": return [...(!r.cartBraced?[{id:"brace-cart",label:"Kai · Brace the cart with the tool bar"}]:[]),{id:"free-cart",label:"Kai · Hold the cart until all three children clear"}];
    case "enforcer": return [...(!r.tethered?[{id:"tether",label:"Jax · Loop enforcer chain around the well post"}]:[]),{id:"break-chain",label:"Kai · Lever the links; Jax · pull"},{id:"strike-enforcer",label:"Strike the enforcer directly"}];
    case "stand": return [...(!r.kaiGuard?[{id:"kai-guard",label:"Kai · Hold the cellar approach"}]:[]),...(!r.jaxGuard?[{id:"jax-guard",label:"Jax · Protect the weapon side"}]:[]),{id:"hold-lane",label:"Hold together against the assault"},{id:"fight-giant",label:"Attack the giant directly"}];
    case "aftershock": return [{id:"acknowledge",label:"Regroup after the intervention"}];
    default: return [];
  }
}
export function rescueComplete(r: RescueRun): boolean {
  return r.phase==="complete" && r.kai>0 && r.jax>0 && r.route==="drainage" && r.collectorBound && r.jarWrapped &&
    r.familyFreed===4 && r.familyMovedTowardChannel && r.channelDirected===3 && r.decoy && r.chainRedirected &&
    r.stallEscorted===3 && r.tamoFreed && r.tamoDirected && r.cartFreed===3 && r.chainBroken && r.enforcerBalance===0 &&
    r.kaiGuard && r.jaxGuard && r.intervention;
}
export function advanceRescue(run: RescueRun, action: unknown): RescueRun {
  if (typeof action!=="string" || run.actions.length>=MAX_RESCUE_ACTIONS || !rescueChoices(run).some(c=>c.id===action)) return run;
  const r: RescueRun={...run, actions:[...run.actions,action]};
  const harm=(kai:number,jax:number,message:string)=>{r.kai=Math.max(0,r.kai-kai);r.jax=Math.max(0,r.jax-jax);r.message=message;};
  const move=(phase:Phase,message:string)=>{r.phase=phase;r.message=message;};
  switch(action){
    case "drainage":r.route="drainage";move("collector","The cubs reach the eastern oven.");break;
    case "main-road":harm(40,40,"The giant blocks the road; the direct approach fails.");move("defeat",r.message);break;
    case "pressure":r.collectorBalance=Math.max(0,r.collectorBalance-2);harm(r.collectorBalance>0?3:0,5,"Jax disrupts the collector's balance.");break;
    case "bind":if(r.collectorBalance>0){harm(12,0,"The collector breaks free before its balance is disrupted.");break;}r.collectorBound=true;harm(4,0,"Kai anchors both wrists to the oven support.");move("jar",r.message);break;
    case "wrap-jar":r.jarWrapped=true;move("beam","The jar is wrapped and hidden, not opened.");break;
    case "open-memory":move("defeat","The intrusive memory attempt overwhelms Kai; the rescue is interrupted.");break;
    case "brace-beam":r.beamBraced=true;harm(0,5,"Jax supports the beam with controlled pressure.");break;
    case "lift-beam":if(!r.beamBraced){harm(15,0,"The unsupported beam is too heavy for Kai.");break;}r.beamLifted=true;harm(6,0,"Kai lifts the supported beam.");break;
    case "escort-family":if(!r.beamLifted){harm(4,4,"The trapped family cannot move until the beam is lifted.");break;}r.familyFreed=4;r.familyMovedTowardChannel=true;harm(2,4,"All four are freed and moved toward the channel; final escape is unconfirmed.");move("channel",r.message);break;
    case "mark-channel":r.channelDirected=3;harm(2,0,"The three waiting survivors are directed toward the ravine.");move("diversion",r.message);break;
    case "decoy":r.decoy=true;harm(0,5,"Jax draws the collectors away from the southern homes.");break;
    case "redirect":if(!r.decoy){harm(8,0,"The pursuit has not been diverted; the chain is still moving unpredictably.");break;}r.chainRedirected=true;harm(4,0,"Kai redirects the hooked chain into a barrier.");break;
    case "evade":if(!r.chainRedirected){harm(4,12,"The lane is not clear enough to escape the giant.");break;}harm(3,5,"Kai pulls Jax through the window before the next strike.");move("stall",r.message);break;
    case "fight-giant":harm(22,22,"Their attacks cannot overcome the giant's armor and mass.");break;
    case "anchor-stall":r.stallAnchored=true;harm(4,0,"Kai anchors the rear doorway.");break;
    case "escort-stall":if(!r.stallAnchored){harm(5,5,"The rear door is unstable; the children cannot cross.");break;}r.stallEscorted=3;harm(0,4,"All three children reach the channel.");move("tamo",r.message);break;
    case "lift-panel":r.panelLifted=true;harm(5,0,"Kai lifts the greenhouse panel.");break;
    case "pull-tamo":if(!r.panelLifted){harm(0,8,"Tamo remains pinned.");break;}r.tamoFreed=true;harm(0,3,"Jax pulls Tamo clear.");break;
    case "direct-tamo":if(!r.tamoFreed){harm(4,4,"Tamo is still trapped.");break;}r.tamoDirected=true;harm(0,4,"Tamo runs toward the drainage lane; his final escape is unconfirmed.");move("cart",r.message);break;
    case "brace-cart":r.cartBraced=true;harm(4,0,"Kai braces the cart while Jax draws the enforcer away.");break;
    case "free-cart":if(!r.cartBraced){harm(12,0,"The unsupported cart will not move safely.");break;}r.cartFreed=3;harm(6,0,"Kai holds the cart until all three children are free.");move("enforcer",r.message);break;
    case "tether":r.tethered=true;r.enforcerBalance=Math.max(0,r.enforcerBalance-3);harm(0,5,"Jax loops the chain around the well post.");break;
    case "break-chain":if(!r.tethered){harm(6,8,"The enforcer pulls the unsecured chain away.");break;}r.chainBroken=true;r.enforcerBalance=0;harm(5,4,"Kai levers the links; Jax pulls. The enforcer falls into the trough.");move("stand",r.message);break;
    case "strike-enforcer":harm(2,12,"The adult absorbs the strike and throws Jax back.");break;
    case "kai-guard":r.kaiGuard=true;harm(4,0,"Kai places himself nearer the cellar lane.");break;
    case "jax-guard":r.jaxGuard=true;harm(0,4,"Jax shifts toward the giant's weapon side.");break;
    case "hold-lane":if(!r.kaiGuard||!r.jaxGuard){harm(12,12,"Both protective positions are necessary.");break;}harm(6,6,"The giant advances. Orange-white light intercepts the attack.");if(r.kai>0&&r.jax>0){r.intervention=true;move("aftershock",r.message);}break;
    case "acknowledge":move("complete","The cubs are still standing, but Low Hearth is not safe. The high road awaits.");break;
  }
  if(r.kai===0||r.jax===0)move("defeat","One of the cubs can no longer continue. The rescue attempt has failed.");
  else if(r.actions.length>=MAX_RESCUE_ACTIONS&&r.phase!=="complete")move("defeat","The rescue window closes before the objectives are settled.");
  if(r.phase==="complete"&&!rescueComplete(r))move("defeat","The required rescue objectives were not fulfilled.");
  return r;
}
export function readChapterFourReceipt(value:unknown):ChapterFourReceipt|null{
  if(!value||typeof value!=="object")return null;
  const raw=value as {ruleset?:unknown;actions?:unknown};
  if(raw.ruleset!==RESCUE_RULESET||!Array.isArray(raw.actions)||raw.actions.length>MAX_RESCUE_ACTIONS)return null;
  let run=newRescueRun();
  for(const action of raw.actions){const next=advanceRescue(run,action);if(next===run||next.phase==="defeat")return null;run=next;}
  return rescueComplete(run)?{ruleset:RESCUE_RULESET,actions:run.actions}:null;
}
