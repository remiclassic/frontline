import * as THREE from 'three/webgpu';
import { pavilionRoof } from './InfirmaryRoof';
import { fin, quad, loft, ring, shade, transformSince } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import { masonry, spire } from '../world/Keep';
import { millWheel } from '../world/Settlement';
import type { Terrain } from '../world/Terrain';
import type { Smoker } from '../world/WorldBuilder';
import { BUILDING_OFFSET, CROWN_GATE, site } from './Places';

const brass=0xe4a544, iron=0x393842, oak=0x723923, ivory=0xffe6ae, stone=0x958070;
const warm=new THREE.Color(2.4,1.28,.32), cold=new THREE.Color(.22,1.86,2.41);

// Local coordinates match the street-facing frame in Settlement. Upgrades
// fasten to the existing lintels, roof ridges and posts outside walkways.
const mounts:Record<string,[site:string,x:number,y:number,z:number,cloth:number]>={
  smith:['armory',2.59,3.04,-.69,0x9d342c],
  tailor:['tailor',2.2,3.01,-2.27,0x79388f],
  workshop:['workshop',2.59,2.93,-.69,0x2d5574],
  alchemist:['infirmary',2.35,3.07,-2.64,0x674699],
  mill:['market',-2.2,3.01,-2.27,0x476630],
  foundry:['armory',-2.59,3.04,-.69,0xb64e25],
  warehouse:['market',2.2,3.01,-2.27,0x337263],
  barracks:['barracks',2.75,3.48,-.49,0x264a7c],
  clinic:['infirmary',-2.35,3.07,-2.64,0x2c8276],
  training:['training',4.1,3.34,-.55,0x9b4534],
  lab:['workshop',-2.59,2.93,-.69,0x234e64],
  hall:['hall',2.59,3.09,-.69,0x702f57],
  keep:['gate',0,8.765,2.85,0x912b35],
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
  if(id==='smith'){
    a.box(0,y+.125,z,.69,.174,.146,ivory).box(0,y-.06,z,.27,.229,.15,ivory);
    a.box(0,y-.175,z,.495,.116,.15,ivory);
  }else if(id==='foundry'){
    for(let i=-1;i<=1;i++)a.prim(UNIT.cone,.148*i,y,z,.298,i?.465:.758,.174,ivory,0,0,-i*.317);
    a.prim(UNIT.ico,0,y-.2,z,.491,.228,.155,brass);
  }else if(id==='training'){
    for(let i=0;i<3;i++)a.prim(UNIT.cyl16,0,y,z+.036*i,.677-i*.21,.071,.677-i*.21,i%2?iron:ivory,Math.PI/2);
  }else if(id==='workshop'||id==='mill'){
    for(let i=0;i<(id==='mill'?2:4);i++)a.box(0,y,z,.114,.811,.088,ivory,0,0,(i+.5)*Math.PI/4);
    a.prim(UNIT.cyl,0,y,z+.063,id==='mill'?.236:.54,.097,id==='mill'?.236:.54,brass,Math.PI/2);
    a.prim(UNIT.ico,0,y,z+.119,.208,.208,.111,iron);
  }else if(id==='clinic'){
    a.box(0,y,z,.196,.671,.119,ivory).box(0,y,z,.646,.19,.127,ivory);
  }else if(id==='alchemist'){
    a.prim(UNIT.ico1,0,y-.079,z,.55,.514,.143,ivory);
    a.box(0,y+.198,z,.152,.312,.091,ivory).box(0,y+.291,z,.31,.071,.106,brass);
  }else if(id==='lab'){
    a.prim(UNIT.ico,0,y,z,.46,.779,.147,cold);
    a.box(0,y,z+.085,.082,.748,.067,ivory,0,0,1.096);
  }else if(id==='warehouse'){
    a.box(0,y,z,.62,.58,.082,ivory);
    for(const s of sides)a.box(0,y,z+.055,.084,.744,.064,oak,0,0,s*.785);
  }else if(id==='tailor'){
    for(const s of [-1,1])a.box(0,y,z,.093,.805,.096,ivory,0,0,s*.652);
    a.prim(UNIT.ico,0,y,z+.074,.197,.199,.088,brass);
  }else{
    a.box(0,y-.13,z,.626,.166,.14,brass);
    for(let j=-1;j<=1;j++)a.prim(UNIT.cone,j*.23,y+.079,z,.22,j?.329:.509,.178,ivory,0,0,-j*.26);
  }
}

