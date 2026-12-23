import * as T from 'three/webgpu';
import { attribute, float, fract, mix, positionGeometry, sin, smoothstep,
  uniform, varying, vec3, vertexColor } from 'three/tsl';
import { mulberry32, TAU } from '../core/math';
import { GeoAcc, UNIT } from '../world/Geo';
import type { FloatingIsles } from './FloatingIsles';
import { LOOK } from './Look';

/** Tapered ribbons. A bright spine and its falloff fit on one strip.
 * Bolt and meteor paths are baked once, including their timing offsets. */
class Trails {
  private points:number[]=[];
  private pulses:number[]=[];
  private paths:number[]=[];
  private colors:number[]=[];
  private indices:number[]=[];

  add(line:T.Vector3[],width:number,tint:number,start:number,rate:number,velocity=new T.Vector3()){
    const colour=new T.Color(tint), across=new T.Vector3(), point=new T.Vector3();
    for(let j=0;j<line.length;j++){
      const t=j/(line.length-1), i=this.points.length/3;
      const r=width*(velocity.lengthSq()?1-.98*t:1-.55*t);
      across.subVectors(line[Math.min(j+1,line.length-1)],line[Math.max(0,j-1)]).cross(line[j]).normalize();
      for(const side of [-1,1]){
        point.copy(line[j]).addScaledVector(across,side*r);
        this.points.push(point.x,point.y,point.z);
        this.pulses.push(side,start,rate,t);
        this.paths.push(velocity.x,velocity.y,velocity.z);
        this.colors.push(colour.r,colour.g,colour.b);
      }
      if(j)this.indices.push(i-2,i-1,i,i-1,i+1,i);
    }
  }

  geometry(){
    const g=new T.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setAttribute('pulse',new T.Float32BufferAttribute(this.pulses,4));
    g.setAttribute('path',new T.Float32BufferAttribute(this.paths,3));
    return g;
  }
}

function shower(){
  const paths=new Trails(), rng=mulberry32(9124);
  // All bearings receive some meteors. The leading wave crosses the
  // player's original view and the following streaks scatter more widely.
  for(let i=0;i<68;i++){
    const angle=i<18?(rng()-.5)*1.68:rng()*TAU;
    const s=Math.sin(angle), c=Math.cos(angle), height=650+rng()*880;
    const dir=new T.Vector3(c*.86,-.56,s*.86).normalize();
    const p=new T.Vector3(s*1440,height,-c*1440).addScaledVector(dir,-630);
    const velocity=dir.clone().multiplyScalar(1540);
    const start=rng(), rate=1.95+rng()*2.43;
    const bright=i%4===0, w=bright?23:11;
    const tail=p.clone().addScaledVector(dir,-(bright?520:230+rng()*170));
    paths.add([p,tail],w,bright?0xffc070:0x78edff,start,rate,velocity);
    paths.add([p.clone().addScaledVector(dir,10),p.clone().addScaledVector(dir,-46)],
      w*1.34,0xffffeb,start,rate,velocity);
  }
  return paths.geometry();
}

function lightning(isles:FloatingIsles,seed:number){
  const paths=new Trails(), rng=mulberry32(seed^9321);
  const point=(i:number,satellite=false)=>{
    const p=(satellite?isles.satellites:isles.centers)[i];
    return new T.Vector3(p.x,p.y-p.depth*.26,p.z);
  };
  for(let n=0;n<18;n++){
    const i=n%6, a=point(i), b=n>=12?point(i,true):point((i+1)%6);
    // Stagger the two long arcs on each span by half a cycle.
    const start=(i*.382+(n>=6?.5:0)+(n>=12?.25:0))%1, rate=2.25+(i%3)*.57, arc=37+82*rng();
    const wire:T.Vector3[]=[a];
    for(let j=1;j<39;j++){
      const t=j/39, v=a.clone().lerp(b,t);
      v.y+=Math.sin(t*Math.PI)*arc+Math.sin(t*13)*13+(rng()-.5)*22;
      v.x+=(rng()-.5)*18;
      v.z+=(rng()-.5)*18;
      wire.push(v);
      if(j%9===0){
        const twig=[v];
        for(let k=1;k<7;k++)twig.push(twig[k-1].clone().add(new T.Vector3((rng()-.6)*32,-rng()*21,(rng()-.5)*30)));
        paths.add(twig,3.6,0x8388ff,start,rate);
      }
    }
    wire.push(b);
    paths.add(wire,13,n%2===0?0x698bff:0xaf7aff,start,rate);
  }
  return paths.geometry();
}

/** A cleft opens on the exposed underside. Loose stone rises beyond the
 * lip in a slow spiral, then shrinks away so the next event can start cleanly. */
