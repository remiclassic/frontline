import * as THREE from 'three/webgpu';
import { cameraPosition, dot, max, normalize, positionWorld, pow, sin, time, vec3 } from 'three/tsl';
import { mulberry32 } from '../core/math';
import { CoverField } from '../render/CoverField';
import { LOOK, foliageMat } from '../render/Look';
import { loft, ring, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../world/Geo';
import { FINISH } from '../world/Finishes';
import { rosette, spires } from '../world/BorderPlants';
import { MAT_STONE } from '../world/Colliders';
import type { Workshop } from './Settlement';

const pools=[
  [.84,26.25,.42,.26],[-1.16,24.79,.58,.32],[1.19,23.68,.85,.33],
  [.72,22.26,.36,.18],[-2.34,19.52,.87,.46],[1.084,16.56,.76,.38],
  [-.66,10.09,.49,.48],[2.47,-4.22,.53,.32],
];
const puddles:V3[][]=[];
// The surface stays within a few centimetres of the smooth collision floor.
function poolMesh(w:Workshop,y:number) {
  const a=new GeoAcc(), soil=w.acc(0,22);
  for(const [x,z,rx,rz] of pools) {
    const lip=ring('y',[x,y+.022,z],rx,rz,17,{seed:x,jitter:.47});
    if(!w.miniature)puddles.push(lip);
    for(let i=0;i<lip.length;i++) {
      const u=lip[i],v=lip[(i+1)%lip.length];
      const land=(p:V3):V3=>[x+(p[0]-x)*1.27,y+.006,z+(p[2]-z)*1.25];
      tri(soil,[x,y+.017,z],land(v),land(u),0x704535);
      tri(a,[x,y+.022,z],v,u,0x86604a);
    }
  }
  // View-dependent sheen samples the current horizon, with a few short
  // ripples and a narrow reflection of the directional light.
  const m=new THREE.MeshLambertNodeMaterial({color:0x433b49});
  const view=normalize(cameraPosition.sub(positionWorld));
  const wave=positionWorld.z.mul(51).add(positionWorld.x.mul(6.4)).add(time.mul(.94));
  const cross=sin(positionWorld.x.mul(24.8).add(positionWorld.z.mul(12)).add(time.mul(.51)));
  const ripple=sin(wave.add(cross.mul(.73)));
  const mirror=normalize(vec3(cross.mul(.112).sub(.09),ripple.mul(.02).add(1),ripple.mul(.124)));
  const flash=pow(max(dot(mirror,normalize(LOOK.sunDir.add(view))),0),28).mul(LOOK.sunVis);
  const glitter=pow(ripple.mul(.26).add(cross.mul(.24)).add(.5),13).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
  const sky=LOOK.hor.mul(view.y.oneMinus().mul(.29).add(ripple.mul(.035)));
  m.emissiveNode=sky.add(LOOK.sunCol.mul(flash.mul(1.9).add(glitter.mul(1.2))));
  const mesh=new THREE.Mesh(a.build(),m);
  mesh.receiveShadow=true;
  mesh.name='Rain in the cart tracks';
  w.world.scenery.add(mesh);
}

const colours=[0xb3978e,0x99878a,0xa1908a,0x8f8285,0xab9086,FINISH.slate[2],FINISH.slate[1],0x978993];
const edge=(z:number)=>3.16+.19*Math.cos(.63*z)+.22*Math.cos(.29*z)+Math.min(.85,Math.max(0,(10-z)*.18));
// Quarter-metre cells keep sole samples local to one or two stones.
// The whole avenue spans fewer than 256 such cells along Z.
const cell=(coord:number)=>Math.floor(coord*4);
const cellKey=(ix:number,iz:number)=>ix*256+iz;
type Paver={top:V3[];y:number;edges:{x:number;z:number;b:number}[]};
const pavers=new Map<number,Paver[]>();

function inside(x:number,z:number,polygon:V3[]) {
  let found=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,,b]=polygon[i], [u,,v]=polygon[j];
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))found=!found;
  }
  return found;
}

