// Solve the frustum against both heads and feet, including the trailing partner.
// Fixed azimuth keeps stick directions stable through a tag or enemy crossing.
type Point = { posX: number; posZ: number; posY?: number; tier?: string };
/**
 * Fixed camera-relative flank avoids the previous yaw-relative orbit in
 * which the siblings overlapped as the lead turned. Change sides only
 * near the arena edge, with a rear arc instead of a frame teleport.
 * Presentation only: never used to determine attack/hitbox outcomes.
 */
export type MobileFormation = { side: 1 | -1; angle: number; arcSide: 1 | -1; point: Point };
export const MOBILE_PARTNER_RADIUS = 2.50;
const FORMATION_EDGE = 24;
const ARENA_BOUND = 32;
export function advanceMobileFormation(p: Point, prior: MobileFormation | null, dt: number): MobileFormation {
  let side: 1 | -1 = prior?.side ?? (p.posX > FORMATION_EDGE ? -1 : 1);
  if (p.posX > FORMATION_EDGE) side = -1;
  else if (p.posX < -FORMATION_EDGE) side = 1;
  const target = side === 1 ? 0 : Math.PI;
  const previous = prior?.angle ?? target;
  const maxStep = Number.isFinite(dt) ? Math.max(0, Math.min(dt, .05)) * 14 : 0;
  const angle = previous + Math.sign(target - previous) * Math.min(Math.abs(target - previous), maxStep);
  const clamp = (n: number) => Math.max(-ARENA_BOUND, Math.min(ARENA_BOUND, n));
  const arcSide: 1 | -1 = prior && prior.side === side
    ? prior.arcSide : p.posZ < -24 ? 1 : -1;
  // Near the south wall arc inward. Keep direction for the whole transition.
  const depthOffset = -.75 + arcSide * 2.2 * Math.sin(angle);
  return { side, angle, arcSide, point: {
    posX: clamp(p.posX + MOBILE_PARTNER_RADIUS * Math.cos(angle)),
    posZ: clamp(p.posZ + depthOffset),
    posY: p.posY,
  } };
}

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
  aspect:number, prior:{x:number;z:number;distance:number} | null, dt:number, actualPartner?:Point) {
  const subjects:Point[]=[p];
  if(duo) subjects.push(actualPartner ?? advanceMobileFormation(p,null,0).point);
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
  const midX=(l+r)/2, midZ=(near+far)/2;
  // A mission spawn or teleport must discard the previous street centre.
  const continuity=prior && Math.hypot(midX-prior.x,midZ-prior.z)<8 ? prior:null;
  const x=follow(midX,continuity?.x);
  const z=follow(midZ,continuity?.z);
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
  if(continuity) distance=Math.max(distance,continuity.distance+(distance-continuity.distance)*(1-Math.exp(-5*dt)));
  return {x,y,z,distance,fov,sin,cos};
}
