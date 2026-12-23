import {MillFrame,millWash,shadeFlax,shadeMill,shadeTile} from './WindmillFinish';
import {finishRange,ironwildBrushV1} from './IronwildBrushV1';
import type { Workshop } from './Settlement';
import type { NavGrid } from '../world/NavGrid';
import { MAT_STONE, MAT_WOOD, MAT_SAND } from '../world/Colliders';
import { rim } from './IronwildMechanics';
import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { loft, quad, ring, type V3 } from '../render/creatures/Sculpt';
import { Architecture, cutBlock, finish } from './IronwildArchitecture';
import { architectureKit, ironwildPalette } from './IronwildKit';
import { hewn, turned } from './Heroic';
import { furnishings } from './IronwildProps';
import { hash2 } from '../core/math';

const {sin,cos,PI,hypot}=Math, sides=[-1,1];
const {dark,heart,oak,iron,brass,gold}=ironwildPalette;

// Build one bay in its own tangent plane, then turn both normals and positions.
function turn(a:Architecture,first:number,t:number,vertical:boolean){
  const c=cos(t),s=sin(t),axis=vertical?2:1;
  for(const v of [a.pos,a.nor])for(let i=first*3;i<v.length;i+=3){
    const x=v[i],z=v[i+axis];
    v[i]=x*c+z*s;v[i+axis]=z*c-x*s;
  }
}

export function flaxRotor(){
  const a=new MillFrame(true),{b,disc}=architectureKit(()=>a);
  for(let blade=0;blade<4;blade++){
    const first=a.vertexCount;
    const beam=(x:number,y:number,u:number,v:number,z:number,h:number,d:number,c:number)=>
      b((x+u)/2,(y+v)/2,z,hypot(u-x,v-y)+.035,h,d,c,Math.atan2(v-y,u-x),h<.12?UNIT.box:hewn(0,blade+Math.round(x*4),false,h<.25));
    beam(.25,0,2.22,0,0,.42,.41,heart);
    // The cloth is cut on a bowed tip and bellies forward between battens.
    const point=(u:number,v:number):V3=>[1.56+u*5.14-.34*v*v*u*u,
      v*(.24+1.18*u+.1*sin(PI*u)),.018+(1-v*v)*(.14+.062*sin(PI*u*4))];
    const rows=[0,.25,.5,.71,.84,1];
    for(let j=1;j<rows.length;j++){
      const l=rows[j-1],r=rows[j];
      for(let i=0;i<6;i++){
        const v=i/3-1,w=(i+1)/3-1,start=a.vertexCount;
        const p=point(l,v),q=point(r,v),m=point(r,w),n=point(l,w);
        const c=j===4?0x9e2938:i===0||i===5?0xe4bd8a:0xffedc6;
        quad(a,p,q,m,n,c);quad(a,n,m,q,p,c);
        shadeFlax(a,start);
        a.paint(start,finish.cloth,(x,y)=>[(x-4)/6,y/3]);
      }
      for(const s of sides){
        const [x,y]=point(l,s),[u,v]=point(r,s);
        beam(x,y,u,v,0,.19,.245,oak);
      }
    }
    for(let i=-3;i<3;i++){
      const [x,y]=point(1,i/3),[X,Y]=point(1,(i+1)/3);
      beam(x,y,X,Y,.103,.205,.25,oak);
    }
    for(const u of [0,.25,.5]){
      for(const s of sides){
        const [x,y]=point(u,s);
        beam(x,y,point(u,0)[0],0,-.103,.103,.16,heart);
      }
    }
    a.tierSince(first,0);
    const detail=a.vertexCount;
    for(const u of [0,.25,.5,1])for(const s of sides){
      const [x,y]=point(u,s);
      b(x,y,0,.285,.283,.31,u===1?gold:brass,s*.2,hewn(0,3,true,true));
      disc(x,y,.17,.094,.082,iron);
      if(u!==1)for(const off of [-.174,.174])b(x+off,y+s*.23*off,0,.047,.238,.286,0xffd08b,s*.22);
    }
    const stitching=a.vertexCount;
    for(const u of [.25,.5,.84]){
      for(let i=-3;i<3;i++){
        const [x,y,z]=point(u,i/3),[X,Y,Z]=point(u,(i+1)/3);
        beam(x,y,X,Y,(z+Z)/2,.024,.033,0xba8456);
      }
    }
    a.tierSince(detail,1);
    a.tierSince(stitching,2);
    const collars=a.vertexCount;
    for(const x of [.92,1.37])b(x,0,0,.134,.496,.47,brass,0,hewn(1,2,true));
    a.tierSince(collars,0);
    turn(a,first,blade*PI/2,false);
  }
  const hub=a.vertexCount;
  turned(a,'z',0,0,0,[[-.48,.37],[-.3,.76],[.26,.84],[.36,.75]],16,iron);
  for(const [z,r,c] of [[.37,.655,brass],[.45,.53,heart],[.53,.38,gold],[.61,.236,iron],[.68,.13,brass]])
    disc(0,0,z,2*r,.139,c);
  rim(a,0,0,.345,.838,.757,.105,brass,.022,16);
  a.tierSince(hub,0);
  for(let i=0;i<12;i++){
    const t=i*PI/6;
    disc(.698*cos(t),.698*sin(t),.377,.095,.098,gold);
    disc(.462*cos(t),.462*sin(t),.524,.071,.062,brass);
  }
  a.indirect((x,y)=>.085+.08*Math.min(1,hypot(x,y)/3));
  const mesh=a.mesh();
  mesh.name='Flax sails';mesh.userData.spinSpeed=.264;
  return mesh;
}

