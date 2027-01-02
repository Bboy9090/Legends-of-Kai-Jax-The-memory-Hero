/** Practice waves can use authored, separately identified opponents while
 * canonical named character models are unavailable. Never masquerade an
 * opponent as Vesryn, Rookan or Vharok; other modes retain their existing IDs. */
export function selectWaveOpponent(
  tier: "minion1" | "minion2" | "boss1",
  index: number,
  training: boolean,
): string {
  if (!training) return tier === "boss1" ? "vharok" : index % 2 === 0 ? "vesryn" : "rookan";
  if (tier === "boss1") return "fang_enforcer";
  return index % 2 === 0 ? "syndicate_brawler" : "syndicate_stalker";
}
