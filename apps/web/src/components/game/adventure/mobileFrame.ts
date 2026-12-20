// Solve the frustum against both heads and feet, including the trailing partner.
// Fixed azimuth keeps stick directions stable through a tag or enemy crossing.
type Point = { posX: number; posZ: number; posY?: number; tier?: string };
// A long-range lock is useful for aim, but must not drag the camera to a
// distant spawn. Only widen for a threat already entering melee range.
export function mobileFocus<T extends Point>(player:Point, locked:T|null|undefined, nearest:T|undefined) {
  for (const enemy of [locked, nearest]) {
    if (!enemy) continue;
    const dx=enemy.posX-player.posX, dz=enemy.posZ-player.posZ;
    if (dx*dx + dz*dz <= 4.5*4.5) return enemy;
  }
  return undefined;
}

export function frameDuel(p: Point & {rotY:number}, duo: boolean, enemy: Point | undefined,
  aspect:number, prior:{x:number;z:number;distance:number} | null, dt:number) {
  const subjects:Point[]=[p];
  if(duo) subjects.push({
    posX:p.posX + 1.55*Math.cos(p.rotY)-1.25*Math.sin(p.rotY),
    posZ:p.posZ - 1.55*Math.sin(p.rotY)-1.25*Math.cos(p.rotY),posY:p.posY
  });
  if(enemy) subjects.push(enemy);
  let l=p.posX,r=l,near=p.posZ,far=near;
  for(const actor of subjects) {
    l=Math.min(l,actor.posX); r=Math.max(r,actor.posX);
    near=Math.min(near,actor.posZ); far=Math.max(far,actor.posZ);
  }
  // Keep the lens close to the optimal centre during target swaps. Otherwise
  // even a transient old aim point forces a huge one-frame pullback.
  const residual=Math.exp(-12*dt);
  const follow=(mid:number,last:number|undefined)=>mid+(last===undefined?0:
    Math.min(.40,Math.max(-.40,(last-mid)*residual)));
  const x=follow((l+r)/2,prior?.x);
  const z=follow((near+far)/2,prior?.z);
  const y=1.1+(p.posY??0)*0.5;
  const pitch=aspect>1?0.32:0.43, sin=Math.sin(pitch),cos=Math.cos(pitch);
  const fov=48, tan=Math.tan(fov*Math.PI/360);
  let distance=8;
  for(const actor of subjects) {
    const dx=Math.abs(actor.posX-x)+(actor.tier?.startsWith("boss")?1.05:0.63);
    const top = actor.tier==="boss2"?5.2:actor.tier==="boss1"?4.2:3;
    for(const h of [-0.12,top]){
      const dy=(actor.posY??0)+h-y, dz=actor.posZ-z;
      const depth=dy*sin+dz*cos;
      const vertical=dy*cos-dz*sin;
      distance=Math.max(distance,depth+dx/(tan*aspect*(aspect>1?0.56:0.86)),
        depth+Math.abs(vertical)/(tan*(vertical<0?0.43:0.54)));
    }
  }
  // Pull out immediately for safety, ease back in.
  if(prior) distance=Math.max(distance,prior.distance+(distance-prior.distance)*(1-Math.exp(-5*dt)));
  return {x,y,z,distance,fov,sin,cos};
}