/** Painted pavers and puddles sit above the smooth walking floor. Footprints
 * and splash effects sample these same authored shapes. */
export function avenueSurfaceAt(x:number,z:number) {
  const puddle=puddles.find(lip=>inside(x,z,lip));
  if(puddle)return {kind:'wet' as const,y:puddle[0][1]};
  const y=paverHeight(x,z);
  if(y!==undefined)return {kind:'stone' as const,y};
}

/** The sole probes only need the solid surface under the boot. */
export function paverHeight(x:number,z:number){
  const stones=pavers.get(cellKey(cell(x),cell(z)));
  if(stones)for(const stone of stones)if(inside(x,z,stone.top))return stone.y;
}

// Cache the actual rounded sole perimeter. Each side panel has one
// triangle with two vertices on the sole. Sample along those edges too,
// since a narrow kerb can fit entirely between the toe and the heel.
const footprints=new WeakMap<THREE.BufferGeometry,number[]>();
function solePoints(boot:THREE.BufferGeometry) {
  const points=[0,0,0],p=boot.getAttribute('position');
  const seen=new Set<string>();
  function add(x:number,y:number,z:number) {
    const key=x+','+y+','+z;
    if(!seen.has(key))points.push(x,y,z);
    seen.add(key);
  }
  for(let i=0;i<p.count;i+=3){
    // Talons and studs can extend beyond the leather sole.
    for(let j=i;j<i+3;j++)if(p.getY(j)<.095)add(p.getX(j),p.getY(j),p.getZ(j));
    const base=[i,i+1,i+2].filter(j=>p.getY(j)===0);
    if(base.length!==2)continue;
    const [a,b]=base,x=p.getX(a),z=p.getZ(a),dx=p.getX(b)-x,dz=p.getZ(b)-z;
    const steps=Math.ceil(Math.hypot(dx,dz)/.008);
    for(let n=1;n<steps;n++)points.push(x+dx*n/steps,0,z+dz*n/steps);
  }
  footprints.set(boot,points);
  return points;
}

/** Highest support beneath a level sole, including the sloped stone lips. */
export function solePaverHeight(x:number,z:number,yaw:number,boot:THREE.BufferGeometry) {
  const c=Math.cos(yaw),s=Math.sin(yaw),points=footprints.get(boot)??solePoints(boot);
  let highest=-Infinity;
  for(let i=0;i<points.length;i+=3){
    const u=x+c*points[i]+s*points[i+2],v=z-s*points[i]+c*points[i+2];
    const stones=pavers.get(cellKey(cell(u),cell(v)));
    if(!stones)continue;
    for(const stone of stones){
      const y=points[i+1];
      // The irregular top rises up to 1 mm above the centre.
      let h=stone.y+.001;
      if(h-y<=highest)continue;
      for(const plane of stone.edges){
        h=Math.min(h,plane.x*u+plane.z*v+plane.b);
        if(h-y<=highest)break;
      }
      highest=Math.max(highest,h-y);
    }
  }
  return highest===-Infinity?undefined:highest;
}

