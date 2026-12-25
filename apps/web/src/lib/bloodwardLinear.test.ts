import { beforeEach, describe, expect, it, vi } from "vitest";
import { BLOODWARD_RULES, bloodwardNextStep, solveLinearRoute, type BloodwardChapterKey } from "./bloodwardLinear";
import { newChapterOneRun } from "./bloodwardChapterOne";
import { newCourtyardRun } from "./bloodwardChapterTwo";
import { newHearingRun } from "./bloodwardChapterThree";
import { newRescueRun } from "./bloodwardChapterFour";
import { newHighRoadRun } from "./bloodwardChapterFive";
import { newWarningRun } from "./bloodwardChapterSix";
import { newCampRun } from "./bloodwardChapterSeven";
import { newOathRun } from "./bloodwardChapterEight";
import { newDrillRun } from "./bloodwardChapterNine";
import { newLoftRun } from "./bloodwardChapterTen";
import { newHouseholdRun } from "./bloodwardChapterEleven";
import { newShelterRun } from "./bloodwardChapterTwelve";
import { newSchoolRun } from "./bloodwardChapterThirteen";
import { newTrainingRun } from "./bloodwardChapterFourteen";
import { newHiddenArmsRun } from "./bloodwardChapterFifteen";

const memory = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => memory.set(k, v),
  removeItem: (k: string) => memory.delete(k),
});
const { useRunner } = await import("./stores/useRunner");
const state = () => useRunner.getState();
const saved = () => JSON.parse(memory.get("kai-jax-save")!).state;

const NEW_RUN: Record<BloodwardChapterKey, () => unknown> = {
  one: newChapterOneRun, two: newCourtyardRun, three: newHearingRun, four: newRescueRun, five: newHighRoadRun,
  six: newWarningRun, seven: newCampRun, eight: newOathRun, nine: newDrillRun, ten: newLoftRun,
  eleven: newHouseholdRun, twelve: newShelterRun, thirteen: newSchoolRun, fourteen: newTrainingRun, fifteen: newHiddenArmsRun,
};

const NAME: Record<BloodwardChapterKey, string> = {
  one: "One", two: "Two", three: "Three", four: "Four", five: "Five", six: "Six", seven: "Seven", eight: "Eight",
  nine: "Nine", ten: "Ten", eleven: "Eleven", twelve: "Twelve", thirteen: "Thirteen", fourteen: "Fourteen", fifteen: "Fifteen",
};
const CHAPTERS = Object.keys(NAME) as BloodwardChapterKey[];

beforeEach(() => {
  memory.clear();
  for (let i = 0; i < 3; i++) state().resetProfile(i);
  state().switchProfile(0);
  state().setGameState("story-hub");
});

describe("solveLinearRoute", () => {
  it("finds a completing route for every chapter without ever taking a failure branch", () => {
    for (const chapter of CHAPTERS) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- per-chapter rule union
      const rules = BLOODWARD_RULES[chapter] as any;
      const route = solveLinearRoute(NEW_RUN[chapter](), rules);
      expect(route, chapter).not.toBeNull();
      let run = NEW_RUN[chapter]();
      for (const step of route!) {
        run = rules.advance(run, step.action);
        const r = run as { phase?: string; failure?: string | null };
        expect(r.phase, chapter).not.toBe("defeat");
        expect(r.failure ?? null, chapter).toBeNull();
      }
      expect(rules.complete(run), chapter).toBe(true);
      expect(route!.every((s) => s.label.length > 0), chapter).toBe(true);
    }
  });
});

describe("linear Bloodward through the game store", () => {
  it("clears all fifteen chapters in order using only Continue and saves valid receipts", () => {
    for (const chapter of CHAPTERS) {
      const name = NAME[chapter];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic store method names
      const s = state() as any;
      s[`startBloodwardChapter${name}`]();
      const act = chapter === "one" ? s.chooseBloodwardChapterOne : s[`actBloodwardChapter${name}`];
      let guard = 0;
      for (;;) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic store run field
        const run = (state() as any)[`bloodwardChapter${name}Run`];
        const step = bloodwardNextStep(chapter, run);
        if (!step) break;
        act(step.action);
        expect(++guard, chapter).toBeLessThan(200);
      }
      const receipt = saved().profiles[0][`bloodwardChapter${name}Receipt`];
      expect(receipt, `chapter ${name} receipt`).toBeTruthy();
      state().setGameState("story-hub");
    }
  });
});
