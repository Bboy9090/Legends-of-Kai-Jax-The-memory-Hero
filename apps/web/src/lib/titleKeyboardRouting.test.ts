import { describe, expect, it, vi } from "vitest";
import { bindTitleStartKeyboard } from "./titleKeyboardRouting";

// Isolated event-routing contract; the archived Playwright journeys remain
// separate real-browser gates.
function fire(target: EventTarget, key: string, interactive = false, fields = {}) {
  const event = new Event("keydown", { cancelable: true });
  Object.defineProperties(event, {
    key: {value:key},
    target: {value:{ closest: () => interactive ? {} : null }},
    ...Object.fromEntries(Object.entries(fields).map(([k,v]) => [k,{value:v}]))
  });
  target.dispatchEvent(event);
  return event;
}
describe("title keyboard ownership", () => {
  it("starts only background Enter or Space and cleans up", () => {
    const target = new EventTarget(), start = vi.fn();
    const cleanup = bindTitleStartKeyboard(target as unknown as Window,start);
    expect(fire(target,"Enter").defaultPrevented).toBe(true);
    expect(fire(target," ").defaultPrevented).toBe(true);
    expect(fire(target,"Escape").defaultPrevented).toBe(false);
    expect(start).toHaveBeenCalledTimes(2);
    cleanup();
    expect(fire(target,"Enter").defaultPrevented).toBe(false);
    expect(start).toHaveBeenCalledTimes(2);
  });
  it("does not steal focused controls, modified, repeated or composition key events", () => {
    const target = new EventTarget(), start = vi.fn();
    const cleanup = bindTitleStartKeyboard(target as unknown as Window,start);
    for (const key of ["Enter"," "]) {
      expect(fire(target,key,true).defaultPrevented).toBe(false);
      for (const k of ["ctrlKey","altKey","metaKey","shiftKey","repeat","isComposing","defaultPrevented"])
        fire(target,key,false,{[k]:true});
    }
    expect(start).not.toHaveBeenCalled();
    cleanup();
  });
});