export function paving(w:Workshop) {
  const random=mulberry32(6578), y=w.frame(0,0,0).y0;
  // The atlas also draws the avenue. Only the playable world owns the
  // contact data used by boots and splashes.
  if(!w.miniature){
    pavers.clear();
    puddles.length=0;
  }
  // The pavers are hand-cut octagons. Clip individual corners differently,
  // shade each bevel, then break the courses where wheels collect water.
  function stone(x:number,z:number,sx:number,sz:number,colour:number,thickness:number,drift=0) {
    const a=w.acc(x,z), h=y+thickness;
    const part=(u:number,v:number):V3=>[x+u*sx,h+random()*.008,z+v*sz+u*drift];
    const nick=()=>.056+.151*random();
    const top=[part(-.5,-.5+nick()),part(-.5,.5-nick()),part(-.5+nick(),.5),part(.5-nick(),.5),
      part(.5,.5-nick()),part(.5,-.5+nick()),part(.5-nick(),-.5),part(-.5+nick(),-.5)];
    const bottom=top.map(([u,,v]):V3=>[x+(u-x)*1.097,y-.014,z+(v-z)*1.106]);
    loft(a,[bottom,top],colour,{capEnd:[x,h+.007,z]});
    if(w.miniature)return;
    // Each bevel slopes down from the stone top to the outer rim.
    // Use the wider end of each face to clear both of its triangles.
    const edges=top.map(([u,,v],i)=>{
      const j=(i+1)%top.length, nx=top[j][2]-v,nz=u-top[j][0];
      const width=([a,,b]:V3)=>nx*(u-a)+nz*(v-b);
      const slope=(h+.008-bottom[i][1])/Math.max(width(bottom[i]),width(bottom[j]));
      // Allow 2 mm on the bevel between adjacent perimeter samples.
      return {x:nx*slope,z:nz*slope,b:h+.010-(nx*u+nz*v)*slope};
    });
    const stone={top,y:h+.007,edges};
    const rx=.5*sx*1.097,rz=.5*(sz+Math.abs(drift))*1.106;
    for(let ix=cell(x-rx);ix<=cell(x+rx);ix++){
      for(let iz=cell(z-rz);iz<=cell(z+rz);iz++){
        const key=cellKey(ix,iz);
        let stones=pavers.get(key);
        if(!stones)pavers.set(key,stones=[]);
        stones.push(stone);
      }
    }
  }
  // Fit the last cut into each course. The same joint coordinates drive
  // the mortar bed, the geometry and the gait sampler on every preset.
  for(let back=-9.97,row=0;back<33;row++) {
    const depth=.375+.174*random(), z=back+depth/2, width=edge(z)+.143;
    back+=depth;
    const a=w.acc(0,z);
    const left:V3=[-width,y+.003,z-depth/2],right:V3=[width,y+.003,z-depth/2];
    const l:V3=[-width,y+.003,back],r:V3=[width,y+.003,back];
    tri(a,left,l,right,FINISH.slate[0]);
    tri(a,right,l,r,FINISH.slate[0]);
    const d=.15*Math.sin(z*.52);
    for(let x=-width;x<width-.01;) {
      const cut=x===-width&&row%2?.39:.535+.269*random();
      const span=width-x<cut+.35?width-x:cut, centre=x+span*.5;
      const rut=Math.abs(Math.abs(centre-d)-1.11);
      const wet=pools.some(([u,v,sx,sz])=>Math.hypot((centre-u)/(sx+.11),(z-v)/(sz+.09))<1);
      if(!wet&&Math.hypot(centre+8,z)>5.73) {
        const c=colours[Math.floor(random()*colours.length)];
        stone(centre,z,span*(.887+.034*random()),depth*(.874+.04*random()),
          shade(c,rut<.24?.91:.94+.08*random()),.022+random()*.011,(random()-.5)*.025);
      }
      x+=span;
    }
  }
  // Windrows of leaves at the kerbs. Keep the centre of the avenue clear.
  if(!w.miniature)for(let i=0;i<53;i++) {
    const centre=random()*34-4, side=i%2?1:-1;
    for(let j=0;j<9;j++){
      const z=centre+random()*1.7,x=side*(edge(z)-random()**2*1.26);
      const h=paverHeight(x,z);
      if(!h)continue;
      const rot=random()*6.28,size=.034+.041*random(),s=Math.sin(rot)*size,c=Math.cos(rot)*size;
      const p=(u:number,v:number,r=0):V3=>[x+u*s-v*c,h+.003+r,z+u*c+v*s];
      const colour=i%4===2?0xed8791:FINISH.maple[1+j%2];
      const a=w.acc(x,z),base=p(-.76,0),tip=p(1,0,.009);
      tri(a,base,tip,p(.1,-.57,.013),colour);
      tri(a,base,p(.1,.57,.01),tip,colour,.82);
    }
  }
  for(const t of [-1,1]) for(const [start,end] of [[-9,-6.4],[9.7,16.1],[20.5,26.7],[27.4,32]]) {
    for(let z=start;z<end;z+=.7) {
      stone(t*(edge(z)+.29),z,.283,.625,random()>.42?FINISH.slate[2]:FINISH.limestone[1],.084,0);
    }
  }
  poolMesh(w,y);
}

