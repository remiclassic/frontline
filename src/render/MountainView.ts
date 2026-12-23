import * as T from 'three/webgpu';
import {clamp,smoothstep,TAU} from '../core/math';
import type {Game} from '../Game';
import type {Match} from '../sim/Match';
import {fireRadius,type MountainSite} from '../sim/MountainHunt';
import type {MountainMinion} from '../sim/MountainPack';
import {GeoAcc,sharedMat,UNIT} from '../world/Geo';
import {loft,ring} from './creatures/Sculpt';
import {MountainPackView} from './MountainPackView';

const {ico,ico1,cyl6,cone}=UNIT;
const ice=0x6ee7ff,amber=0xffae2e,stone=0x393343;
const spokes=6;

function plinth(frost:boolean){
  const g=new GeoAcc();
  g.prim(cyl6,0,-.27,0,4.45,.99,4.45,stone);
  g.prim(cyl6,0,.27,0,4.06,.27,4.06,0x806a61);
  g.prim(cyl6,0,.42,0,3.3,.28,3.3,0x372c34);
  if(frost){
    // Forged bowl with a bronze lip, six scrolls and teeth.
    g.prim(cyl6,0,1.19,0,1.15,1.8,1.15,0x41222c);
    loft(g,[ring('y',[0,1.43,0],.58,.58,12),ring('y',[0,2.25,0],1.47,1.47,12),
      ring('y',[0,2.55,0],1.52,1.52,12)],0x4a3032,{capEnd:true});
    for(const y of [.8,1.3,1.47,2.47]){
      const d=y>2?3.12:1.51;
      g.prim(UNIT.cyl16,0,y,0,d,.18,d,0xc7853c);
    }
    for(let j=0;j<spokes;j++){
      const a=j*TAU/spokes,x=Math.sin(a),z=Math.cos(a);
      g.box(x*.97,1.85,z*.97,.19,1.67,.23,0xbc742e,.81,a);
      g.prim(cone,x*1.42,2.61,z*1.42,.41,1.09,.44,0xffcd68,.2,a);
    }
  }
  return g;
}

/** Six keyed pieces fracture independently, preserving the silhouette until
 * the last hit. Bright mineral inlays are visible even in the lee of a ridge. */
function splinter(frost:boolean){
  const shell=new GeoAcc(),vein=new GeoAcc();
  if(frost){
    loft(shell,[ring('y',[0,-1.66,-.21],.59,.68,6),ring('y',[0,.27,.25],1.13,.7,6),
      ring('y',[0,1.51,.29],.87,.62,6)],(_,n)=>n.x>.18?0x63c5ff:n.z>.24?0x9cf5ff:0x438ccc,
      {capStart:true,capEnd:[.23,3.31,-.41]});
    shell.prim(ico,-.43,-.98,.62,.85,2.49,.96,0x8ecdf2,.48,0,.3);
    vein.prim(ico,.24,.77,.89,.36,2.23,.31,ice,-.08,0,-.21);
    vein.prim(ico,-.13,.39,.88,.23,1.24,.19,0xc5feff,.02,0,.55);
  }else{
    loft(shell,[ring('y',[0,-1.78,-.32],1.04,1.08,6),ring('y',[0,.48,-.06],.89,.81,6),
      ring('y',[0,2.08,-.24],.72,.68,6)],(_,n)=>n.x<-.18?0x393647:n.z>.35?0x5e5964:0x292535,
      {capStart:true,capEnd:[.21,3.06,-.96]});
    shell.prim(cyl6,-.28,-.84,.66,.98,1.96,1.06,0x4e4551,.35,0,.21);
    vein.prim(ico1,.21,.55,.76,.7,1.6,.61,0xf97e0b,.01,0,-.15);
    vein.prim(ico,.17,.59,1.01,.38,1.1,.29,0xffdd5e);
    for(const s of [-1,1]){
      vein.prim(ico,s*.42,1.19,.58,.21,1.88,.29,amber,-.13,0,-.55*s);
      vein.prim(ico,s*.28,-.33,.97,.13,1.47,.21,0xff8411,-.31,0,.31*s);
    }
  }
  return {shell,vein};
}

function flame(){
  const g=new GeoAcc();
  loft(g,[ring('y',[0,0,0],.53,.57,7),ring('y',[.04,.25,0],.59,.54,7),
    ring('y',[-.12,.66,.02],.27,.26,7)],(p,n)=>p.y<.24?0xffe368:n.z>.1?0xff7822:0xff4d16,
    {capStart:true,capEnd:[.19,1.05,0]});
  return g;
}

// Sample across the full fire boundary so the eight metre ring neither
// disappears under the uphill bank nor floats above the downhill one.
function hearthRing(m:Match,site:MountainSite){
  const count=96,geo=new T.RingGeometry(fireRadius-.27,fireRadius,count);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=site.pos.x+p.getX(i),z=site.pos.z+p.getY(i);
    p.setXYZ(i,x,m.terrain.heightAt(x,z)+.14,z);
  }
  return geo;
}