function splinters(isles:FloatingIsles,seed:number){
  const a=new GeoAcc(), lift:number[]=[], centre:number[]=[];
  const rng=mulberry32(seed^173);
  for(const p of isles.centers){
    const angle=Math.atan2(p.x,-p.z), s=Math.sin(angle), c=Math.cos(angle);
    for(let i=0;i<29;i++){
      const u=(rng()-.5)*p.width*1.6, r=p.width*(.69+rng()*.21);
      const x=p.x+c*u-s*r, y=p.y-p.depth*(.24+rng()*.35), z=p.z+s*u+c*r;
      const w=i<6?11+12*rng():3+7*rng();
      a.prim(UNIT.ico,x,y,z,w,w*(.72+rng()),w*.76, i%4===1?0x61fce5:0x393552,rng(),rng(),rng());
      const phase=rng();
      while(centre.length<a.pos.length){
        centre.push(x,y,z);
        lift.push(angle,phase,w);
      }
    }
  }
  const g=a.build();
  g.setAttribute('centre',new T.Float32BufferAttribute(centre,3));
  g.setAttribute('lift',new T.Float32BufferAttribute(lift,3));
  return g;
}

export class SkyBursts {
  private readonly progress=uniform(0);
  private readonly strength=uniform(0);
  private readonly stars=shower();
  private bolts=new T.BufferGeometry();
  private readonly trails=new T.Mesh(this.stars,new T.MeshBasicNodeMaterial({
    fog:false,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
  }));
  private readonly debris=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicNodeMaterial({fog:false}));

  constructor(){
    const m=this.trails.material;
    const pulse=attribute('pulse','vec4'), path=attribute('path','vec3');
    const t=fract(this.progress.mul(pulse.z).add(pulse.y));
    const star=smoothstep(0,1,path.y.abs());
    const arc=smoothstep(0,.067,t).mul(smoothstep(.16,.395,t).oneMinus());
    const comet=smoothstep(0,.17,t).mul(smoothstep(.61,1,t).oneMinus());
    const age=varying(mix(arc,comet,star).mul(this.strength));
    m.positionNode=positionGeometry.add(path.mul(t));
    const edge=pulse.x.abs().oneMinus();
    const core=edge.pow(12).mul(3.4).add(edge.mul(edge).mul(.38));
    m.colorNode=vertexColor().rgb.mul(2.14).add(vec3(.71,.9,1).mul(edge.pow(12)));
    m.opacityNode=core.mul(age).mul(pulse.w.mul(-.77).add(1));
    const center=attribute('centre','vec3'), lift=attribute('lift','vec3');
    const rise=smoothstep(lift.y.mul(.41),lift.y.mul(.31).add(.68),this.progress);
    const theta=lift.y.mul(TAU).add(rise.mul(3.76));
    const sway=sin(theta).mul(42).mul(rise);
    const across=rise.mul(76).add(sway);
    const offset=vec3(lift.x.cos().mul(across).sub(lift.x.sin().mul(rise).mul(48)),
      rise.mul(lift.y.mul(156).add(112)),lift.x.sin().mul(across).add(lift.x.cos().mul(rise).mul(48)));
    const size=smoothstep(.01,.17,rise).mul(smoothstep(.56,1,rise).oneMinus());
    this.debris.material.positionNode=center.add(offset).add(positionGeometry.sub(center).mul(size));
    const gem=smoothstep(.4,.65,vertexColor().g);
    const spark=sin(theta.mul(3)).mul(.37).add(1.86);
    this.debris.material.colorNode=varying(mix(vertexColor().rgb.mul(.72),LOOK.bloomTint.mul(spark),gem)
      .add(LOOK.mid.mul(.13)));
    this.trails.name='Starfall and island lightning';
    this.debris.name='Rising stone';
    for(const mesh of [this.trails,this.debris])mesh.visible=mesh.frustumCulled=false;
    this.trails.renderOrder=-4;
  }

  setMap(scene:T.Scene,isles:FloatingIsles,seed:number){
    this.bolts.dispose();
    this.debris.geometry.dispose();
    this.bolts=lightning(isles,seed);
    this.debris.geometry=splinters(isles,seed);
    this.trails.geometry=this.stars;
    if(!this.trails.parent)scene.add(this.trails,this.debris);
  }

  update(kind:string|null,progress:number,strength:number,eye:T.Vector3,yaw:number,offset:T.Vector3){
    const stars=kind==='starfall';
    this.trails.visible=stars || kind==='storm';
    this.debris.visible=kind==='fracture';
    this.progress.value=progress;
    this.strength.value=strength;
    if(this.trails.visible){
      this.trails.geometry=stars?this.stars:this.bolts;
      this.trails.position.copy(stars?eye:offset);
      this.trails.rotation.y=stars?yaw:0;
    }
    if(this.debris.visible)this.debris.position.copy(offset);
  }
}
