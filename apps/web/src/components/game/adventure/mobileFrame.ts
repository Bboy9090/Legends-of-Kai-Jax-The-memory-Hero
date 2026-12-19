// Solve the frustum against both heads and feet, including the trailing partner.
// Fixed azimuth keeps stick directions stable through a tag or enemy crossing.
type Point = { posX: number; posZ: number; posY?: number; tier?: string };
export function frameDuel(p: Point & {rotY:number}, duo: boolean, enemy: Point | undefined,
  aspect:number, prior:{x:number;z:number;distance:number} | null, dt:number) {
  const subjects:Point[]=[p];
  if(duo) subjects.push({
    posX:p.posX + 1.55*Math.cos(p.rotY)-1.25*Math.sin(p.rotY),
    posZ:p.posZ - 1.55*Math.sin(p.rotY)-1.25*Math.cos(p.rotY),posY:p.posY
  });
  if(enemy) subjects.push(enemy);
  const mid=(key:'posX'|'posZ')=>{
    const values=subjects.map(v=>v[key]);
    return (Math.min(...values)+Math.max(...values))/2;
  };
  const k=1-Math.exp(-9*dt);
  const x=prior?prior.x+(mid('posX')-prior.x)*k:mid('posX');
  const z=prior?prior.z+(mid('posZ')-prior.z)*k:mid('posZ');
  const y=1.1+(p.posY??0)*0.5;
  const pitch=aspect>1?0.32:0.43, sin=Math.sin(pitch),cos=Math.cos(pitch);
  const fov=48, tan=Math.tan(fov*Math.PI/360);
  let distance=8;
  for(const actor of subjects) {
    const dx=Math.abs(actor.posX-x)+1.05;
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
  if(prior) distance=Math.max(distance,prior.distance+(distance-prior.distance)*(1-Math.exp(-3*dt)));
  return {x,y,z,distance,fov,sin,cos};
}
