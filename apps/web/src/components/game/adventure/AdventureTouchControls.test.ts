import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  activateAdventureButtonClick,
  preserveAdventureButtonKeyboardActivation,
} from "./AdventureTouchControls";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { useTouchInput } from "../../../lib/stores/useTouchInput";

// Synthetic event classification tests exercising the same callbacks and real
// game stores used by the touch-overlay buttons. No DOM/physical certification.
beforeEach(() => {
  useTouchInput.getState().consumeAttacks();
  useAdventure.setState({ isPaused: false });
});
afterEach(() => {
  useTouchInput.getState().consumeAttacks();
  useAdventure.setState({ isPaused: false });
});

describe("Adventure button activation", () => {
  it("queues a keyboard or assistive zero-detail click", () => {
    activateAdventureButtonClick({ detail: 0 }, () =>
      useTouchInput.getState().queueAttack("counter"));
    expect(useTouchInput.getState().consumeAttacks()).toEqual(["counter"]);
    expect(useTouchInput.getState().consumeAttacks()).toEqual([]);
  });

  it.each([
    { detail: 1, pointerType: "mouse" },
    { detail: 1, pointerType: "pen" },
    { detail: 1 }, // browsers exposing a legacy MouseEvent
  ])("supports a genuine hybrid non-touch click (%j)", (event) => {
    activateAdventureButtonClick(event, () =>
      useTouchInput.getState().queueAttack("tag"));
    expect(useTouchInput.getState().consumeAttacks()).toEqual(["tag"]);
  });

  it.each([
    { detail: 1, pointerType: "touch" },
    { detail: 1, sourceCapabilities: { firesTouchEvents: true } },
    { detail: 0, pointerType: "touch" },
  ])("does not replay a touch-derived click even after its attack was consumed (%j)", (event) => {
    // Native touchstart enqueues before click. Consume to ensure this test
    // cannot pass merely because the store deduplicates adjacent attacks.
    useTouchInput.getState().queueAttack("dodge");
    expect(useTouchInput.getState().consumeAttacks()).toEqual(["dodge"]);
    const activate = vi.fn(() => useTouchInput.getState().queueAttack("dodge"));
    activateAdventureButtonClick(event, activate);
    expect(activate).not.toHaveBeenCalled();
    expect(useTouchInput.getState().consumeAttacks()).toEqual([]);
  });

  it("does not block the next genuine mouse or assistive input after a touch", () => {
    const activate = () => useTouchInput.getState().queueAttack("attack");
    activateAdventureButtonClick({ detail: 1, pointerType: "touch" }, activate);
    activateAdventureButtonClick({ detail: 1, pointerType: "mouse" }, activate);
    expect(useTouchInput.getState().consumeAttacks()).toEqual(["attack"]);
    activateAdventureButtonClick({ detail: 0 }, activate);
    expect(useTouchInput.getState().consumeAttacks()).toEqual(["attack"]);
  });

  it("does not toggle pause again for a touch-derived click and accepts keyboard pause from play", () => {
    const activate = () => useAdventure.getState().togglePause();
    activate();
    expect(useAdventure.getState().isPaused).toBe(true);
    activateAdventureButtonClick({ detail: 1, pointerType: "touch" }, activate);
    expect(useAdventure.getState().isPaused).toBe(true);
    // In the actual UI, the touch overlay unmounts while paused. Test a
    // separate activation from the unpaused screen, not a hidden resume button.
    useAdventure.setState({ isPaused: false });
    activateAdventureButtonClick({ detail: 0 }, activate);
    expect(useAdventure.getState().isPaused).toBe(true);
  });
});

describe("Adventure keyboard activation ownership", () => {
  it.each([{ key: " ", code: "Space" }, { key: "Enter", code: "Enter" }])(
    "keeps the native button default while preventing a duplicate global keydown (%j)",
    ({ key, code }) => {
      const event = { key, code, stopPropagation: vi.fn(), preventDefault: vi.fn() };
      preserveAdventureButtonKeyboardActivation(event);
      expect(event.stopPropagation).toHaveBeenCalledOnce();
      expect(event.preventDefault).not.toHaveBeenCalled();
    },
  );

  it("does not swallow unrelated game keys", () => {
    const event = { key: "f", code: "KeyF", stopPropagation: vi.fn() };
    preserveAdventureButtonKeyboardActivation(event);
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });
});