function canopy(a:Architecture){
  // A continuous skirt backs the overlapping courses at landscape distance.
  const profile=[[3.96,8.37],[3.22,8.51],[2.64,8.89],[2.12,9.41],
    [1.63,10.03],[1.15,10.69],[.69,11.23],[.33,11.63],[.08,11.94]];
  // Lift the eaves between the rafters. Keep the front lip behind the valley axle.
  const rise=(r:number,t:number)=>.285*(r/4)**2*cos(6*t);
  const start=a.vertexCount;
  loft(a,profile.map(([r,y])=>ring('y',[0,y,0],r,r,24,{lift:(_,t)=>rise(r,t)})),0x68213a,{capStart:true});
  const fascia=[[2.24,7.83],[2.86,7.94],[3.74,8.04],[3.93,8.16],[3.96,8.39]];
  loft(a,fascia.map(([r,y])=>ring('y',[0,y,0],r,r,24,{lift:(_,t)=>rise(r,t)})),heart);
  loft(a,[[3.9,8.13],[3.99,8.18],[3.99,8.27]].map(([r,y])=>
    ring('y',[0,y,0],r,r,24,{lift:(_,t)=>rise(r,t)})),oak);
  turned(a,'y',0,0,0,[[11.42,.4],[11.56,.42],[11.8,.155],[11.99,.28],[12.18,.18],[12.58,.014]],10,gold);
  a.tierSince(start,0);
  const {b}=architectureKit(()=>a);
  for(let i=0;i<12;i++){
    const first=a.vertexCount,t=(i+.5)*PI/6;
    b(0,7.89+rise(3,t),2.89,.318,.294,1.47,oak,0,hewn(2,i),-.162);
    b(0,7.698,2.48,.326,.754,.378,heart,0,hewn(1,i),.68);
    turn(a,first,t,true);
  }
  const tiles=a.vertexCount;
  for(let j=0;j<profile.length-1;j++){
    const [r,y]=profile[j],[R,Y]=profile[j+1],count=30-3*j;
    for(let i=0;i<count;i++){
      const t=(i+j*.5)*2*PI/count,k=hash2(i,j,39),first=a.vertexCount;
      const edge=(rad:number,h:number,d:number):V3[]=>[-1,0,1].map(v=>{
        const angle=t+v*PI/count*1.023,rr=rad+.09+.06*k-.043*v*v;
        return [rr*sin(angle),h+d+rise(rad,angle)-.072*v*v,rr*cos(angle)];
      });
      const lip=edge(r,y,.185+k*.088),bottom=edge(r,y,.009+k*.072),top=edge(R,Y,.077);
      for(let m=0;m<2;m++){
        quad(a,lip[m],lip[m+1],top[m+1],top[m],[0x92253c,0x762037,0x9e3043,0x832238][Math.floor(k*4)]);
        quad(a,bottom[m],bottom[m+1],lip[m+1],lip[m],0x641d30);
      }
      shadeTile(a,first,r,R);
      a.paint(first,finish.plaster,(x,h,z)=>[(x*cos(t)-z*sin(t))*count/(7*r),(h-y)-.32]);
    }
  }
  a.tierSince(tiles,1);
  // Ease the last section of the overhang into a shallow brow over the axle.
  for(let i=start*3;i<a.pos.length;i+=3){
    const d=a.pos[i+2]-2.42;
    if(d<=0)continue;
    a.pos[i+2]=2.42+d/(1+.76*d);
    a.nor[i+2]*=(1+.76*d)**2;
    const len=hypot(a.nor[i],a.nor[i+1],a.nor[i+2]);
    for(let j=0;j<3;j++)a.nor[i+j]/=len;
  }
}

