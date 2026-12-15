import { Color, type BufferGeometry, LOD, Mesh, type Camera } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { LOOK, worldMat } from '../render/Look';
import { GeoAcc, release, UNIT } from './Geo';
import type { FrostWorks } from './FrostfallWorks';
import type { frostBuildings } from './Frostfall';
import { clinicDetails } from './FrostfallClinics';
import { evacuationRoom } from './FrostRoomStories';
import { venueDetails } from './FrostfallInteriors';
import { streetRelief,stairRelief } from './FrostfallRelief';
import { tri,quad,type V3 } from '../render/creatures/Sculpt';

type Lot=typeof frostBuildings[number];
const charcoal=0x314253, cream=0xffecc1, rust=0xa65342, amber=0xecab45, teal=0x387e80, steel=0x8394a1;
const warm=new Color(2.62,1.22,.33);

/** Sculpt a folded wool throw over the resident bed and break up the
 * hard edge of the mattress. The quilt hangs just above the floor. */
function quilt(a:GeoAcc,x:number,y:number,z:number,tint:number){
  const p=(i:number,row:number):V3=>{
    const v=i*.217-.868,h=.043*Math.sin(i*2.26);
    const u=[.71,-.394,-.861,-.969,-1.011][row];
    return [x+u+h*.33,y+[.879,.897,.887,.734,.381][row]+h*(row===4?2:.56),z+v];
  };
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    quad(a,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),j===2?0x724332:tint);
  }
  for(const s of [-1,1]){
    const i=s<0?0:8;
    for(let j=0;j<3;j++){
      const u=p(i,j),v=p(i,j+1);
      const lowU:V3=[u[0],y+.62,u[2]],lowV:V3=[v[0],y+.62,v[2]];
      if(s>0)quad(a,u,v,lowV,lowU,tint);
      else quad(a,v,u,lowU,lowV,tint);
    }
  }
}

/** These small fittings follow the existing partition, beds and shop
 * counters. Nothing on the detail layer closes a traversal opening. */
