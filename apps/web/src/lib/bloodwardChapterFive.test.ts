import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceHighRoad, newHighRoadRun, highRoadComplete, readChapterFiveReceipt, highRoadChoices } from "./bloodwardChapterFive";
import type { BattleAction } from "./bloodwardChapterTwo";
const path=["intercept-guard","intercept-guard","anchor-cart","disrupt-collector","bind-wrist","pressure-counter","guide-family",
 "ember-support","intercept-hooks","pressure-hold","redirect-silk","clear-family","cover-mara","observe-hinge","strike-hinge",
 "protect-names","compress-blast","compress-blast","contain","recognize-signal","introductions","record-departure"];
const memory=new Map<string,string>();
vi.stubGlobal("localStorage",{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)});
const {useRunner}=await import("./stores/useRunner");
const state=()=>useRunner.getState();
const saved=()=>JSON.parse(memory.get("kai-jax-save")!).state;
const clearOne=()=>{state().startBloodwardChapterOne();["clear-filter","reset-and-seal","return-bracelet","climb-and-vent","follow-brask"].forEach(state().chooseBloodwardChapterOne);state().setGameState("story-hub");};
const combat:BattleAction[]=[
 {kind:"intervene"},{kind:"kai-bind",target:"brask"},{kind:"jax-counter",target:"brask"},
 {kind:"kai-bind",target:"hyena-one"},{kind:"jax-counter",target:"hyena-one"},
 {kind:"kai-bind",target:"brask"},{kind:"jax-counter",target:"brask"},
 {kind:"kai-bind",target:"tell"},{kind:"jax-counter",target:"tell"},
 {kind:"kai-bind",target:"hyena-two"},{kind:"jax-counter",target:"hyena-two"},
 {kind:"kai-bind",target:"goat"},{kind:"jax-counter",target:"goat"},{kind:"kai-bind",target:"goat"},{kind:"give-statements"}];
