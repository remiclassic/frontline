import type { CoachFinish } from '../core/ArtisanLook';
import type { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT } from '../world/Geo';
import { fin, loft, ring } from './creatures/Sculpt';

// Mounts share the carriage mesh, and have no corresponding colliders or stats.
// Every finish has a miniature on the motor pool's standard display coach.
const iron=0x302c38,oak=0x895330,brass=0xe3aa48,ivory=0xffedbe;
const sides=[-1,1];

function rack(a:GeoAcc,y:number,z:number) {
  for(let i=-2;i<=2;i++)a.box(i*.323,y,z,.294,.082,1.14,oak);
  for(const s of sides){
    a.box(.78*s,y+.117,z,.052,.25,1.15,iron);
    a.box(0,y+.117,z+.53*s,1.59,.11,.062,brass);
    const x=.31*s;
    a.box(x,y+.292,z,.565,.45,.81,s===1?0x8c6934:0x536744);
    for(const k of sides)a.box(x+.166*k,y+.292,z,.069,.49,.84,0x513524);
    a.prim(UNIT.cyl,x,y+.643,z,.28,.496,.28,s===1?0xa6362e:0xe1d3ab,0,0,Math.PI/2);
  }
}

function winch(a:GeoAcc,y:number,z:number) {
  a.prim(UNIT.cyl,0,y,z,.29,.78,.29,iron,0,0,Math.PI/2);
  for(let i=-3;i<=3;i++)a.prim(UNIT.cyl,.073*i,y,z,.348,.054,.348,0x786052,0,0,Math.PI/2);
  for(const s of sides) {
    a.box(s*.429,y-.112,z,.087,.44,.398,brass);
    a.prim(UNIT.cyl,s*.324,y,z,.472,.066,.472,0xf19926,0,0,Math.PI/2);
  }
  a.box(0,y-.16,z-.192,.058,.31,.064,iron).prim(UNIT.ico,0,y-.32,z-.192,.19,.213,.11,brass);
}

function fins(a:GeoAcc,x:number,y:number,z:number) {
  for(const s of sides)for(let i=0;i<4;i++) {
    const w=.36-.044*i;
    fin(a,[s*x,y,z+i*.126],[s*x,y,z+.23+i*.126],
      [s*(x+w),y+w,z+.51+i*.126],.082,i%2?0xd7e6ff:brass);
  }
}

export function addCoachDetails(a:GeoAcc,v:Vehicle,finish:CoachFinish) {
  const rover=v.type==='rover'&&v.variant==='standard';
  if(finish==='rack'){
    if(rover)rack(a,2.063,.083);
    if(v.type==='truck')rack(a,2.81,.68);
  }
  if(finish==='aviation'){
    if(rover)fins(a,.873,1.219,.38);
    if(v.variant==='plane')fins(a,4.658,2.78,-1.32);
    if(v.variant==='airship')fins(a,1.16,1.98,.47);
    if(v.type==='heli')fins(a,.72,2.04,5.22);
  }
  if(finish==='recovery'){
    if(rover)winch(a,.802,-2.193);
    if(v.variant==='recovery')winch(a,1.012,-2.988);
  }
  if(finish==='panels'&&(rover||v.type==='apc'||v.type==='tank')){
    const x=rover ? 1.018 : v.type==='tank'?2.06:1.58;
    const y=rover?1.04:1.26;
    for(const s of sides)for(let i=-2;i<=2;i++){
      const z=.19+i*(rover?.41:.76);
      a.box(s*x,y,z,.117,.397,rover?.36:.721,i%2?0x544659:0x6b6777,0,0,-s*.14);
      a.box(s*(x+.062),y+.142,z,.049,.058,rover?.36:.721,brass);
      a.prim(UNIT.ico,s*(x+.067),y-.008,z,.074,.186,.164,0xffb73e);
    }
  }
  if(finish==='tracks'&&(rover||v.type==='tank')){
    for(const s of sides)for(const d of sides)for(let i=-2;i<=2;i++){
      const x=rover?1.02:1.75;
      a.box(s*x,rover?1.037:1.218,d*(rover?1.34:2)+i*.215,.536,.112,.176,i%2?0x324663:0x94ddff);
    }
  }
  if(finish==='ambulance'&&(rover||v.type==='medic')){
    const y=rover?2.08:2.673;
    a.box(0,y,.11,1.91,.092,1.29,0xfff3ce);
    for(const s of sides){
      const x=s*.912;
      a.box(x,y-.303,.227,.111,.658,.765,ivory);
      a.box(x,y-.316,.227,.154,.53,.136,0x178578);
      a.box(x,y-.316,.227,.154,.136,.53,0x178578);
      a.prim(UNIT.cyl,x*.83,y+.117,-.378,.173,.177,.173,0x47ccdf);
    }
  }
  if(finish==='maritime'&&(rover||v.variant==='amphibian'||v.type==='boat')){
    for(const s of sides){
      const x=s*(rover?1.06:1.252),y=rover?1.06:1.3;
      a.prim(UNIT.cyl,x,y,.19,.283,2.386,.283,0x265269,Math.PI/2);
      for(const z of [-.846,.234,1.121])a.prim(UNIT.cyl,x,y,z,.319,.13,.319,ivory,Math.PI/2);
      for(let j=-2;j<=2;j++)a.prim(UNIT.ico,x,y+.17,j*.37,.156,.313,.475,0x59dbde,-.41);
    }
  }
  if(finish==='banner'&&v.spec.move==='ground'&&v.variant!=='train'){
    const x=v.spec.hx*.76,z=v.spec.hz*.83,y=v.spec.height-.48;
    a.prim(UNIT.cyl,x,y+.404,z,.057,2.08,.057,oak);
    a.prim(UNIT.ico,x,y+1.45,z,.135,.256,.135,brass);
    a.box(x,y+1.08,z+.43,.052,.556,.85,0x962a32);
    fin(a,[x,y+1.36,z+.81],[x,y+.8,z+.81],[x,y+.87,z+1.29],.052,0x962a32);
    for(const s of sides)loft(a,[ring('y',[x,y+.93,z+.44],.04,.039,6),
      ring('y',[x,y+1.102,z+.17*s+.44],.042,.039,6)],ivory,{capEnd:[x,y+1.27,z+.119*s+.44]});
  }
}
