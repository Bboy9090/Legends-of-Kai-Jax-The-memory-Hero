import { afterEach, describe, expect, it } from "vitest";
import { useMissions } from "./useMissions";
import { UEE_MISSIONS } from "../uee_missions";
afterEach(() => useMissions.getState().abandonMission());
describe("UEE mission arena admission", () => {
  it("loads the actual declared arena for all ten authored missions", () => {
    const expected = ["space-station", "space-station", "rainbow-castle", "lava-fortress", "space-station", "rainbow-castle", "space-station", "space-station", "rainbow-castle", "space-station"];
    expect(UEE_MISSIONS).toHaveLength(expected.length);
    UEE_MISSIONS.forEach((mission, i) => {
      useMissions.getState().startMission("uee", mission.id);
      expect(useMissions.getState().active).toMatchObject({ source:"uee", id:mission.id, arenaId:expected[i] });
    });
  });
  it("does not fabricate a mission or change an existing mission for an unknown id", () => {
    useMissions.getState().startMission("uee", "uee_m4");
    const before = useMissions.getState().active;
    useMissions.getState().startMission("uee", "missing-synthetic-id");
    expect(useMissions.getState().active).toBe(before);
  });
});
