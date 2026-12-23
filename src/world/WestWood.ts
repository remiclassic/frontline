import {planFloor} from './BiomeFloor';
import {outcrop,type Formation} from './Outcrop';
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,type Object3D,type Node} from 'three/webgpu';
import {positionWorld,texture,vec2} from 'three/tsl';
import {vnoise} from '../core/math';
import {CoverField} from '../render/CoverField';
import type {VegLod} from '../render/VegLod';
import {terrainMat,foliageMat,worldMat} from '../render/Look';
import {heroMesh,type Hero,type Support} from './WoodlandHeroes';
import {WORLD_HALF} from './Layout';
import {MAT_STONE,MAT_WOOD,type ColliderWorld} from './Colliders';
import type {NavGrid} from './NavGrid';

export const vista=[-80,-9,1.51,.095,1.83,68] as const;
type Entry=[Hero|Support,number,number,number,number,number?];
// Camera-relative metres: depth, right, yaw, scale and optional ground offset.
// Leave the centre lane and the longer sightline through the green trunks open.
export const study:Entry[]=[
  ['tor',5.61,3.29,.23,1.09,-.115],['ledge',5.15,4.38,.19,.79,-.04],
  ['ledge',5.56,2.14,2.71,.48,-.025],['scree',4.47,1.55,.21,.52],
  ['bracken',4.33,3.57,.45,.86],['bracken',6.15,4.72,2.5,.92],
  ['anemone',4.64,1.94,.74,.98],['anemone',4.97,1.69,2.27,.71],
  ['honey',4.14,2.52,1.48,1.13,-.008],['sorrel',4.46,2.14,.45,.62],
  ['drift',3.84,2.94,1.33,.89,.007],
  ['windfall',5.15,-2.04,2.42,.83,.012],['bracken',4.77,-3.55,.65,1.05],
  ['bracken',5.63,-2.63,2.55,.83],['sorrel',4.07,-2.33,2.51,.81],
  ['twig',4.36,-1.49,.57,.64],['drift',4.18,-1.89,.19,1.26],['drift',5.19,-1.12,1.52,.69],
  ['heartwood',7.52,-4.76,1.62,1.09],['honey',6.74,-4.48,1.21,1.04],
  ['sapling',7.63,-3.81,1.74,.87],['drift',6.51,-4.11,2.13,1.52],
  ['scree',7.28,-3.46,.44,.85],['bracken',7.71,-5.23,2.63,1.31],
  ['scree',4.93,-.46,-.19,.83],['drift',4.34,.35,1.17,.86,.008],
  ['twig',3.96,.82,2.05,.96],['sorrel',3.79,1.4,1.22,.86],
  ['ledge',7.68,1.11,2.44,.98,-.06],['scree',7.46,.39,.82,.94],
  ['bracken',7.85,1.83,1.36,.89],['anemone',8.61,-2.47,1.66,.88],
  ['anemone',8.85,-2.14,1.81,.74],['drift',8.27,-2.01,2.44,1.27],
];
// Distinct shelves at the forest margins. The gap between them follows
// the same walking line as the V2 camera.
const margins:Entry[]=[
  ['ledge',10.9,-3.4,2.15,1.16,-.06],['scree',10.5,-2.66,1.46,.8],
  ['twig',10.2,-3.68,1.03,1.27],['bracken',11.25,-4.02,.61,1.02],
  ['heartwood',13.42,2.74,.55,.72],['drift',12.78,2.59,1.4,1.41],
  ['bracken',13.06,3.28,1.3,1.01],['honey',12.93,2.76,1.22,.87],
  ['ledge',14.5,6.64,-.64,1.24,-.1],['scree',13.94,5.87,.05,.83],
  ['windfall',16.51,-6.2,2.11,.85,-.031],['bracken',16.13,-5.34,.91,1.28],
  ['sorrel',16.78,-4.71,1.81,1.24],['drift',16.01,-6.22,.44,1.68],
  ['tor',20.63,-2.82,.86,1.38,-.16],['ledge',20.36,-1.41,2.71,1.24,-.08],
  ['scree',19.33,-2.41,.31,1.21],['bracken',20.02,-3.94,.46,1.39],
  ['tor',24.58,9.13,2.22,1.64,-.16],['tor',25.21,11.03,.44,1.08,-.24],
  ['ledge',23.27,8.39,.65,1.12,-.05],['windfall',27.65,3.42,1.22,1.18,-.04],
  ['tor',32.5,-12.03,1.04,1.87,-.34],['ledge',31.79,-10.19,.27,1.61,-.07],
  ['scree',6.56,-1.01,1.72,.61],['drift',5.51,1.33,.8,1.06],
  ['drift',3.48,-.61,.45,.74],['drift',6.03,-3.55,-1.71,1.19]
];
export const westV3=study.concat(margins);
export function studyMesh(id:Hero|Support,far:boolean,variant?:Formation){
  if(variant&&(id==='tor'||id==='ledge'||id==='scree'))return outcrop(id,variant,far);
  return heroMesh(id,far,!!variant);
}
export function site(d:number,r:number){
  const [x,z,a]=vista;
  return [x-Math.sin(a)*d+Math.cos(a)*r,z-Math.cos(a)*d-Math.sin(a)*r];
}
// The hand-placed groups already have a mobile budget. Keep them together
// near the viewer instead of sampling individual members like meadow grass.
class FocalCover extends CoverField{
  override update(...args:Parameters<CoverField['update']>){
    const r=args[1];
    if(r.sparse||r.grassKeep<.42)args[1]={...r,grassKeep:1,grassNear:Math.max(10,r.grassNear)};
    return super.update(...args);
  }
}
export function installStudy(veg:VegLod,group:Object3D,height:(x:number,z:number)=>number,
  col:ColliderWorld,nav:NavGrid,touch:boolean,variant?:Formation,trees:Record<string,number[]>={}){
  const start=performance.now();
  const batches=new Map<Hero|Support,number[]>();
  const compact=touch||typeof location!=='undefined'&&new URLSearchParams(location.search).get('quality')==='low';
  for(const [id,d,r,yaw,size,offset=0] of variant?westV3:study){
    if(compact&&(id==='drift'&&d>6||id==='anemone'&&size<.8||id==='twig'&&size<.7))continue;
    const [x,z]=site(d,r),y=height(x,z);
    if(variant&&d>9){
      const radius=(id==='tor'?.88:id==='heartwood'?.42:id==='windfall'?.32:.12)*size;
      if(col.resolveCircle({x,z},radius,y,1.6,.04))continue;
      if(id==='windfall'&&[-1,1].some(sign=>{
        const u=x+sign*1.55*size*Math.cos(yaw),v=z-sign*1.55*size*Math.sin(yaw);
        return Math.abs(height(u,v)-y)>.32||col.resolveCircle({x:u,z:v},radius,y,1.6,.04);
      }))continue;
    }
    const batch=batches.get(id)??[];
    batch.push(x,y+offset,z,size,1,yaw,1,1,1);
    batches.set(id,batch);
    if(id==='windfall'){
      col.addBox(x,z,1.62*size,.24*size,yaw,y-.26,y+.46*size,MAT_WOOD);
      nav.blockRect(x,z,1.62*size,.24*size,yaw,false);
    }else if(id==='tor'||id==='heartwood'){
      const radius=(id==='tor'?.884:.422)*size;
      col.addCyl(x,z,radius,y-.38,y+(id==='tor'?1.01:.85)*size,id==='tor'?MAT_STONE:MAT_WOOD);
      nav.blockRect(x,z,radius,radius,0,false);
    }
  }
  if(variant){
    // Deposits use the actual canopy species and skip the centre lane.
    const drift=batches.get('drift')!;
    for(const species of ['oak','maple','wisteria']){
      const rows=trees[species]??[];
      for(let j=0;j<rows.length;j+=9){
        const x=rows[j],z=rows[j+2];
        if(x < -103||x > -87||Math.abs(z+9)>8)continue;
        const a=x*11+z*7,u=x+Math.cos(a)*1.11,v=z+Math.sin(a)*1.11;
        if(Math.abs(v+9)<1.05)continue;
        const tint=species==='oak'?[.51,1.23,.83]:species==='maple'?[1.14,.71,.48]:[.89,.66,1.2];
        drift.push(u,height(u,v)+.008,v,1.12,1,a,...tint);
      }
    }
  }
  let bytes=0,screeMs=0;
  const fields:CoverField[]=[];
  for(const [id,data] of batches){
    const plant=['bracken','anemone','sorrel','sapling'].includes(id);
    const major=['windfall','tor','heartwood','ledge'].includes(id);
    const started=id==='scree'?performance.now():0;
    const levels=compact&&!major?[studyMesh(id,true,variant)]:[studyMesh(id,false,variant),studyMesh(id,true,variant)];
    if(id==='scree')screeMs=performance.now()-started;
    const field=new FocalCover('study/'+id,levels,plant?foliageMat:worldMat,data,WORLD_HALF,undefined,major);
    field.conform(height);
    field.detailScale=variant?(compact?.43:major?.35:.32):compact?.47:.78;
    for(const mesh of field.meshes){
      if(compact||id==='ledge')mesh.castShadow=false;
      bytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor!.array.byteLength+mesh.geometry.index!.array.byteLength;
      for(const a of Object.values(mesh.geometry.attributes))bytes+=a.array.byteLength;
    }
    veg.cover.push(field);fields.push(field);
    group.add(...field.meshes);
  }
  group.userData.woodStudy={buildMs:performance.now()-start,bytes,screeMs,fields:fields.length};
}

