// Bloodward Ch. 5, manuscript PDF pp. 58–68 (printed 54–64).
// Tactical adaptation. Effort is a chapter-local action budget, not a heal or global power unlock.
export const CHAPTER_FIVE_TITLE = "Take the High Road";
export const HIGH_ROAD_RULESET = 1;
type Phase="intervention"|"cart"|"collector"|"wall"|"hooks"|"collapse"|"mara"|"giant"|"containment"|"signal"|"meeting"|"departure"|"complete"|"defeat";
type Choice={id:string;label:string};
export type HighRoadRun={
 phase:Phase; kai:number;jax:number;boryn:number;giantGuard:number;collectorBalance:number;wallSupport:number;
 cartAnchored:boolean;collectorBound:boolean;familyGuided:boolean;emberObserved:boolean;hooksIntercepted:boolean;
 pressureHeld:boolean;silkRedirected:boolean;familyClear:boolean;maraCovered:boolean;hingeObserved:boolean;
 giantStruck:boolean;namesProtected:boolean;blastPressure:number;contained:boolean;signalSent:boolean;
 namesShared:boolean;identityRevealed:boolean;refusalRecorded:boolean;northbound:boolean;actions:string[];message:string;
};
export type ChapterFiveReceipt={ruleset:typeof HIGH_ROAD_RULESET;actions:string[]};
export const HIGH_ROAD_SCENES:Record<Exclude<Phase,"complete"|"defeat">,{place:string;scene:string;objective:string}>={
 intervention:{place:"Low Hearth · A stranger in the lane",scene:"An orange-armored tiger has just intercepted the axe. He drives the fang-mantled giant back and orders the cubs toward the high road. The giant is not yet defeated.",objective:"Break its guard long enough to turn attention away from the trapped family."},
 cart:{place:"Drainage approach · Endangered family",scene:"The family freed earlier has not reached the drainage opening. The broken cart shifts in the current. A collector approaches them.",objective:"Kai must secure the cart before Jax disrupts the approaching collector."},
 collector:{place:"Drainage approach · Collector",scene:"The white mask throws Jax's voice back at him. He falters. The collector turns toward him.",objective:"Use Kai's silk to restrain the collector's wrist and Jax's pressure to clear the threat, then guide the frightened family."},
 wall:{place:"Cracked wall · Emerging ember",scene:"The family's path runs beneath a failing wall. Heat stirs through Kai's four dorsal limbs. He cannot explain it or command it at will.",objective:"Support the masonry long enough to keep the route open; do not spend the heat on an attack."},
 hooks:{place:"Bridge lane · The tiger's choice",scene:"Three collectors aim at Kai's exposed back. The tiger could continue pursuing his opponent, or turn to the endangered child.",objective:"Use the tiger to protect Kai, not chase a finishing strike."},
 collapse:{place:"Drainage opening · Falling masonry",scene:"The reptile giant's charge breaks Kai's anchor. The wall starts to fall. The family is still beneath it.",objective:"Jax stabilizes the collapsing section; Kai redirects silk into his pressure field. Hold both until the family clears the opening."},
 mara:{place:"Low Hearth · The opening",scene:"Survivors begin using the cleared lane. Mara emerges carrying a smaller cub. A collector lunges between them.",objective:"Jax covers Mara's passage toward the drainage route and reunites with Kai."},
 giant:{place:"Central road · Fang-mantled giant",scene:"The giant recovers. Boryn holds back its weapon while a memory of the grafted armor intrudes on Kai's vision.",objective:"Break away from the uncertain memory after noticing the vulnerable hinge; relay the observation to the tiger."},
 containment:{place:"Central road · Containment",scene:"Boryn strikes the exposed seam. Heat and stolen fangs threaten the nearby homes. The three have one task: contain the blast, not pursue victory.",objective:"Kai protects the nearest names with silk, Jax compresses the blast, and the tiger completes the containment."},
 signal:{place:"Bridge · Confirmation",scene:"A remaining collector crushes a black crystal before anyone can stop it. The four colors answer, and cold purple lights gather along the ridge. The danger is not over.",objective:"Recognize the second hunting party; do not claim the signal was prevented."},
 meeting:{place:"Village edge · Names and boundaries",scene:"The warrior checks the wounded and asks the cubs for names without claiming ownership. Mara calls him Boryn. He offers a northern route, food and shelter.",objective:"Record the introduction and the cubs' separate identities, without assuming trust or adoption."},
 departure:{place:"North route · Refusal",scene:"The boys refuse Boryn's demand for obedience. He does not respect that refusal: he renders both unconscious and carries them north. Mara insists that they must be fed before anything else is decided.",objective:"Record the coerced evacuation as a consequence, not consent. The boys' bond and Boryn's future parenthood must still be earned."},
};
export function newHighRoadRun():HighRoadRun{
 return {phase:"intervention",kai:44,jax:48,boryn:100,giantGuard:6,collectorBalance:4,wallSupport:0,cartAnchored:false,
 collectorBound:false,familyGuided:false,emberObserved:false,hooksIntercepted:false,pressureHeld:false,silkRedirected:false,
 familyClear:false,maraCovered:false,hingeObserved:false,giantStruck:false,namesProtected:false,blastPressure:6,contained:false,
 signalSent:false,namesShared:false,identityRevealed:false,refusalRecorded:false,northbound:false,actions:[],
 message:"The stranger stands between the cubs and the giant. Chapter-local effort reserves begin; earlier injuries remain part of the narrative."};
}
export function highRoadChoices(r:HighRoadRun):Choice[]{
 switch(r.phase){
  case "intervention":return [{id:"intercept-guard",label:"Tiger · Disrupt the giant's guard"},{id:"chase",label:"Tiger · Chase the giant away from the civilians"}];
  case "cart":return [...(!r.cartAnchored?[{id:"anchor-cart",label:"Kai · Anchor the cart"}]:[]),{id:"disrupt-collector",label:"Jax · Disrupt the approaching collector"}];
  case "collector":return [...(!r.collectorBound?[{id:"bind-wrist",label:"Kai · Restrain the collector's wrist"}]:[]),{id:"pressure-counter",label:"Jax · Pressure counter"},{id:"guide-family",label:"Jax · Speak calmly and guide the family"}];
  case "wall":return [{id:"ember-support",label:"Kai · Hold the cracked wall with emerging ember"},{id:"ember-attack",label:"Kai · Attempt to attack with the unfamiliar heat"}];
  case "hooks":return [{id:"intercept-hooks",label:"Tiger · Intercept the attack aimed at Kai"},{id:"chase",label:"Tiger · Pursue the finishing strike"}];
  case "collapse":return [...(!r.pressureHeld?[{id:"pressure-hold",label:"Jax · Compress air beneath the collapsing wall"}]:[]),...(!r.silkRedirected?[{id:"redirect-silk",label:"Kai · Redirect silk into Jax's support"}]:[]),{id:"clear-family",label:"Hold the opening until the family clears"}];
  case "mara":return [{id:"cover-mara",label:"Jax · Cover Mara and the child toward the drainage lane"}];
  case "giant":return [{id:"observe-hinge",label:"Kai · Leave the memory and call out the exposed hinge"},{id:"follow-memory",label:"Kai · Pursue the memory deeper"},{id:"strike-hinge",label:"Tiger · Strike the observed hinge"}];
  case "containment":return [...(!r.namesProtected?[{id:"protect-names",label:"Kai · Separate the nearest stolen fangs with silk"}]:[]),...(r.blastPressure>0?[{id:"compress-blast",label:"Jax · Compress the heat inward"}]:[]),{id:"contain",label:"Tiger · Complete containment"}];
  case "signal":return [{id:"recognize-signal",label:"Recognize the signal and approaching hunters"}];
  case "meeting":return [{id:"introductions",label:"Hear Mara identify Boryn; keep Kai and Jax's identities separate"}];
  case "departure":return [{id:"record-departure",label:"Continue after the coerced northbound evacuation"}];
  default:return [];
 }
}
export function highRoadComplete(r:HighRoadRun):boolean{
 return r.phase==="complete"&&r.kai>0&&r.jax>0&&r.boryn>0&&r.giantGuard===0&&r.cartAnchored&&r.collectorBound&&r.collectorBalance===0&&
 r.familyGuided&&r.emberObserved&&r.hooksIntercepted&&r.pressureHeld&&r.silkRedirected&&r.familyClear&&r.maraCovered&&
 r.hingeObserved&&r.giantStruck&&r.namesProtected&&r.blastPressure===0&&r.contained&&r.signalSent&&r.namesShared&&
 r.identityRevealed&&r.refusalRecorded&&r.northbound;
}
export function advanceHighRoad(run:HighRoadRun,action:unknown):HighRoadRun{
 if(typeof action!=="string"||run.actions.length>=40||!highRoadChoices(run).some(c=>c.id===action))return run;
 const r={...run,actions:[...run.actions,action]};
 const cost=(k:number,j:number,b:number,message:string)=>{r.kai=Math.max(0,r.kai-k);r.jax=Math.max(0,r.jax-j);r.boryn=Math.max(0,r.boryn-b);r.message=message;};
 const move=(phase:Phase,message:string)=>{r.phase=phase;r.message=message;};
 switch(action){
 case "intercept-guard":r.giantGuard=Math.max(0,r.giantGuard-3);cost(0,0,8,"Boryn disrupts the giant's guard; its attention shifts to him.");if(r.giantGuard===0)move("cart","The giant staggers. Kai and Jax see the endangered family.");break;
 case "chase":cost(14,12,4,"Pursuing the opponent leaves the civilians and cubs exposed.");break;
 case "anchor-cart":r.cartAnchored=true;cost(4,0,0,"Kai anchors the cart against the current.");break;
 case "disrupt-collector":if(!r.cartAnchored){cost(6,6,0,"The cart remains unstable and the rescue cannot proceed.");break;}r.collectorBalance=2;cost(0,5,0,"Jax interrupts the collector before it reaches the family.");move("collector",r.message);break;
 case "bind-wrist":r.collectorBound=true;cost(3,0,0,"Kai catches the wrist with silk.");break;
 case "pressure-counter":if(!r.collectorBound){cost(0,8,0,"Jax is thrown off balance by the mask's echo.");break;}r.collectorBalance=Math.max(0,r.collectorBalance-2);cost(0,4,0,"Jax clears the restrained collector from the lane.");break;
 case "guide-family":if(r.collectorBalance!==0){cost(3,3,0,"The threat still blocks a safe passage.");break;}r.familyGuided=true;move("wall","The mother frees the elder; Jax lowers his voice and directs the family toward the opening.");break;
 case "ember-support":r.emberObserved=true;r.wallSupport=2;cost(5,0,0,"Ember warmth stabilizes the cracked stone briefly. Kai does not yet understand it.");move("hooks",r.message);break;
 case "ember-attack":cost(12,0,0,"Kai cannot control the unfamiliar heat as a weapon; the wall remains unsupported.");break;
 case "intercept-hooks":r.hooksIntercepted=true;cost(0,0,12,"Boryn abandons his strike and takes the attack against his armor instead.");r.wallSupport=0;move("collapse",r.message);break;
 case "pressure-hold":r.pressureHeld=true;r.wallSupport+=2;cost(0,6,0,"Jax holds falling masonry with a brief pressure field.");break;
 case "redirect-silk":if(!r.pressureHeld){cost(8,0,0,"Without Jax's pressure the redirected silk cannot support the masonry.");break;}r.silkRedirected=true;r.wallSupport+=2;cost(5,0,0,"Kai's silk and emerging ember reinforce Jax's pressure field.");break;
 case "clear-family":if(r.wallSupport<4||!r.pressureHeld||!r.silkRedirected){cost(6,6,0,"The opening is not stable; the family cannot cross.");break;}r.familyClear=true;r.wallSupport=0;cost(2,2,0,"The family clears the drainage opening. The wall collapses behind them.");move("mara",r.message);break;
 case "cover-mara":r.maraCovered=true;cost(0,4,0,"Jax interrupts the collector. Mara and the small cub reach the direction of the drainage path.");move("giant",r.message);break;
 case "observe-hinge":r.hingeObserved=true;cost(3,0,0,"Kai leaves the intrusive memory and calls out the hinge, choosing the lives in front of him.");break;
 case "follow-memory":cost(8,0,8,"Following the deeper memory delays protection while Boryn holds the giant.");break;
 case "strike-hinge":if(!r.hingeObserved){cost(0,0,14,"Without the observed hinge Boryn cannot reach the exposed seam.");break;}r.giantStruck=true;cost(0,0,14,"Boryn strikes the exposed seam; heat builds beneath the stolen plates.");move("containment",r.message);break;
 case "protect-names":r.namesProtected=true;cost(4,0,0,"Kai holds the nearest stolen fangs apart from the spreading heat.");break;
 case "compress-blast":r.blastPressure=Math.max(0,r.blastPressure-3);cost(0,4,0,"Jax compresses the blast inward, away from the homes.");break;
 case "contain":if(!r.namesProtected||r.blastPressure>0){cost(6,6,10,"Containment is incomplete; the blast still threatens the village.");break;}r.contained=true;cost(0,0,8,"The giant falls and the armor comes apart. The focus was containment, not a killing score.");move("signal",r.message);break;
 case "recognize-signal":r.signalSent=true;move("meeting","The signal has already escaped. More hunters are nearing the ridge.");break;
 case "introductions":r.namesShared=true;r.identityRevealed=true;move("departure","Mara names Boryn. Kai and Jax remain wary of his demand for obedience.");break;
 case "record-departure":r.refusalRecorded=true;r.northbound=true;move("complete","Boryn leaves Low Hearth carrying both cubs north after overriding their refusal. Their trust is not secured; the new threat remains.");break;
 }
 if(r.kai===0||r.jax===0||r.boryn===0)move("defeat","A necessary protector has exhausted their effort before the family and containment objectives were secured.");
 else if(r.actions.length>=40&&r.phase!=="complete")move("defeat","The rescue window closed before the necessary objectives were settled.");
 if(r.phase==="complete"&&!highRoadComplete(r))move("defeat","The evacuation and containment requirements were not fulfilled.");
 return r;
}
export function readChapterFiveReceipt(value:unknown):ChapterFiveReceipt|null{
 if(!value||typeof value!=="object")return null;
 const raw=value as {ruleset?:unknown;actions?:unknown};
 if(raw.ruleset!==HIGH_ROAD_RULESET||!Array.isArray(raw.actions)||raw.actions.length>40)return null;
 let run=newHighRoadRun();
 for(const action of raw.actions){const next=advanceHighRoad(run,action);if(next===run||next.phase==="defeat")return null;run=next;}
 return highRoadComplete(run)?{ruleset:HIGH_ROAD_RULESET,actions:run.actions}:null;
}