export const guildSite=(id:string)=>mounts[id]?.[0];
const sides=[-1,1], dark=0x482b24, gold=0xffc65a, brick=0x99442f;
const palette={...masonry('rain'),trim:gold};
const sun=new THREE.Color(3.12,.69,.14);

// A timber-framed upper floor sunk into the pitch of the existing roof.
// y marks the cornice. Recess the panes between the posts on all four faces.
function gallery(a:GeoAcc,x:number,z:number,base:number,y:number,w:number,d:number,paint:number,pane=warm) {
  const band=(h:number,height:number,over:number,c:number)=>a.box(x,h,z,w+over,height,d+over,c);
  band((base+y)/2,y-base,0,paint);
  band(y-1.48,.22,.21,dark);
  band(y-1.32,.095,.23,brass);
  band(y-.12,.24,.31,dark);
  band(y,.11,.38,gold);
  const lower=y-base-1.52;
  if(lower>1.46){
    // Knee braces under each overhanging upper floor.
    band(base+.28,.17,.123,dark);
    for(const s of sides)for(const t of sides){
      const u=x+s*(w*.5-.081),v=z+t*d*.5;
      a.box(u,base+lower*.5,v,.164,lower,.184,dark);
      a.box(u-s*.496,y-2.091,v,.129,1.601,.158,dark,0,0,s*.726);
      a.box(u,y-1.765,v,.218,.105,.219,brass);
    }
  }
  for(let i=0;i<4;i++){
    const yaw=i*Math.PI/2, span=i%2?d:w, edge=(i%2?w:d)/2, count=Math.max(1,Math.round(span/1.35));
    const trim=(u:number,h:number,v:number,width:number,height:number,depth:number,c:number|THREE.Color)=>{
      const n=edge+v;
      a.box(x+Math.cos(yaw)*u+Math.sin(yaw)*n,y+h,z+Math.cos(yaw)*n-Math.sin(yaw)*u,width,height,depth,c,0,yaw);
    };
    for(let j=0;j<count;j++){
      const u=span*((j+.5)/count-.5),size=.54*span/count;
      trim(u,-.76,.03,size+.16,.94,.1,dark);
      trim(u,-.76,.085,size,.79,.06,pane);
      trim(u,-.76,.125,.082,.87,.056,oak);
      trim(u,-.62,.126,size+.05,.081,.055,oak);
      trim(u-span/count*.5,-.764,.026,.139,1.17,.153,dark);
    }
  }
}

function gable(a:GeoAcc,x:number,z:number,y:number,w:number,d:number,rise:number,c:number) {
  a.prim(UNIT.prism,x,y+rise*.5,z,w,rise,d,c);
  a.box(x,y+rise,z,.17,.17,d+.24,brass);
  for(const s of sides){
    const angle=Math.atan2(rise,w*.5);
    a.box(x+s*w*.25,y+rise*.5,z+d*.5,w*.5/Math.cos(angle)+.22,.15,.18,dark,0,0,-s*angle);
    a.box(x+s*w*.25,y+rise*.5+.09,z+d*.5,w*.5/Math.cos(angle)+.28,.067,.21,gold,0,0,-s*angle);
  }
  a.box(x,y+rise*.4,z+d*.5,.47,.47,.15,brass,0,0,Math.PI/4);
  a.box(x,y+rise*.4,z+d*.5+.091,.27,.27,.09,warm,0,0,Math.PI/4);
}