function furniture(a:GeoAcc,b:Lot,y:number,random:()=>number){
  const W=b.w/2,D=b.d/2;
  const colors=[0x7c4734,0x704133,0x58362c,0x604434],wood=colors[Math.floor(random()*4)];
  for(const s of [-1,1]){
    const x=-5+1.61*s;
    a.box(x,y+3.12,0,.075,.082,8.95,0xb28856,Math.atan(.5));
    for(let i=-2;i<=2;i++)a.box(x,y+2.6-i*.96,i*1.92,.061,1.07,.067,charcoal);
    for(const j of [-1,1]){
      const z=s*(D-.16);
      // Slivers of glass are confined to the upper lip of the opening.
      for(let i=0;i<4;i++){
        const u=j*5+random()*4-2,h=y+3.07;
        const l:V3=[u-.24,h,z],r:V3=[u+.24,h,z],t:V3=[u-.15,h-.08-random()*.31,z+s*.04];
        tri(a,l,t,r,0x9ab3c3);tri(a,r,t,l,0x7793ad);
      }
    }
  }
  const kindle=b.id==='hs-refuge'||b.id==='aid'||b.id==='hs-hotel';
  if(!kindle){
    const z=D-2.3;
    a.box(0,y+3.46,z,.07,.61,.07,charcoal);
    a.prim(UNIT.cone,0,y+3.12,z,.83,.39,.83,wood);
    a.prim(UNIT.cyl6,0,y+2.92,z,.69,.069,.69,random()<.74?warm:steel);
  }
  if(b.kind==='clinic')return;
  const home=b.kind==='home';
  // Panelling over the return wall and a notice or a framed family print.
  a.box(2.83,y+1.84,-4.53,.1,1.68,1.98,wood);
  a.box(2.75,y+1.84,-4.53,.09,1.48,1.79,home?0x6f859c:cream);
  a.box(2.69,y+1.13,-4.53,.07,.19,1.73,home?0x49524d:rust);
  if(home){
    a.prim(UNIT.cyl,2.66,y+2.23,-4.92,.39,.055,.39,cream,0,0,Math.PI/2);
    for(let i=-2;i<=2;i++)a.prim(UNIT.cone,2.64,y+1.59,-4.53+i*.32,.14,.64+random()*.32,.51,0x35464a);
    // Travel trunk between the beds, with a spindle lamp and two stacked books.
    a.box(W-1.37,y+.59,0,1.57,1.13,1.33,wood);
    a.box(W-1.37,y+1.19,0,1.68,.11,1.48,0xa97a52);
    for(let j=0;j<3;j++){
      a.box(W-2.16,y+.25+j*.33,0,.04,.29,1.21,0x90543b);
      a.box(W-2.2,y+.25+j*.33,0,.08,.059,.21,amber);
    }
    a.prim(UNIT.cyl,W-1.13,y+1.56,.29,.09,.62,.09,amber);
    a.prim(UNIT.cone,W-1.13,y+1.95,.29,.83,.61,.83,cream);
    a.prim(UNIT.cyl,W-1.13,y+1.66,.29,.57,.08,.57,y%8?rust:warm);
    a.box(W-1.66,y+1.3,-.34,.51,.11,.4,rust,0,.2);
    a.box(W-1.69,y+1.42,-.34,.42,.11,.37,teal,0,-.45);
    a.box(4.45,y+.049,2.39,1.87,.018,4.71,wood);
    for(const s of [-1,1])a.box(4.45+s*.85,y+.062,2.39,.055,.015,4.63,amber);
  }else if(b.kind==='shop'){
    for(let i=0;i<5;i++){
      const z=.52+random()*.67;
      a.prim(UNIT.ico1,5.38+(i%2)*.41,y+1.26,z,.49,.316,.33,
        b.id==='bakery'?0xe9a755:i%2?rust:0xe7b236);
    }
    a.box(5.31,y+1.26,3.68,.83,.26,.87,charcoal);
    a.box(5.44,y+1.52,3.68,.46,.39,.87,steel,0,0,.24);
    a.box(5.18,y+1.59,3.68,.06,.12,.76,0x305763,0,0,.24);
    for(let i=-2;i<=2;i++)a.box(5.05,y+1.41,3.68+.14*i,.14,.062,.09,cream);
  }else if(b.kind==='depot'){
    for(const z of [.74,3.46]){
      a.box(5.4,y+1.42,z,.92,.6,.84,charcoal);
      a.prim(UNIT.cyl,5.4,y+1.77,z,.74,.92,.74,rust,Math.PI/2);
      a.prim(UNIT.cyl,5.4,y+1.77,z,.43,1.01,.43,steel,Math.PI/2);
    }
    a.prim(UNIT.cyl,5.4,y+1.77,2.09,.25,2.48,.25,amber,Math.PI/2);
    a.box(5.18,y+1.27,2.11,.85,.23,1.52,wood);
  }else{
    for(const z of [.63,3.51]){
      for(const y0 of [1.21,2.12])a.prim(UNIT.cyl,5.29,y+y0,z,.66,.14,.66,charcoal);
      a.prim(UNIT.cyl,5.29,y+1.67,z,.51,.82,.51,0x66beb3);
      a.box(5.04,y+1.67,z,.063,.81,.089,cream);
    }
  }
}

/** Keep collision, navigation, important props and loot independent of the
 * camera. Only upload close decoration for buildings within walking range.
 * The hysteresis band avoids rebuilding on a slow turn at a threshold. */
class Interior extends LOD {
  private detail?:Mesh;
  private story?:Mesh;
  private deck=-1;
  private clearStory(){
    const story=this.story;
    if(!story)return;
    release(story);
    story.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose();});
    story.removeFromParent();
    this.story=undefined;
    this.deck=-1;
  }
  constructor(private lot:Lot) {
    super();
    this.position.set(lot.x,8,lot.z);
    this.name='Interior · '+lot.name;
  }
  override update(camera:Camera) {
    if(camera.type==='OrthographicCamera')return;
    // Measure vertical distance to the inhabited volume. A high-rise's
    // top floor should stream its furniture as reliably as the lobby.
    const eye=camera.position,h=eye.y-8;
    const dx=eye.x-this.position.x,dz=eye.z-this.position.z,range=dx*dx+dz*dz;
    const d=range+Math.max(0,-h,h-this.lot.levels*4)**2;
    const mobile=LOOK.detail.value<.5;
    if(d<(mobile?44:54)**2 && !this.detail){
      const detail=this.detail=new Mesh(decorate(this.lot),worldMat);
      detail.receiveShadow=true;
      this.add(detail);
      detail.updateMatrixWorld(true);
    } else if(d>(mobile?63:82)**2 && this.detail){
      this.clearStory();
      release(this.detail);
      this.detail.geometry.dispose();
      this.remove(this.detail);
      this.detail=undefined;
    }
    // Keep recently visited rooms resident for the return trip, without
    // submitting their furniture through the street deck or from far away.
    if(!this.detail)return;
    this.detail.visible=eye.y>=7.35 && d<(mobile?35:46)**2;
    const near=range<(mobile?24:32)**2&&h>-.6&&h<this.lot.levels*4;
    if(!near){
      if(this.story)this.story.visible=false;
      if(range>(mobile?32:43)**2)this.clearStory();
      return;
    }
    const deck=Math.min(this.lot.levels-1,Math.max(0,Math.floor(h/4)));
    if(deck!==this.deck){
      // Keep the shared sheet alive when the last loaded room changes floor.
      const next=evacuationRoom(this.lot,deck,!mobile);
      this.clearStory();
      this.story=next;
      this.detail.add(this.story);
      this.story.updateMatrixWorld(true);
      this.deck=deck;
    }
    if(this.story)this.story.visible=true;
  }
}