function tower(a:Architecture,height:number,depth:number,base:number){
  const {b,casement,disc,arch,hangingLamp}=architectureKit(()=>a);
  const start=a.vertexCount;
  const wall=[[base,3.45],[1,3.29],[3.75,2.59],[4.16,2.55],[6.31,2.32],[8.3,2.13]];
  loft(a,wall.map(([y,r])=>ring('y',[0,y,0],r,r,16,{rot:PI/16,jitter:.014,seed:24})),0xffdda4);
  finishRange(a,start,'plaster',ironwildBrushV1);
  a.paint(start,finish.plaster,(x,y,z)=>[(x+z)/7,(y-4)/10]);
  for(const [y,r] of [[1,3.39],[4,2.88],[6.26,2.68],[7.92,2.47]])
    turned(a,'y',0,0,0,[[y-.32,r-.22],[y-.21,r],[y+.16,r],[y+.25,r-.094]],16,heart,PI/16);

  a.tierSince(start,0);
  for(let i=0;i<8;i++){
    const t=i*PI/4,frame=a.vertexCount;
    b(0,2.46,3.04,.48,3.68,.51,oak,0,hewn(1,i),-.25);
    b(0,1.22,3.39,.596,.374,.58,heart,0,hewn(0,i),-.21);
    b(0,1.26,3.65,.523,.132,.099,brass,0,hewn(0,i,true,true),-.21);
    b(0,6.01,2.455,.412,4.36,.44,heart,0,hewn(1,i),-.102);
    for(const [y,r] of [[4,2.88],[6.27,2.68],[7.92,2.47]]){
      b(0,y-.24,r-.15,.563,.89,.549,oak,0,hewn(1,i),.25);
      b(0,y,r,.587,.436,.174,brass,0,hewn(0,i,true));
      disc(0,y,r+.117,.16,.135,iron);
    }
    turn(a,frame,t+PI/8,true);
    for(const [y,r] of [[5.13,2.407],[7.09,2.2]]){
      if(y>6&&i===0)continue;
      const backing=a.vertexCount;
      b(0,y,r-.056,.868,y>6?.88:1.153,.124,0xbe7735,0,UNIT.box,0,finish.plain,0);
      turn(a,backing,t,true);
      const win=a.vertexCount;
      casement(.895,y>6?.71:1.046,false);
      for(let j=win*3;j<a.pos.length;j+=3){
        a.pos[j+1]+=y;a.pos[j+2]+=r;
        if(a.col[j]>1.2){a.col[j]*=.72;a.col[j+1]*=.59;a.col[j+2]*=.48;}
      }
      a.tierSince(win,1);turn(a,win,t,true);
    }
  }
  for(let row=0;row<3;row++)for(let j=0;j<16;j++){
    const t=(j+row%2*.46)*PI/8;
    if(cos(t)>.95)continue;
    const k=hash2(j,row,89),first=a.vertexCount;
    b(0,row===0?base/2+.13:.02+.48*row,3.36-row*.099,1.394,row===0?.56-base:.54,.65+k*.16,
      [0x928586,0xa6988a,0x786e71,0xb19c8d][Math.floor(k*4)],.07*(k-.5),cutBlock(j+17*row),0,finish.stone,0);
    turn(a,first,t,true);
  }
  // Recess the front bay so the wider skirt clears the lowest sweep.
  for(let i=start*3;i<a.pos.length;i+=3){
    const d=a.pos[i+2]-2.69;
    if(d>0){
      a.pos[i+2]=2.69+d*.38;
      a.nor[i+2]/=.38;
      const len=hypot(a.nor[i],a.nor[i+1],a.nor[i+2]);
      for(let j=0;j<3;j++)a.nor[i+j]/=len;
    }
  }
  const axle=a.vertexCount;
  turned(a,'z',0,height,0,[[1.42,.48],[2.59,.465],[2.67,.305],[depth,.305]],12,iron);
  a.tierSince(axle,0);
  const door=a.vertexCount;
  // One closed, opaque door core behind the irregular plank bevels. Its
  // perimeter laps under the jambs, arch stones and threshold at every LOD.
  const outline=(z:number):V3[]=>{
    const points:V3[]=[[-.965,-.12,z],[.965,-.12,z]];
    for(let j=0;j<=16;j++){
      const t=j*PI/16;
      points.push([.965*cos(t),1.65+.965*sin(t),z]);
    }
    return points;
  };
  loft(a,[outline(2.03),outline(2.492)],0x49261d,{capStart:true,capEnd:true});
  for(let i=-3;i<=3;i++){
    const h=1.68+Math.sqrt(.72-(i*.245)**2);
    b(i*.222,h/2,2.476,.224,h,.163,i%2?0x96502b:0xb06a38,0,hewn(1,i));
  }
  arch(0,1.65,2.48,.955,.54);
  for(const s of sides){
    for(let j=0;j<2;j++)b(s*.951,.214+.413*j,2.48,.482,.462,.57,0x91827b,0,cutBlock(j),0,finish.stone);
    for(const h of [.424,1.72]){
      b(s*.5,h,2.586,.652,.13,.076,iron);
      disc(s*.315,h,2.628,.067,.062,gold);
    }
    disc(s*.181,1,2.61,.182,.148,brass);
  }
  b(0,.04,2.704,2.11,.24,.624,0xa79588,0,cutBlock(21),0,finish.stone);
  a.tierSince(door,0);
  hangingLamp(1.361,1.94,2.344);
  for(let i=door*3;i<a.pos.length;i+=3)a.pos[i+2]+=.47;
  canopy(a);
  // A small loft light rises above the axle, clear of the rotating spars.
  const attic=a.vertexCount;
  casement(.657,.679,false);
  for(let j=attic*3;j<a.pos.length;j+=3){
    a.pos[j+1]+=9.65;a.pos[j+2]+=2.326;
  }
  b(0,9.528,1.97,1.132,1.198,.855,heart);
  for(const s of sides){
    b(s*.352,10.192,2.058,.98,.208,1.34,0x842037,-s*.551,UNIT.box,0,finish.plain);
    b(s*.352,10.145,2.686,.98,.135,.146,oak,-s*.551);
  }
  a.tierSince(attic,1);
}

