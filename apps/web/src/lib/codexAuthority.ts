import { getVersusRosterEntry, VERSUS_ROSTER } from './versusRoster.ts';
import { getCharacterData } from './characterStats.ts';

export function resolveCodexId(id: string): string | null {
  const key = id.trim().toLowerCase();
  const canonical = key === 'kaijax' || key === 'kai_jax' ? 'kai-jax' : key;
  return getVersusRosterEntry(canonical)?.id ?? null;
}
export const CODEX_ROSTER = VERSUS_ROSTER;
export function getPublicCodexData(id: string) {
  const canonical = resolveCodexId(id);
  return canonical ? getCharacterData(canonical) : undefined;
}

// Public presentation only: archived game-profile values are not novel canon.
// Keep the raw matrices unchanged for their existing gameplay consumers.
import { getCharacterPowerMatrix } from './abilitySystems.ts';
export function getPublicCodexPowerProfile(id: string) {
  const canonical = resolveCodexId(id);
  const profile = canonical ? getCharacterPowerMatrix(canonical) : undefined;
  if (!profile) return undefined;
  const blockedAbilities = canonical === 'selene' ? new Set(['selene-ability-3']) : new Set<string>();
  const blockedPassives = canonical === 'kai-jax' ? new Set(['kaijax-passive-1']) : new Set<string>();
  const holdUltimate = canonical === 'jax' || canonical === 'selene';
  return {
    abilities: profile.abilities.filter(a => !blockedAbilities.has(a.id)),
    passives: profile.passives.filter(p => !blockedPassives.has(p.id)),
    ultimate: holdUltimate ? undefined : profile.ultimate,
    reviewPending: blockedAbilities.size > 0 || blockedPassives.size > 0 || holdUltimate || !!profile.fusionPower,
  };
}
