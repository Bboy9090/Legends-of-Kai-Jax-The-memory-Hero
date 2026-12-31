import {expect,it} from 'vitest';
import {planarInputToWorld,resolvePlanarControlBasis,resolveAdventureMovementInput} from './movementMath';
import {MOVEMENT_TUNING} from '../tuning/movementTuning';
import {P1P_HERO_SCALE,selectP1PLocomotion} from '../characters/p1pRigRuntime';

it('keeps held direction stable despite rotating camera and reacquires after neutral',()=>{
 const basis=resolvePlanarControlBasis(null,{x:0,z:-2});
 expect(planarInputToWorld(1,0,basis).x).toBeCloseTo(1);
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36;
  expect(resolvePlanarControlBasis(basis,{x:Math.cos(a),z:Math.sin(a)})).toBe(basis);
 }
 const next=resolvePlanarControlBasis(null,{x:2,z:0});
 expect(planarInputToWorld(0,-1,next).x).toBeCloseTo(1);
});
it('normalizes diagonals and rejects invalid camera vectors',()=>{
 const basis=resolvePlanarControlBasis(null,{x:NaN,z:0});
 expect(basis).toEqual({x:0,z:-1});
 const diag=planarInputToWorld(1,-1,basis);
 expect(Math.hypot(diag.x,diag.z)).toBeCloseTo(1);
 expect(planarInputToWorld(0,0,basis)).toEqual({x:0,z:0});
});
it('uses actual walk and sprint clips at stride-matched speed instead of prior overspeed',()=>{
 const walk=selectP1PLocomotion(MOVEMENT_TUNING.adventure.walkSpeed,false,P1P_HERO_SCALE);
 const sprint=selectP1PLocomotion(MOVEMENT_TUNING.adventure.runSpeed,true,P1P_HERO_SCALE);
 expect(walk.clip).toBe('walk');expect(walk.timeScale).toBeCloseTo(1,1);
 expect(sprint.clip).toBe('sprint');expect(sprint.timeScale).toBeCloseTo(1,1);
 expect(selectP1PLocomotion(12,false,P1P_HERO_SCALE).clip).toBe('sprint');
 expect(selectP1PLocomotion(22,true,P1P_HERO_SCALE).timeScale).toBe(1.38);
});

it('retains proportional analog travel, radial diagonals, and neutral deadzone',()=>{
 const zero={x:0,z:0};
 expect(resolveAdventureMovementInput(zero,{x:.1,z:.1},null)).toEqual({x:0,z:0,throttle:0,hasInput:false});
 const partial=resolveAdventureMovementInput(zero,{x:.4,z:0},null);
 expect(partial.x).toBe(1);expect(partial.z).toBe(0);
 expect(partial.throttle).toBeCloseTo(.22/.82,6);
 expect(resolveAdventureMovementInput(zero,{x:1,z:0},null).throttle).toBe(1);
 const diagonal=resolveAdventureMovementInput(zero,{x:.15,z:.15},null);
 expect(diagonal.hasInput).toBe(true);expect(diagonal.x).toBeCloseTo(Math.SQRT1_2);expect(diagonal.z).toBeCloseTo(Math.SQRT1_2);
 expect(diagonal.throttle).toBeGreaterThan(0);expect(diagonal.throttle).toBeLessThan(.1);
 expect(resolveAdventureMovementInput(zero,{x:NaN,z:0},null).hasInput).toBe(false);
});
it('preserves keyboard/dpad magnitude and the established touch throttle curve',()=>{
 const zero={x:0,z:0};
 const digital=resolveAdventureMovementInput({x:1,z:-1},zero,null);
 expect(Math.hypot(digital.x,digital.z)).toBeCloseTo(1);expect(digital.throttle).toBe(1);
 expect(resolveAdventureMovementInput(zero,zero,{x:.12,z:0}).hasInput).toBe(false);
 expect(resolveAdventureMovementInput(zero,zero,{x:.46,z:0}).throttle).toBeCloseTo(.5);
 expect(resolveAdventureMovementInput(zero,zero,{x:.8,z:0}).throttle).toBe(1);
});
