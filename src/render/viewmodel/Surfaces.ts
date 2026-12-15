import * as T from 'three/webgpu';
import { attribute, vertexColor, max, smoothstep } from 'three/tsl';
import type {GeoAcc} from '../../world/Geo';

// Roughness and metalness belong to the surface, independently of the player's dye.
const types={metal:[.39,.43],enamel:[.32,.15],hide:[.88,0],timber:[.63,.025],steel:[.53,.31],crystal:[.23,.08]};
type Surface=keyof typeof types;
interface Run {start:number;end:number;surface:Surface}
const spans=new WeakMap<GeoAcc,Run[]>();
export function markSurface(a:GeoAcc,start:number,surface:Surface){
  let runs=spans.get(a);
  if(!runs)spans.set(a,runs=[]);
  runs.push({start:start/3,end:a.pos.length/3,surface});
}
export function surfaceGeometry(g:T.BufferGeometry,a?:GeoAcc){
  const color=g.getAttribute('color'),map=new Float32Array(color.count*2);
  const fill=(i:number,end:number,s:Surface)=>{
    const [rough,metal]=types[s];
    for(;i<end;i++){map[2*i]=rough;map[2*i+1]=metal;}
  };
  fill(0,color.count,a?'steel':'enamel');
  if(a)for(const run of spans.get(a)??[])fill(run.start,run.end,run.surface);
  for(let i=0;i<color.count;i++){
    if(Math.max(color.getX(i),color.getY(i),color.getZ(i))>1.03)fill(i,i+1,'crystal');
  }
  g.setAttribute('craft',new T.BufferAttribute(map,2));
  return g;
}
export function equipmentMaterial(){
  const material=new T.MeshStandardNodeMaterial({vertexColors:true});
  const surface=attribute('craft','vec2');
  material.roughnessNode=surface.x;
  material.metalnessNode=surface.y;
  const dye=vertexColor().xyz;
  material.emissiveNode=dye.mul(smoothstep(1.04,1.54,max(dye.x,max(dye.y,dye.z)))).mul(.4);
  material.userData.craft=true;
  return material;
}

/** Retain a compact list of lit vertices. Each instance owns its colours.
 * No light objects, extra passes, animation timers or CPU work on ordinary items. */
export function glimmer(g:T.BufferGeometry,mode:'wings'|'heart'|'split'|'star'|'ice'){
  const c=g.getAttribute('color') as T.BufferAttribute,p=g.getAttribute('position');
  const points:number[]=[];
  for(let i=0;i<c.count;i++){
    const r=c.getX(i),green=c.getY(i),b=c.getZ(i);
    if(Math.max(r,green,b)<1.04)continue;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const phase=mode==='ice'?y*1.9:mode==='wings'?Math.abs(x)*7:
      mode==='star'?Math.atan2(y-.011,z+.55)/(2*Math.PI)+.5:Math.abs(y)*8+Math.abs(x)*2;
    points.push(i,r,green,b,T.MathUtils.clamp(mode==='heart'?1-phase:phase,0,1));
  }
  if(!points.length)return;
  c.setUsage(T.DynamicDrawUsage);
  let last=-2;
  return (phase:number)=>{
    if(last===phase)return;
    last=phase;
    for(let j=0;j<points.length;j+=5){
      const d=phase*1.65-.32-points[j+4];
      const k=phase<0?1:1+Math.max(0,1-12*d*d)*.94;
      c.setXYZ(points[j],points[j+1]*k,points[j+2]*k,points[j+3]*k);
    }
    c.needsUpdate=true;
  };
}
