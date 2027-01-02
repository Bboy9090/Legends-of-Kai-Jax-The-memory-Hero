import { describe, expect, it } from "vitest";
import {
  P1P_HERO_SCALE,
  P1P_NATIVE_HEIGHT,
  createRigDynamics,
  p1pCrossFade,
  p1pHeroForModel,
  secondaryKind,
  selectP1PLocomotion,
  stepRigDynamics,
  turnYawDeltaFromStep,
  type RigMotionSample,
} from "./p1pRigRuntime";

const idle: RigMotionSample = {
  planarSpeed: 0, sprinting: false, grounded: true, verticalVel: 0, turnYawDelta: 0, landingImpact: 0,
  attackActive: false, abilityActive: false, hurtActive: false, guardActive: false, isDefeat: false,
};

describe("p1pHeroForModel", () => {
  it("recognises only the five P1-P master rigs", () => {
    expect(p1pHeroForModel("/models/characters/kai_master.glb")).toBe("kai");
    expect(p1pHeroForModel("/models/characters/kaijax_master.glb?v=2")).toBe("kaijax");
    expect(p1pHeroForModel("/models/characters/borax_master.glb")).toBe("borax");
    expect(p1pHeroForModel("/models/enemies/borax_zenith_master.glb")).toBeNull();
    expect(p1pHeroForModel("/models/characters/thryxen_sabertooth_god.glb")).toBeNull();
    expect(p1pHeroForModel(undefined)).toBeNull();
  });
});

describe("uniform hero scale", () => {
  it("keeps the authored height order instead of normalising every hero", () => {
    const h = (id: keyof typeof P1P_NATIVE_HEIGHT) => P1P_NATIVE_HEIGHT[id] * P1P_HERO_SCALE;
    expect(h("kai")).toBeCloseTo(2.45, 5);
    expect(h("jax")).toBeLessThan(h("kai"));
    expect(h("kaijax")).toBeGreaterThan(h("borax"));
    expect(h("borax")).toBeGreaterThan(h("boryn"));
    expect(h("boryn")).toBeGreaterThan(h("kai"));
  });
});

describe("selectP1PLocomotion", () => {
  it("matches the original thresholds at native scale", () => {
    expect(selectP1PLocomotion(0.2, false, 1).clip).toBe("idle");
    expect(selectP1PLocomotion(2, false, 1).clip).toBe("walk");
    expect(selectP1PLocomotion(7.4, false, 1)).toEqual({ clip: "run", timeScale: expect.closeTo(7.4 / 6.85, 5) });
    expect(selectP1PLocomotion(5, true, 1).clip).toBe("sprint");
    expect(selectP1PLocomotion(9, false, 1).clip).toBe("sprint");
  });

  it("converts world speed to rig units and retains the high-speed and run/sprint bounds", () => {
    const battleWalk = selectP1PLocomotion(6, false, P1P_HERO_SCALE);
    expect(battleWalk.clip).toBe("run");
    expect(battleWalk.timeScale).toBeCloseTo(6 / P1P_HERO_SCALE / 6.85, 5);
    const battleSprint = selectP1PLocomotion(9.5, true, P1P_HERO_SCALE);
    expect(battleSprint.clip).toBe("sprint");
    expect(selectP1PLocomotion(40, true, 1).timeScale).toBe(1.38);
    expect(selectP1PLocomotion(3.5, false, 1).timeScale).toBe(0.62);
    expect(selectP1PLocomotion(4.7, true, 1).timeScale).toBe(0.62);
  });

  it("does not over-cycle authored walk at partial analog travel", () => {
    // Independent known world speeds, including the prior virtual controller measurement.
    for (const speed of [0.4, 0.831707317, 1.4, 3.1]) {
      const result = selectP1PLocomotion(speed, false, P1P_HERO_SCALE);
      expect(result.clip).toBe("walk");
      expect(result.timeScale * 2.62 * P1P_HERO_SCALE).toBeCloseTo(speed, 6);
    }
    expect(selectP1PLocomotion(0.3, false, 1).timeScale).toBeCloseTo(0.3 / 2.62, 6);
    expect(selectP1PLocomotion(0.28, false, 1)).toEqual({ clip: "idle", timeScale: 1 });
    expect(selectP1PLocomotion(0.281, false, 1).timeScale).toBeGreaterThan(0);
  });
});

describe("p1pCrossFade", () => {
  it("reproduces the original blend matrix", () => {
    expect(p1pCrossFade("idle", "attack_1", 0.14)).toBe(0.045);
    expect(p1pCrossFade("run", "hit_reaction", 0.05)).toBe(0.045);
    expect(p1pCrossFade("attack_2", "run", 0.12)).toBe(0.13);
    expect(p1pCrossFade("heavy_strike", "idle", 0.2)).toBe(0.19);
    expect(p1pCrossFade("sprint", "idle", 0.2)).toBe(0.22);
    expect(p1pCrossFade("walk", "run", 0.12)).toBe(0.12);
    expect(p1pCrossFade(null, "idle", 0.01)).toBe(0.01);
  });
});