function drum(a:GeoAcc,x:number,z:number,base:number,top:number,r:number,color:number,pane=warm){
  const band=(h:number,rad:number,thick:number,c:number)=>a.prim(UNIT.cyl,x,h,z,rad*2,thick,rad*2,c,0,Math.PI/8);
  band((base+top)*.5,r,top-base,color);
  band(top-1.45,r+.09,.17,dark);
  band(top-1.36,r+.115,.077,brass);
  if(top-base>3.42){
    band(base+.58,r+.052,.18,dark);
    band(base+.677,r+.068,.068,brass);
    for(let i=0;i<8;i++){
      const t=(i+.5)*Math.PI/4;
      a.box(x+r*Math.sin(t),(base+top-1.41)/2,z+r*Math.cos(t),.114,top-base-1.41,.125,oak,0,t);
    }
  }
  for(let j=0;j<8;j++){
    const t=j*Math.PI/4;
    const panel=(u:number,h:number,w:number,height:number,c:number|THREE.Color)=>
      a.box(x+u*Math.sin(t),top+h,z+u*Math.cos(t),w,height,.084,c,0,t);
    panel(r*.93,-.77,.54*r,1.09,dark);
    panel(r*.93+.045,-.765,.35*r,.862,pane);
    panel(r*.93+.093,-.66,.39*r,.09,oak);
  }
  band(top-.11,r+.14,.253,dark);
  band(top,r+.21,.104,gold);
}

// Stepped brick fireboxes and copper flues, on opposite roof slopes.
function forge(a:GeoAcc,smith:boolean,master:boolean,vent:(x:number,y:number,z:number)=>void){
  const x=smith?2.57:-2.32,z=smith?-3.38:-3.48,y=master?7.64:6.51;
  gallery(a,x,z,4.02,y,2.45,3.36,smith?brick:iron,sun);
  const flue=(u:number,v:number,h:number,r:number)=>{
    const at=(level:number,size:number)=>ring('y',[u,level,v],size,size,8,{rot:Math.PI/8});
    loft(a,[at(y,r),at(y+.48,r),at(h-.42,r*.71),at(h,r*.84)],(p,n)=>shade(brick,.97+n.x*.129),{capEnd:true});
    for(const [offset,rad,c] of [[-.75,.86,iron],[-.35,.91,iron],[0,1,brass]]){
      a.prim(UNIT.cyl,u,h+offset,v,2*r*rad,.172,2*r*rad,c,0,Math.PI/8);
    }
    a.prim(UNIT.cyl,u,h-.53,v,1.57*r,.21,1.57*r,sun,0,Math.PI/8);
    a.prim(UNIT.cyl,u,h+.087,v,1.52*r,.045,1.52*r,iron);
    vent(u,h+.2,v);
  };
  if(smith){
    flue(x-.35,z-.67,master?11.12:8.31,.82);
    if(master){
      flue(x+.588,z+.62,9.74,.627);
      // Gilded anvil on the street face of the kiln.
      const face=z+1.88;
      a.box(x,5.93,face,1.12,.19,.313,brass).box(x,6.246,face,.61,.55,.261,gold);
      a.box(x,6.61,face,1.29,.279,.357,brass);
      fin(a,[x+.54,6.473,face],[x+.54,6.75,face],[x+1.19,6.754,face],.292,gold);
    }
  }else{
    const h=master?10.26:8.18;
    const section=(q:number,r:number)=>ring('y',[x,q,z],r,r,10);
    loft(a,[section(y,1.19),section(y+.65,1.29),section(h-.45,.74),section(h,.96)],0xb95b2c,{capEnd:true});
    for(const [q,r] of [[y+.26,1.29],[y+.66,1.34],[h-.37,.84],[h,.99]])
      a.prim(UNIT.cyl16,x,q,z,r*2,.123,r*2,iron);
    a.prim(UNIT.cyl16,x,h-.207,z,1.817,.208,1.817,sun);
    vent(x,h+.18,z);
    if(master)for(let i=0;i<8;i++){
      const t=i*Math.PI/4;
      a.box(x+Math.sin(t)*1.042,y+1.399,z+Math.cos(t)*1.042,.128,1.79,.172,brass,-.366,t);
      a.prim(UNIT.cone,x+Math.sin(t)*.833,h+.29,z+Math.cos(t)*.833,.258,.673,.258,gold);
    }
  }
}

