import * as T from 'three/webgpu';
import { TAU } from '../../core/math';
import type { FrontierSite } from '../../sim/FrontierField';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, hash, loft, ring, shade } from '../creatures/Sculpt';
import { Instances } from './Instances';

const wood=0x7e4831, dark=0x3e2d2a, brass=0xe7ae55;
const pose=new T.Object3D(), glow=new T.Color(), point=new T.Vector3();

function shard(a:GeoAcc,x:number,y:number,z:number,h:number,c:number) {
  const k=h*.225;
  loft(a,[ring('y',[x,y,z],k,k,5),ring('y',[x*1.42,y+h*.77,z*1.42],k*.81,k*.81,5)],
    (p,n)=>shade(c,n.y>.34?1.56:.98+.18*n.x-.12*n.z),
    {capStart:true,capEnd:[1.67*x,y+h,1.67*z]});
}

function pedestal(a:GeoAcc,y:number,w:number,h:number,c:number){
  loft(a,[ring('y',[0,y,0],w,w,8),ring('y',[0,y+h,0],w*.97,w*.97,8)],c,
    {capStart:true,capEnd:true});
}

/** Every site fits within the interaction reach. Keep the centre low enough
 * for carriers (and the camera) to pass without clipping through a wall. */
function sculpt(q:FrontierSite) {
  const a=new GeoAcc(),c=q.color;
  let top=1.2;
  if(q.kind==='drop') {
    // Soft pack, pair of webbing straps and a folded waterproof flap.
    loft(a,[ring('y',[0,.02,0],.43,.31,8),ring('y',[0,.39,0],.5,.36,8),
      ring('y',[0,.56,0],.318,.25,8)],0x9a8250,{capStart:true,capEnd:true});
    a.box(0,.528,0,.75,.125,.54,0xb5a273);
    for(const s of [-1,1]){
      a.box(s*.21,.331,0,.085,.54,.68,dark);
      a.box(s*.21,.406,0,.137,.112,.699,brass);
    }
    top=.72;
  }else if(q.kind==='beast'){
    const boss=q.good==='heart'||q.good==='fragment';
    for(let i=0;i<4;i++){
      const r=i*.5*Math.PI;
      a.prim(UNIT.ico,.235*Math.sin(r),.147,.235*Math.cos(r),.53,.47,.83,
        i%2?0x503544:0x2d3042,.38,r);
    }
    shard(a,0,.18,0,boss?1:.56,c);
    for(const s of [-1,1])shard(a,.214*s,.14,0,boss?.79:.434,shade(c,1.29));
    top=boss?1.4:.93;
  }else if(q.kind==='nest'){
    // Striated mound around an open, pitch-black entrance. Pale cocoons
    // sit between inward-curving ribs rather than filling the whole nest.
    loft(a,[[1.53,-.29],[1.31,.36],[.89,.89],[.65,1.04],[.519,.88],[.429,.23]].map(
      ([r,y],i)=>ring('y',[0,y,0],r,r,12,{jitter:.119,seed:i})),
      (p,n)=>n.y<0||Math.hypot(p.x,p.z)<.63?0x27192b:p.y>.768?0x954c3b:0x54323a,{capEnd:true});
    for(let i=0;i<8;i++){
      const r=i*TAU/8,x=Math.sin(r),z=Math.cos(r);
      loft(a,[ring('y',[x,0,z],.236,.245,5),ring('y',[x*.976,.78,z*.976],.169,.193,5)],
        (p,n)=>p.y>.75?0xde8e49:0x734037,{capEnd:[x*.78,1.19+hash(i)*.4,z*.78]});
      const u=r+.4;
      a.prim(UNIT.ico1,Math.sin(u)*1.19,.429,Math.cos(u)*1.19,.456,.734,.453,c,-.43,u);
    }
    top=1.69;
  }else if(q.kind==='ruin'){
    pedestal(a,-.14,.989,.43,0x716455);
    pedestal(a,.29,.864,.11,brass);
    pedestal(a,.4,.721,.42,0x55565b);
    pedestal(a,.82,.821,.18,0x999889);
    for(let i=0;i<8;i++){
      const angle=(i+.5)*TAU/8,x=Math.sin(angle),z=Math.cos(angle);
      a.box(.661*x,.622,.661*z,.172,.172,.074,c,0,angle,.785);
      fin(a,[x*.44-z*.16,.96,z*.44+x*.16],[x*.44+z*.16,.96,z*.44-x*.16],
        [.38*x,1.39,.38*z],.122,brass);
    }
    a.prim(UNIT.ico1,0,1.29,0,.661,.74,.661,c);
    top=1.79;
  }else if(q.kind==='salvage'){
    for(let i=0;i<4;i++)a.box(0,.156+.209*i,0,1.62,.206,1.081,i%2?wood:0x96683e);
    a.box(0,.954,0,1.722,.156,1.14,c);
    for(const s of [-1,1]){
      a.box(s*.566,.541,0,.116,1.02,1.184,dark);
      a.box(s*.566,.821,0,.195,.225,1.211,brass);
      a.box(0,.571,s*.547,.612,.347,.045,c);
      a.box(0,.571,s*.576,.184,.184,.042,0xffecba,0,0,.785);
    }
    top=1.21;
  }else if(q.good==='herbs'){
    for(let i=0;i<24;i++){
      const r=i*2.39996,w=.35+.69*hash(i),x=Math.sin(r),z=Math.cos(r);
      const height=.53+hash(i+9)*.48;
      fin(a,[.23*x+.19*z,.01,.23*z-.19*x],[.23*x-.19*z,.01,.23*z+.19*x],
        [x*w,height,z*w],.112,i%2?c:0x41874f);
      if(i%3===1)a.prim(UNIT.ico,x*w,height,z*w,.228,.264,.224,0xffcb5b);
    }
    top=1.26;
  }else if(q.good==='timber'){
    for(const [x,y] of [[-.33,.27],[.33,.27],[0,.81]]){
      a.prim(UNIT.cyl,x,y,0,.65,1.99,.65,wood,1.571);
      a.prim(UNIT.cyl,x,y,0,.559,2,.559,c,1.571);
      a.prim(UNIT.cyl,x,y,0,.311,2.01,.311,0x97603c,1.571);
      a.prim(UNIT.cyl,x,y,0,.236,2.02,.236,c,1.571);
    }
    top=1.32;
  }else{
    const ore=q.good==='ore'||q.good==='iron';
    for(let i=0;i<8;i++){
      const angle=2.39996*i,x=Math.sin(angle),z=Math.cos(angle);
      a.prim(UNIT.ico,x*.774,.138,z*.774,.91,.69,.749,i%2?0x534d55:0x626268,0,angle);
      if(ore)a.prim(UNIT.ico,x*.48,.567,z*.48,.86,.87,.63,c,.419,angle);
      else shard(a,x*.509,.157,z*.509,.678+.52*hash(i),i%2?c:shade(c,1.19));
    }
    shard(a,0,.212,0,ore?.969:1.42,c);
    top=ore?1.336:1.88;
  }
  return {geometry:a.build(),top};
}

