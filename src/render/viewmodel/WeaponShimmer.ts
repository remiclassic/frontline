import * as T from 'three/webgpu';
import type { Model } from './Equipment';

const {sin,cos,PI}=Math;
const slots=8,steps=40,capacity=slots*96+steps*6+48;
type Light={point:T.Vector3;power:number;phase:number};
type Pattern={lights:Light[];tint:T.Color};
const patterns=new WeakMap<T.BufferGeometry,Pattern>();

// Choose exposed inlay vertices running from the heel to the tip. Store the
// points in mesh space so the glints also follow a pistol's free rotation.
function pattern(model:Model){
  const g=model.mesh.geometry,known=patterns.get(g);
  if(known)return known;
  const {position:p,radiance:c}=g.attributes;
  const tint=new T.Color(),lights:Light[]=[],best=new Float32Array(slots);
  const length=model.melee?.59:model.base==='pistol'?.23:.26-model.muzzle.z;
  for(let i=0;i<p.count;i++){
    const power=c.getW(i);
    if(!power)continue;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const travel=model.melee?y+.14:(model.base==='pistol'?.04:.26)-z;
    const j=T.MathUtils.clamp(Math.floor(slots*travel/length),0,slots-1);
    const score=power+.1+Math.min(.38,2.6*y-4*x);
    if(score<=best[j])continue;
    best[j]=score;
    tint.setRGB(c.getX(i),c.getY(i),c.getZ(i));
    lights[j]={point:new T.Vector3(x,y,z),power,phase:5.8*(-z+.77*y+.53*x)};
  }
  const result={lights:lights.filter(Boolean),tint};
  patterns.set(g,result);
  return result;
}

/** One depth-tested batch for soft coronas, turning specular stars and
 * drifting flecks. No point lights, texture cards or accumulated particles. */
export class WeaponShimmer extends T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>{
  private readonly coords=new T.BufferAttribute(new Float32Array(capacity*3),3);
  private readonly ink=new T.BufferAttribute(new Float32Array(capacity*4),4);
  private readonly anchor=new T.Vector3();
  private readonly last=new T.Vector3();
  private cursor=0;
  constructor(){
    super(new T.BufferGeometry(),new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
    }));
    this.name='Weapon shimmer';
    this.visible=this.frustumCulled=false;
    this.geometry.setAttribute('position',this.coords.setUsage(T.DynamicDrawUsage));
    this.geometry.setAttribute('color',this.ink.setUsage(T.DynamicDrawUsage));
  }
  private point(x:number,y:number,c:T.Color,white:number,opacity:number,z=this.anchor.z){
    const i=this.cursor++,p=this.anchor;
    this.coords.setXYZ(i,p.x+x,p.y+y,z+.003);
    this.ink.setXYZW(i,c.r+(1-c.r)*white,c.g+(1-c.g)*white,c.b+(1-c.b)*white,opacity);
  }
  private halo(radius:number,c:T.Color,power:number){
    for(let j=0;j<12;j++){
      const a=j*PI/6,b=(j+1)*PI/6;
      this.point(0,0,c,0,power);
      this.point(radius*cos(a),radius*sin(a),c,0,0);
      this.point(radius*cos(b),radius*sin(b),c,0,0);
    }
  }
  private star(radius:number,angle:number,c:T.Color,power:number){
    for(let j=0;j<4;j++){
      const a=angle+j*PI/2,r=radius*(j%2?.74:1);
      const x=r*cos(a),y=r*sin(a);
      this.point(-y*.14,x*.14,c,.86,power);
      this.point(y*.14,-x*.14,c,.86,power);
      this.point(x,y,c,0,.03);
    }
  }
  // A filament winds around the actual barrel in local space, so the
  // weapon hides its far side. The tail narrows to zero at the stock.
  private filament(model:Model,mount:T.Group,c:T.Color,phase:number){
    const u=(phase-.18)/.65;
    if(u<=0||u>=1)return;
    const small=model.base==='pistol',extent=-model.muzzle.z;
    const gain=sin(PI*u),radius=small?.049:.084;
    const turns=c.b>c.r?-2:1.55;
    let prevX=0,prevY=0,alpha=0,started=false;
    for(let j=0;j<=steps;j++){
      const f=j/steps,k=u-.44*(1-f);
      if(k<0)continue;
      const angle=turns*PI*2*k+u*2.3;
      const r=radius*(.34+.76*sin(PI*k));
      this.anchor.set(r*cos(angle),model.muzzle.y+r*sin(angle),-extent*k)
        .applyQuaternion(model.mesh.quaternion).add(model.mesh.position).applyQuaternion(mount.quaternion);
      if(started){
        const x=this.last.x-this.anchor.x,y=this.last.y-this.anchor.y;
        const d=(small?.0018:.0028)*f*gain/(Math.hypot(x,y)||1);
        const dx=-y*d,dy=x*d,a=gain*f*f*.81;
        this.point(x-prevX,y-prevY,c,.08,alpha,this.last.z);
        this.point(x+prevX,y+prevY,c,.42,alpha,this.last.z);
        this.point(dx,dy,c,.42,a);
        this.point(x-prevX,y-prevY,c,.08,alpha,this.last.z);
        this.point(-dx,-dy,c,.08,a);
        this.point(dx,dy,c,.42,a);
        prevX=dx;prevY=dy;alpha=a;
      }
      this.last.copy(this.anchor);
      started=true;
    }
    this.halo(.024*gain,c,.58*gain);
    this.star(.018*gain,u*6,c,gain);
  }
  sample(model:Model,mount:T.Group,state:T.Vector4,detail:boolean,phase:number){
    const {x:t,y:motion,z:accent,w:visibility}=state;
    this.visible=false;
    if(!detail||!motion||!visibility||!model.mesh.visible||!(model.mag||model.melee))return;
    const {lights,tint}=pattern(model);
    const warm=tint.r>tint.b,small=model.base==='pistol'&&!model.melee;
    this.quaternion.copy(mount.quaternion).invert();
    this.cursor=0;
    this.material.opacity=motion*visibility;
    for(let i=0;i<lights.length;i++){
      const {power,phase,point}=lights[i];
      const pulse=Math.pow(.5+.5*cos(phase-t*2.45),12);
      const twinkle=Math.pow(.5+.5*cos(4.3*t+i*2.4),8);
      const shine=power*(.1+pulse*.46+accent*.18+twinkle*.2);
      this.anchor.copy(point).applyQuaternion(model.mesh.quaternion).add(model.mesh.position)
        .applyQuaternion(mount.quaternion);
      const size=(small?.72:1)*(.86+.24*accent);
      this.halo(size*(.029+.021*shine),tint,shine*.23);
      this.halo(size*.015,tint,shine*.76);
      if(twinkle>.024)this.star(.028*size*Math.sqrt(twinkle),t*.68+i,tint,twinkle*(.81+accent*.35));
      // Warm embers rise faster. Cool flecks drift around the relief.
      const life=(t*(warm?.93:.63)+i*.618)%1;
      const fade=sin(PI*life);
      this.anchor.x+=life*.038*sin(i+t*2.4);
      this.anchor.y+=life*size*(warm?.089:.066);
      this.anchor.z+=.013*life;
      this.star((.006+.008*accent)*size*fade,t*1.8+i,tint,fade*(.6+.4*accent));
    }
    if(model.mag&&lights.length)this.filament(model,mount,tint,phase);
    this.visible=this.cursor>0;
    this.geometry.setDrawRange(0,this.cursor);
    this.coords.needsUpdate=this.ink.needsUpdate=true;
  }
}