function crown(a:GeoAcc,y:number,z:number,size:number){
  const start=a.vertexCount;
  a.prim(UNIT.cyl16,0,.18,0,2.74,.398,2.74,brass);
  for(const h of [.014,.351])a.prim(UNIT.cyl16,0,h,0,2.901,.11,2.901,gold);
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5;
    const tip=i%2?1.38:2.067;
    const side=(dt:number):[number,number,number]=>[1.32*Math.sin(t+dt),.3,1.32*Math.cos(t+dt)];
    const x=Math.sin(t)*1.786,v=Math.cos(t)*1.786;
    fin(a,side(-.405),side(.405),[x,tip,v],.214,i%2?brass:gold);
    a.prim(UNIT.ico,x,tip,v,.26,.327,.26,gold);
    a.prim(UNIT.ico,1.49*Math.sin(t),.627,1.49*Math.cos(t),.275,.462,.275,i%2?warm:0x9c2032);
  }
  transformSince(a,start,new THREE.Matrix4().makeScale(size,size,size).setPosition(0,y,z));
}

function royal(a:GeoAcc,keep:boolean,master:boolean,c:number){
  if(keep){
    const h=master?11.41:9.56;
    gallery(a,0,0,7.23,h,8.94,4.6,stone);
    for(const s of sides){
      for(let i=0;i<9;i++)a.box((i-4)*.99,h+.367,2.134*s,.59,.66,.56,ivory);
      if(master){
        // Vault the bridge below the gallery. Leave a central bay for its banner.
        for(const t of sides){
          const z=t*2.428;
          a.box(s*1.18,8.642,z,.221,2.511,.216,ivory);
          a.box(s*2.143,9.161,z,2.238,.159,.144,ivory,0,0,-s*.54);
          a.box(s*2.763,8.452,z,1.965,.122,.18,brass);
          a.box(s*2.763,8.452,z,.646,.646,.212,brass,0,0,.785);
          a.box(s*2.763,8.452,z+t*.121,.409,.409,.144,c,0,0,.785);
          a.prim(UNIT.ico,s*2.763,8.452,z+t*.22,.229,.352,.13,warm);
        }
        const u=6.87*s;
        drum(a,u,0,8.12,12.68,2.32,stone);
        spire(a,u,12.75,0,2.936,3.85,{...palette,roof:c});
      }
    }
    if(master)drum(a,0,0,h,13.15,1.938,0x842830);
    crown(a,master?13.23:h+.083,0,master?1.39:1.03);
  }else{
    const h=master?12.01:10.77;
    drum(a,0,-3.58,7.8,h,2.1,0x593550);
    const section=(q:number,r:number)=>ring('y',[0,h+q,-3.58],r,r,12);
    loft(a,[section(0,1.3),section(.27,.67),section(.66,.62),section(1.14,1.41)],brass,{capEnd:true});
    if(master){
      // Swept leaves flank the golden cup.
      for(const s of sides)for(let i=0;i<5;i++){
        const x=(1.27+.311*i)*s,y=h+i*.417;
        fin(a,[x,y-.21,-3.5],[x-.59*s,y+.042,-3.5],[(3.91-i*.158)*s,y+.87,-3.5],.289,i%2?gold:brass);
      }
      crown(a,h+1.14,-3.58,1.05);
    }else a.prim(UNIT.ico1,0,h+1.24,-3.58,1.96,1.31,1.96,gold);
  }
}

