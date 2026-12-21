import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceRescue, newRescueRun, rescueComplete, readChapterFourReceipt, rescueChoices } from "./bloodwardChapterFour";
import type { BattleAction } from "./bloodwardChapterTwo";
const path = ["drainage","pressure","pressure","bind","wrap-jar","brace-beam","lift-beam","escort-family","mark-channel",
  "decoy","redirect","evade","anchor-stall","escort-stall","lift-panel","pull-tamo","direct-tamo","brace-cart","free-cart",
  "tether","break-chain","kai-guard","jax-guard","hold-lane","acknowledge"];
const memory = new Map<string,string>();
vi.stubGlobal("localStorage",{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)});
const {useRunner}=await import("./stores/useRunner");
const state=()=>useRunner.getState();
const saved=()=>JSON.parse(memory.get("kai-jax-save")!).state;
const clearOne=()=>{
 state().startBloodwardChapterOne();
 ["clear-filter","reset-and-seal","return-bracelet","climb-and-vent","follow-brask"].forEach(state().chooseBloodwardChapterOne);
 state().setGameState("story-hub");
};
const combat:BattleAction[]=[
 {kind:"intervene"},{kind:"kai-bind",target:"brask"},{kind:"jax-counter",target:"brask"},
 {kind:"kai-bind",target:"hyena-one"},{kind:"jax-counter",target:"hyena-one"},
 {kind:"kai-bind",target:"brask"},{kind:"jax-counter",target:"brask"},
 {kind:"kai-bind",target:"tell"},{kind:"jax-counter",target:"tell"},
 {kind:"kai-bind",target:"hyena-two"},{kind:"jax-counter",target:"hyena-two"},
 {kind:"kai-bind",target:"goat"},{kind:"jax-counter",target:"goat"},{kind:"kai-bind",target:"goat"},{kind:"give-statements"}];
