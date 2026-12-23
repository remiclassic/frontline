import {GeoAcc} from '../../world/Geo';
import {loft,type V3} from '../../render/creatures/Sculpt';

// Axial position, breadth, depth, corner cut, centre offset. The profiles
// are shared by both wings. The sign of the last coordinate sets the rake.
const sections={
  pier:[[-.5,1,1,.19,0],[-.27,.98,.97,.18,0],[-.22,.82,.84,.21,.01],[.18,.78,.81,.14,-.014],[.36,.82,.86,.16,0],[.44,1,1,.13,0],[.5,1,1,.12,0]],
  portal:[[-.5,.94,.96,.13,0],[-.19,.89,.91,.18,.01],[.11,.76,.82,.21,0],[.24,.83,.9,.16,-.02],[.32,1,1,.12,0],[.5,1,1,.14,0]],
  mullion:[[-.5,.99,.99,.14,0],[-.39,.83,.88,.18,0],[.26,.79,.84,.12,.013],[.42,1,1,.22,0],[.5,.96,.99,.18,0]],
  girder:[[-.5,.87,.94,.15,0],[-.45,1,1,.09,0],[-.19,.96,.98,.14,.016],[.28,.984,.95,.11,-.012],[.46,1,1,.08,0],[.5,.88,.96,.19,.018]],
  verge:[[-.5,.86,.93,.16,.129],[-.39,1,1,.13,.032],[-.11,.9,.97,.08,0],[.25,.88,.96,.14,.012],[.42,1,1,.16,.066],[.5,.9,.92,.21,.173]],
  rail:[[-.5,1,1,.18,0],[0,.86,.967,.24,-.013],[.5,1,1,.18,0]],
};
type Profile=keyof typeof sections;
const cache=new Map<Profile,ReturnType<GeoAcc['build']>>();
export function carving(name:Profile){
  const cached=cache.get(name);
  if(cached)return cached;
  const vertical=name==='pier'||name==='portal'||name==='mullion';
  const rings=sections[name].map(([t,w,d,c,shift],i)=>
    [[.5-c,.5],[-.5+c,.5],[-.5,.5-c],[-.5,-.5+c],[-.5+c,-.5],[.5-c,-.5],[.5,-.5+c],[.5,.5-c]]
      .map(([u,v],j):V3=>{
        const chip=i===2&&(j===0||j===7)&&name!=='rail';
        const edge=u*w+shift+(chip?-.064:.009*Math.sin(i*3+j));
        const face=v*d+(chip?-.047:.008*Math.sin(j*7+i*2));
        return vertical?[edge,t,face]:[t,edge,face];
      }));
  const a=new GeoAcc();
  loft(a,rings,0xffffff,{capStart:true,capEnd:true});
  const geo=a.build();
  cache.set(name,geo);
  return geo;
}