function marketWorks(a:GeoAcc,id:string,master:boolean,c:number){
  const z=-4.22;
  if(id==='mill'){
    const h=master?7.09:5.29;
    drum(a,-2.36,z,2.83,h,1.41,0xe6bf88);
    spire(a,-2.36,h+.075,z,1.99,master?2.18:1.41,{...palette,roof:c});
    if(master)a.box(-2.36,6.49,-2.54,.369,.387,1.29,oak);
  }else if(id==='warehouse'){
    const h=master?6.47:4.99;
    gallery(a,2.4,z,2.84,h,3.41,2.71,oak);
    gable(a,2.4,z,h,4.21,3.27,1.58,c);
    if(master){
      // Freight hoist and a slatted cargo sling below the projecting boom.
      a.box(2.4,h+.369,-2.112,.246,.234,2.811,oak);
      for(const side of sides){
        a.box(2.4+side*.39,h-.35,-1.054,.052,1.44,.051,dark,0,0,side*.426);
        a.box(2.4+side*.34,h-1.48,-1.054,.093,1.077,1.08,brass);
      }
      a.prim(UNIT.cyl,2.4,h+.358,-1.054,.623,.48,.623,brass,0,0,Math.PI/2);
      for(let i=0;i<4;i++)a.box(2.4,h-1.84+i*.244,-1.054,1.276,.224,1.016,i%2?0xaa6433:0xd48a47);
    }
  }else{
    // Striped silk pavilion spanning the loom and bolts of cloth.
    const h=master?5.84:4.21;
    for(const s of sides){
      const x=2.392+1.638*s;
      a.box(x,(h+2.86)/2,-3.96,.227,h-2.86,.224,dark);
      a.box(x,h-.6,-3.96,.402,1.28,.41,gold);
      a.box(x,h-1.32,-3.68,.64,2.204,.084,c);
      a.box(x,h-2.298,-3.625,.622,.082,.056,brass);
      fin(a,[x-.32,h-2.41,-3.68],[x+.32,h-2.41,-3.68],[x,h-2.99,-3.68],.075,c);
    }
    a.box(2.39,h-.176,-3.96,3.98,.273,.301,oak);
    const r=master?2.91:2.41;
    const section=(height:number,rad:number)=>ring('y',[2.39,height,-3.96],r*rad,1.967*rad,12);
    loft(a,[section(h,1),section(h+.633,.63),section(h+(master?2.71:1.7),.045)],p=>
      Math.floor(6*Math.atan2((p.x-2.39)/r,(p.z+3.96)/1.967)/Math.PI)&1?c:ivory,{capStart:true,capEnd:true});
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      a.prim(UNIT.ico,2.39+r*Math.sin(t),h-.05,-3.96+1.967*Math.cos(t),.181,.41,.181,master?warm:brass);
    }
    a.prim(UNIT.ico,2.39,h+(master?2.922:1.863),-3.96,.388,.732,.388,gold);
    if(master){
      // A second canopy above the fabric stall, in the same livery.
      spire(a,-2.37,4.39,z,2.39,2.83,{...palette,roof:c});
      drum(a,-2.37,z,2.78,4.27,1.6,0xba825d);
    }
  }
}

function infirmary(a:GeoAcc,clinic:boolean,master:boolean,c:number){
  // A level timber curb sits on the sloped canvas. Follow each edge of
  // the actual roof triangles so the upgrade never enters the ward.
  const side=clinic?-1:1,x=side*1.56,z=-5.34,h=master?6.4:4.765;
  const corner=(i:number,j:number)=>{
    const p=pavilionRoof(side,i/12,j/20);
    p[2]-=BUILDING_OFFSET.tent;
    return p;
  };
  const edge=(i:number,j:number,u:number,v:number)=>{
    const l=corner(i,j),r=corner(u,v);
    const L:typeof l=[l[0],4,l[2]],R:typeof r=[r[0],4,r[2]];
    if(side>0)quad(a,l,r,R,L,oak);else quad(a,r,l,L,R,oak);
  };
  for(let i=2;i<11;i++){edge(i,3,i+1,3);edge(i+1,9,i,9)}
  for(let j=3;j<9;j++){edge(11,j,11,j+1);edge(2,j+1,2,j)}
  a.box(x,4,z,2.216,.114,2.398,dark);
  a.box(x,4.061,z,2.186,.042,2.368,brass);
  const tower=a.vertexCount;
  drum(a,x,z,2.54,h,1.392,clinic?0xffe6b4:0x73628c,clinic?warm:cold);
  if(clinic){
    a.prim(UNIT.dome,x,h,z,3.285,2.87,3.285,c);
    a.prim(UNIT.ico,x,h+1.485,z,.37,.602,.37,gold);
    for(const turn of [0,Math.PI/2]){
      a.box(x,h-.762,z+1.418,.334,1.206,.175,0xad2a29,0,0,turn);
      if(master)a.box(x,h+2.305,z,.31,1.33,.237,warm,0,0,turn);
    }
  }else{
    const q=(dy:number,r:number)=>ring('y',[x,h+dy,z],r,r,10);
    const height=master?2.63:1.71;
    // Glowing potion retort with a copper neck.
    a.prim(UNIT.ico1,x,h+.881,z,2.57,2.08,2.57,cold);
    loft(a,[q(1.09,1.35),q(height-.491,.44),q(height,.44)],0x438b9b,{capEnd:true});
    for(const [dy,r] of [[.24,1.068],[1.11,1.347],[height,.58]])
      a.prim(UNIT.cyl16,x,h+dy,z,r*2,.136,r*2,brass);
    a.prim(UNIT.cyl,x,h+height+.159,z,.694,.26,.694,oak);
    if(master)for(const s of sides){
      a.box(x+s*1.176,h+.59,z,.164,1.29,.18,gold,0,0,-s*.245);
      a.prim(UNIT.ico,x+s*1.331,h+1.4,z,.312,.532,.312,warm);
    }
  }
  const size=.736;
  transformSince(a,tower,new THREE.Matrix4().makeScale(size,size,size)
    .setPosition(x*(1-size),4.075-2.54*size,z*(1-size)));
}

