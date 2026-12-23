import type { WakeActor, WakeFixture } from './Blackwake';

type Position={x:number,y:number,z:number};
export const wakeHeight=(f:WakeFixture)=>{
  switch(f.kind){
    case 'portal':return 3;
    case 'trap':return 0;
    case 'key':case 'hoard':case 'supply':return .95;
    case 'pillar':return f.active?.4:2.74;
    case 'rock':return 1.31;
    case 'wall':return f.active?0:1.57;
    case 'bridge':return f.active?0:1.9;
    case 'lever':return 1.65;
    case 'gate':return 3;
    case 'cage':return f.active?0:2.8;
    case 'sink':return 0;
    default:return 1.33;
  }
};

/** Shared camera occlusion and reticle projection for the expedition. */
export function wakeRay(origin:Position,direction:Position,fixtures:WakeFixture[],far:number,padding=0,ground?:(x:number,z:number)=>number){
  let stop=far;
  if(direction.y<0)stop=Math.min(stop,(padding+.1-origin.y)/direction.y);
  if(ground){
    // Resolve the first terrain intersection, including the ramps beneath
    // the camera boom. All changes in incline are at whole metre intervals.
    for(let d=0;d<=stop;d+=.4){
      if(origin.y+direction.y*d>ground(origin.x+d*direction.x,origin.z+d*direction.z)+padding+.06)continue;
      stop=d;break;
    }
  }
  for(const f of fixtures){
    const h=wakeHeight(f);
    if(!h)continue;
    let enter=0,exit=stop;
    for(const axis of ['x','y','z'] as const){
      const v=direction[axis],p=origin[axis],c=axis==='y'?h/2+f.y:f[axis];
      const s=(axis==='y'?h:axis==='x'?f.w:f.d)/2+padding;
      if(Math.abs(v)<1e-7){
        if(Math.abs(c-p)>s){exit=-1;break}
      }else{
        const d=(c-p)/v,r=s/Math.abs(v);
        enter=Math.max(enter,d-r);exit=Math.min(exit,d+r);
      }
    }
    if(exit>enter)stop=enter;
  }
  return Math.max(0,stop);
}
const tops={warden:2.85,caller:2.75,diver:4,hero:2.2,ally:2.2,watch:2.51,hound:1.71,ferryman:4,choir:3.35,undertow:4};
export const focusHeight=(a:WakeActor)=>a.y+tops[a.kind]*.55;

/** Bounded cast volumes match the silhouettes of the stylized cast. Separate
 * heights let reticles register glowing head crests above a low parapet. */
export function castWake(origin:Position,yaw:number,pitch:number,fixtures:WakeFixture[],foes:WakeActor[],ground?:(x:number,z:number)=>number){
  const cos=Math.cos(pitch);
  const dir={x:-Math.sin(yaw)*cos,y:Math.sin(pitch),z:-Math.cos(yaw)*cos};
  let distance=wakeRay(origin,dir,fixtures,68,0,ground),target:WakeActor|undefined,critical=false;
  for(const f of foes){
    if(f.hp<=0)continue;
    const x=f.x-origin.x,z=f.z-origin.z,top=tops[f.kind];
    const along=(x*dir.x+z*dir.z)/cos,cross=(x*dir.z-z*dir.x)/cos;
    if(Math.abs(cross)>f.r||along<-f.r)continue;
    const edge=Math.sqrt(f.r*f.r-cross*cross);
    let t=Math.max(0,(along-edge)/cos),end=Math.min(distance,(along+edge)/cos);
    const eye=origin.y-f.y;
    if(dir.y>0){
      t=Math.max(t,-eye/dir.y);end=Math.min(end,(top-eye)/dir.y);
    }else if(dir.y<0){
      t=Math.max(t,(top-eye)/dir.y);end=Math.min(end,-eye/dir.y);
    }else if(eye>top||eye<0)continue;
    if(t>=end)continue;
    const y=eye+Math.max(0,along/cos)*dir.y;
    critical=y>=top*.72&&y<=top+.08&&Math.abs(cross)<=f.r*.76;
    distance=t;target=f;
  }
  const end={x:origin.x+distance*dir.x,y:origin.y+distance*dir.y,z:origin.z+distance*dir.z};
  return {target,critical,end};
}