// One opaque material blend in terrain space, with an unmodified perimeter.
// Contact shadows are baked into the same texture as soil, moss and leaf mould.
let ground:typeof terrainMat|undefined,forestBed:typeof terrainMat|undefined;
export function woodlandGround(v3=false){
  const cached=v3?forestBed:ground;
  if(cached)return cached;
  const n=v3?1024:512,buf=new Uint8Array(n*n*4);
  const shadows=(v3?westV3:study).filter(([id])=>['tor','ledge','heartwood','windfall','bracken','scree','sorrel','honey'].includes(id))
    .map(([id,d,r,a,k])=>{
      const [x,z]=site(d,r);
      const w=({tor:1.25,ledge:.68,heartwood:.94,windfall:2.21,bracken:.51,scree:.43,sorrel:.32,honey:.3} as Record<string,number>)[id]*k;
      return {x,z,w,h:id==='windfall'?.49:w*.89,c:Math.cos(a),s:Math.sin(a)};
    });
  const span=v3?26:18,left=v3?-102:-94,back=v3?-22:-18;
  const sat=(x:number)=>Math.max(0,Math.min(1,x));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=left+span*(i+.5)/n,z=back+span*(j+.5)/n;
    const fade=sat(Math.min(i,j,n-1-i,n-1-j)/55);
    const wash=vnoise(x*.63,z*.69,13),grain=vnoise(x*11,z*12,61);
    const broken=vnoise(x*3.8+wash,z*4.7,93);
    let contact=0;
    for(const p of shadows){
      const u=x-p.x,v=z-p.z;
      const t=((u*p.c-v*p.s)/p.w)**2+((u*p.s+v*p.c)/p.h)**2;
      if(t<2)contact=Math.max(contact,sat(1.26-.79*t));
    }
    const green=sat((wash-.4)*3+(broken-.5)*1.7+(grain-.5)*.58+.34*contact);
    const grit=vnoise(x*24,z*24,73);
    const flecks=sat((grit-.68)*9)*sat(3*(broken-.38));
    const soil=(.6+.3*grain+.23*broken+.16*grit+.32*flecks)*(1-.50*contact);
    const k=4*(j*n+i);
    const tone=[1.03-green*.42,.92+green*.17,.95-green*.32];
    if(v3){
      const mat=sat((wash+.44*broken+.18*grain+.13*grit+.22*contact-.91)*13);
      const turf=sat((broken+.5*wash+.12*grit-.98)*9);
      const stain=.81+.079*Math.floor(grain*5)+.36*flecks+.21*(grit-.5);
      const pigment=[1.08-.34*mat+.15*turf,.98+.21*mat+.14*turf,.77-.19*mat-.16*turf];
      for(let l=0;l<3;l++)buf[k+l]=Math.round(100*(1+fade*(stain*pigment[l]*(1-.48*contact)-1)));
    }else for(let l=0;l<3;l++)buf[k+l]=Math.min(255,Math.round(100*(1+fade*(soil*tone[l]-1))));
    buf[k+3]=255;
  }
  const mask=new DataTexture(buf,n,n);
  mask.magFilter=LinearFilter;mask.minFilter=LinearMipmapLinearFilter;mask.generateMipmaps=true;mask.needsUpdate=true;
  const material=terrainMat.clone();
  const pigment=texture(mask,positionWorld.xz.add(vec2(-left,-back)).div(span)).rgb.mul(2.55);
  material.colorNode=(terrainMat.colorNode as Node<'vec3'>).mul(pigment);
  if(v3)forestBed=material;else ground=material;
  return material;
}