function trainingArch(a:GeoAcc,master:boolean,c:number){
  const z=-1,y=master?6.16:4.82;
  // Seat the beam on the permanent lintel at 4.283 and into the roof or upper floor.
  const bottom=4.26, galleryBase=4.68, top=(master?galleryBase:y)+.02;
  a.box(0,(bottom+top)/2,z,9.58,top-bottom,.96,dark);
  if(master)gallery(a,0,z,galleryBase,y,8.68,1.18,oak);
  gable(a,0,z,y,10.55,2.53,1.905,c);
  if(master){
    for(const s of sides){
      a.box(4.1*s,5.49,z,.375,3.66,.438,dark);
      a.prim(UNIT.ico,4.1*s,7.494,z,.637,.84,.639,gold);
    }
    for(let i=0;i<4;i++){
      const r=1.92-.48*i;
      a.prim(UNIT.cyl16,0,7.38,.387+i*.093,r,.178,r,i%2?c:ivory,Math.PI/2);
    }
  }
}

function barracks(a:GeoAcc,master:boolean,c:number){
  const z=-3.94,h=master?9.246:8.03;
  gallery(a,0,z,5.09,h,6.34,4.29,0xc49663);
  for(const side of sides){
    for(let j=-3;j<=3;j++)a.box(j*.979,h+.335,z+side*2.018,.589,.634,.588,stone);
    for(const j of [-1,0,1])a.box(side*2.94,h+.335,z+j*.976,.59,.634,.591,stone);
  }
  if(master){
    drum(a,0,z,h,11.128,1.655,c);
    spire(a,0,11.18,z,2.26,2.544,{...palette,roof:c});
  }else gable(a,0,z,h,4.86,3.49,1.345,c);
}

// The axle is the local origin, so only the moving part needs its own draw.
function instrument(clock:boolean){
  const a=new GeoAcc();
  if(clock){
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      a.box(Math.sin(t)*1.173,Math.cos(t)*1.173,0,.291,.493,.269,brass,0,0,-t);
      a.box(Math.sin(t)*1.04,Math.cos(t)*1.04,0,.602,.249,.281,gold,0,0,-t);
      if(j%2===0)a.box(Math.sin(t)*.521,Math.cos(t)*.521,0,.154,1.014,.183,brass,0,0,-t);
    }
    a.prim(UNIT.cyl,0,0,0,.729,.329,.729,iron,Math.PI/2);
    a.prim(UNIT.ico,0,0,.194,.517,.52,.412,warm);
  }else{
    for(let j=0;j<3;j++){
      const start=a.vertexCount,tilt=j*Math.PI/3;
      for(let k=0;k<20;k++){
        const t=k*Math.PI/10;
        a.box(1.424*Math.sin(t),1.424*Math.cos(t),0,.48,.081,.088,gold,0,0,-t);
      }
      a.prim(UNIT.ico1,0,1.426,0,.422,.427,.421,j===2?cold:warm);
      transformSince(a,start,new THREE.Matrix4().makeRotationZ(tilt).multiply(new THREE.Matrix4().makeRotationY(1.072)));
    }
    a.prim(UNIT.ico1,0,0,0,1.26,1.267,1.258,cold);
  }
  const m=new THREE.Mesh(a.build(),sharedMat);
  m.name=clock?'Clockwork':'Orrery';
  m.userData.spinSpeed=clock?.41:-.237;
  m.castShadow=m.receiveShadow=true;
  return m;
}