// Both the render batch and the collision-only world use mill-local coordinates.
const cartPose={x:4.52,z:1.48,angle:PI/2};
const storeOffset=-1.02,storePosts=[-4.22,-2.19],storeRows=[-.64,1.286];
const storePitch=Math.atan(.193);
const storeRoofY=(x:number)=>2.49+(x+3)*Math.tan(storePitch);
const barrelPose=[-3.21,2.49,.421,1.17] as const;
const cratePose=[2.83,0,2.645] as const;
const looseSack=[-2.3,.02,3.017,1] as const;

function yardCollision(col:Workshop['col'],nav:NavGrid|undefined,x:number,y:number,z:number,yaw:number){
  const point=(u:number,d:number):[number,number]=>[x+u*cos(yaw)+d*sin(yaw),z+d*cos(yaw)-u*sin(yaw)];
  const [bx,bz,r,h]=barrelPose,[cx,,cz]=cratePose,[sx,sy,sz]=looseSack;
  col.addCyl(...point(bx,bz),r+.025,y-.12,y+h+.04,MAT_WOOD);
  col.addBox(...point(cx,cz),.54,.47,yaw,y-.12,y+.8,MAT_WOOD);
  col.addCyl(...point(sx+.035,sz),.43,y-.12,y+sy+.8,MAT_SAND);

  // Join the row of touching sacks into a single face. Close the narrow
  // pocket behind them so a walker cannot wedge against the back posts.
  const center=storeOffset-3.205;
  col.addBox(...point(center,.25),1.12,.89,yaw,y-.12,y+.83,MAT_SAND);
  col.addCyl(...point(storeOffset-3.475,.758),.43,y+.706,y+1.53,MAT_SAND);
  for(const u of storePosts)for(const d of storeRows)
    col.addBox(...point(u+storeOffset,d),.1,.1,yaw,y-.12,y+storeRoofY(u)-.06,MAT_WOOD);
  // Two heights follow the pitched roof without a full-height wall at the eaves.
  for(const side of sides){
    const u=-3.268+side*.698;
    col.addBox(...point(u+storeOffset,.29),.7,1.285,yaw,y+storeRoofY(u)-.2,y+storeRoofY(u)+.2,MAT_WOOD);
  }

  const {x:u,z:d,angle}=cartPose;
  const cart=(along:number)=>point(u+along*sin(angle),d+along*cos(angle));
  // A continuous wheel/bed envelope and low paired handles avoid spoke
  // contacts and the sub-player-width slot between the two shafts.
  col.addBox(...cart(0),.75,.72,yaw+angle,y-.12,y+1.06,MAT_WOOD);
  col.addBox(...cart(1.31),.48,.61,yaw+angle,y+.41,y+.56,MAT_WOOD);
  col.addBox(...cart(-.075),.43,.635,yaw+angle,y+1.06,y+1.4,MAT_SAND);
  nav?.blockRect(...point(center,.323),1.12,1.063,yaw,false);
  nav?.blockRect(...cart(.6),.75,1.32,yaw+angle,false);
}

