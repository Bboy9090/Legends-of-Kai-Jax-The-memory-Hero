import {expect,it} from 'vitest';
import {planarInputToWorld,resolvePlanarControlBasis} from './movementMath';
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
