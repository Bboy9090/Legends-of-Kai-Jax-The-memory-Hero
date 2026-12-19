import { describe, expect, it } from "vitest";
import { GOD_SPIRIT_MODELS, GOD_SYMBOL_MODELS } from "../assets/modelRegistry";
import { GOD_ORDER, echoGodFor, invocationAssetUrls, invocationFor } from "./sabertoothGods";

describe("First Sabertooth God invocations", () => {
  it("maps each bloodline to its echo god", () => {
    expect(echoGodFor("boryn")).toBe("pyraxis");
    expect(echoGodFor("borax")).toBe("thryxen");
    expect(echoGodFor("kai-jax")).toBe("myrrKai");
    expect(echoGodFor("Kai-Jax")).toBe("myrrKai");
    expect(echoGodFor("kaison")).toBe("karVoth");
    expect(echoGodFor(undefined)).toBe("karVoth");
  });

  it("a special summons one echo god; an ultimate ignites all four with symbols", () => {
    expect(invocationFor("special", "boryn")).toMatchObject({ kind: "elemental", gods: ["pyraxis"], symbols: false });
    const fusion = invocationFor("ultimate", "kai-jax");
    expect(fusion?.kind).toBe("fusion");
    expect([...(fusion?.gods ?? [])].sort()).toEqual(Object.keys(GOD_SPIRIT_MODELS).sort());
    expect(fusion?.symbols).toBe(true);
  });

  it("basic attacks invoke nothing, and reduced motion shortens invocations", () => {
    expect(invocationFor("punch", "kai-jax")).toBeNull();
    expect(invocationFor("kick", "kai-jax")).toBeNull();
    expect(invocationFor(null, "kai-jax")).toBeNull();
    expect(invocationFor("ultimate", "x", true)!.duration).toBeLessThan(invocationFor("ultimate", "x")!.duration);
  });

  it("preloads every spirit and symbol exactly once", () => {
    const urls = invocationAssetUrls();
    expect(new Set(urls).size).toBe(8);
    expect(urls).toEqual(expect.arrayContaining([...Object.values(GOD_SPIRIT_MODELS), ...Object.values(GOD_SYMBOL_MODELS)]));
    expect(GOD_ORDER).toHaveLength(4);
  });
});
