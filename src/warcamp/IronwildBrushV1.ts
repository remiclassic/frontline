import * as T from 'three/webgpu';
import type {GeoAcc} from '../world/Geo';

/** Opt-in, linear-light finishes. Existing district materials never read this table. */
export const ironwildBrushV1={
  timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},
  masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},
  slate:{tint:[.89,.925,.91],roughness:.66,grain:0},
  plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},
  brass:{tint:[.83,.785,.796],roughness:.46,grain:0},
  iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},
  canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},
  ao:{strength:.74,floor:.48,bounce:.08},
  contact:{strength:.82,radius:.29}
} as const;

export type IronwildFinish=Exclude<keyof typeof ironwildBrushV1,'ao'|'contact'>;
type Profile=typeof ironwildBrushV1;
export type BrushSettings={ [K in keyof Profile]:{
  [P in keyof Profile[K]]:Profile[K][P] extends number?number:readonly [number,number,number]
}};
export const falloff=(distance:number,radius:number)=>{
  const t=Math.max(0,1-Math.abs(distance)/radius);
  return t*t*(3-2*t);
};
export function occlusion(settings:BrushSettings,cavity:number,contact:number,up:number){
  const {ao}=settings;
  return Math.max(ao.floor,1-ao.strength*cavity-settings.contact.strength*contact)+ao.bounce*Math.max(0,up);
}

/** Tint in construction space. Keep hard plane breaks and roll light across bevels. */
export function finishRange(a:GeoAcc,start:number,finish:IronwildFinish,settings:BrushSettings){
  const {tint}=settings[finish];
  for(let i=start*3;i<a.pos.length;i+=3){
    const nx=a.nor[i],ny=a.nor[i+1],nz=a.nor[i+2];
    const sun=Math.max(0,.74*ny-.43*nx+.39*nz);
    const metal=finish==='brass'||finish==='iron';
    const gain=metal?.76+.59*sun+.17*Math.abs(nx*ny):.944+.15*sun;
    for(let k=0;k<3;k++)a.col[i+k]*=tint[k]*gain;
  }
}

// A single repeating value study. Long strokes part around two knots.
// Red-only mip levels keep the grain quiet on distant silhouettes.
export function chestnutWashV1(){
  const w=256,h=128,data=new Uint8Array(w*h);
  const tau=Math.PI*2;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h;
    let line=v+.012*Math.sin(tau*(u+v))+.007*Math.sin(tau*(2*u-v));
    let wash=0;
    for(const [x,y,size] of [[.27,.34,1],[.774,.738,.73]]){
      const a=(u-x)*7/size,b=(v-y)*4/size,r=Math.hypot(a,b);
      line+=.084*b*falloff(r,1.23);
      wash+=.24*falloff(r-.39,.1)-.46*falloff(r-.295,.095)-.59*falloff(r,.176);
      const split=b+.032*Math.sin(17*a)+.055*a;
      wash-=.54*falloff(split,.04)*falloff(a-.48,.84);
    }
    const sweep=Math.sin(tau*(line*7+.057*Math.sin(tau*(3*u+v))));
    wash+=.125*sweep+.09*Math.sin(tau*(line*13+u))-.215*falloff(sweep+.82,.145);
    data[i+j*w]=Math.max(0,Math.min(255,Math.round(128+wash*133)));
  }
  const map=new T.DataTexture(data,w,h,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Average only coincident faces within a shallow crease. Never soften a
// square joint, a separate beam or the side return of a shingle.
export function dressNormals(a:GeoAcc,start:number,threshold=.925){
  const groups=new Map<string,number[]>();
  for(let i=start*3;i<a.pos.length;i+=3){
    const key=a.pos[i]+','+a.pos[i+1]+','+a.pos[i+2];
    let group=groups.get(key);
    if(!group)groups.set(key,group=[]);
    group.push(i);
  }
  const n=a.nor;
  for(const group of groups.values()){
    if(group.length<2)continue;
    const normals=group.map(i=>{
      let x=0,y=0,z=0;
      for(const j of group)if(n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]>threshold){
        x+=n[j];y+=n[j+1];z+=n[j+2];
      }
      const len=Math.hypot(x,y,z)||1;
      return [x/len,y/len,z/len];
    });
    group.forEach((i,k)=>{[n[i],n[i+1],n[i+2]]=normals[k]});
  }
}
