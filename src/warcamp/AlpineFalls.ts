import * as THREE from 'three/webgpu';
import {attribute,fract,mix,positionLocal,sin,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';
import {mulberry32} from '../core/math';
import {LOOK,NOISE_TEX} from '../render/Look';

// One batch for both spurs. Each point carries its distance across the stream,
// flight time (not height), layer type and phase. The lip stays pinned.
export function alpineFalls(){
  const positions:number[]=[],flow:number[]=[],indices:number[]=[];
  const random=mulberry32(7465);
  function point(x:number,y:number,z:number,u:number,v:number,kind:number,phase:number){
    positions.push(x,y,z);
    flow.push(u,v,kind,phase);
  }
  function cell(stride:number){
    const i=positions.length/3-1;
    indices.push(i-stride-1,i-1,i,i-stride-1,i,i-stride);
  }
  for(const side of [-1,1]){
    const x=side*119,z=side>0?-150:-169;
    // The broad central sheet and loose side streams follow ballistic arcs.
    for(const [offset,width,reach,layer] of [[0,12,15,0],[-5.7,2.2,17,1],[5.3,2.5,16,1],[-2,3,18,1],[3,1.4,19,1],[-6.3,.76,21,1],[6.1,.64,20,1]]){
      const n=layer?6:32;
      for(let j=-3;j<=40;j++){
        const t=j/40,d=Math.max(0,t);
        for(let i=0;i<=n;i++){
          const u=i/n*2-1,w=offset+u*width*.5;
          const rib=Math.sin(w*2.5)*.37+Math.cos(w*1.3)*.54;
          point(x+w*(1+.22*d*d)+d*d*(Math.sin(w*1.2)*.41+layer*offset*.29),
            58+.16*Math.cos(w*1.8)-60*d*d,
            z+(t<0?t*62:t*reach)+rib*(.65+d)+layer*.75,
            u,t,layer,offset);
          if(i&&j>-3)cell(n+1);
        }
      }
    }
    // Horizontal wash at the foot, followed by soft plumes and fine droplets.
    for(let j=0;j<=30;j++)for(let i=0;i<=26;i++){
      const u=i/13-1,v=j/15-1;
      point(x+u*11,.095,z+16+v*12,u,v,2,0);
      if(i&&j)cell(27);
    }
    // Short staggered jets arc back into the pool. Keep their roots submerged
    // and taper the tips, so the impact line never ends in a straight seam.
    for(let j=0;j<96;j++){
      const cx=x+(random()-.5)*15,cz=z+14+random()*4,phase=random();
      const reach=1+random()*2.8,spread=(random()-.5)*2.6;
      for(let i=0;i<=8;i++){
        const t=i/8;
        for(const q of [-1,1]){
          point(cx+t*spread+q*(1-t*.93)*.24,-.14+t*(1-t)*reach,cz+reach*t,q,t,5,phase);
        }
        if(i)cell(2);
      }
    }
    for(let j=1;j<147;j++){
      const kind=j<33?3:4,phase=random();
      const cx=x+(random()-.5)*15,cz=z+15+random()*4;
      const r=kind===3?2+random()*2.9:.045+random()*.115;
      for(const v of [-1,1])for(const u of [-1,1]){
        point(cx+u*r,(kind===3?1.5:.18)+v*r,cz,u,v,kind,phase);
      }
      cell(2);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('current',new THREE.Float32BufferAttribute(flow,4));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius+=12;
  const clock=uniform(0);
  const a=attribute('current','vec4'),u=a.x,v=a.y,k=a.z,p=a.w;
  const sheet=k.lessThan(1.5),mist=k.equal(3),drop=k.equal(4);
  const life=fract(clock.mul(mist.select(.32,1.17)).add(p));
  const arc=life.mul(life.oneMinus()).mul(4);
  const travel=v.sub(clock.mul(.293));
  const ripple=sin(travel.mul(34).add(positionLocal.x.mul(2.7))).mul(v.max(0));
  const drift=vec3(life.mul(sin(p.mul(73))).mul(3),
    arc.mul(p.mul(3).add(1.6)),life.mul(5));
  const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
  m.forceSinglePass=true;
  const surge=sin(u.mul(u).add(v.mul(v)).sqrt().mul(26.39).sub(clock.mul(6.03)))
    .mul(.09).add(.08).mul(u.mul(u).add(v.mul(v)).oneMinus().max(0));
  m.positionNode=positionLocal.add(sheet.select(vec3(ripple.mul(.58),0,ripple.mul(.52)),
    k.equal(5).select(vec3(0,arc.mul(v).mul(v.oneMinus()).mul(2.2),0),
      k.greaterThan(2.5).select(drift,vec3(0,surge,0)))));
  // Advect two bands of noise at different rates. Downward spacing increases
  // with velocity because the rows are distributed quadratically.
  const x=positionLocal.x.add(p.mul(3)).add(ripple.mul(.24));
  const broad=texture(NOISE_TEX,vec2(x.mul(.021),travel.mul(.215))).r;
  const fine=texture(NOISE_TEX,vec2(x.mul(.093).add(broad.mul(.042)),v.sub(clock.mul(.34)).mul(.86))).g;
  const froth=smoothstep(.32,.79,broad.mul(.55).add(fine.mul(.45)))
    .add(smoothstep(.79,1,v).mul(.21)).add(k.mul(.13)).clamp();
  const pale=vec3(.94,.99,1);
  const blue=mix(vec3(.036,.26,.37),vec3(.24,.69,.76),broad);
  m.colorNode=sheet.select(mix(blue,pale,froth),pale).mul(mix(vec3(1),vec3(.19,.32,.56),LOOK.night));
  const radius=u.mul(u).add(v.mul(v));
  const soft=smoothstep(.02,1,radius).oneMinus();
  const churn=texture(NOISE_TEX,vec2(u.mul(.36).add(p),v.mul(.24).sub(clock.mul(.12)))).r;
  // A line of impacts creates overlapping wakes. Distort the fronts with
  // turbulent noise so the wave crests stretch and break as they travel.
  const dist=u.mul(u).mul(.4624).add(v.mul(v)).sqrt().add(churn.mul(.085));
  const wave=fract(dist.mul(4.2).sub(clock.mul(.96)));
  const crest=smoothstep(.69,.94,wave).mul(smoothstep(.94,1,wave).oneMinus());
  const boil=smoothstep(.22,.78,churn).mul(smoothstep(.15,.86,dist).oneMinus());
  const wash=soft.mul(boil.add(crest.mul(.65)).add(churn.mul(.16))).clamp();
  const spray=soft.mul(arc).mul(drop.select(.97,churn.mul(.49)));
  const edge=smoothstep(.63,1,u.abs()).oneMinus();
  const opacity=edge.mul(k.equal(0).select(.91,froth.mul(.84)));
  const jet=u.abs().oneMinus().mul(arc).mul(.86).mul(smoothstep(.6,1,v).oneMinus());
  const contact=smoothstep(-.12,1.4,positionLocal.y.add(fine.mul(.9)));
  m.opacityNode=sheet.select(opacity.mul(contact),k.equal(2).select(wash,k.equal(5).select(jet,spray)));
  const mesh=new THREE.Mesh(geo,m);
  mesh.renderOrder=3;
  mesh.name='Alpine falls';
  return {mesh,clock};
}
