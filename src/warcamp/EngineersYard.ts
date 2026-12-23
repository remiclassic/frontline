import {YardHall,yardWash} from './YardFinish';
import {falloff} from './IronwildBrushV1';
import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {MAT_STONE,MAT_WOOD} from '../world/Colliders';
import {tri,ring,loft} from '../render/creatures/Sculpt';
import {site} from './Places';
import type {Workshop,Inscribe} from './Settlement';
import {lodgeArt} from './LodgeArt';
import {shake} from './LodgeCuts';
import {hewn} from './Heroic';
import {Architecture,finish} from './IronwildArchitecture';
import {artisanKit,shingle} from './IronwildArtisan';
import {furnishings} from './IronwildProps';
import {pennon} from './IronwildCloth';
import {ceremony} from './IronwildCeremony';
import {gear,machineShop,rim,rotors} from './IronwildMechanics';

const oak=0x94502a,heart=0x52281e,iron=0x403647,brass=0xdd9232,gold=0xffbe50;
const red=0xa12329,pi=Math.PI,sides=[-1,1],slate=[0x373653,0x49415b,0x503944,0x393148,0x574a61];

export function engineersYard(w:Workshop,sign:Inscribe){
  const p=site('workshop'),f=w.frame(p.x,p.z,p.yaw);
  const solid=(x:number,z:number,l:number,d:number,h:number,y=0,mat=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+y+h,mat);
  w.paths.push([...f.w(0,-5.29),4.34,4.54]);
  solid(0,-9.29,8.06,.26,3.64);
  solid(0,-5.29,9.62,9.856,1.93,3.63,MAT_WOOD);
  for(const s of sides){
    solid(s*4.03,-5.29,.27,8,3.64);
    solid(s*3.31,-1.22,1.44,.29,3.64);
    solid(s*2.173,-7.172,2.17,1.648,.99,.066);
    const store=w.frame(...f.w(s*2.21,-4.37),-s*pi/2);
    for(const t of sides)w.col.addBox(...store.w(t*.614,0),.589,.417,-s*pi/2,store.y0-.128,store.y0+.761,MAT_WOOD);
    f.hang?.(s*2.275,3.438,-1.01,1.024);
  }
  f.hang?.(0,3.56,-8.29,.84);
  if(!GeoAcc.geometryEnabled)return;
  const a=w.miniature?w.acc(p.x,p.z):new YardHall(),start=a.vertexCount;
  const art=lodgeArt(a),{bar,b,tier,turn,kit,pin,stone}=art;
  const {barrel,garden}=artisanKit(a,kit),{crate}=furnishings(a,kit);
  const {station,drawing,hoist,cabinets}=machineShop(art);
  const {laurel}=ceremony(a,kit);
  const beam=(x:number,y:number,z:number,l:number,h:number,d:number,r=0,color=oak)=>
    b(x,y,z,l,h,d,color,r,hewn(h>l?1:0,Math.round(x*5+y*4),false,true));
  const plate=(x:number,y:number,z:number,l:number,h:number,d:number,c=brass)=>
    b(x,y,z,l,h,d,c,0,hewn(0,1,true,true),0,c===iron?finish.iron:finish.brass);
  const glow=new T.Color(1.51,.561,.092);
  const peak=5.955,pitch=.507,angle=Math.atan(pitch),slope=Math.hypot(1,pitch);
  bar(0,-.095,-5.29,8.36,.26,8.42,0x725864,0,finish.stone);
  bar(0,1.885,-9.29,8.22,3.87,.28,heart);
  for(const s of sides){
    bar(s*4.03,1.922,-5.29,.27,3.938,8.29,0x995032,0,finish.planks);
    bar(s*3.31,1.926,-1.22,1.44,3.88,.29,0xc37436,0,finish.planks);
    bar(s*2.39,peak-2.39*pitch,-5.29,4.91*slope,.263,9.788,heart,-s*angle);
    for(const x of [2.578,4.041])beam(s*x,2.142,-1.047,.44,3.455,.475,0,0x693721);
    bar(3.31*s,1.794,-1.015,1.04,1.255,.132,0xffbc42);
    if(s>0)for(const z of [-1.22,-9.29]){
      for(const t of sides)tri(a,[-4.24*t,3.58,z+t*.135],[4.24*t,3.58,z+t*.135],[0,peak,z+t*.135],red);
      beam(0,3.643,z,8.783,.394,.469,0,heart);
    }
    bar(s*2.173,.55,-7.172,1.94,.995,1.37,heart);
    bar(s*2.173,1.035,-7.172,2.13,.161,1.533,oak);
    if(s>0)for(const u of [1.84,2.86])bar(u,1.5,-7.323,.208,.967,.229,iron);
    for(const x of [2.578,4.041])bar(s*x,.305,-1.046,.559,.622,.588,0x897171,0,finish.stone);
  }
  tier(start,0);
  const skyline=a.vertexCount-start;
  bar(0,peak+.166,-5.25,.363,.311,10.177,iron);
  loft(a,[ring('y',[0,6.091,-.302],.159,.159,5),ring('y',[0,6.371,-.302],.274,.235,5)],
    (_,normal)=>normal.y>0?gold:brass,{capEnd:[0,6.796,-.302],capStart:true});
  plate(0,6.094,-.251,.311,.242,.431);
  beam(0,3.511,-.785,5.146,.906,.349,0,heart);
  sign(f,p.name,0,3.528,-.541,4.448);
  pennon(a,kit,0,5.563,-.247,1.116);
  for(const s of sides){
    for(const y of [1.161,2.456])beam(3.31*s,y,-.95,1.128,.117,.237);
    b(s*3.31,1.823,-.927,1.014,1.186,.054,glow);
    bar(s*3.31,1.824,-.869,.084,1.246,.087,heart);
    bar(s*3.31,1.832,-.869,1.022,.088,.088,heart);
    beam(1.51*s,4.347,-1.026,.172,1.489,.212,0,heart);
    beam(1.865*s,4.203,-1.022,1.217,.169,.196,s*.901,heart);
    bar(s*2.41,peak-1.149,-.392,5.474,.102,.147,brass,-s*angle,finish.brass);
    bar(s*2.21,.46,-4.37,.825,.876,2.332,heart);
  }
  tier(start+skyline,0);
  let n=a.vertexCount;
  for(const s of sides){
    const r=-s*angle;
    for(const z of [-.484,-10.091]){
      beam(2.403*s,peak-1.311,z,5.493,.338,.422,r,heart);
      beam(2.403*s,peak-1.219,z+.134,5.462,.233,.254,r,oak);
      bar(2.403*s,peak-1.103,z+.197,5.477,.06,.158,brass,r,finish.brass);
    }
    for(const x of [2.578,4.041]){
      stone(x*s,.147,-1.032,.738,.441,.821,x>3?1:2);
      stone(x*s,.536,-1.032,.678,.372,.726,x>3?2:3);
      for(const y of [.782,2.542,3.497])plate(x*s,y,-1.047,.52,.175,.556);
      beam(s*(x-.446),3.133,-1.015,1.358,.198,.249,s*.814);
    }
    beam(s*4.11,3.614,-5.292,.293,.278,9.51,0,heart);
    for(let i=0;i<5;i++){
      const z=-1.349-i*1.969;
      bar(s*4.035,1.937,z,.461,3.87,.205,heart);
      bar(s*4.023,.269,z,.568,.57,.457,0x857277,0,finish.stone);
      bar(s*4.065,3.34,z,.49,.167,.24,brass,0,finish.brass);
      if(i<4){
        b(s*4.19,2.061,z-.988,.071,1.268,1.094,glow);
        for(const u of [-.58,0,.58])bar(s*4.231,2.061,z-.988+u,.11,1.39,.088,heart);
        for(const u of [-.66,0,.66])bar(s*4.231,2.061+u,z-.988,.126,.097,1.317,heart);
      }
    }
    for(let j=0;j<6;j++){
      const x=.424+.803*j;
      b(x*s,peak-x*pitch+.196,-.326,1.063,.213,.789,slate[j%5],r-s*.117,shingle(j%4,s),0,finish.roof);
      bar(x*s,peak-x*pitch+.287,-.004,1.026,.073,.091,brass,r-s*.117,finish.brass);
    }
    // Back wall truss and continuous roof ledgers tie both end frames together.
    beam(s*2.305,4.256,-9.485,2.582,.197,.169,-s*.507,heart);
    beam(s*1.29,4.518,-9.473,.241,1.618,.202,0,heart);
    for(const z of [-2.82,-4.88,-7.38]){
      beam(s*2,4.721,z,4.535,.213,.247,r,0x723926);
      beam(s*3.34,3.366,z,1.584,.171,.192,s*.792);
    }
    for(const x of [1.06,2.03,3.114])bar(s*x,1.988,-9.282,.204,3.989,.438,oak);
  }
  for(const s of sides){
    plate(s*2.264,3.522,-.522,.14,.822,.177);
    for(const y of [3.119,3.931])plate(s*2.264,y,-.427,.29,.219,.156);
  }
  pennon(a,kit,0,3.62,-8.961,1.276);
  for(let j=0;j<19;j++)bar(0,.041,-5.29+(j-9)*.438,8.048,.039,.428,j%2?oak:0xaa6238);
  bar(0,.069,-4.63,2.17,.014,6.412,0x942032,0,finish.cloth);
  for(const s of sides){
    bar(.972*s,.079,-4.63,.042,.006,6.391,gold,0,finish.cloth);
    bar(0,.079,-4.63+3.117*s,1.99,.006,.047,gold,0,finish.cloth);
  }
  const cog=a.vertexCount;
  rim(a,0,0,0,.336,.182,.009,gold,.002,16);
  for(let i=0;i<10;i++)bar(.357*Math.cos(i*pi/5),.357*Math.sin(i*pi/5),0,.132,.121,.009,gold,i*pi/5);
  for(let i=cog*3;i<a.pos.length;i+=3){
    for(const v of [a.pos,a.nor]){const h=v[i+1];v[i+1]=v[i+2];v[i+2]=-h}
  }
  turn(cog,0,.086,-2.923);
  station();hoist();
  for(const s of sides){
    b(s*2.21,.893,-4.37,.947,.148,2.441,oak,0,hewn(2,1));
  }
  drawing(-3.489,1.118,-.254,-.242,true);
  for(const s of sides){
    beam(-3.489+.59*s,.668,-.319,.11,1.347,.146,.102*s);
    b(-3.489+.59*s,.646,-.689,.118,1.387,.129,heart,0,UNIT.box,.443);
  }
  barrel(3.38,-.544,.371,1.033);
  crate(4.129,0,-.264);crate(4.216,.784,-.393);
  tier(n,1);n=a.vertexCount;
  cabinets();
  // Spare stock above the benches, below the swing of the hoist.
  for(const s of sides){
    bar(2.414*s,1.231,-8.758,2.64,2.32,.613,heart);
    for(const y of [.5,1.372,2.181,2.973]){
      beam(s*2.431,y,-8.677,2.749,.139,.816,0,oak);
      for(const u of [1.23,3.59])plate(s*u,y,-8.256,.129,.147,.089);
    }
    for(const u of [1.23,3.59])beam(s*u,1.521,-8.683,.126,3.061,.637);
    for(let j=0;j<5;j++){
      const x=s*(1.593+.422*j);
      bar(x,1.754,-8.501,.393,.6,.488,j%2?oak:0x315057);
      bar(x,1.805,-8.24,.158,.059,.026,gold);
      for(let k=0;k<=j%3;k++)b(x,2.347+k*.184,-8.527,.187,.452,.187,j%2?0xb05a32:0x777381,0,UNIT.cyl,pi/2,finish.copper);
    }
    beam(2.29*s,2.033,-9.508,3.494,.188,.189,s*.794);
    if(s>0)for(const y of [.58,3.28])beam(0,y,-9.484,8.07,.176,.163,0,heart);
  }
  laurel(0,4.305,-.108,.397);
  for(const s of sides){
    for(const x of [2.578,4.041])for(const y of [.782,2.542,3.497])
      for(const t of sides)pin(s*x+.151*t,y,-.746,.069);
    for(const y of [3.119,3.931])pin(s*2.264,y,-.321);
    for(let j=0;j<6;j++){
      const x=.438+j*.786;
      bar(s*x,peak-x*pitch+.241,.109,1.011,.069,.085,gold,-s*(angle+.098),finish.brass);
    }
    plate(s*4.694,3.589,-.247,.368,.344,.584);
    pin(s*4.697,3.585,.069);
    for(let j=0;j<6;j++)for(let i=1;i<=9;i++){
      const x=.424+.803*j,k=Math.sin(i*3.65+j*7.31+s);
      b(x*s,peak-x*pitch+.188+.023*k,-.447-i*1.018,1.064,.177,1.075,
        slate[(j*3+i+(s+1))%5],-s*(angle+.113+.024*k),shake(i+j,s),.024*k,finish.roof);
    }
    for(let j=0;j<7;j++){
      const z=-.864-j*1.432;
      bar(s*4.449,3.521,z,.865,.153,.154,oak,-s*angle);
      plate(s*4.684,3.598,z,.313,.084,.184);
    }
    for(let j=0;j<4;j++)stone(s*4.039,.199,-2.303-j*1.969,.46,.457,1.853,j);
    for(let j=0;j<5;j++)stone(s*(.478+j*.936),.171,-9.31,.942,.454,.398,j);
    garden(s*3.954,.073,-.754,.581,4);
    for(let j=0;j<3;j++)stone(s*(.475+j*.909),-.048,-.884,.937,.174,.581,j);
  }
  for(let j=0;j<17;j++)bar((j-8)*.465,1.89,-9.112,.452,3.672,.109,j%2?0x693722:0x80442d);
  for(let i=0;i<7;i++)plate(0,6.153,-.939-i*1.376,.44,.131,1.323,i%2?iron:0x564052);
  const spare=a.vertexCount;
  gear(art,{radius:.462,bore:.29,teeth:12,spokes:5,thickness:.119,hub:.092,hubDepth:.156,
    bevel:.015,toothWidth:.53,spokeWidth:.074,seed:3,reinforced:true});
  turn(spare,-2.865,.448,.149,-.263);
  for(let i=0;i<4;i++){
    const start=a.vertexCount;
    rim(a,0,0,0,.244,.175,.068,0xd89950,.009,12);
    for(let j=start*3;j<a.pos.length;j+=3)for(const v of [a.pos,a.nor]){
      const h=v[j+1];v[j+1]=v[j+2];v[j+2]=-h;
    }
    turn(start,3.38,1.102+i*.064,-.544);
  }
  tier(n,2);
  if(a instanceof Architecture){
    a.occlude(true);
    a.indirect((x,y,z)=>{
      const interior=Math.min(1,Math.max(0,-z-1));
      const desk=Math.max(0,1-Math.abs(z+6.94)*.61);
      const entrance=falloff(Math.abs(x)-2.275,1.63)*falloff(z+.987,1.67)*falloff(y-2.41,1.69);
      const rear=falloff(x,2.91)*falloff(z+8.29,1.76)*falloff(y-2.71,1.91);
      return .41*entrance+.39*rear+.145+.23*interior+.26*desk+.19*Math.max(0,1-Math.abs(y-3.51))+.18*Math.max(0,y-5);
    });
    for(let i=0;i<a.pos.length;i+=3){
      const x=Math.abs(a.pos[i]),y=a.pos[i+1],z=a.pos[i+2];
      const pool=(u:number,v:number,d:number)=>Math.max(0,1-((x-u)**2+(y-v)**2+(z-d)**2)*.437)**2;
      const k=(.67+.33*Math.min(1,Math.max(0,y)*3))*(a.nor[i+1]<-.45?.636:1);
      const light=.58*pool(2.275,2.41,-.987)+.37*pool(0,2.71,-8.29)+.283*pool(2.05,1.891,-6.8);
      a.col[i]=a.col[i]*k+light*.32+.009;
      a.col[i+1]=a.col[i+1]*k+light*.132+.005;
      a.col[i+2]=a.col[i+2]*k+light*.039+.008;
    }
  }
  if(a instanceof YardHall)a.shadeYard();
  turn(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh(),g=mesh.geometry;
    yardWash(mesh);
    mesh.name='Ironwild Engineers Yard';
    let count=0;
    mesh.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,Math.min(count,skyline))};
    mesh.onAfterShadow=()=>g.setDrawRange(0,count);
    g.userData.skyline=skyline;
    g.userData.detailScale=.39;
    g.userData.lowDetailScale=.216;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
    for(const wheel of rotors()){
      wheel.position.applyAxisAngle(new T.Vector3(0,1,0),p.yaw).add(new T.Vector3(p.x,f.y0,p.z));
      wheel.rotation.y=p.yaw;
      w.world.scenery.add(wheel);
    }
  }
}

