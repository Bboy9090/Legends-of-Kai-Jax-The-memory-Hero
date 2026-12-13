import { describe, expect, it } from "vitest";
import { GODS_STILL_HAD_BODIES, clipFor, nextBeat, previousBeat, type GodId } from "./flashbacks";
import { GOD_APPARITION_MODELS } from "../assets/modelRegistry";

const GODS = Object.keys(GOD_APPARITION_MODELS) as GodId[];

describe("flashback: When the Gods Still Had Bodies", () => {
  const fb = GODS_STILL_HAD_BODIES;

  it("gives every god exactly one focus beat, in canon order", () => {
    for (const god of GODS) expect(fb.beats.filter((b) => b.focus === god)).toHaveLength(1);
    expect(fb.beats.filter((b) => b.focus !== "all").map((b) => b.focus)).toEqual(["pyraxis", "thryxen", "karVoth", "myrrKai"]);
  });

  it("uses the canon pairings from the Bloodward prologue digest", () => {
    const caption = (focus: GodId) => fb.beats.find((b) => b.focus === focus)!.caption;
    expect(caption("pyraxis")).toMatch(/protective heat/i);
    expect(caption("thryxen")).toMatch(/storm.*restraint/i);
    expect(caption("karVoth")).toMatch(/gold motion/i);
    expect(caption("myrrKai")).toMatch(/memory.*survives/i);
    expect(fb.beats.map((b) => b.caption).join(" ")).toMatch(/divided their embodied authority into bloodlines and forces/);
  });

  it("focus god manifests while the circle witnesses; the division beat recedes all four", () => {
    const thryxen = fb.beats.find((b) => b.focus === "thryxen")!;
    expect(clipFor(thryxen, "thryxen")).toBe("Manifest");
    expect(clipFor(thryxen, "pyraxis")).toBe("Witness");
    const division = fb.beats.find((b) => b.id === "division")!;
    for (const god of GODS) expect(clipFor(division, god)).toBe("Recede");
  });

  it("navigates forward to the end and back to the start", () => {
    let i = 0;
    let steps = 0;
    for (let n = nextBeat(fb, i); n !== null; n = nextBeat(fb, i)) { i = n; steps++; }
    expect(steps).toBe(fb.beats.length - 1);
    expect(previousBeat(0)).toBe(0);
    expect(previousBeat(3)).toBe(2);
  });
});