// Sculpt the blades and seed heads once. Clumps share wind, ground bounce
// and backlighting with the valley foliage. Sorting is not required.
function tussock(far=false) {
  const a=new GeoAcc(),random=mulberry32(84);
  for(let i=0;i<(far?6:11);i++) {
    const angle=i*2.401,u=Math.sin(angle),v=Math.cos(angle);
    const r=random()*.25,h=(.168+random()*.227)*(1-.82*r);
    const x=u*r,z=v*r, s=.028+random()*.028;
    const base:V3=[x+v*s,0,z-u*s], b:V3=[x-v*s,0,z+u*s];
    const tip:V3=[x+u*(.07+.736*r),h,z+v*(.07+.736*r)];
    const fold:V3=[x+.038*u,.56*h,z+.038*v];
    const c=i%3===0?0x819125:i%3===1?0xc6b93a:0xadb632;
    if(far){tri(a,base,b,tip,c);tri(a,b,base,tip,c);continue;}
    tri(a,base,tip,fold,c); tri(a,b,fold,tip,shade(c,.84));tri(a,base,fold,b,c);
    tri(a,fold,tip,base,c); tri(a,tip,fold,b,shade(c,.84));tri(a,b,fold,base,c);
  }
  for(let k=1;k<a.pos.length;k+=3) {
    const m=a.pos[k]<.05?.37:a.pos[k]<.17?.81:1.16;
    a.col[k-1]*=m;a.col[k]*=m;a.col[k+1]*=m;
  }
  return a.build();
}

function blooms(far=false) {
  const a=new GeoAcc();
  for(let i=0;i<3;i++) {
    const x=Math.sin(i*2.1)*.154,z=Math.cos(i*2.1)*.139,h=.23+i*.081;
    if(far) {
      a.prim(UNIT.ico,x,h,z,.145,.066,.145,0xffe8b4);
      continue;
    }
    a.box(x,h*.5,z,.011,h,.011,0x628034);
    for(let j=0;j<7;j++) {
      const angle=2*Math.PI*j/7, c=Math.cos(angle),s=Math.sin(angle);
      const p=(d:number,v:number):V3=>[x+d*c-v*s,h+.193*d,z+d*s+v*c];
      const b=p(.045,.021),e=p(.045,-.021),o=p(.008,0),t=p(.067,0);
      tri(a,o,b,e,0xffead4);tri(a,b,t,e,0xfffaf2);
      tri(a,e,b,o,0xffb874);tri(a,e,t,b,0xffbe82);
    }
    a.prim(UNIT.ico,x,h+.009,z,.046,.031,.046,0xffab23);
  }
  return a.build();
}