export function buildGuilds(buildings:Record<string,number>,terrain:Terrain,moving?:THREE.Mesh[],vents?:Smoker[]) {
  const a=new GeoAcc();
  for(const [id,[place,x,y,z,color]] of Object.entries(mounts)){
    const level=buildings[id];
    if(!level)continue;
    const first=a.vertexCount,p=place==='gate'?CROWN_GATE:site(place),master=level>=2;
    const m=new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x,terrain.heightAt(p.x,p.z),p.z);
    const mount=(wheel:THREE.Mesh,x:number,y:number,z:number)=>{
      wheel.position.set(x,y,z).applyMatrix4(m);
      wheel.rotation.set(0,p.yaw,wheel.rotation.z,'YXZ');
      moving!.push(wheel);
    };
    if(place==='infirmary'){
      // Bolt to the fascia instead of driving a long beam through the roof.
      a.box(x,2.913,z-.344,.144,.438,.152,oak);
      a.box(x,2.861,z-.277,.198,.132,.088,brass);
    }
    if(place==='gate')a.box(0,y,z-.511,.176,.175,1.226,oak);
    a.box(x,y,z-.23,.156,.144,.728,oak);
    const pennant=a.vertexCount;
    banner(a,x,y,z+.13,color);
    const from=a.vertexCount;
    sign(a,id,z+.207);
    transformSince(a,from,new THREE.Matrix4().makeTranslation(x,y,0));
    switch(place){
      case 'armory':
        forge(a,id==='smith',master,(u,h,v)=>{
          const {x,y,z}=new THREE.Vector3(u,h,v).applyMatrix4(m);
          vents?.push({x,y,z,kind:'chimney'});
        });
        break;
      case 'gate':case 'hall':royal(a,id==='keep',master,color);break;
      case 'infirmary':{
        const size=.68;
        transformSince(a,pennant,new THREE.Matrix4().makeScale(size,size,size)
          .setPosition(x*(1-size),y*(1-size),(z+.13)*(1-size)));
        infirmary(a,id==='clinic',master,color);
        break;
      }
      case 'tailor':case 'market':
        marketWorks(a,id,master,color);
        if(id==='mill'&&master&&moving){
          const wheel=millWheel(0,0,0,0,false);
          wheel.scale.setScalar(.328);
          mount(wheel,-2.36,6.49,-1.784);
        }
        break;
      case 'training':trainingArch(a,master,color);break;
      case 'barracks':barracks(a,master,color);break;
      case 'workshop':{
        const clock=id==='workshop',u=clock?2.16:-2.16,h=master?8.33:6.39;
        if(clock){
          gallery(a,u,-3.7,3.86,h,3.19,3.919,0x93653f);
          gable(a,u,-3.7,h,3.84,4.632,1.756,color);
          if(master)a.prim(UNIT.cyl16,u,7.83,-1.452,2.849,.748,2.849,iron,Math.PI/2);
        }else{
          drum(a,u,-3.63,4.164,h,1.607,color,cold);
          a.prim(UNIT.dome,u,h,-3.63,3.716,2.116,3.716,0x46938a);
          a.prim(UNIT.cyl,u,h+.936,-3.63,.496,.598,.496,brass);
          if(master){
            // Hold the instrument by its rear axle, clear of the spinning rings.
            a.box(u,h+1.232,-5.293,.185,2.65,.183,brass);
            a.prim(UNIT.cyl,u,h+2.46,-4.55,.221,2.08,.221,brass,Math.PI/2);
            for(let i=0;i<8;i++){
              const t=i*Math.PI/4;
              a.box(u+1.355*Math.sin(t),h+.507,-3.63+1.355*Math.cos(t),.107,1.306,.134,gold,-.815,t);
            }
          }
        }
        if(master&&moving)mount(instrument(clock),u,clock?7.83:h+2.46,clock?-.939:-3.63);
        break;
      }
    }
    transformSince(a,first,m);
  }
  return a;
}
