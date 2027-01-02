import { describe, it, expect } from 'vitest';
import { approachMovementStep, retreatMovementStep, withinAttackRange } from '../../lib/enemyMovement';
import { turnTowardYaw } from './movementMath';
import { enemyRegistryId } from '../characters/modelPresentation';
import { MODEL_REGISTRY } from '../../assets/modelRegistry';
import { readFileSync } from 'node:fs';

describe('shortest-arc mission enemy steering', () => {
  it('does not make a full spin across the pi seam in either direction', () => {
    const a = turnTowardYaw(Math.PI - .05, -Math.PI + .05, 10, .05);
    const b = turnTowardYaw(-Math.PI + .05, Math.PI - .05, 10, .05);
    expect(a).toBeCloseTo(Math.PI, 10); expect(b).toBeCloseTo(-Math.PI, 10);
  });
  it('stops at the actual attack radius without overshooting across the fighter', () => {
    const n = approachMovementStep({posX:0,posZ:0},{posX:2.5,posZ:0},4,.05,2.4);
    expect(n.nextX).toBeCloseTo(.1); expect(n.nextZ).toBe(0);
    expect(approachMovementStep({posX:0,posZ:0},{posX:1,posZ:0},4,.05,2.4)).toEqual({nextX:0,nextZ:0});
  });
  it('admits the exact attack radius for every heading despite floating-point roundoff', () => {
    for (let i = 0; i < 360; i++) {
      const a = i * Math.PI / 180;
      const player = {posX:25 + 2.5 * Math.sin(a),posZ:25 + 2.5 * Math.cos(a)};
      let enemy = {posX:25,posZ:25};
      for (let f=0; f<12; f++) {
        const step = approachMovementStep(enemy, player, 4, .05, 2.4);
        enemy = {posX:step.nextX,posZ:step.nextZ};
      }
      expect(withinAttackRange(Math.hypot(player.posX-enemy.posX,player.posZ-enemy.posZ),2.4)).toBe(true);
    }
    expect(withinAttackRange(2.401, 2.4)).toBe(false);
  });
  it('uses actual retreat direction even at coincident positions', () => {
    const r = retreatMovementStep({posX:2,posZ:3},{posX:2,posZ:3},4,.05);
    expect(r.nextX).toBeGreaterThan(2); expect(r.nextZ).toBe(3);
    expect(r.fleeRotation).toBeCloseTo(Math.PI/2);
  });
  it('resolves the two same-name variants without claiming missing identities have assets', () => {
    expect(MODEL_REGISTRY[enemyRegistryId('hollow-architect')].path).toContain('hollow_architect_master.glb');
    expect(MODEL_REGISTRY[enemyRegistryId('erasure-choir')].path).toContain('erasure_choir_master.glb');
    for (const id of ['vharok','vesryn','rookan']) expect(MODEL_REGISTRY[enemyRegistryId(id)]).toBeUndefined();
  });
  it('uses the real movement and rendering paths', () => {
    const src = readFileSync(new URL('../../components/game/adventure/AdventureEnemyAI.tsx', import.meta.url),'utf8');
    expect(src).toContain('turnTowardYaw(enemy.rotY, targetRot, 6, delta)');
    expect(src).toContain('approachMovementStep(enemy, player, tierConfig.speed, delta, tierConfig.attackRange)');
    expect(src.match(/!withinAttackRange\(dist, tierConfig\.attackRange\)/g)?.length).toBe(2);
    expect(src).toContain('missing-enemy-');
    expect(src).not.toContain('config?.path || "/models/enemies/hollow_architect_master.glb"');
  });
});
