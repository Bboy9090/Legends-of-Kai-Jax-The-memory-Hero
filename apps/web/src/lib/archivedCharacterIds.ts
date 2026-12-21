/** Creator-retired identities. Historical definitions are not active gameplay. */
export const ARCHIVED_CHARACTER_IDS = [
  "kaxon", "lunara", "ashen-tiger", "solaro", "volter", "velocity", "sparky", "blaze",
] as const;
const archived = new Set<string>(ARCHIVED_CHARACTER_IDS);
export function isArchivedCharacter(id: string): boolean {
  return archived.has(id.trim().toLowerCase()) || id.trim().toLowerCase() === "lunara-solis";
}