describe("secondaryKind", () => {
  it("classifies the canon appendage chains", () => {
    expect(secondaryKind("tail_02")).toBe("tail");
    expect(secondaryKind("spider_UL_03")).toBe("spider");
    expect(secondaryKind("mane_07")).toBe("mane");
    expect(secondaryKind("mane_root")).toBeNull();
    expect(secondaryKind("spine_02")).toBeNull();
  });
});

describe("stepRigDynamics", () => {
  const DT = 1 / 60;

  it("rests at the neutral pose when standing still", () => {
    const state = createRigDynamics();
    let pose = stepRigDynamics(state, idle, DT, 0);
    for (let i = 0; i < 120; i++) pose = stepRigDynamics(state, idle, DT, i * DT);
    expect(pose.bank).toBeCloseTo(0, 6);
    expect(pose.pitch).toBeCloseTo(0, 6);
    expect(pose.scaleY).toBeCloseTo(1, 6);
    expect(pose.secondary("tail", 3)).toEqual({ x: 0, y: 0 });
  });

  it("leans forward when sprinting and banks into turns", () => {
    const state = createRigDynamics();
    let pose = stepRigDynamics(state, idle, DT, 0);
    for (let i = 0; i < 60; i++) {
      pose = stepRigDynamics(state, { ...idle, planarSpeed: 9, sprinting: true, turnYawDelta: 1 }, DT, i * DT);
    }
    expect(pose.pitch).toBeCloseTo(0.075, 2);
    expect(pose.bank).toBeCloseTo(-0.16, 2);
    const tail = pose.secondary("tail", 3);
    expect(tail.y).toBeLessThan(0); // trails opposite the turn
    expect(Math.abs(tail.y)).toBeLessThanOrEqual(0.32 * 0.88 + 1e-9);
  });

  it("does not lean while attacking", () => {
    const state = createRigDynamics();
    let pose = stepRigDynamics(state, idle, DT, 0);
    for (let i = 0; i < 60; i++) {
      pose = stepRigDynamics(state, { ...idle, planarSpeed: 9, sprinting: true, turnYawDelta: 1, attackActive: true }, DT, 0);
    }
    expect(pose.bank).toBeCloseTo(0, 3);
    expect(pose.pitch).toBeCloseTo(0, 3);
    expect(pose.morphs.snarl).toBe(0.85);
  });

  it("squashes on landing and recovers", () => {
    const state = createRigDynamics();
    stepRigDynamics(state, { ...idle, grounded: false, verticalVel: -8 }, DT, 0);
    const land = stepRigDynamics(state, { ...idle, landingImpact: 0.6 }, DT, DT);
    expect(land.scaleY).toBeLessThan(0.96);
    expect(land.scaleXZ).toBeGreaterThan(1.02);
    let pose = land;
    for (let i = 0; i < 60; i++) pose = stepRigDynamics(state, idle, DT, i * DT);
    expect(pose.scaleY).toBeCloseTo(1, 3);
  });

  it("settles forward weight when braking hard", () => {
    const state = createRigDynamics();
    for (let i = 0; i < 30; i++) stepRigDynamics(state, { ...idle, planarSpeed: 9, sprinting: true }, DT, 0);
    const pose = stepRigDynamics(state, { ...idle, planarSpeed: 0 }, DT, 0);
    expect(state.brakePitch).toBeGreaterThan(0.05);
    expect(pose.pitch).toBeLessThan(0.075);
  });

  it("blinks periodically and drives combat expressions", () => {
    const state = createRigDynamics();
    let blinks = 0;
    for (let i = 0; i < 600; i++) {
      if (stepRigDynamics(state, idle, DT, i * DT).morphs.blink === 1) blinks++;
    }
    expect(blinks).toBeGreaterThan(0);
    const pose = stepRigDynamics(state, { ...idle, abilityActive: true, hurtActive: true, guardActive: true, isDefeat: true }, DT, 0);
    expect(pose.morphs).toMatchObject({ roar: 0.9, pain: 0.9, focus: 0.75, blink: 0.85 });
  });
});

describe("turnYawDeltaFromStep", () => {
  it("scales and clamps like the original", () => {
    expect(turnYawDeltaFromStep(0.1, 1 / 60)).toBeCloseTo(0.54, 5);
    expect(turnYawDeltaFromStep(Math.PI, 1 / 60)).toBe(1.35);
    expect(turnYawDeltaFromStep(-Math.PI, 1 / 60)).toBe(-1.35);
  });
});
