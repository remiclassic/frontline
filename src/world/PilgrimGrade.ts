import { lerp, smoothstep as ease, vnoise } from '../core/math';

/** Cut the market road through the hillside after grading the HQ and village.
 * The verges, tree terrace and old beacon hill are part of the heightfield,
 * so map previews, vehicle suspension, grounding and camera rays agree. */
export function pilgrimGrade(x:number,z:number,ground:number,roadDist:(x:number,z:number)=>number) {
  if (x < -252 || x > -97 || z < -78 || z > 130) return ground;
  const mound = (cx:number,cz:number,w:number,d:number,top=.12) =>
    ease(1,top,Math.hypot((x-cx)/w,(z-cz)/d));
  const ledge = vnoise(x*.119,z*.125,774);
  const shoulder = Math.abs(z-36);
  const route = roadDist(x,z);
  const cut = ease(4.5,10.5,route);
  // Keep the two parking aprons and the northbound fork nearly level.
  const apron = 1-Math.max(mound(-206,20,11,10,.45),mound(-204,50,10,9,.47));
  const orchard = 1.52*mound(-222,49,11.5,11,.42) + .83*mound(-229,27,10,8)
    + 1.9*mound(-217,11,13,14) + 2.75*mound(-195,57,12,17);
  const ridge = (12.7*mound(-170,-21,33,27,.26) + 10.5*mound(-131,-45,33,32))*ease(-10,-21,z)
    + (7.7*mound(-168,88,36,22) + 8.2*mound(-137,101,37,27))*ease(80,91,z)
    + 5.2*mound(-212,-22,31,32) + 3.3*mound(-189,-8,16,22);
  const bank = cut*apron*(orchard*(.92+.16*ledge) + ridge*(.9+.2*ledge));
  const grade = ease(-244,-223,x)*ease(-177,-193,x)*ease(9,4,shoulder);
  const crown = .13*ease(3.3,0,shoulder)-.095*ease(1.55,0,Math.abs(shoulder-4.1));
  return lerp(ground,8+crown,grade) + bank;
}
