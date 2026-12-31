import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CODEX_ROSTER, resolveCodexId, getPublicCodexData, getPublicCodexPowerProfile } from './codexAuthority';
import { getCharacterData } from './characterStats';
import { getCharacterPowerMatrix } from './abilitySystems';

describe('cross-lane canonical public Codex', () => {
  it('retains all 27 stable roster IDs, without fabricated dossiers', () => {
    expect(CODEX_ROSTER).toHaveLength(27);
    expect(new Set(CODEX_ROSTER.map(c => c.id)).size).toBe(27);
    expect(getPublicCodexData('ulgorr')).toBeUndefined();
    expect(getPublicCodexData('silver')).toBeUndefined();
  });
  it('rejects stale, unknown and prototype identities while preserving established aliases', () => {
    for (const id of ['kaison','jaxon','silver','vharck','volter','unknown','__proto__','constructor','toString','']) {
      expect(resolveCodexId(id), id).toBeNull();
      expect(getPublicCodexData(id), id).toBeUndefined();
      expect(getPublicCodexPowerProfile(id), id).toBeUndefined();
    }
    for (const id of ['kaijax','kai_jax','kai-jax']) expect(resolveCodexId(id)).toBe('kai-jax');
  });
  it('links public relationships only to canonical IDs; preserves the three-person single body', () => {
    const ids=new Set(CODEX_ROSTER.map(c=>c.id));
    for(const r of CODEX_ROSTER) for(const rel of getPublicCodexData(r.id)?.relationships??[]) expect(ids.has(rel.characterId),r.id+' -> '+rel.characterId).toBe(true);
    expect(getPublicCodexData('kai-jax')?.relationships.map(r=>r.characterId)).toEqual(['kai','jax']);
    expect(getPublicCodexData('kai-jax')?.description).toMatch(/independent third person.*one physical body/i);
    expect(getPublicCodexData('kai-jax')?.bio).toMatch(/exactly three tails \(Bloodward, Storm Current and Memory Weave\)/);
    expect(getPublicCodexData('boryn')?.relationships[0].description).toMatch(/death is permanent/);
  });
  it('does not restore retired paths or generate substitute portraits', () => {
    for(const id of ['kai','jax','kai-jax','boryn','borax']) expect(getPublicCodexData(id)?.portraitPath).toBeTruthy();
    for(const r of CODEX_ROSTER) {const path=getPublicCodexData(r.id)?.portraitPath;if(path)expect(path).not.toMatch(/^\/images\/characters\//);}
    expect(getPublicCodexData('selene')?.portraitPath).toBeUndefined();
  });
  it('filters disputed public abilities without mutating the raw combat matrix', () => {
    const jax=getCharacterPowerMatrix('jax');const selene=getCharacterPowerMatrix('selene');const before=JSON.stringify([jax,selene]);
    expect(getPublicCodexPowerProfile('jax')?.ultimate).toBeUndefined();
    expect(getPublicCodexPowerProfile('selene')?.ultimate).toBeUndefined();
    expect(getPublicCodexPowerProfile('selene')?.abilities.some(a=>a.id==='selene-ability-3')).toBe(false);
    expect(getPublicCodexPowerProfile('kai-jax')?.passives.some(p=>p.id==='kaijax-passive-1')).toBe(false);
    expect(getPublicCodexPowerProfile('kai-jax')?.reviewPending).toBe(true);
    expect(JSON.stringify([getCharacterPowerMatrix('jax'),getCharacterPowerMatrix('selene')])).toBe(before);
    expect(getCharacterData('kaison')).toBeDefined(); // private legacy records remain for saves
  });
  it('routes the reachable Extras action to a truthful reference, not a counterfeit unlock', () => {
    const read=(name:string)=>readFileSync(new URL('../components/game/'+name,import.meta.url),'utf8');
    const screen=read('CharacterAbilityScreen.tsx');const menu=read('LegendaryMainMenu.tsx');const codex=read('GameCodex.tsx');
    expect(menu).toContain("setGameState('abilities')");
    expect(screen).toContain('<GameCodex initialTab="abilities" />');
    expect(screen).not.toMatch(/setNodes|handleUnlock|totalScore|UNLOCK ABILITY/);
    expect(codex).toContain('Purchasable skill upgrades are not available in this build.');
    expect(codex).toContain('aria-label="Return to main menu"');
  });
});
