import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isStoryClearDurable, retryStoryClearSave, useRunner } from "./stores/useRunner";
import { useMissions } from "./stores/useMissions";
const id = "story_act3_m15";
const title = "Epilogue: Unity's Dawn";
const loot = ["Saga Completion Ribbon"];
let values: Map<string,string>;
let blockPrimary = false;
let primaryWrites = 0;

beforeEach(() => {
  values = new Map();
  blockPrimary = false;
  primaryWrites = 0;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key === "kai-jax-save") {
        if (blockPrimary) throw new Error("injected primary write failure");
        primaryWrites++;
      }
      values.set(key, value);
    },
    removeItem: (key: string) => { values.delete(key); },
  });
  for (let i=0;i<3;i++) useRunner.getState().resetProfile(i);
  useRunner.getState().switchProfile(1);
  useMissions.setState({ active:null, completedKeys:[], lastReward:null, result:null, objectives:[] });
});

afterEach(() => vi.unstubAllGlobals());

describe("first-clear profile settlement", () => {
  it("writes score, completion, title and loot in one primary save, without touching another slot", () => {
    const before=primaryWrites;
    expect(useRunner.getState().settleStoryClear(id, 2000, loot, title)).toBe(true);
    expect(primaryWrites-before).toBe(1);
    const data=JSON.parse(values.get("kai-jax-save")!).state;
    expect(data.profiles[1]).toMatchObject({ totalScore:2000,completedStoryMissionIds:[id],storyLoot:loot,lastPlayedTitle:title });
    expect(data.profiles[0]).toMatchObject({totalScore:0,completedStoryMissionIds:[],storyLoot:[]});
    expect(isStoryClearDurable(id)).toBe(true);
    expect(useRunner.getState().settleStoryClear(id,2000,loot,title)).toBe(false);
    expect(primaryWrites-before).toBe(1);
  });

  it("does not re-award a legacy prefixed completion or invalid amount", () => {
    useRunner.getState().setMissionCompleted("story:"+id);
    expect(useRunner.getState().settleStoryClear(id,2000,loot,title)).toBe(false);
    expect(useRunner.getState().settleStoryClear("other", Infinity,loot,title)).toBe(false);
    expect(useRunner.getState().totalScore).toBe(0);
  });

  it("detects failed primary persistence, and retries the same snapshot instead of granting again", () => {
    blockPrimary=true;
    expect(useRunner.getState().settleStoryClear(id,2000,loot,title)).toBe(true);
    expect(isStoryClearDurable(id)).toBe(false);
    expect(retryStoryClearSave(id)).toBe(false);
    expect(useRunner.getState().totalScore).toBe(2000);
    blockPrimary=false;
    expect(retryStoryClearSave(id)).toBe(true);
    expect(useRunner.getState().totalScore).toBe(2000);
    expect(JSON.parse(values.get("kai-jax-save")!).state.profiles[1].storyLoot).toEqual(loot);
  });

  it("uses the production mission action once per profile and rejects a duplicate after rehydration", async () => {
    useMissions.getState().startMission("story",id);
    useMissions.getState().completeMission(true);
    expect(useMissions.getState().lastReward).toMatchObject({totalPoints:2000,granted:true});
    expect(isStoryClearDurable(id)).toBe(true);
    await useRunner.persist.rehydrate();
    expect(useRunner.getState().totalScore).toBe(2000);
    expect(useRunner.getState().storyLoot).toEqual(loot);
    useMissions.getState().startMission("story",id);
    useMissions.getState().completeMission(true);
    expect(useMissions.getState().lastReward?.granted).toBe(false);
    expect(useRunner.getState().totalScore).toBe(2000);
    useRunner.getState().switchProfile(0);
    expect(useRunner.getState().totalScore).toBe(0);
    expect(useRunner.getState().storyLoot).toEqual([]);
  });
});