// One tangent face per masonry bay except the three compressed at the entrance.
// The feet of the eight posts sit inside these faces. Keep the step walkable
// and the upper tower narrow for shots and camera rays above the plinth.
export function millFooting(col:Workshop['col'],nav:NavGrid|undefined,x:number,y:number,z:number,
  yaw:number,base:number,top:number,material:number){
  col.addCyl(x,z,3.13,base,y+3.95,MAT_STONE);
  col.addCyl(x,z,2.4,y+3.95,top,material);
  const face=(angle:number,r:number,halfWidth:number)=>{
    const mid=r-.68;
    col.addBox(x+mid*sin(angle),z+mid*cos(angle),halfWidth,.68,angle,base,y+1.55,MAT_STONE);
  };
  for(let j=2;j<=14;j++)face(yaw+j*PI/8,3.79,.76);
  face(yaw,3.23,2.17);
  // NavGrid adds a 1.3 m margin to each half extent on its four metre grid.
  nav?.blockRect(x,z,3.15,3.15,0);
  yardCollision(col,nav,x,y,z,yaw);
}

export function installMill(scene:T.Group,districts:T.BufferGeometry[],x:number,y:number,z:number,
  yaw:number,height:number,depth:number,base=-.42){
  if(!GeoAcc.geometryEnabled)return;
  const a=new MillFrame(true);
  tower(a,height,depth,base);
  yard(a);
  a.indirect((u,h,v)=>.09+.28*Math.max(0,1-hypot(u-1.36,h-1.94,v-2.81)));
  for(let i=0;i<a.pos.length;i+=3){
    const h=a.pos[i+1],shade=(.64+.36*Math.min(1,Math.max(0,h)*3))*(a.nor[i+1]<-.4?.65:1)
      *(h<8.6&&h>7.65?.78:1);
    if(a.col[i]<1.18)for(let j=0;j<3;j++)a.col[i+j]*=shade;
  }
  shadeMill(a);
  turn(a,0,yaw,true);
  const body=a.mesh(),rotor=flaxRotor();
  millWash(body,rotor);
  body.name='Ironwild windmill';
  body.geometry.translate(x,y,z);
  rotor.position.set(x+sin(yaw)*depth,y+height,z+cos(yaw)*depth);
  rotor.rotation.set(0,yaw,.483,'YXZ');
  Object.assign(body.geometry.userData,{detailScale:.62,lowDetailScale:.38});
  districts.push(body.geometry);
  rotor.onBeforeRender=()=>{
    const level=body.geometry.userData.detailLevel??2;
    rotor.geometry.setDrawRange(0,rotor.geometry.userData.ranges[level]);
  };
  for(const m of [body,rotor]){
    let count=0;
    const g=m.geometry;
    m.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,g.userData.ranges[0]);};
    m.onAfterShadow=()=>g.setDrawRange(0,count);
    scene.add(m);
  }
}