export function verges(w:Workshop) {
  const random=mulberry32(658),y=w.frame(0,0,0).y0;
  const tufts:number[][]=[], petals:number[][]=[];
  const bed=(x:number,z:number,rx:number,rz:number,n:number,growth:number,c:number)=>{
    for(let j=0;j<n;j++){
      const r=Math.sqrt(random()), angle=random()*Math.PI*2;
      const u=x+r*rx*Math.sin(angle),v=z+r*rz*Math.cos(angle);
      const height=growth*(.63+.713*random())*(1-.47*r);
      tufts.push([u,v,height,random()]);
      if(random()<.115)petals.push([u,v,height*.974,c]);
    }
  };
  for(const s of [-1,1]) {
    for(const [x,z,r] of [[3.13,27.21,1.14],[4.3,26.14,.91],[5.64,25.07,.66],[4.43,21.41,.52],[6.59,11.78,.92]]) {
      const u=x*s+s*.18*random(),a=w.acc(u,z);
      const stone=[0x817687,0x706477,0x605765,0x998c89][Math.floor(random()*4)];
      const p:V3=[u,y-.051,z];
      const crown=ring('y',[u+.113*r,y+r*.493,z],r*.32,r*.257,7,{jitter:.48,seed:14,lift:k=>r*.091*Math.sin(k)});
      loft(a,[ring('y',p,r*.57,r*.47,7,{jitter:.3}),
        ring('y',[u,y+r*.263,z],r*.51,r*.43,7,{jitter:.32,seed:21,lift:k=>r*.05*Math.sin(k)}),
        crown],stone);
      const lip=crown.map(([px,py,pz],k):V3=>[px+(px-u)*.19,py-r*(k%3===1?.098:.037),pz+(pz-z)*.18]);
      loft(a,[lip,crown.map(([px,py,pz]):V3=>[px,py+.023, pz])],
        (v,n)=>n.y<.47?0x647627:0x9aab37,{capEnd:[u+.118*r,y+r*.578,z]});
      const near=u-.43*r*s;
      rosette(a,near,y,z+.21,r*.81,z);
      rosette(a,u+.35*s,y,z+.27,r*.89,z+1.1,FINISH.maple,true);
      spires(a,near,y,z-.22,r*.89,s===1?0xb365d1:0xd994c7);
      if(r>.82)w.col.addCyl(u,z,.432*r,y,y+.517*r,MAT_STONE);
      bed(u,z,.983,.61,32,.92,1);
    }
    bed(3.3*s,27.68,1.13,1.49,82,1.82,0);
    bed(4.91*s,25.68,1.73,1.65,94,1.31,2);
    bed(6.1*s,22.38,2.55,1.68,98,.99,1);
    bed(5.66*s,11.8,1.93,2.22,98,1.16,0);
    bed(5.21*s,-7.72,1.18,1.86,41,.97,1);
    for(const [x,z,size] of [[3.02,28.76,.83],[3.6,27.1,.74],[4.22,24.7,.85],[3.61,22.6,.64],[4.41,12.5,.71]]){
      const a=w.acc(x*s,z);
      rosette(a,x*s,y,z,size,x+z,FINISH.fern);
      rosette(a,(x+.34)*s,y,z+.11,size*.83,z,FINISH.maple,true);
      spires(a,(x-.11)*s,y,z-.18,size,0xae65d0);
    }
    for(let i=0;i<42;i++) {
      const z=10+random()*21;
      if(Math.abs(z-18.42)<1.94)continue;
      const x=edge(z)+random()*2.13;
      bed(s*x,z,.64,.56,8,.52+random()*.62,i%3);
    }
    for(let j=0;j<21;j++) {
      const z=random()*33-7;
      bed(s*(edge(z)-.18),z,.16,.17,3,.429,1);
    }
  }
  if(!w.world.veg)return;
  const col=new THREE.Color();
  for(const [list,build] of [[tufts,tussock],[petals,blooms]] as const) {
    const flowers=list===petals;
    const data:number[]=[];
    for(const [x,z,s,k] of list) {
      if(flowers)col.set(k===2?0xeb4537:k===1?0xffda5b:0xffffff);
      else col.setRGB(.72+.48*k,.79+.37*k,.676+.218*k);
      data.push(x,y-.019,z,s,1,random()*6.28,col.r,col.g,col.b);
    }
    const field=new CoverField(flowers?'daisies':'sedges',[build(),build(true)],foliageMat,data,17);
    // These cells only occupy the royal avenue, so frustum culling can
    // reject the entire field while looking away from the courtyard.
    for(const mesh of field.meshes)mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,y,12),25);
    w.world.veg.cover.push(field);
    w.world.scenery.add(...field.meshes);
    w.world.grass.push(...field.meshes);
    w.world.veg.grassMeshes.push(...field.meshes);
  }
}
