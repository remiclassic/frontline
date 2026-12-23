import * as T from 'three/webgpu';
import { clamp, TAU } from '../core/math';
import type { SovereignCast } from '../sim/SovereignFight';
import type { Terrain } from '../world/Terrain';

const inks={
  cinder:[0xff741c,0xffdf86],
  crown:[0xff2949,0xff9d73],
  summon:[0xac5aff,0xeec8ff],
};
const mint=0x87ffe0;
const surface=()=>new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,toneMapped:false,fog:false});

/** Bake the locked attack footprint into two meshes for the entire cast.
 * Sample each strip against the street so the safe edge matches the fight
 * radius on sloped ground. Nothing here follows a moving target. */
function sigils(terrain:Terrain,cast:SovereignCast) {
  const {sites,kind,radius,inner}=cast, [ink,light]=inks[kind];
  const crown=kind==='crown',steps=crown?120:56;
  const color=new T.Color();
  const pos:number[]=[],rgba:number[]=[],index:number[]=[];
  function vertex(site:T.Vector3,a:number,r:number,hex:number,alpha:number,lift=0){
    const x=site.x+Math.sin(a)*r,z=site.z+Math.cos(a)*r;
    pos.push(x,terrain.heightAt(x,z)+.109+lift,z);
    color.setHex(hex);
    rgba.push(color.r,color.g,color.b,alpha);
  }
  function strip(site:T.Vector3,r0:number,r1:number,hex:number,base:number,edge=base,height=0){
    for(let i=0;i<=steps;i++){
      const at=pos.length/3, a=TAU*i/steps;
      vertex(site,a,r0,hex,base);
      vertex(site,a,r1,hex,edge,height);
      if(i)index.push(at-2,at-1,at,at,at-1,at+1);
    }
  }
  function mesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    g.setIndex(index);
    pos.length=rgba.length=index.length=0;
    return g;
  }
  for(const site of sites){
    // A continuous tint distinguishes a dangerous floor from a safe hole.
    const bands=Math.ceil(radius-inner);
    for(let i=0;i<bands;i++){
      const r=inner+(radius-inner)*i/bands;
      strip(site,r,r+(radius-inner)/bands,ink,.22,.30);
    }
    const w=crown?.22:.105;
    strip(site,radius-4*w,radius,ink,0,.72);
    strip(site,radius-w,radius,light,1);
    strip(site,radius,radius,ink,.6,0,crown?1.1:.54);
    strip(site,radius-3*w,radius-2.6*w,light,.91);
    if(crown){
      strip(site,inner,inner+.75,ink,.76,0);
      strip(site,inner-.78,inner,mint,.04,.43);
      strip(site,inner-.17,inner,mint,1);
      strip(site,inner,inner,mint,.54,0,.76);
    }else{
      strip(site,0,radius*.41,kind==='summon'?0x210938:light,.94,.05);
      strip(site,radius*.38,radius*.41,light,.86);
    }
    // Inset spearheads point toward the nearest safe edge. Each pair of
    // rows on the Crown leaves a clear view of its unpainted centre.
    const count=crown?30:12;
    for(let i=0;i<count;i++){
      const a=TAU*i/count, span=1.38/count;
      const tooth=(r:number,d:number)=>{
        const n=pos.length/3;
        vertex(site,a,r,light,1);
        vertex(site,a-span,r-d,ink,.84);
        vertex(site,a,r-d*1.54,light,.83);
        vertex(site,a+span,r-d,ink,.84);
        index.push(n,n+1,n+2,n,n+2,n+3);
      };
      tooth(radius-3*w,crown?1.2:radius*(i%2?.12:.17));
      if(crown)tooth(inner+.21,-.87);
    }
  }
  const floor=mesh();
  // Interleave the sites. One draw range advances every countdown together.
  const w=crown?.21:.11;
  for(let i=0;i<steps;i++)for(const site of sites){
    const n=pos.length/3;
    for(const j of [i,i+1]){
      vertex(site,TAU*j/steps,radius-2.34*w,0xfff6d4,1);
      vertex(site,TAU*j/steps,radius-1.14*w,0xfff6d4,1);
    }
    index.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  return {floor,charge:mesh(),steps};
}

/** Three draw calls per attack, including all sites. The session owns the
 * meshes and releases them with the other Hollow Night props at run end. */
