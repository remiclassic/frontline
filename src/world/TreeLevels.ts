import { beginWood, endWood, finishWood } from './WoodlandBark';
import { BufferAttribute, Color, type BufferGeometry } from 'three/webgpu';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { limb } from './Botany';
import { crownpine } from './Crownpine';
import { treeModel, type Species } from './Forest';
import { GeoAcc } from './Geo';

export const treeSpecies: Species[] = [
  'oak','broad','birch','maple','olive','jungle','cypress','pine','fir',
  'cedar','larch','snowpine','palm','dead','cactus','elderFig','wisteria'
];
export const variantCount = 6;

// Both Three backends accept native half floats. The ES2022 type library
// doesn't include this constructor yet. Older browsers retain linear HDR RGB.
// Avoid emulated half floats here: the WebGPU backend widens raw Uint16 data.
const HalfArray=(globalThis as typeof globalThis & {
  Float16Array?:new (source:ArrayLike<number>)=>BufferAttribute['array']
}).Float16Array;

// Sample the actual distant crown so seasonal colours, footprint and height
// survive the last switch. A snag or cactus needs its original open outline.
function skyline(type: Species, source: BufferGeometry, seed: number) {
  if (type==='dead'||type==='cactus') return source;
  const {min,max}=source.boundingBox!, h=max.y;
  const spire=['pine','fir','cedar','snowpine','larch','cypress'].includes(type);
  const palm=type==='palm', low=palm?.7:spire?.2:.42;
  const {position:p,color:c}=source.attributes;
  const sum=new Color(0,0,0), sample=new Color();
  let count=0;
  for(let i=0;i<p.count;i++) if(p.getY(i)>h*low){
    sum.add(sample.fromBufferAttribute(c,i)); count++;
  }
  const tint=sum.multiplyScalar(1/Math.max(1,count)).getHex();
  const g=new GeoAcc(), x=(max.x+min.x)*.5,z=(max.z+min.z)*.5;
  const base:V3=[x,h*low,z], top:V3=[x+.07,h,z];
  beginWood(g,type,seed);
  limb(g,[0,min.y,0],[x,h*(low+.15),z],h*.041,h*.021,0x634332,3);
  const ring=(i:number,upper:boolean):V3=>{
    const a=i*Math.PI/3+seed*.57+(upper?.24:0);
    const r=upper?(spire?.46:.74):1;
    const y=upper?(spire?.72:palm?.94:.86):(spire?.32:palm?.8:.6);
    return [x+Math.cos(a)*(max.x-min.x)*.5*r,h*(y+.036*Math.sin(a*2)),z+Math.sin(a)*(max.z-min.z)*.5*r];
  };
  for(let i=0;i<6;i++){
    const a=ring(i,false),b=ring(i+1,false),u=ring(i,true),v=ring(i+1,true);
    tri(g,base,a,b,tint,.58);
    tri(g,a,u,b,tint,.87);
    tri(g,b,u,v,tint,1.03);
    tri(g,u,top,v,tint,1.32);
  }
  const model=g.build();
  endWood(g,model);
  return model;
}

// Quantized local height and tip flexibility. Shared vertex positions bend
// together. Only the small, brightly pigmented peripheral sprays flutter.
function motion(g:BufferGeometry,type:Species,level:number) {
  const {position:p,color:c}=g.attributes, h=g.boundingBox!.max.y;
  const data=new Uint8Array(p.count*2);
  const strength=type==='birch'?1:type==='elderFig'?.55:.78;
  for(let i=0;i<p.count;i+=3){
    const small=level<2 && Math.hypot(p.getX(i)-p.getX(i+1),p.getY(i)-p.getY(i+1),p.getZ(i)-p.getZ(i+1))<.42;
    for(let j=i;j<i+3;j++){
      const y=p.getY(j), t=Math.max(0,(y/h-.18)/.82);
      data[j*2]=level>=3?0:Math.round(255*strength*t*t*(3-2*t));
      if(small && t>.24 && (c.getY(j)>c.getX(j)||c.getX(j)>.44)) data[j*2+1]=level?105:255;
    }
  }
  g.setAttribute('treeMotion',new BufferAttribute(data,2,true));
  // Keep positions exact at shared joints. Signed normals decode directly to
  // floating point in both shaders and in BufferGeometry.scale (ValleyView).
  const source=g.attributes.normal.array, packed=new Int8Array(source.length);
  for(let i=0;i<source.length;i++) packed[i]=Math.round(source[i]*127);
  g.setAttribute('normal',new BufferAttribute(packed,3,true));
  finishWood(g);
  if(HalfArray) g.setAttribute('color',new BufferAttribute(new HalfArray(c.array),3));
  return g;
}

// The field candidate keeps the lightweight no-cutout distance meshes.
export function distanceLevels(type:Species,autumn:boolean,seed:number){
  const middle=treeModel(type,1,autumn,seed,'close',true);
  const far=treeModel(type,2,autumn,seed,'close',true);
  const horizon=skyline(type,far,seed);
  motion(middle,type,2);
  motion(far,type,3);
  if(horizon!==far)motion(horizon,type,4);
  return [middle,far,horizon];
}

/** Owned by the map's species/variant cache, disposed with its instance meshes. */
export function treeLevels(type:Species, autumn:boolean, seed:number, compact=false) {
  if(type==='crownpine'){
    const close=crownpine(1,{seed});
    return [compact?close:crownpine(0,{seed}),close,...[2,3,4].map(level=>crownpine(level,{seed}))];
  }
  const close=treeModel(type,0,autumn,seed,'close',true);
  const far=treeModel(type,2,autumn,seed,'close',true);
  const hero=compact||['cactus','dead','palm'].includes(type)?close:treeModel(type,0,autumn,seed,'hero',true);
  return [hero,close,treeModel(type,1,autumn,seed,'close',true),far,skyline(type,far,seed)]
    .map((g,i)=>g.hasAttribute('treeMotion')?g:motion(g,type,compact && i===0?1:i));
}
