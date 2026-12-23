import {smoothstep as ramp} from '../../core/math';

// Use the terrain samples themselves for all three gorge profiles. The centre
// roads remain on their existing grades, so there is a continuous escape at
// either end of each basin even with a raised tide.
export function meridianBasin(x:number,z:number,h:number){
  if(z> -51||Math.abs(x)>253)return h;
  const channel=x+24+19*Math.sin((z+105)*.042);
  const wall=Math.abs(channel)+5*Math.sin(z*.12)+2*Math.cos(x*.28+z*.19);
  const depth=ramp(-51,-103,z)*ramp(-268,-225,z)*ramp(253,180,Math.abs(x));
  const shoulder=13*ramp(28,42,wall)+24*ramp(52,69,wall)+
    (22+9*Math.sin(.11*x+.046*z))*ramp(78,90,wall);
  // Keep the buried prediction room and both entrances clear.
  const archive=ramp(24,56,Math.hypot(x-157,z+50));
  return h+archive*depth*shoulder;
}

export function archiveBasin(x:number,z:number,h:number){
  // Flooded side cisterns, a dry centre line at low tide, and three
  // limestone shelves whose outcrops emerge through the broken roof.
  const d=Math.abs(z);
  const drain=ramp(5,9,d)*ramp(16,11,d)*ramp(-36,-22,x)*ramp(27,15,x);
  const edge=d+3*Math.sin(.067*x)+1.8*Math.sin(.23*x+.17*z);
  const rim=(14*ramp(31,43,edge)+17*ramp(49,61,edge)+23*ramp(70,86,edge))
    *ramp(143,78,Math.abs(x))*ramp(152,96,d);
  return h+rim-drain*6.4;
}

export function palaceBasin(x:number,z:number,h:number){
  if(z> -69)return h;
  const edge=-z+6*Math.sin(x*.084)+3*Math.cos(x*.17+z*.08);
  const wall=18*ramp(79,101,edge)+29*ramp(111,125,edge)+19*ramp(143,163,edge);
  // The palace road cuts through the outer terraces in a winding ravine.
  const road=Math.abs(x-46-16*Math.sin(.044*z));
  const hillside=ramp(-290,-188,z)*ramp(349,247,Math.abs(x));
  return h+hillside*(wall*ramp(12,49,road)-Math.max(0,h-4)*ramp(32,8,road));
}