const clearTwo=()=>{clearOne();state().startBloodwardChapterTwo();combat.forEach(state().actBloodwardChapterTwo);state().setGameState("story-hub");};
const clearThree=()=>{clearTwo();state().startBloodwardChapterThree();["separate-testimony","permit-care","wrap-tooth","leave-together","low-hearth","step-apart","step-closer","confirm-distance","cross-chalk","share-rolls","mark-and-follow","approach-together"].forEach(state().actBloodwardChapterThree);state().setGameState("story-hub");};
const clearFour=()=>{clearThree();state().startBloodwardChapterFour();["drainage","pressure","pressure","bind","wrap-jar","brace-beam","lift-beam","escort-family","mark-channel","decoy","redirect","evade","anchor-stall","escort-stall","lift-panel","pull-tamo","direct-tamo","brace-cart","free-cart","tether","break-chain","kai-guard","jax-guard","hold-lane","acknowledge"].forEach(state().actBloodwardChapterFour);state().setGameState("story-hub");};
beforeEach(()=>{memory.clear();for(let i=0;i<3;i++)state().resetProfile(i);state().switchProfile(0);state().setGameState("story-hub");});
const before=(id:string)=>path.slice(0,path.indexOf(id)).reduce(advanceHighRoad,newHighRoadRun());
describe("Take the High Road",()=>{
 it("requires Boryn to actually break the giant's guard; pursuit costs cub effort",()=>{
  let r=newHighRoadRun();
  expect(advanceHighRoad(r,"record-departure")).toBe(r);
  const bad=advanceHighRoad(r,"chase");expect([bad.kai,bad.jax,bad.boryn,bad.giantGuard]).toEqual([30,36,96,6]);
  r=advanceHighRoad(r,"intercept-guard");expect([r.giantGuard,r.boryn,r.phase]).toEqual([3,92,"intervention"]);
  r=advanceHighRoad(r,"intercept-guard");expect([r.giantGuard,r.boryn,r.phase]).toEqual([0,84,"cart"]);
 });
 it("cannot guide the family before anchor and collector coordination",()=>{
  const cart=before("anchor-cart");expect(advanceHighRoad(cart,"disrupt-collector").phase).toBe("cart");
  const collector=before("bind-wrist");expect(advanceHighRoad(collector,"pressure-counter").collectorBalance).toBe(2);
  expect(advanceHighRoad(collector,"guide-family").familyGuided).toBe(false);
 });
 it("makes protective ember and intercepting hooks necessary, not attacks",()=>{
  const r=before("ember-support");expect(advanceHighRoad(r,"ember-attack").emberObserved).toBe(false);
  const warm=advanceHighRoad(r,"ember-support");expect(warm.emberObserved).toBe(true);
  expect(advanceHighRoad(warm,"chase").hooksIntercepted).toBe(false);
  expect(advanceHighRoad(warm,"intercept-hooks").hooksIntercepted).toBe(true);
 });
 it("family clears only when pressure and silk both support the wall",()=>{
  let r=before("pressure-hold");
  expect(advanceHighRoad(r,"redirect-silk").silkRedirected).toBe(false);
  expect(advanceHighRoad(r,"clear-family").familyClear).toBe(false);
  r=advanceHighRoad(r,"pressure-hold");expect(r.wallSupport).toBe(2);
  expect(advanceHighRoad(r,"clear-family").familyClear).toBe(false);
  r=advanceHighRoad(r,"redirect-silk");expect(r.wallSupport).toBe(4);
  r=advanceHighRoad(r,"clear-family");expect([r.familyClear,r.wallSupport]).toEqual([true,0]);
 });
 it("recovers from memory without following it; containment requires both distinct abilities",()=>{
  let r=before("observe-hinge");
  expect(advanceHighRoad(r,"strike-hinge").giantStruck).toBe(false);
  expect(advanceHighRoad(r,"follow-memory").hingeObserved).toBe(false);
  r=advanceHighRoad(r,"observe-hinge");r=advanceHighRoad(r,"strike-hinge");
  expect(advanceHighRoad(r,"contain").contained).toBe(false);
  r=advanceHighRoad(r,"protect-names");r=advanceHighRoad(r,"compress-blast");
  expect(r.blastPressure).toBe(3);expect(advanceHighRoad(r,"contain").contained).toBe(false);
  r=advanceHighRoad(r,"compress-blast");r=advanceHighRoad(r,"contain");
  expect([r.namesProtected,r.blastPressure,r.contained,r.phase]).toEqual([true,0,true,"signal"]);
 });
 it("known-answer route preserves effort and requires signal, introduction, refusal and northbound settlement",()=>{
  const partial=path.slice(0,-1).reduce(advanceHighRoad,newHighRoadRun());
  expect(partial).toMatchObject({phase:"departure",kai:18,jax:19,boryn:50,familyClear:true,contained:true,signalSent:true,identityRevealed:true,refusalRecorded:false,northbound:false});
  expect(highRoadComplete(partial)).toBe(false);
  const done=advanceHighRoad(partial,"record-departure");
  expect(done).toMatchObject({refusalRecorded:true,northbound:true,phase:"complete"});
  expect(highRoadComplete(done)).toBe(true);
  expect(readChapterFiveReceipt({ruleset:1,actions:path})).toEqual({ruleset:1,actions:path});
  expect(highRoadChoices(done)).toEqual([]);
 });
 it("reckless pursuit depletes real effort; impossible or partial receipts fail",()=>{
  let r=newHighRoadRun();while(r.phase==="intervention")r=advanceHighRoad(r,"chase");
  expect(r.phase).toBe("defeat");expect(r.kai===0||r.jax===0).toBe(true);
  for(const v of [null,true,{ruleset:2,actions:path},{ruleset:1,actions:path.slice(0,-1)},{ruleset:1,actions:[...path].reverse()},{ruleset:1,actions:[...path,"record-departure"]},{ruleset:1,actions:[...r.actions,...path]}])expect(readChapterFiveReceipt(v)).toBeNull();
 });
});
describe("Chapter Five profile authority",()=>{
 it("rejects direct launch, legacy progress and Chapter Three alone",()=>{
  state().setMissionCompleted("story_act1_m1");state().startBloodwardChapterFive();expect(state().gameState).toBe("story-hub");
  clearThree();state().startBloodwardChapterFive();expect(state().gameState).toBe("story-hub");
  state().setGameState("bloodward-chapter-five");state().actBloodwardChapterFive(path[0]);
  expect(state().bloodwardChapterFiveRun).toBeNull();expect(saved().profiles[0].bloodwardChapterFiveReceipt).toBeNull();
 });
 it("earns receipt only after settlement, persists reload, retries and replays without legacy rewards",async()=>{
  clearFour();state().startBloodwardChapterFive();expect(state().bloodwardChapterFiveRun).not.toBeNull();
  for(let i=0;i<4;i++)state().actBloodwardChapterFive("chase");
  expect(state().bloodwardChapterFiveRun?.phase).toBe("defeat");expect(saved().profiles[0].bloodwardChapterFiveReceipt).toBeNull();
  state().retryBloodwardChapterFive();path.slice(0,-1).forEach(state().actBloodwardChapterFive);
  expect(saved().profiles[0].bloodwardChapterFiveReceipt).toBeNull();state().actBloodwardChapterFive("record-departure");
  expect(saved().profiles[0].bloodwardChapterFiveReceipt).toEqual({ruleset:1,actions:path});
  expect(saved().profiles[0].completedStoryMissionIds).toEqual([]);expect(saved().profiles[0].campaignCompletedNodes).toEqual([]);
  expect(saved().profiles[1].bloodwardChapterFiveReceipt).toBeNull();
  await useRunner.persist.rehydrate();expect(state().gameState).toBe("title");expect(state().bloodwardChapterFiveRun).toBeNull();
  expect(state().profiles[0].bloodwardChapterFiveReceipt?.actions).toEqual(path);
  state().setGameState("story-hub");state().startBloodwardChapterFive();path.forEach(state().actBloodwardChapterFive);
  expect(saved().profiles[0].bloodwardChapterFiveReceipt?.actions).toEqual(path);
 });
 it("invalidates unfinished sessions on slot switch, exit and reset",()=>{
  clearFour();state().startBloodwardChapterFive();path.slice(0,-1).forEach(state().actBloodwardChapterFive);
  state().switchProfile(1);state().actBloodwardChapterFive("record-departure");expect(state().profiles.map(p=>p.bloodwardChapterFiveReceipt)).toEqual([null,null,null]);
  state().switchProfile(0);state().startBloodwardChapterFive();state().setGameState("menu");expect(state().bloodwardChapterFiveRun).toBeNull();
  state().setGameState("story-hub");state().startBloodwardChapterFive();state().resetProfile(0);
  expect(state().bloodwardChapterFiveRun).toBeNull();expect(state().profiles[0].bloodwardChapterFourReceipt).toBeNull();
 });
 it("rejects forged receipts and missing prerequisite chain at hydration",async()=>{
  clearFour();const profiles=saved().profiles;
  profiles[0].bloodwardChapterFiveReceipt={ruleset:1,actions:path.slice(0,-1)};
  profiles[1].bloodwardChapterOneReceipt=profiles[0].bloodwardChapterOneReceipt;
  profiles[1].bloodwardChapterTwoReceipt=profiles[0].bloodwardChapterTwoReceipt;
  profiles[1].bloodwardChapterThreeReceipt=profiles[0].bloodwardChapterThreeReceipt;
  profiles[1].bloodwardChapterFiveReceipt={ruleset:1,actions:path};
  profiles[2].bloodwardChapterFourReceipt=profiles[0].bloodwardChapterFourReceipt;
  profiles[2].bloodwardChapterFiveReceipt={ruleset:1,actions:path};
  memory.set("kai-jax-save",JSON.stringify({version:1,state:{activeProfileIndex:0,profiles}}));await useRunner.persist.rehydrate();
  expect(state().profiles.map(p=>p.bloodwardChapterFiveReceipt)).toEqual([null,null,null]);
 });
});
