/** Imported core masters have +Z forward (jaw/head and toe/ankle world offsets).
 * A duel uses +X in its unmirrored local actor; adventure has its own +Z yaw. */
export type ModelPresentationAxis = 'battle-x' | 'adventure-z';

export function resolveModelPresentation(
  registry: Readonly<Record<string, { path: string }>>,
  id: string,
  verifiedModelUrl?: string,
  axis: ModelPresentationAxis = 'battle-x',
): { path: string; yaw: number } | null {
  // A verified URL is a caller-supplied delivery of that identity. Never use
  // a different character's registered body when the identity is absent.
  const registered = Object.prototype.hasOwnProperty.call(registry, id) ? registry[id]?.path : undefined;
  const path = verifiedModelUrl || registered;
  if (!path) return null;
  return { path, yaw: axis === 'adventure-z' ? 0 : Math.PI / 2 };
}

/** These are spelling variants of the same named enemy masters, not new
 * playable fighters or substitutions for other canonical identities. */
export function enemyRegistryId(id: string): string {
  if (id === 'hollow-architect') return 'hollow_architect';
  if (id === 'erasure-choir') return 'erasure_choir';
  return id;
}