export function fillFrostRoom({world}:FrostWorks,lot:Lot){
  if(lot.id==='aid'||lot.id==='hs-refuge'){
    const x=lot.x-lot.w/2+1.18;
    world.box(x,8.07,lot.z,.69,.38,8.92,0,steel,true);
  }
  world.scenery.add(new Interior(lot));
}

function decorate(b:Lot):BufferGeometry {
  const a=new GeoAcc(),random=mulberry32(54+53*b.x+b.z);
  const detail=mulberry32(177+47*b.x-b.z);
  const snow=mulberry32(943+b.x*83+b.z*41);
  const {kind,levels}=b, W=b.w/2,D=b.d/2;
  venueDetails(a,b);
  for(let floor=0;floor<levels;floor++){
    const y=floor*4;
    const clinic=kind==='clinic';
    streetRelief(a,b,floor,snow,LOOK.detail.value>.5);
    if(!floor||clinic||b.id==='hs-hotel')stairRelief(a,y,clinic?teal:amber);
    furniture(a,b,y,detail);
    // Worn runners protect the centre of the aisle. A broken trunk of
    // records lies at the base of the stairs, separate from the loot case.
    for(const s of [-1,1]){
      a.box(s*1.85,y+.046,0,.16,.013,b.d-.72,clinic?teal:amber);
      a.box(s*1.68,y+.046,0,.057,.013,b.d-.72,cream);
      a.box(0,y+.042,s*(D-1.52),3.22,.014,1.94,charcoal);
      a.box(0,y+.051,s*(D-1.52),2.94,.013,.17,clinic?cream:amber);
      a.box(0,y+3.64,s*(D-1.42),2.54,.18,.42,charcoal);
    }
    a.box(-2.74,y+.26,-.78,.91,.46,.63,0x986337,0,.23);
    a.box(-2.67,y+.53,-.74,.71,.09,.52,cream,0,.23);
    a.box(-2.57,y+.26,.16,.66,.54,.81,0x67493a,0,-.6);
    for(let j=0;j<6;j++)a.box(-2.31+random(),y+.06,random()*4-3,.35,.025,.51,cream,0,random()*4);
    if(clinic){
      clinicDetails(a,b,floor);
      // Triage screens, an abandoned drip and spill of bandages. Keep the
      // same two-metre clearance on the ward side of the main aisle.
      a.box(-2.92,y+1.27,-.8,.058,2.44,.066,steel);
      a.box(-2.92,y+2.49,-.8,.74,.083,.071,steel);
      a.box(-2.7,y+2.16,-.8,.28,.49,.19,cream);
      a.box(-2.7,y+2.04,-.8,.29,.11,.2,teal);
      for(const s of [-1,1])a.box(-2.7,y+2.23,-.69,s>0?.06:.19,s>0?.19:.06,.025,rust);
      a.box(3,y+1.31,-4.59,.29,2.62,2.46,teal);
      a.box(2.82,y+1.76,-4.59,.1,1.44,1.44,cream);
      for(const s of [-1,1])a.box(2.74,y+1.76,-4.59,.09,s>0?.37:1.07,s>0?1.07:.37,rust);
      a.box(2.83,y+.81,2.75,.27,.23,5.22,teal);
      for(let i=0;i<6;i++)a.prim(UNIT.cyl,2.2+random()*.32,y+.16,.45+random()*2,.19,.23,.19,i%3?cream:rust,0,0,Math.PI/2);
      for(const s of [-1,1]){
        a.box(-5,y+2.87,s*(D-.44),3.5,.25,.16,teal);
        for(let i=0;i<6;i++)a.box(-6.87+i*.24,y+1.93,s*(D-.45),.25,1.92,.24,i%2?0xa7c8bf:0x69a2a3);
      }
    }
    // Painted climb chevrons and a floor tally at the top of each stair.
    for(const s of [-1,1])a.box(-5+.44*s,y+.04,5.5,1.33,.018,.29,amber,0,-s*.58);
    for(let j=0;j<=floor;j++)a.box(-3.26,y+.54,-3.6+j*.24,.05,.38,.12,cream);
    for(let j=0;j<9;j++){
      const x=2.1+random()*.63,z=random()*6-3;
      a.box(x,y+.04,z,.31,.01,.41,j%2?cream:0xb99a6a,0,random()*3);
    }
    if(kind==='home'||kind==='clinic'){
      for(const v of [-3,2.8]){
        // Abandoned luggage beside a neatly made bed or an empty drip.
        if(kind==='home'){
          quilt(a,W-2.5,y,v,v>0?0x994030:0x426b6a);
          a.prim(UNIT.ico1,W-1.042,y+.891,v,.776,.242,1.269,cream);
          a.box(W-.594,y+1.16,v,.21,1.447,1.789,0x583730);
          a.box(W-.594,y+1.899,v,.278,.09,1.86,0x987755);
          a.box(W-2,y+.39,v+1.36,1.13,.74,.47,rust);
          for(const s of [-1,1])a.box(W-2+s*.29,y+.39,v+1.36,.065,.76,.5,amber);
          a.box(W-2,y+.81,v+1.36,.31,.11,.07,charcoal);
          a.box(W-.195,y+2,v,.49,.45,.86,0xe6b257);
        } else {
          a.prim(UNIT.cyl,W-1,y+1.1,v-1.25,.07,2.17,.07,teal);
          a.box(W-1.15,y+2.17,v-1.25,.37,.07,.09,teal);
          a.box(W-1.28,y+1.95,v-1.25,.24,.39,.14,cream);
          a.box(W-1.28,y+1.86,v-1.25,.25,.07,.15,rust);
        }
      }
    } else {
      const lab=kind==='relay'||kind==='lab';
      const colors=lab?[charcoal,teal,0x649990]:[rust,0x905741,0x704e3e,0x7c804b];
      for(let j=0;j<3;j++)for(let k=0;k<8;k++) {
        if(random()<.46)continue;
        const w=.32+random()*.42,h=.24+random()*.31,v=k*.81-3.4;
        const bottom=y+.32+j*.72;
        a.box(W-1.37,bottom+h/2,v,.95,h,w,colors[Math.floor(random()*colors.length)]);
        a.box(W-1.85,bottom+.14,v,.04,.12,w*.71,cream);
      }
      if(lab){
        a.box(5.31,y+1.32,2,.22,.44,.26,charcoal);
        a.box(5.31,y+1.79,2,.18,.92,1.69,charcoal);
        a.box(5.21,y+1.79,2,.03,.78,1.53,teal);
        for(let i=0;i<4;i++)a.box(5.18,y+1.58+i*.15,1.92,.025,.04,random()+.25,0x9dedca);
        a.box(4.87,y+1.18,2,.35,.08,1.04,charcoal);
      } else {
        for(let j=0;j<4;j++)a.prim(UNIT.cyl,5.51,y+1.29,2.4+j*.28,.19,.32,.19,j%2?amber:teal);
      }
    }
  }
  const top=levels*4;
  // Compressed snow marks the crossing to the next building. A rope and
  // abandoned tarpaulin hang off the windward parapet.
  for(let i=-7;i<8;i++){
    const u=i*.97,s=i%2?.24:-.24;
    a.prim(UNIT.cyl,u,top+.012,5.74+s,.43,.017,.68,0x92aec7,0,.28*s);
  }
  for(const s of [-1,1]){
    a.box(s*(W-.7),top+1.98,(-D+5)/2,.061,.06,D+1,charcoal);
    for(let i=0;i<5;i++){
      const v=i*.44-D+3.1;
      a.box(s*(W-.69),top+1.31,v,.21,1.44,.48,i%2?teal:0x4a9192,0,-s*.1);
    }
  }
  if(kind==='clinic'){
    a.prim(UNIT.cyl16,0,top+.012,0,5.1,.02,5.1,rust);
    for(const s of [-1,1])a.box(0,top+.029,0,s>0?1.03:3.58,.023,s>0?3.58:1.03,cream);
  }
  return a.build();
}
