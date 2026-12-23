import { getVersusRosterEntry } from "./versusRoster";

type TieredEnemy = { tier: string; isDead: boolean; isAggro: boolean };

/** A living boss-tier enemy (boss1 / boss2) has engaged the player. */
export function isBossEngaged(enemies: readonly TieredEnemy[]): boolean {
  return enemies.some((e) => !e.isDead && e.isAggro && e.tier.startsWith("boss"));
}

/** Versus opponents marked boss-class in the roster get the boss track. */
export function isBossOpponent(fighterId: string): boolean {
  const entry = getVersusRosterEntry(fighterId);
  return Boolean(entry && (entry.bossClass || entry.role === "boss"));
}