function yard(a:Architecture){
  const kit=architectureKit(()=>a),{b}=kit,{barrel,crate}=furnishings(a,kit);
  const start=a.vertexCount;
  barrel(...barrelPose);
  crate(...cratePose);
  for(let j=0;j<4;j++)b((j%2-.5)*.82,.014,3.78+Math.floor(j/2)*.62,.846,.128,.609,0x998880,j*.015,cutBlock(j,true,true),0,finish.stone);
  const sack=(x:number,y:number,z:number,k:number)=>{
    const n=a.vertexCount;
    loft(a,[[0,.298],[.12,.402],[.43,.438],[.655,.333],[.737,.09],[.825,.154]].map(([h,r])=>
      ring('y',[x+h*.087,y+h,z],r,r*.765,10,{jitter:.07,seed:k,lift:(_,t)=>.036*sin(t*3)})),k%2?0xf6ddad:0xdbc095,{capEnd:true});
    a.paint(n,finish.plaster,(u,h)=>[u-x,h-y-.4]);
    b(x+.06,y+.728,z,.253,.081,.22,heart,0,UNIT.cyl);
    for(const side of sides)for(let i=0;i<3;i++)
      b(x+side*.064+.028,y+.252+i*.099,z+.314,.05,.14,.055,0x882738,-side*.71,UNIT.ico);
  };
  // Lean-to and grain store stay behind the swept plane.
  const store=a.vertexCount;
  // Derive every bearing from the same pitched roof plane. Each post
  // penetrates a longitudinal cap and both cross rails sit on those caps.
  for(const x of storePosts){
    const roof=storeRoofY(x),top=roof-.06,bottom=-.15;
    b(x,roof-.16,.29,.29,.23,2.49,heart,0,hewn(2,3));
    for(const d of storeRows){
      b(x,(top+bottom)/2,d,.212,top-bottom,.212,oak,0,hewn(1,2));
      b(x,roof-.29,d,.276,.155,.276,heart,0,hewn(1,4));
      const dx=x<-3?.49:-.49,dy=storeRoofY(x+dx)-roof+.59;
      b(x+dx/2,roof-.74+dy/2,d,Math.hypot(dx,dy)+.12,.138,.16,
        oak,Math.atan2(dy,dx),hewn(0,1));
    }
  }
  for(const d of storeRows)
    b(-3.268,storeRoofY(-3.268)-.15,d,2.83,.23,.235,oak,storePitch,hewn(0,3));
  for(let j=0;j<6;j++){
    const x=-4.418+j*.46;
    b(x,storeRoofY(x),.29,.486,.144,2.57,j%2?0x912139:0x7a2130,storePitch,UNIT.box,0,finish.plaster);
  }
  b(-3.268,storeRoofY(-3.268)-.12,1.49,2.87,.185,.195,oak,storePitch);
  for(let j=0;j<3;j++)sack(-3.91+j*.78,.016,.766,j);
  sack(-3.51,.706,.758,4);
  for(let i=store*3;i<a.pos.length;i+=3)a.pos[i]+=storeOffset;
  sack(...looseSack);
  // Slatted handcart with an axle, spoke wheels and paired shafts.
  const cart=a.vertexCount;
  for(const s of sides){
    b(s*.424,.482,.49,.105,.109,2.86,oak);
    for(let j=0;j<3;j++){
      b(s*.522,.633+j*.171,0,.086,.147,1.42,oak);
      b(0,.633+j*.171,s*.66,1,.147,.085,oak);
    }
    const wheel=a.vertexCount;
    rim(a,0,.497,.651*s,.497,.384,.131,heart,.018,12);
    for(let j=0;j<4;j++)b(0,.497,.651*s,.831,.079,.071,oak,j*PI/4);
    kit.disc(0,.497,.651*s,.248,.256,iron);
    turn(a,wheel,PI/2,true);
  }
  turned(a,'x',0,.497,0,[[-.75,.078],[.75,.078]],8,iron);
  b(0,.511,0,1.09,.113,1.45,heart);
  sack(0,.579,.222,2);sack(0,.579,-.372,3);
  turn(a,cart,cartPose.angle,true);
  for(let j=cart*3;j<a.pos.length;j+=3){a.pos[j]+=cartPose.x;a.pos[j+2]+=cartPose.z;}
  a.tierSince(start,1);
  const plants=a.vertexCount;
  for(const s of sides){
    for(let i=0;i<20;i++){
      const k=hash2(i,s,76),x=s*(s>0?3.33+k*.57:4.65+k*.79),z=2.23+hash2(i,s,7)*.51;
      const h=.82+.58*hash2(i,s,33),lean=(k-.5)*.43;
      b(x,h/2,z,.032,h,.031,0xc29937,-lean);
      b(x+lean*h*.51,h,z,.094,.372,.099,0xffc14a,-lean,UNIT.ico);
    }
    for(let j=0;j<(s>0?4:7);j++){
      const x=s*(1.66+j*.394),z=3.48-.52*hash2(s,j,18);
      b(x,.032,z,.533,.327,.465,j%2?0x687341:0x767069,0,UNIT.ico);
      for(let i=0;i<7;i++){
        const t=i*2.4,h=.36+.23*hash2(i,j,95);
        const stem=a.vertexCount;
        loft(a,[[0,0,.024],[.166,h*.73,.075],[.346,h,.004]].map(([u,y,r])=>
          ring('y',[x+u*sin(t),y,z+u*cos(t)],r,r*.56,4)),i%2?0x86ac38:0x517d33);
        a.paint(stem,finish.plaster,(u,y)=>[u-x,y]);
      }
      if(j%3!==1)for(let i=0;i<4;i++)b(x+i*.026,.346+i*.091,z,.15-i*.019,.14,.146,i%2?0xc780ff:0x8841be,0,UNIT.ico);
    }
  }
  a.tierSince(plants,2);
}
