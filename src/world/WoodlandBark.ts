import { Color, type BufferGeometry } from 'three/webgpu';
import type { GeoAcc } from './Geo';

// Resolve once, before material and geometry caches are populated.
const option = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('bark');
export const woodland = option !== 'legacy';
export const portraitSuffix = woodland ? '-woodland.webp' : '.webp';

const stops = [0x332f28, 0x584e40, 0x7a6851, 0xa99578].map(hex => new Color(hex));
const sage = new Color(0x646f39);
const clamp = (x:number) => Math.max(0, Math.min(1,x));
const cool = new Set(['pine','crownpine','cedar','larch','snowpine','fir','cypress']);

// Linear RGB, evaluated only at template construction. U follows the
// transported limb rings. Existing UVs and atlas detail stay intact.
export class BarkPaint {
  private ink = new Color();
  private wash = new Color();
  private variation:number;
  private warmth:number;
  constructor(private species:string, private seed:number) {
    this.variation = Math.sin(seed*2.4);
    this.warmth = species==='maple' ? .015 : cool.has(species) ? -.038 : species==='oak' ? -.016 : 0;
  }

  sample(x:number,y:number,z:number,u:number,shade:number,frequency:number,moss=false) {
    const v=this.variation, warm=this.warmth;
    const t=shade<.72 ? clamp((shade-.33)/.39) : shade<1 ? 1+(shade-.72)/.28 : 2+clamp((shade-1)/.76);
    const k=Math.min(2,Math.floor(t));
    const c=this.ink.copy(stops[k]).lerp(stops[k+1],t-k);
    const grain=1+.058*Math.sin(2*Math.PI*u*frequency+.42*Math.sin(y*1.8));
    c.multiply(this.wash.setRGB(.96+warm+.028*v,1,1-warm-.029*v));
    c.multiplyScalar(grain*(1+.038*v)*(.84+.16*clamp(shade/.56)));
    if(this.species==='birch') c.lerp(this.wash.setHex(0xcabda0).multiplyScalar(shade),.8);
    if(moss)c.lerp(sage,.67);
    if(y<2.5){
      const damp=clamp(.54+.32*Math.sin(3.8*x+z*2.1+this.seed)+.17*Math.cos(z*5-y*1.2));
      const height=clamp(1-Math.max(0,y-.16)/(1.24+1.1*damp));
      const amount=height*damp*(.69+.29*clamp(1.28-shade));
      c.lerp(this.wash.copy(sage).multiplyScalar(.43+.57*Math.min(1.28,shade)),amount);
    }
    return c;
  }
}

// Packed tree atlases use the bottom row for wood. Wisteria has six
// columns. Crownpine keeps wood on its own sheet above v=.5.
export function paintAtlas(g:BufferGeometry,type:'oak'|'maple'|'wisteria'|'crownpine',seed=0) {
  if(!woodland)return g;
  const {position:p,color:c,uv}=g.attributes;
  const pine=type==='crownpine', paint=new BarkPaint(type,seed);
  const reference=pine ? .325:type==='maple' ? .21:type==='wisteria' ? .225:.247;
  for(let i=0;i<c.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    if(pine ? u>1||v<.5 : v>.25||(type==='wisteria'?u<1/3||u>2/3:u<.5))continue;
    const ink=paint.sample(p.getX(i),p.getY(i),p.getZ(i),u,c.getX(i)/reference,pine?5:12);
    // Compensate the existing RGB wash without tinting leaf cells.
    c.setXYZ(i,clamp(ink.r*(pine ? .95:1.32)),clamp(ink.g*(pine?1.15:2.32)),clamp(ink.b*(pine?1.17:2.56)));
  }
  return g;
}

type Batch={paint:BarkPaint, faces:number[], x:number,y:number,z:number,scale:number};
const batches=new WeakMap<GeoAcc,Batch>();
const pending=new WeakMap<BufferGeometry,Batch>();

export function beginWood(g:GeoAcc,type:string,seed:number,x=0,y=0,z=0,scale=1) {
  if(woodland && type!=='cactus')batches.set(g,{paint:new BarkPaint(type,seed),faces:[],x,y,z,scale});
}

export function woodFace(g:GeoAcc,start:number,shade:number,moss=false) {
  if(g.col.length>start)batches.get(g)?.faces.push(start,shade,Number(moss));
}

function paintFaces(batch:Batch,p:ArrayLike<number>,c:{[i:number]:number}) {
  const {faces,paint,scale}=batch;
  for(let j=0;j<faces.length;j+=3){
    for(let i=faces[j];i<faces[j]+9;i+=3){
      const x=(p[i]-batch.x)/scale,y=(p[i+1]-batch.y)/scale,z=(p[i+2]-batch.z)/scale;
      const ink=paint.sample(x,y,z,Math.atan2(z,x)/(2*Math.PI),faces[j+1],5,!!faces[j+2]);
      c[i]=ink.r*(y<0 ? .4:1);
      c[i+1]=ink.g*(y<0 ? .44:1);
      c[i+2]=ink.b*(y<0 ? .52:1);
    }
  }
}

// Static districts finish before merging. TreeLevels must first derive
// its skyline canopy average and motion flags from the source pigments.
export function endWood(g:GeoAcc,model?:BufferGeometry) {
  const batch=batches.get(g);
  if(!batch)return;
  batches.delete(g);
  if(model)pending.set(model,batch);
  else paintFaces(batch,g.pos,g.col);
}

export function finishWood(model:BufferGeometry) {
  const batch=pending.get(model);
  if(!batch)return;
  pending.delete(model);
  paintFaces(batch,model.attributes.position.array,model.attributes.color.array);
}

