import * as THREE from 'three/webgpu';
import { coachFinish } from '../core/ArtisanLook';
import { loadWorks, type Works } from '../core/Economy';
import { VehicleView } from '../render/Views';
import { fin, loft, ring, shade, transformSince } from '../render/creatures/Sculpt';
import { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import type { Terrain } from '../world/Terrain';
import { site } from './Places';

const brass=0xe4a544, iron=0x393842, oak=0x723923, ivory=0xffe6ae, stone=0x958070;
const warm=new THREE.Color(2.4,1.28,.32), cold=new THREE.Color(.22,1.86,2.41);

// Local coordinates match the street-facing frame in Settlement. Upgrades
// fasten to the existing lintels, roof ridges and posts outside walkways.
const mounts:Record<string,[site:string,x:number,y:number,z:number,cloth:number]>={
  smith:['armory',2.59,3.04,-.69,0x9d342c],
  tailor:['tailor',2.2,3.01,-2.27,0x79388f],
  workshop:['workshop',2.59,2.93,-.69,0x2d5574],
  alchemist:['infirmary',2.61,2.88,-2.64,0x674699],
  mill:['market',-2.2,3.01,-2.27,0x476630],
  foundry:['armory',-2.59,3.04,-.69,0x72302a],
  warehouse:['market',2.2,3.01,-2.27,0x337263],
  barracks:['barracks',2.59,3.56,-.69,0x394f87],
  clinic:['infirmary',-2.61,2.88,-2.64,0x2c8276],
  training:['training',4.1,3.34,-.55,0x9b4534],
  lab:['workshop',-2.59,2.93,-.69,0x375972],
  hall:['hall',2.59,3.09,-.69,0x702f57],
  keep:['gate',4,8.45,-8.43,0x912b35],
};

function banner(a:GeoAcc,x:number,y:number,z:number,color:number) {
  a.box(x,y,z,1.404,.084,.088,brass);
  for(const s of [-1,1]){
    a.prim(UNIT.ico,x+s*.71,y,z,.17,.21,.17,brass);
    a.box(x+.5*s,y-.562,z,.064,1.082,.078,ivory);
  }
  a.box(x,y-.531,z,1.12,1.06,.067,color);
  a.box(x,y-1.042,z,.78,.78,.058,color,0,0,Math.PI/4);
  a.box(x,y-1.166,z+.039,.24,.24,.027,brass,0,0,Math.PI/4);
  a.prim(UNIT.ico,x,y-1.166,z+.078,.169,.193,.087,ivory);
}

function sign(a:GeoAcc,id:string,z:number) {
  const y=-.53;
  if(id==='smith'||id==='foundry'){
    a.box(0,y+.125,z,.69,.174,.146,ivory).box(0,y-.06,z,.27,.229,.15,ivory);
    a.box(0,y-.175,z,.495,.116,.15,ivory);
  }else if(id==='training'||id==='workshop'){
    for(let i=0;i<3;i++)a.prim(UNIT.cyl16,0,y,z+.036*i,.677-i*.21,.071,.677-i*.21,i%2?iron:ivory,Math.PI/2);
  }else if(id==='clinic'||id==='alchemist'){
    a.box(0,y,z,.196,.671,.119,ivory).box(0,y,z,.646,.19,.127,ivory);
  }else if(id==='tailor'||id==='mill'){
    for(const s of [-1,1])a.box(0,y,z,.093,.805,.096,ivory,0,0,s*.652);
    a.prim(UNIT.ico,0,y,z+.074,.197,.199,.088,brass);
  }else{
    a.box(0,y-.13,z,.626,.166,.14,brass);
    for(let j=-1;j<=1;j++)a.prim(UNIT.cone,j*.23,y+.079,z,.22,j?.329:.509,.178,ivory,0,0,-j*.26);
  }
}

function beacon(a:GeoAcc,x:number,y:number,z:number,realm:number,bright:boolean) {
  const collar=(h:number,r:number)=>ring('y',[x,y+h,z],r,r,8);
  loft(a,[collar(-.71,.45),collar(-.18,.34),collar(.04,.51)],stone,{capStart:true,capEnd:true});
  for(const h of [-.37,.07,.78])a.prim(UNIT.cyl,x,y+h,z,.94,.123,.94,brass);
  a.prim(UNIT.ico1,x,y+.45,z,.81,.94,.81,bright?cold:warm);
  for(const s of [-1,1])for(const t of [-1,1])a.box(x+s*.293,y+.45,z+t*.293,.07,.81,.07,iron);
  a.prim(UNIT.cone,x,y+1.224,z,1.431,.906,1.431,realm);
  a.prim(UNIT.ico,x,y+1.73,z,.199,.426,.199,brass);
}

function landmark(a:GeoAcc,id:string,color:number) {
  if(id==='smith'||id==='foundry'){
    const x=id==='smith'?2.24:-1.64;
    for(let i=0;i<2;i++){
      const h=6.73+i*.87,z=-4.12-i*1.35;
      a.box(x,h*.5,z,.894,h,.952,0x725448);
      for(const n of [0,.77,1.41])a.box(x,h-n,z,1.067,.168,1.063,n?iron:brass);
      a.box(x,h-.422,z,.941,.176,.981,warm);
    }
  }else if(id==='mill'){
    a.box(-2.2,4.361,-2.562,.195,2.412,.177,oak);
    for(let i=0;i<4;i++){
      const t=.38+i*Math.PI*.5;
      a.box(-2.2+Math.sin(t)*.745,5.02+Math.cos(t)*.745,-2.369,.101,1.57,.132,oak,0,0,-t);
      a.box(-2.2+Math.sin(t)*.944+.141*Math.cos(t),5.02+Math.cos(t)*.944-.141*Math.sin(t),-2.404,.279,1.071,.061,ivory,0,0,-t);
    }
    a.prim(UNIT.ico,-2.2,5.02,-2.26,.464,.461,.348,brass);
  }else if(id==='keep'||id==='hall'){
    const high=id==='keep',y=high?8.437:9.58,z=high?-11.43:-2.47;
    a.prim(UNIT.cyl,0,y,z,1.707,.589,1.703,stone);
    a.prim(UNIT.cyl,0,y+.322,z,1.939,.134,1.942,brass);
    for(let i=-2;i<=2;i++){
      const h=2.47-.54*Math.abs(i);
      loft(a,[ring('y',[i*.313,y+.34,z],.32,.32,6),ring('y',[i*.49,y+h*.84,z],.249,.239,6)],
        (p,n)=>n.y>.28?ivory:shade(0xe08a24,1+n.x*.19),{capEnd:[i*.57,y+h+.57,z]});
    }
    if(high)for(const s of [-1,1]){
      a.box(s*4.16,7.35,-8.71,1.56,2.14,.421,stone);
      beacon(a,s*4.16,8.86,-8.71,color,false);
    }
  }else if(id==='lab'||id==='alchemist'){
    const isLab=id==='lab',x=isLab?-2.48:2.61,y=isLab?4.84:3.54,z=isLab?-2.11:-2.64;
    a.box(x,y-.87,z,.216,1.667,.239,oak);
    for(const t of [-1,1]){
      a.prim(UNIT.cyl16,x,y+.463,z,1.265,.067,1.265,brass,t*.57,.12,t*.61);
    }
    a.prim(UNIT.ico1,x,y+.463,z,.795,.849,.797,cold);
  }else{
    const pos:Record<string,[number,number,number]>={
      barracks:[0,7.19,-2.11],workshop:[0,5.72,-1.76],tailor:[2.2,3.98,-2.61],
      warehouse:[2.2,3.98,-2.61],clinic:[-2.61,3.71,-2.64],training:[4.1,5.1,-1],
    };
    beacon(a,...pos[id],color,id==='clinic');
  }
}

export function buildGuilds(buildings:Record<string,number>,terrain:Terrain) {
  const a=new GeoAcc();
  for(const [id,[place,x,y,z,color]] of Object.entries(mounts)){
    const level=buildings[id];
    if(!level)continue;
    const first=a.vertexCount,p=site(place);
    if(place==='infirmary')a.box(x,y*.5,z-.29,.122,y+.42,.137,oak);
    a.box(x,y,z-.23,.156,.144,.728,oak);
    banner(a,x,y,z+.13,color);
    const from=a.vertexCount;
    sign(a,id,z+.207);
    transformSince(a,from,new THREE.Matrix4().makeTranslation(x,y,0));
    if(level>=2)landmark(a,id,color);
    const m=new THREE.Matrix4().makeRotationY(p.yaw);
    transformSince(a,first,m.setPosition(p.x,terrain.heightAt(p.x,p.z),p.z));
  }
  return a;
}

/** One batch for permanent improvements. Rebuild only if the outfit in the
 * motor pool or the architectural tiers changed since the previous visit. */
export class WorksView {
  private root=new THREE.Group();
  private signature='';
  private coach?:VehicleView;
  private upgrades?:THREE.Mesh;
  constructor(scene:THREE.Scene,private terrain:Terrain){
    this.root.name='Guild improvements';
    scene.add(this.root);
  }
  refresh(w:Pick<Works,'buildings'|'vehicle'>=loadWorks()){
    const signature=JSON.stringify([w.buildings,w.vehicle]);
    if(signature===this.signature)return;
    this.clear();
    this.signature=signature;
    const batch=buildGuilds(w.buildings,this.terrain);
    const finish=coachFinish('made-'+w.vehicle);
    if(finish){
      const x=43,z=3,y=this.terrain.heightAt(x,z);
      const coach=this.coach=new VehicleView(new Vehicle(810,{x,z,team:0,type:'rover',yaw:0}),finish);
      coach.root.scale.setScalar(.56);
      coach.root.position.set(x,y+.662,z);
      coach.root.rotation.y=1.09;
      for(let k=0;k<4;k++)batch.prim(UNIT.cyl16,x,y+.105+k*.162,z,3.58-k*.14,.164,3.58-k*.14,[stone,iron,brass,oak][k]);
      this.root.add(coach.root);
    }
    if(batch.vertexCount){
      const mesh=this.upgrades=new THREE.Mesh(batch.build(),sharedMat);
      mesh.castShadow=mesh.receiveShadow=true;
      this.root.add(mesh);
    }
  }
  private clear(){
    this.upgrades?.geometry.dispose();
    this.upgrades=undefined;
    // Wheels and materials belong to the common vehicle cache.
    this.coach?.body.geometry.dispose();
    this.coach?.lamps?.geometry.dispose();
    this.coach=undefined;
    for(const child of this.root.children)release(child);
    this.root.clear();
  }
  dispose(){
    this.clear();
    this.root.removeFromParent();
  }
}