export class MountainView {
  readonly root=new T.Group();
  private animals:MountainPackView;
  private pieces:T.InstancedMesh;
  private seams:T.InstancedMesh;
  private fire?:T.InstancedMesh;
  private core?:T.InstancedMesh;
  private motes:T.InstancedMesh;
  private rings:T.Mesh[]=[];
  private shell:T.Mesh<T.IcosahedronGeometry,T.MeshBasicMaterial>;
  private glow=new T.MeshBasicMaterial({vertexColors:true});
  private gold=new T.MeshBasicMaterial({color:0xffbe37,side:T.DoubleSide,transparent:true,depthWrite:false});
  private tint=new T.Color();
  private o=new T.Object3D();
  private batches:T.InstancedMesh[]=[];
  private flash=-Infinity;
  private disposed=false;

  private batch(name:string,g:GeoAcc,count:number,lit=true,fixed=false){
    const b=new T.InstancedMesh(g.build(),lit?sharedMat:this.glow,count);
    b.name=name;b.frustumCulled=false;b.receiveShadow=lit;
    if(!fixed){
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.batches.push(b);
    }
    b.setColorAt(0,this.tint.setScalar(1));
    this.root.add(b);
    return b;
  }

  constructor(private g:Game,private m:Match){
    const boss=m.hunt!,{sites,frost}=boss.mountain!,n=sites.length;
    this.root.name=frost?'Frozen braziers':'Basalt obelisks';
    this.animals=new MountainPackView(this.root,m);
    const bases=this.batch('Mountain plinths',plinth(frost),n,true,true);
    for(const [i,site] of sites.entries()){
      bases.setMatrixAt(i,new T.Matrix4().makeTranslation(site.pos.x,site.pos.y,site.pos.z));
      bases.setColorAt(i,this.tint.setScalar(1));
      if(frost){
        const mesh=new T.Mesh(hearthRing(m,site),this.gold);
        mesh.name='Heat boundary';this.root.add(mesh);this.rings.push(mesh);
      }
    }
    const {shell,vein}=splinter(frost);
    this.pieces=this.batch('Seal fragments',shell,spokes*n);
    this.seams=this.batch('Mineral seams',vein,spokes*n,false);
    if(frost)this.fire=this.batch('Brazier flames',flame(),n*10,false);
    else this.core=this.batch('Amber hearts',new GeoAcc().prim(ico1,0,0,0,1.23,3.61,1.23,0xffb72c),n,false);
    this.motes=this.batch('Drifting embers',new GeoAcc().prim(ico,0,0,0,1,1.65,1,0xffffff),n*28+24,false);
    this.shell=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({
      blending:T.AdditiveBlending,color:frost?ice:amber,depthWrite:false,transparent:true,opacity:.14,
    }));
    this.shell.name='Mountain ward';this.root.add(this.shell);
    g.gr.scene.add(this.root);
    const near=(q:T.Vector3)=>q.distanceToSquared(m.player.pos)<100**2;
    const fx=g.effects;
    m.ev.on('mountainSite',(site:MountainSite)=>{
      if(this.disposed||!near(site.pos))return;
      const {x,y,z}=site.pos;
      fx.debris(x,y+2,z,frost?0xa9edff:0x726151,28,.26);
      fx.accent('star',x,y+3.1,z,2.74,frost?0xffe698:amber);
      fx.accent('ring',x,y+.2,z,frost?fireRadius:4,frost?amber:0xff7926,0,1,0);
    });
    m.ev.on('mountainDown',(a:MountainMinion)=>{
      if(this.disposed||!near(a.pos))return;
      const {x,y,z}=a.pos;
      fx.debris(x,y+.55,z,frost?0xd5f6ff:0x826a5b,a.leader?13:6,.16);
      if(a.leader)fx.accent('star',x,y+1.6,z,1.4,frost?ice:amber);
    });
    m.ev.on('mountainImpact',({animal,target})=>{
      if(this.disposed||!near(target.pos))return;
      const {x,y,z}=target.pos;
      fx.debris(x,y+.31,z,frost?0xd0eeff:0xb49263,6);
      if(animal.leader)fx.accent('ring',x,y+.13,z,1.6,frost?ice:amber,0,1,0);
    });
    m.ev.on('hit',e=>{
      // The ward reduces damage on these hunts, so it still yields a hit.
      // Don't flash the boss for a minion or pillar hit.
      if(!this.disposed&&e.beast===boss&&e.part>=-1&&boss.deflecting&&m.time-this.flash>.21)this.flash=m.time;
    });
    m.ev.on('beastState',()=>{
      if(this.disposed||boss.state!=='stagger'||!near(boss.pos))return;
      const {x,y,z}=boss.pos;
      fx.accent('ring',x,y+.21,z,5.6,0x8cffe9,0,1,0);
      fx.accent('star',x,y+(frost?3.7:6.6),z,2.14,0xffedbf);
      fx.debris(x,y+(frost?2.6:5),z,frost?ice:amber,22,.29);
    });
    this.update(0);
  }

  private put(mesh:T.InstancedMesh,color:number,gain:number){
    const i=mesh.count++;
    this.o.updateMatrix();mesh.setMatrixAt(i,this.o.matrix);
    mesh.setColorAt(i,this.tint.setHex(color).multiplyScalar(gain));
  }

  private site(q:MountainSite,index:number,quiet:boolean){
    const {m,o}=this,{x,y,z}=q.pos,t=m.time;
    const age=q.active?t-q.changedAt:0,frost=!!this.fire;
    const heat=1-q.hp/q.maxHp;
    const shake=quiet?0:(1-smoothstep(0,.23,t-q.changedAt))*Math.sin(t*38);
    const glow=quiet?1:1+.2*Math.sin(t*3+index)+heat*.52;
    for(let j=0;j<spokes;j++){
      const a=TAU*j/spokes+index,s=Math.sin(a),c=Math.cos(a);
      const f=clamp((age-.04*(j%3))/.8,0,1);
      const size=1+.12*Math.sin(j*12.23+index);
      const radius=1.08+f*(1.46+.64*size)+.06*shake;
      const px=x+radius*s,pz=z+radius*c;
      const py=m.terrain.heightAt(px,pz)+.22;
      const k=1-smoothstep(.1,1,f)*(frost?.88:.69);
      o.position.set(px,y+2+(py-y-2)*f+4*f*(1-f)*size*1.7,pz);
      o.rotation.set(f*1.52,a+.14*f,shake*.038+f*(j%2?1:-1)*TAU,'YXZ');
      o.scale.set(k,size*k,k);
      this.put(this.pieces,0xffffff,1+.43*Math.abs(shake));
      if(f<.63)this.put(this.seams,0xffffff,glow*(1-f));
    }
    if(this.core&&!q.active){
      o.position.set(x,y+3.79+.11*Math.sin(t*3),z);
      o.rotation.set(0,t,0);o.scale.setScalar(1);
      this.put(this.core,0xffffff,glow);
    }
    if(frost)this.rings[index].visible=q.active;
    if(this.fire&&q.active){
      const ignition=.16+smoothstep(0,.5,age)*.84;
      for(let i=0;i<10;i++){
        const a=i*2.4+index,dx=Math.sin(a),dz=Math.cos(a),r=i<7?.91:.34;
        const phase=quiet?0:Math.sin(t*6.4+i*5.7);
        const h=ignition*(3.68-1.87*r+.38*phase);
        o.position.set(x+dx*r,y+2.41,z+dz*r);
        o.rotation.set(.13+.1*phase,a,.1*Math.cos(a));
        o.scale.set(.94,h,.94);
        this.put(this.fire,i<7?0xffc276:0xfff3be,i<7?1.3:2.45);
      }
    }
    if(quiet||(!frost&&age>1.5))return;
    for(let i=0;i<(q.active?28:11);i++){
      const f=(i*.618+t*(.37+.18*(i%3)))%1;
      const a=i*2.4+index+t*.42,r=q.active?.2+f*1.54:2.46-f*.51;
      o.position.set(x+Math.sin(a)*r,y+(q.active?2.55:1.1)+f*(q.active?5.3:3.1),z+Math.cos(a)*r);
      o.rotation.set(f,a,a*.27);o.scale.setScalar(.126*Math.sin(Math.PI*f));
      this.put(this.motes,q.active||!frost?0xffcb47:ice,1.46);
    }
  }
  update(_dt:number){
    const {o,m,shell}=this,b=m.hunt!,{sites,frost}=b.mountain!;
    const quiet=this.g.settings.data.reducedMotion;
    for(const mesh of this.batches)mesh.count=0;
    for(let i=0;i<sites.length;i++)this.site(sites[i],i,quiet);
    this.gold.opacity=quiet?.9:.82+.14*Math.sin(5*m.time);
    shell.visible=b.deflecting&&b.hp>0;
    if(shell.visible){
      shell.position.copy(b.pos).y+=frost?3.06:4.47;
      shell.rotation.y=b.yaw;
      shell.scale.set(frost?2.86:5.63,frost?3.39:5.02,frost?5.56:4.16);
      shell.material.opacity=quiet?.14:.13+.034*Math.sin(m.time*5)+.22*(1-smoothstep(0,.19,m.time-this.flash));
      for(let i=0;i<24;i++){
        const u=i/24,a=u*TAU+(quiet?0:m.time*.59),h=.61*Math.sin(3*a+u*3);
        const r=Math.sqrt(1-h*h);
        o.position.set(Math.sin(a)*r,h,Math.cos(a)*r).multiply(shell.scale).applyQuaternion(shell.quaternion).add(shell.position);
        o.rotation.set(0,a,-.59);
        o.scale.set(.11,.31,.11);
        this.put(this.motes,frost?ice:amber,1.45);
      }
    }
    for(const mesh of this.batches){
      if(!mesh.count)continue;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
    this.animals.update();
  }
  dispose(){
    this.disposed=true;
    this.root.removeFromParent();
    this.root.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.Mesh)o.geometry.dispose();
    });
    this.animals.dispose();this.glow.dispose();this.gold.dispose();this.shell.material.dispose();
  }
}
