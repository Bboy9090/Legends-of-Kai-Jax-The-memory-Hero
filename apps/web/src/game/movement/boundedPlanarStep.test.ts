import { describe, it, expect } from 'vitest';
import { resolveBoundedPlanarStep, PLANTED_LOCOMOTION } from './movementMath';
import { readFileSync } from 'node:fs';

describe('bounded mission displacement', () => {
  it('does not run in place at the wall or report impossible outward velocity', () => {
    expect(resolveBoundedPlanarStep({ x: 32, z: 0 }, { x: 22, z: 0 }, 0.05, 32)).toEqual({
      position: { x: 32, z: 0 }, velocity: { x: 0, z: 0 }, speed: 0,
    });
  });
  it('slides along walls only on the unconstrained axis and keeps actual speed', () => {
    const s = resolveBoundedPlanarStep({x: 32,z: 0},{x: 8,z: 6},0.05,32);
    expect(s.velocity.x).toBe(0); expect(s.velocity.z).toBeCloseTo(6); expect(s.speed).toBeCloseTo(6);
  });
  it('clips a partial step and permits immediate reversal from every boundary', () => {
    const s = resolveBoundedPlanarStep({x: 31.9,z:-31.9},{x: 20,z:-20},0.05,32);
    expect(s.position).toEqual({x:32,z:-32}); expect(s.velocity.x).toBeCloseTo(2); expect(s.velocity.z).toBeCloseTo(-2);
    const r = resolveBoundedPlanarStep(s.position,{x:-10,z:10},0.05,32);
    expect(r.position).toEqual({x:31.5,z:-31.5}); expect(r.speed).toBeCloseTo(Math.sqrt(200));
  });
  it('preserves unconstrained movement and never divides by zero', () => {
    expect(resolveBoundedPlanarStep({x:0,z:0},{x:3,z:4},0.5,32)).toEqual({position:{x:1.5,z:2},velocity:{x:3,z:4},speed:5});
    expect(resolveBoundedPlanarStep({x:4,z:5},{x:3,z:4},0,32)).toEqual({position:{x:4,z:5},velocity:{x:0,z:0},speed:0});
  });
  it('plants all movement channels together in the actual controller', () => {
    expect(PLANTED_LOCOMOTION).toEqual({velocityX:0,velocityZ:0,speed:0,isMoving:false,isRunning:false});
    const src = readFileSync(new URL('../../components/game/adventure/AdventurePlayerController.tsx', import.meta.url),'utf8');
    expect(src).toContain('store.setPlayerVelocity(resolved.velocity.x, resolved.velocity.z)');
    expect(src).toContain('store.setPlayerMoving(moving, moving && isRunning)');
    expect(src).toContain('store.setPlayerPos(newX, 0, newZ)');
    expect(src).toContain('if (p.hitStunTimer > 0) {\n      plantLocomotion();');
    expect(src).toContain('if (p.combatState === CombatState.ATTACKING) {\n      plantLocomotion();');
  });
});
