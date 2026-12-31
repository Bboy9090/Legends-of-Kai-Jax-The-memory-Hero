import {expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {frameDuel, mobileFocus, advanceMobileFormation, MOBILE_PARTNER_RADIUS} from './mobileFrame';

it.each([320/568,390/844,412/915,844/390])('keeps the duo and target within the frustum at %f', aspect=>{
  const camera=new PerspectiveCamera(48,aspect,.1,200);
  let prior:ReturnType<typeof frameDuel>|null=null;
  let worstX=0,lowest=0,highest=0;
  for(let i=0;i<180;i++){
    const a=i/9,x=Math.sin(a)*5,z=Math.cos(a)*5;
    const p={posX:x,posY:0,posZ:z,rotY:a};
    const target={posX:x+Math.cos(a*2)*8,posZ:z+Math.sin(a*2)*8};
    const partner=advanceMobileFormation(p,null,0).point;
    const view=frameDuel(p,true,target,aspect,prior,1/60,partner);
    prior=view;
    camera.position.set(view.x,view.y+view.sin*view.distance,view.z+view.cos*view.distance);
    camera.lookAt(view.x,view.y,view.z);
    camera.updateMatrixWorld();
    for(const [cx,cz] of [[x,z],[partner.posX,partner.posZ],[target.posX,target.posZ]]){
      for(const height of [0,3]){
        const point=new Vector3(cx,height,cz).project(camera);
        worstX=Math.max(worstX,Math.abs(point.x));
        lowest=Math.min(lowest,point.y);
        highest=Math.max(highest,point.y);
      }
    }
  }
  expect(worstX).toBeLessThan(.87);
  expect(lowest).toBeGreaterThan(-.44);
  expect(highest).toBeLessThan(.55);
});

it("keeps mission spawns and stale target locks from pulling the lens across the street",()=>{
  const p={posX:-31,posZ:24,rotY:0};
  const distant={posX:0,posZ:0};
  const near={posX:-29,posZ:26};
  expect(mobileFocus(p,distant,distant)).toBeUndefined();
  expect(mobileFocus(p,distant,near)).toBe(near);
  const view=frameDuel(p,true,mobileFocus(p,distant,distant),390/844,null,1/60);
  expect(view.distance).toBeLessThan(12);
  const next=frameDuel({...p,posX:31},true,undefined,390/844,view,1/60);
  expect(next.distance).toBeLessThan(13);
  // At the right edge the inward flank is left of the player. The
  // actual midpoint, not an outward/off-arena offset, must be restored.
  expect(next.x).toBeCloseTo(31 - MOBILE_PARTNER_RADIUS / 2);
});

it('does not orbit or stack siblings when the lead changes heading',()=>{
  const camera = new PerspectiveCamera(48,844/390,.1,200);
  let legacyOverlap=1, nextSeparation=1;
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,p={posX:0,posZ:0,rotY:a};
    const partner=advanceMobileFormation(p,null,0).point;
    expect(partner.posX).toBeCloseTo(MOBILE_PARTNER_RADIUS);
    expect(partner.posZ).toBeCloseTo(-.75);
    const view=frameDuel(p,true,undefined,844/390,null,1/60,partner);
    camera.position.set(view.x,view.y+view.sin*view.distance,view.z+view.cos*view.distance);
    camera.lookAt(view.x,view.y,view.z); camera.updateMatrixWorld();
    const lead=new Vector3(0,1.5,0).project(camera);
    const next=new Vector3(partner.posX,1.5,partner.posZ).project(camera);
    const old=new Vector3(1.55*Math.cos(a)-1.25*Math.sin(a),1.5,-1.55*Math.sin(a)-1.25*Math.cos(a)).project(camera);
    legacyOverlap=Math.min(legacyOverlap,Math.abs(lead.x-old.x));
    nextSeparation=Math.min(nextSeparation,Math.abs(lead.x-next.x));
  }
  expect(legacyOverlap).toBeLessThan(.02);
  expect(nextSeparation).toBeGreaterThan(.15);
});
it('changes flank along a bounded arc instead of teleporting at the edge',()=>{
  let a=advanceMobileFormation({posX:23,posZ:-31},null,0);
  const first=a;
  for(let i=0;i<30;i++){
    const b=advanceMobileFormation({posX:25,posZ:-31},a,1/60);
    expect(Math.abs(b.angle-a.angle)).toBeLessThanOrEqual(14/60+1e-9);
    expect(b.point.posX).toBeLessThanOrEqual(32);
    expect(b.point.posZ).toBeGreaterThanOrEqual(-32);
    if(i===0) expect(Math.abs(b.point.posX-first.point.posX)).toBeLessThan(2.1);
    a=b;
  }
  expect(a.side).toBe(-1);
  expect(a.angle).toBeCloseTo(Math.PI);
  expect(advanceMobileFormation({posX:0,posZ:0},a,1/60).side).toBe(-1);
});
it('frames actual partner during a presentation transition rather than its default flank',()=>{
  const player={posX:0,posZ:0,rotY:0};
  const view=frameDuel(player,true,undefined,390/844,null,1/60,{posX:-4,posZ:3});
  expect(view.x).toBe(-2);
  const camera=new PerspectiveCamera(48,390/844,.1,200);
  camera.position.set(view.x,view.y+view.sin*view.distance,view.z+view.cos*view.distance);
  camera.lookAt(view.x,view.y,view.z);camera.updateMatrixWorld();
  for(const pt of [new Vector3(0,3,0),new Vector3(-4,3,3),new Vector3(-4,0,3)])
    expect(Math.abs(pt.project(camera).x)).toBeLessThan(.87);
});
