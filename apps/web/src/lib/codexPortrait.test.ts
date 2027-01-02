import { describe, expect, it } from "vitest";
import CodexPortrait from "../components/game/CodexPortrait";

describe("Codex portrait state ownership", () => {
  it("keys image state to the actual source, not to a previous character's failure", () => {
    const missing = CodexPortrait({name: "Missing", className: "", src: "/missing.webp"});
    const valid = CodexPortrait({name: "Kai", className: "", src: "/images/canon/portraits/kai.webp"});
    const pending = CodexPortrait({name: "Vharok", className: ""});
    expect(missing.key).toBe("/missing.webp");
    expect(valid.key).toBe("/images/canon/portraits/kai.webp");
    expect(pending.key).toBe("pending");
    expect(valid.type).toBe(missing.type);
    expect(valid.key).not.toBe(missing.key);
    expect(valid.props.src).toBe("/images/canon/portraits/kai.webp");
  });
});
