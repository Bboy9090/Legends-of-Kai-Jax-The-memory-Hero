import { expect, it, vi } from "vitest";
import { useBattle } from "./useBattle";

it("keeps a repeated line visible for its own full lifetime", () => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    const { triggerBanter } = useBattle.getState();
    triggerBanter("player", "taunt");
    const first = useBattle.getState().battleBanter;
    expect(first?.text).toBeTruthy();
    vi.advanceTimersByTime(1000);
    triggerBanter("opponent", "taunt");
    vi.advanceTimersByTime(1500);
    expect(useBattle.getState().battleBanter).toEqual({ ...first, source: "opponent" });
    vi.advanceTimersByTime(1000);
    expect(useBattle.getState().battleBanter).toBeNull();
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
    useBattle.setState({ battleBanter: null });
  }
});
