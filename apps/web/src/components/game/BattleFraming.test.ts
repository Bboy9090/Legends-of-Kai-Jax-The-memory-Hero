import { expect, it } from 'vitest';
import * as THREE from 'three';
import { duelFrame, floorY } from './BattleFraming';
import { rigFit } from './models/rigPresentation';

it.each([390/844, 1170/2532, 844/390, 16/9, 4/3])('fits the full duel after rotation at aspect %f', aspect => {
  for(const [ax,bx,ay,by] of [[-10,10,0,0],[-9,-7,0,3],[9,10,1,0],[-3,3,0,0],[1,0,0,0]]) {
    const f=duelFrame(ax, ay+floorY, bx, by+floorY, aspect);
    const camera=new THREE.PerspectiveCamera(f.fov, aspect, .1, 1000);
    camera.position.set(f.x+.05,f.y+f.distance*Math.sin(f.pitch)+.03, f.distance*Math.cos(f.pitch));
    camera.lookAt(f.x,f.y,0);
    camera.updateMatrixWorld();
    for(const [x,y] of [[ax,ay],[bx,by]]) {
      for(const dx of [-1.25,1.25]) for(const dy of [0,2.6]) for(const z of [-.7,.7]) {
        const ndc = new THREE.Vector3(x+dx,y+dy,z).project(camera);
        expect(Math.abs(ndc.x)).toBeLessThan(.91);
        expect(Math.abs(ndc.y)).toBeLessThan(aspect>1.4 ? .5 : .66);
        expect(Math.abs(ndc.z)).toBeLessThan(1);
      }
    }
  }
});

it('preserves the feet and size after a procedural attack resets its motion wrapper', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2,6,2));
  mesh.position.y = -1;
  const fit=rigFit(mesh,2.4);
  const root=new THREE.Group(), motion=new THREE.Group(), model=new THREE.Group();
  root.position.y=5; root.add(motion); motion.add(model); model.add(mesh);
  model.position.y=fit.lift; model.scale.setScalar(fit.scale);
  motion.scale.setScalar(1.3); motion.position.y=.3;
  motion.scale.setScalar(1); motion.position.y=0;
  const bounds=new THREE.Box3().setFromObject(root);
  expect(bounds.min.y).toBeCloseTo(5);
  expect(bounds.max.y).toBeCloseTo(7.4);
});