const clearTwo=()=>{clearOne();state().startBloodwardChapterTwo();combat.forEach(state().actBloodwardChapterTwo);state().setGameState("story-hub");};
const clearThree=()=>{
 clearTwo();state().startBloodwardChapterThree();
 ["separate-testimony","permit-care","wrap-tooth","leave-together","low-hearth","step-apart","step-closer","confirm-distance","cross-chalk","share-rolls","mark-and-follow","approach-together"].forEach(state().actBloodwardChapterThree);
 state().setGameState("story-hub");
};
beforeEach(()=>{memory.clear();for(let i=0;i<3;i++)state().resetProfile(i);state().switchProfile(0);state().setGameState("story-hub");});
describe("Low Hearth tactical rescue",()=>{
 it("rejects out-of-phase actions; direct main road fails",()=>{
  const run=newRescueRun();
  expect(advanceRescue(run,"acknowledge")).toBe(run);
  expect(advanceRescue(run,"main-road").phase).toBe("defeat");
 });
 it("requires actual collector balance disruption and silk restraint",()=>{
  let run=advanceRescue(newRescueRun(),"drainage");
  const bad=advanceRescue(run,"bind");
  expect([bad.collectorBound,bad.kai,bad.collectorBalance]).toEqual([false,70,4]);
  run=advanceRescue(run,"pressure");expect([run.collectorBalance,run.kai,run.jax]).toEqual([2,79,83]);
  run=advanceRescue(run,"pressure");expect(run.collectorBalance).toBe(0);
  run=advanceRescue(run,"bind");expect(run.collectorBound).toBe(true);expect(run.phase).toBe("jar");
  expect(advanceRescue(run,"open-memory").phase).toBe("defeat");
 });
 it("cannot move an unsupported beam, unanchored door, pinned child or cart",()=>{
  for(const [stop,action,key] of [["brace-beam","escort-family","familyFreed"],["anchor-stall","escort-stall","stallEscorted"],["lift-panel","direct-tamo","tamoDirected"],["brace-cart","free-cart","cartFreed"]] as const){
   const run=path.slice(0,path.indexOf(stop)).reduce(advanceRescue,newRescueRun());
   const next=advanceRescue(run,action);
   expect(next[key]).toBe(run[key]);expect(next.kai+next.jax).toBeLessThan(run.kai+run.jax);
  }
 });
 it("uses a known-answer route to reach accurate partial rescue outcomes and both cubs survive",()=>{
  const before=path.slice(0,-1).reduce(advanceRescue,newRescueRun());
  expect(before).toMatchObject({phase:"aftershock",kai:24,jax:29,familyFreed:4,familyMovedTowardChannel:true,channelDirected:3,stallEscorted:3,tamoFreed:true,tamoDirected:true,cartFreed:3,enforcerBalance:0,intervention:true});
  expect(rescueComplete(before)).toBe(false);
  expect(readChapterFourReceipt({ruleset:1,actions:path.slice(0,-1)})).toBeNull();
  const complete=advanceRescue(before,"acknowledge");
  expect(rescueComplete(complete)).toBe(true);
  expect(readChapterFourReceipt({ruleset:1,actions:path})).toEqual({ruleset:1,actions:path});
  expect(rescueChoices(complete)).toEqual([]);
 });
 it("cannot defeat the giant through repeated direct attacks",()=>{
  let run=path.slice(0,path.indexOf("decoy")).reduce(advanceRescue,newRescueRun());
  while(run.phase==="diversion")run=advanceRescue(run,"fight-giant");
  expect(run.phase).toBe("defeat");expect(run.kai===0||run.jax===0).toBe(true);expect(run.intervention).toBe(false);
 });
 it("requires the enforcer chain setup and both guard positions",()=>{
  let run=path.slice(0,path.indexOf("tether")).reduce(advanceRescue,newRescueRun());
  expect(advanceRescue(run,"break-chain").chainBroken).toBe(false);
  run=advanceRescue(run,"tether");run=advanceRescue(run,"break-chain");
  expect(run.phase).toBe("stand");
  expect(advanceRescue(run,"hold-lane").intervention).toBe(false);
  run=advanceRescue(run,"kai-guard");expect(advanceRescue(run,"hold-lane").intervention).toBe(false);
 });
 it("rejects invalid, partial, reordered, defeated or trailing receipts",()=>{
  for(const v of [null,true,{ruleset:2,actions:path},{ruleset:1,actions:path.slice(0,-1)},{ruleset:1,actions:[...path].reverse()},{ruleset:1,actions:[...path,"acknowledge"]},{ruleset:1,actions:["main-road",...path]}])
   expect(readChapterFourReceipt(v)).toBeNull();
 });
});
describe("Chapter Four profile authority",()=>{
 it("rejects direct launch and legacy or earlier chapter substitutes",()=>{
  state().setMissionCompleted("story_act1_m1");state().startBloodwardChapterFour();expect(state().gameState).toBe("story-hub");
  clearTwo();state().startBloodwardChapterFour();expect(state().gameState).toBe("story-hub");
  state().setGameState("bloodward-chapter-four");state().actBloodwardChapterFour("drainage");
  expect(state().bloodwardChapterFourRun).toBeNull();expect(saved().profiles[0].bloodwardChapterFourReceipt).toBeNull();
 });
 it("settles actual rescue only, supports defeat retry reload and replay",async()=>{
  clearThree();state().startBloodwardChapterFour();expect(state().bloodwardChapterFourRun).not.toBeNull();
  state().actBloodwardChapterFour("main-road");expect(saved().profiles[0].bloodwardChapterFourReceipt).toBeNull();
  state().retryBloodwardChapterFour();path.slice(0,-1).forEach(state().actBloodwardChapterFour);
  expect(saved().profiles[0].bloodwardChapterFourReceipt).toBeNull();
  state().actBloodwardChapterFour("acknowledge");expect(saved().profiles[0].bloodwardChapterFourReceipt).toEqual({ruleset:1,actions:path});
  expect(saved().profiles[0].completedStoryMissionIds).toEqual([]);expect(saved().profiles[0].campaignCompletedNodes).toEqual([]);
  expect(saved().profiles[1].bloodwardChapterFourReceipt).toBeNull();
  await useRunner.persist.rehydrate();expect(state().gameState).toBe("title");expect(state().bloodwardChapterFourRun).toBeNull();
  expect(state().profiles[0].bloodwardChapterFourReceipt?.actions).toEqual(path);
  state().setGameState("story-hub");state().startBloodwardChapterFour();path.forEach(state().actBloodwardChapterFour);
  expect(saved().profiles[0].bloodwardChapterFourReceipt?.actions).toEqual(path);
 });
 it("invalidates in-progress run on profile switch, screen exit and active reset",()=>{
  clearThree();state().startBloodwardChapterFour();path.slice(0,-1).forEach(state().actBloodwardChapterFour);
  state().switchProfile(1);state().actBloodwardChapterFour("acknowledge");
  expect(state().profiles.map(p=>p.bloodwardChapterFourReceipt)).toEqual([null,null,null]);
  state().switchProfile(0);state().startBloodwardChapterFour();state().setGameState("menu");expect(state().bloodwardChapterFourRun).toBeNull();
  state().setGameState("story-hub");state().startBloodwardChapterFour();state().resetProfile(0);
  expect(state().bloodwardChapterFourRun).toBeNull();expect(state().profiles[0].bloodwardChapterThreeReceipt).toBeNull();
 });
 it("does not hydrate a complete action receipt lacking its predecessor chain",async()=>{
  clearThree();const profiles=saved().profiles;
  profiles[0].bloodwardChapterFourReceipt={ruleset:1,actions:path.slice(0,-1)};
  profiles[1].bloodwardChapterOneReceipt=profiles[0].bloodwardChapterOneReceipt;
  profiles[1].bloodwardChapterTwoReceipt=profiles[0].bloodwardChapterTwoReceipt;
  profiles[1].bloodwardChapterFourReceipt={ruleset:1,actions:path};
  profiles[2].bloodwardChapterThreeReceipt=profiles[0].bloodwardChapterThreeReceipt;
  profiles[2].bloodwardChapterFourReceipt={ruleset:1,actions:path};
  memory.set("kai-jax-save",JSON.stringify({version:1,state:{activeProfileIndex:0,profiles}}));await useRunner.persist.rehydrate();
  expect(state().profiles.map(p=>p.bloodwardChapterFourReceipt)).toEqual([null,null,null]);
 });
});
