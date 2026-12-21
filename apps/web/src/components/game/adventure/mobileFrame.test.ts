import {expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {frameDuel, mobileFocus} from './mobileFrame';

it.each([320/568,390/844,412/915,844/390])('keeps the duo and target within the frustum at %f', aspect=>{
  const camera=new PerspectiveCamera(48,aspect,.1,200);
  let prior:ReturnType<typeof frameDuel>|null=null;
  let worstX=0,lowest=0,highest=0;
  for(let i=0;i<180;i++){
    const a=i/9,x=Math.sin(a)*5,z=Math.cos(a)*5;
    const p={posX:x,posY:0,posZ:z,rotY:a};
    const target={posX:x+Math.cos(a*2)*8,posZ:z+Math.sin(a*2)*8};
    const view=frameDuel(p,true,target,aspect,prior,1/60);
    prior=view;
    camera.position.set(view.x,view.y+view.sin*view.distance,view.z+view.cos*view.distance);
    camera.lookAt(view.x,view.y,view.z);
    camera.updateMatrixWorld();
    for(const [cx,cz] of [[x,z],[x+1.55*Math.cos(a)-1.25*Math.sin(a),z-1.55*Math.sin(a)-1.25*Math.cos(a)],[target.posX,target.posZ]]){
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
  expect(next.x).toBeGreaterThan(30);
});