export class HarvestView {
  private readonly pool=new Map<string,{batch:Instances;top:number}>();
  private readonly light=new T.MeshBasicMaterial();
  private readonly motes:Instances;
  constructor(private root:T.Group){
    this.motes=new Instances(root,'Resource lights',UNIT.ico.clone(),256,this.light);
  }

  update(t:number,sites:FrontierSite[],camera:T.Camera,player:T.Vector3,working:FrontierSite|null,gather:number){
    this.motes.reset();
    for(const {batch} of this.pool.values())batch.reset();
    for(const q of sites){
      if(!q.count)continue;
      const cache=q.kind==='drop'||q.kind==='beast',d2=camera.position.distanceToSquared(q.pos);
      if(d2>(cache?96:186)**2)continue;
      const key=q.kind==='drop'?'drop':q.kind+q.good;
      let item=this.pool.get(key);
      if(!item){
        const art=sculpt(q);
        item={batch:new Instances(this.root,'Cache '+key,art.geometry,cache?16:6,undefined,true),top:art.top};
        this.pool.set(key,item);
      }
      const active=working===q;
      const k=(cache?.89:1)*(active?1-.067*Math.sin(gather*5*Math.PI):1);
      const spin=q.id*2.39996;
      pose.position.copy(q.pos);
      pose.rotation.set(0,spin,0);
      pose.scale.setScalar(k);
      pose.updateMatrix();
      item.batch.put(pose.matrix);
      glow.setHex(q.color).multiplyScalar(2.2);
      const count=active?20:d2<29**2?7:1;
      for(let i=0;i<count;i++){
        const phase=(t*.46+i*.31+q.id*.31)%1;
        const angle=spin+i*2.39996+t*1.3;
        const r=i===0?0:k*(cache?.46:.71);
        const size=i===0?.202:.053*Math.sin(Math.PI*phase);
        pose.position.copy(q.pos);
        pose.position.x+=r*Math.sin(angle);
        pose.position.z+=r*Math.cos(angle);
        pose.position.y+=i===0?item.top+.18+.092*Math.sin(angle*2):.4+phase*item.top;
        if(active&&i>0){
          // Coloured flecks arc from the seam into the carrier's pack.
          const f=(gather*1.52+i*.618)%1;
          point.copy(player);
          point.y+=.82;
          pose.position.lerp(point,f);
          pose.position.y+=.59*Math.sin(Math.PI*f);
        }
        pose.scale.set(size,size*2,size);
        pose.rotation.set(0,angle,0);
        pose.updateMatrix();
        this.motes.put(pose.matrix,glow);
      }
    }
    for(const {batch} of this.pool.values())batch.finish();
    this.motes.finish();
  }
  dispose(){
    for(const {batch} of this.pool.values())batch.dispose();
    this.pool.clear();
    this.light.dispose();
    this.motes.dispose();
  }
}