export class SovereignMagic {
  readonly root=new T.Group();
  private floor=new T.Mesh(new T.BufferGeometry(),surface());
  private charge=new T.Mesh(new T.BufferGeometry(),surface());
  private shards=new T.InstancedMesh(new T.OctahedronGeometry(1),surface(),128);
  private pose=new T.Object3D();
  private tint=new T.Color();
  private drawn?:SovereignCast;
  private steps=0;
  private impactAt=-Infinity;
  private hit?:SovereignCast;

  constructor(){
    this.root.name='Grave Sovereign · spells';
    this.root.visible=false;
    this.floor.name='Spell boundary';
    this.charge.name='Spell countdown';
    this.shards.name='Crown fire';
    this.shards.frustumCulled=false;
    this.shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.floor.renderOrder=1;
    this.charge.renderOrder=2;
    this.shards.renderOrder=3;
    this.root.add(this.floor,this.charge,this.shards);
  }

  impact(cast:SovereignCast,time:number){
    this.hit=cast;
    this.impactAt=time;
  }

  private spark(x:number,y:number,z:number,w:number,h:number,hex:number){
    const i=this.shards.count++;
    this.pose.position.set(x,y,z);
    this.pose.scale.set(w,h,w);
    this.pose.updateMatrix();
    this.shards.setMatrixAt(i,this.pose.matrix);
    this.shards.setColorAt(i,this.tint.setHex(hex));
  }

  update(terrain:Terrain,time:number,reduced:boolean,casting?:SovereignCast) {
    const u=(time-this.impactAt)/.61;
    if(casting||u>=1)this.hit=undefined;
    const c=casting??this.hit;
    this.root.visible=!!c;
    if(!c)return;
    if(this.drawn!==c){
      const g=sigils(terrain,c);
      this.floor.geometry.dispose();
      this.charge.geometry.dispose();
      this.floor.geometry=g.floor;
      this.charge.geometry=g.charge;
      this.steps=g.steps;
      this.drawn=c;
    }
    const p=casting?clamp(1-c.remaining/c.duration,0,1):1;
    this.charge.geometry.setDrawRange(0,Math.round(p*this.steps)*6*c.sites.length);
    this.floor.material.opacity=casting?.8+.2*p:(1-u)**2;
    this.charge.material.opacity=casting?1:1-u;
    this.shards.count=0;
    this.shards.visible=!reduced;
    if(reduced)return;
    const [ink,light]=inks[c.kind],crown=c.kind==='crown',summon=c.kind==='summon';
    this.shards.material.opacity=casting?.87:1-u*u;
    for(const site of c.sites){
      if(casting&&c.kind==='cinder'){
        // A white-hot falling core trails increasingly narrow pieces of fire.
        const y=site.y+.12+7*(1-p*p);
        for(let i=0;i<8;i++){
          const a=time*6+i*2.4,r=i*.037;
          this.spark(site.x+r*Math.cos(a),y+.36*i,site.z+r*Math.sin(a),.28-.03*i,.5,i<2?light:ink);
        }
      }
      const count=crown?90:24;
      for(let i=0;i<count;i++){
        const t=(i*.618+time*.83)%1;
        const a=TAU*i/count+(summon?time*.9:0);
        const r=crown?(i%3===0?c.inner+.25:c.radius-(i%3===1?.28:3.6)):
          c.radius*(casting?.82+.09*Math.cos(i*3):.22+.69*((i*.412)%1));
        const x=site.x+r*Math.sin(a),z=site.z+r*Math.cos(a),base=terrain.heightAt(x,z);
        if(casting){
          if(crown){
            const h=(.08+.49*p)*(i%2?.61:1);
            this.spark(x,base+h,z,.127,h,i%3?ink:light);
          }else{
            const size=(summon?.083:.056)*Math.sin(Math.PI*t);
            this.spark(x,base+t*(summon?2.7:1.2),z,size,size*(summon?5:2),i%3?ink:light);
          }
        }else{
          const h=(.73+Math.abs(Math.sin(i*3.7)))*Math.sin(Math.PI*Math.sqrt(u));
          this.spark(x,base+h+u*.64,z,h*.18,h,i%3?ink:light);
        }
      }
    }
    this.shards.instanceMatrix.needsUpdate=true;
    if(this.shards.instanceColor)this.shards.instanceColor.needsUpdate=true;
  }
}