// Keep silhouette replacements beyond the ground-cover ring. Tiny leaf and
// stone clusters need only the foreground, even on Ultra.
class ForestCover extends CoverField {
  override update(...args:Parameters<CoverField['update']>){
    const r=args[1]
    args[1]={...r,mid:Math.min(r.mid,68),grassNear:Math.min(r.grassNear,13)}
    return super.update(...args)
  }
}
export function installBiomeFloor(veg:VegLod,group:Object3D,plan:ReturnType<typeof planFloor>,compact:boolean,height:(x:number,z:number)=>number){
  let bytes=0
  const counts:Record<string,number>={}
  for(const [id,data] of plan.batches){
    const woody=id==='heartwood'||id==='windfall',rock=id==='tor'||id==='ledge'
    const major=woody||rock,plant=id==='bracken'
    const levels=[...(compact?[]:[false]),true].map(far=>{
      // Share the exact geometry already held by the Warcamp clearing.
      const existing=group.children.find(m=>m.userData.veg==='study/'+id&&m.userData.vegLevel===(far?1:0))
      if(existing&&'geometry' in existing)return existing.geometry as import('three/webgpu').BufferGeometry
      const g=studyMesh(id,far,'mossOpt')
      bytes+=g.index!.array.byteLength
      for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
      return g
    })
    const field=new ForestCover('woodland/'+id,levels,plant?foliageMat:worldMat,data,WORLD_HALF,undefined,major)
    field.detailScale=major?.57:.45
    if(!major)field.conform(height)
    for(const mesh of field.meshes){
      mesh.castShadow=false
      bytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor!.array.byteLength
      group.add(mesh)
    }
    veg.cover.push(field)
    counts[id]=data.length/9
  }
  group.userData.biomeFloor={zone:plan.zone,counts,bytes,soil:plan.soil,canopy:plan.canopy}
}
