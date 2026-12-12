import { GeoAcc, UNIT } from '../world/Geo';
import type { TeamDef } from '../config';
import type { VehicleType } from '../sim/Vehicle';
import { loft, ring, shade, quad, tri, type V3 } from './creatures/Sculpt';
import { CULTURE } from './creatures/Culture';

const iron = 0x333033, leather = 0x603925, brass = 0xc79749, glass = 0x415c65;

/** Bevel the tyre shoulders and recess the wheel centre. A single shared mesh
 * per size rotates with the existing suspension. */
export function carriageWheel(d: number, width: number) {
  const a = new GeoAcc(), h = width/2, r = d/2;
  const slice = (x: number, k: number) => ring('x',[x,0,0],k*r,k*r,12);
  loft(a, [slice(-h,0.84),slice(-h*0.67,1),slice(h*0.67,1),slice(h,0.84)],
    (c,n) => Math.abs(n.x)>0.1 ? 0x312e2a : 0x211f20, {capStart:true,capEnd:true});
  a.prim(UNIT.cyl,0,0,0,d*0.54,width+0.018,d*0.54,0x826338,0,0,Math.PI/2)
    .prim(UNIT.cyl,0,0,0,d*0.42,width+0.026,d*0.42,iron,0,0,Math.PI/2)
    .prim(UNIT.cyl6,0,0,0,d*0.22,width+0.07,d*0.22,brass,0,0,Math.PI/2);
  // Off-axis bronze spokes and rubber shoulder blocks reveal actual wheel rotation.
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const theta=i*Math.PI/3;
    const p=(angle:number,radius:number,x:number):V3=>[x*s,Math.cos(angle)*r*radius,Math.sin(angle)*r*radius*s];
    quad(a,p(theta-.16,.18,h+.023),p(theta-.075,.49,h+.018),p(theta+.075,.49,h+.018),p(theta+.16,.18,h+.023),i%2?0xaf8044:0x865d36);
    tri(a,p(theta,.85,h+.001),p(theta+.04,.63,h+.002),p(theta-.16,.76,h+.003),0x4b4336);
  }
  return a.build();
}

/** Panels and fittings are baked into each existing chassis, including the
 * markings. The team stripe and player-selected paint remain independent. */
export function coachwork(a: GeoAcc, type: VehicleType, team: TeamDef) {
  const house = CULTURE[team.faction], paint = team.vehicle;
  const sides = [-1,1];
  const escutcheon = (x: number,y: number,z: number,size: number) => {
    for (const s of sides) {
      a.box(s*x,y,z,0.055,size,size,house.primary,Math.PI/4);
      a.box(s*(x+0.032),y,z,0.026,size*0.63,size*0.63,house.trim,Math.PI/4);
      a.box(s*(x+0.049),y,z,0.017,size*0.47,size*0.24,house.primaryD);
    }
  };
  const locker = (x: number,y: number,z: number,w: number,d: number) => {
    a.box(x,y,z,w,0.32,d,0x875735).box(x,y+0.158,z,w+0.03,0.06,d+0.04,0xaf7847);
    for (const s of sides) a.box(x+s*w*0.33,y,z,0.052,0.39,d+0.063,iron);
    a.box(x,y+0.052,z+d/2+0.025,0.105,0.14,0.04,brass);
  };
  if (type === 'truck' || type === 'medic' || type === 'rover') {
    const truck = type === 'truck', small = type === 'rover';
    const nose = small ? -2.12 : truck ? -3.66 : -3.25;
    const lamp = small ? 0.86 : truck ? 1.2 : 1.15;
    const dx = small ? 0.6 : truck ? 0.75 : 0.72;
    a.box(0,lamp,nose+0.013,dx*1.25,0.4,0.09,iron);
    for (let i=-3;i<=3;i++) a.box(i*dx*0.158,lamp,nose-0.04,0.039,0.35,0.024,i===0?brass:0x79654a);
    for (const s of sides) {
      a.prim(UNIT.cyl,s*dx,lamp,nose,0.38,0.145,0.38,brass,Math.PI/2)
        .prim(UNIT.cyl,s*dx,lamp,nose-0.078,0.304,0.05,0.304,0xffdf9b,Math.PI/2);
      if (small) {
        a.box(s*0.88,1.45,-0.72,0.074,0.8,0.09,iron,-0.25);
        a.box(s*1.02,0.99,-1.36,0.49,0.085,1.18,paint);
        a.box(s*1.02,0.99,1.36,0.49,0.085,1.18,paint);
        continue;
      }
      const x = truck ? 1.15 : 1.1, z = truck ? -2.35 : -1.95;
      a.box(s*x,1.44,z,0.064,0.78,1.45,truck ? shade(paint,0.79) : 0xb5b39d)
        .box(s*(x+0.016),1.894,z,0.055,0.52,1.23,glass)
        .box(s*(x+0.066),1.54,z+0.46,0.055,0.065,0.24,brass)
        .box(s*(x+0.14),0.66,z+0.68,0.34,0.11,0.86,iron)
        .box(s*(x+0.13),1.93,z-0.65,0.34,0.049,0.055,iron)
        .box(s*(x+0.3),1.86,z-0.65,0.105,0.26,0.16,iron)
        .box(s*(x-0.06),1.134,z-0.03,0.71,0.15,1.48,truck ? paint : 0xb5b39d);
    }
    if (small) {
      locker(0.25,1.29,1.67,0.86,0.58);
      escutcheon(0.98,1,0.18,0.24);
      return;
    }
    const cab = truck ? -2.35 : -1.95;
    a.box(0,2.264,cab-0.03,2.39,0.11,1.97,truck ? shade(paint,1.1) : 0xd7c8a7)
      .box(0,1.968,truck?-3.28:-2.84,0.062,0.61,0.056,iron,-0.18);
    escutcheon(truck ? 1.2 : 1.15,1.421,cab,0.34);
    if (truck) {
      const section = (z: number,w: number,h: number): V3[] =>
        [[-w,2.16,z],[-w,2.65,z],[-0.94,h-0.08,z],[0,h,z],[0.94,h-0.08,z],[w,2.65,z],[w,2.16,z]];
      const stations = [-1.05,-0.53,0,0.6,1.15,1.7,2.26,2.81,3.35];
      loft(a,stations.map((z,i)=>section(z,i%2 ? 1.24:1.27,i%2 ? 2.93:3.02)),
        (_c,n)=>n.y>0.7 ? shade(team.truck,1.16) : team.truck,{open:true});
      for (const s of sides) {
        for (let i=0;i<stations.length;i+=2) a.box(s*1.26,1.99,stations[i],0.086,1.34,0.08,leather);
        a.box(s*1.268,1.14,1.15,0.1,0.15,4.48,0x815733);
      }
      a.box(0,1.64,3.34,2.46,0.75,0.1,0x816043);
      for (const x of [-0.89,0,0.89]) a.box(x,1.65,3.41,0.086,0.79,0.05,iron);
    } else {
      for (const x of [-1,0,1]) a.box(x,1.75,2.79,0.065,1.7,0.064,0x868477);
      a.box(0,2.64,0.85,2.4,0.124,3.95,0xcab896);
    }
  } else if (type === 'atv') {
    locker(0,1.057,0.97,0.73,0.51);
    for (const s of sides) a.box(s*0.363,1.14,-0.5,0.21,0.086,0.09,leather);
  } else if (type === 'heli') {
    for (const s of sides) {
      a.box(s*1.129,1.67,0.21,0.055,1.1,1.54,paint)
        .box(s*1.165,1.87,0.21,0.04,0.58,1.32,glass)
        .box(s*1.18,1.46,-0.29,0.045,0.07,0.3,brass);
    }
    escutcheon(1.113,1.62,1.51,0.61);
    for (const z of [4.54,4.8]) a.box(0,2,z,0.54,0.54,0.12,house.primary);
  } else if (type === 'boat') {
    for (const s of sides) {
      a.box(s*1.227,0.81,0.29,0.163,0.09,5.93,0xa06c42);
      a.box(s*0.865,1.56,0.88,0.06,0.51,1.54,glass);
      a.prim(UNIT.cyl,s*1.3,0.5,0.92,0.54,0.14,0.54,0xbe5b29,0,0,Math.PI/2);
    }
    locker(0.41,0.956,2.55,0.93,0.72);
  } else {
    const tank = type === 'tank', x = tank ? 1.65 : 1.53;
    for (const side of sides) {
      a.box(side*x,tank?1.18:1.31,0,0.72,0.11,tank?7.15:5.61,shade(paint,0.82));
      for (const z of [-1.82,0,1.82]) {
        a.box(side*x,1.314,z,0.66,0.155,1.72,paint);
        a.box(side*(x+0.33),1.311,z,0.054,0.101,1.3,house.primary);
      }
      locker(side*0.82,tank?1.69:1.97,2.21,0.84,0.68);
    }
    if (!tank) {
      a.box(0,1,3.09,1.31,0.82,0.06,shade(paint,0.77));
      for (const x of [-0.49,0.49]) a.box(x,1,3.14,0.083,0.86,0.06,brass);
    }
  }
  return;
}

// Each row is one coachbuilder's cross-section along the length of the hull.
// Shoulders catch the light, lower panels sit in the shadow of the sill.
type Station = [z:number, y:number, width:number, height:number];
export function shell(a:GeoAcc, colour:number, rows:Station[], x=0) {
  const sections=rows.map(([z,y,w,h]):V3[]=>[
    [x-w*.7,y+h,z],[x+w*.7,y+h,z],[x+w,y+h*.52,z],[x+w,y-h*.42,z],
    [x+w*.62,y-h,z],[x-w*.62,y-h,z],[x-w,y-h*.42,z],[x-w,y+h*.52,z]
  ]);
  loft(a,sections,(_,n)=>shade(colour,n.y>.95?1.08:n.y>.2?1.035:n.y<-.2?.61:.92),{capStart:true,capEnd:true});
}

export function fittings(a:GeoAcc,id:string,team:TeamDef){
  const paint=team.vehicle, house=CULTURE[team.faction], trim=house.trim, cloth=house.primary;
  const lamp=(x:number,y:number,z:number,d:number)=>{
    a.prim(UNIT.cyl,x,y,z,d,.16,d,brass,Math.PI/2)
      .prim(UNIT.cyl,x,y,z-.09,d*.72,.045,d*.72,0xffe6a0,Math.PI/2);
  };
  const mudguard=(x:number,z:number,r:number,w:number,tone:number)=>{
    // Rolled upper strip and dark turned-under lip. Wheel and guard stay independent.
    const s=Math.sign(x);
    const sections:V3[][]=[];
    for(let i=-2;i<=2;i++){
      const u=0.63*i, y=r+Math.cos(u)*r*1.18, dz=z+Math.sin(u)*r*1.33;
      sections.push([[x-w*s,y,dz],[x+w*s*.76,y,dz],[x+w*s,y-.05,dz],[x+w*s,y-.12,dz]]);
    }
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const p=sections[s>0?i:i+1],q=sections[s>0?i+1:i];
      quad(a,p[j],q[j],q[j+1],p[j+1],j===1?shade(tone,1.12):j===2?shade(tone,.66):tone);
    }
  };
  // Low vaulted cabin profiles with a highlight along the front visor.
  const crown=(y:number,z:number,w:number,d:number,paint:number)=>{
    shell(a,paint,[[z-d,y,w*.93,.05],[z-d*.72,y+.03,w,.115],[z+d*.75,y+.03,w,.115],[z+d,y,w*.96,.056]]);
    a.box(0,y-.025,z-d,1.79*w,.046,.066,brass);
  };
  if(id==='truck'||id==='medic'||id==='recovery'){
    const truck=id==='truck',med=id==='medic',body=med?0xe1d8be:paint;
    const cab=truck?-2.35:med?-1.95:-1.47;
    crown(2.30,cab,1.23,1.04,body);
    const front=truck?-3.62:med?-3.2:-2.79, y=truck?1.44:med?1.38:1.74;
    shell(a,body,[[front,y-.06,.96,.085],[front+.2,y,1.06,.12],[front+.5,y+.012,1.06,.13]]);
    a.box(0,truck?1.96:med?1.93:1.99,truck?-3.322:med?-2.91:-2.34,.06,.62,.056,brass,-.1);
    if(med)crown(2.66,.85,1.22,1.97,0xf2e3c7);
  }
  if(id==='rover'){
    shell(a,paint,[[-2.08,.98,.79,.145],[-1.84,1,.935,.19],[-.76,1,.945,.22]]);
    a.box(0,1.196,-1.45,.205,.044,1.23,cloth,.063);
    a.box(0,1.52,-.78,.053,.78,.055,brass,-.25);
    crown(2.03,.11,.99,.73,team.truck);
    for(const x of [-.45,.45]) a.box(x,1.51,.116,.48,.25,.14,leather,-.18).box(x,1.65,.125,.39,.132,.16,0x805534);
  }
  if(id==='atv') shell(a,cloth,[[-1.16,.87,.28,.12],[-.84,.92,.438,.165],[-.38,.94,.305,.135]]);
  if(id==='boat')crown(2.088,.94,1.05,1.18,paint);
  if(id==='amphibian')crown(1.763,-.88,1.08,.91,team.truck);
  if(id==='airship')shell(a,leather,[[-3.28,.86,.24,.19],[-2.44,.72,1.29,.59],[2.35,.72,1.29,.59],[3,.82,.49,.26]]);
  if(id==='plane')shell(a,glass,[[-1.18,1.98,.36,.09],[-.66,2.06,.49,.322],[.33,2.02,.47,.29],[.72,1.95,.27,.16]]);
  if(id==='train')crown(3.636,1.99,1.47,2.09,paint);
  if(id==='sidecar'){
    mudguard(-.45,-1,.4,.154,paint);
    mudguard(.94,.45,.4,.166,paint);
    shell(a,leather,[[-.01,.9,.19,.061],[.43,.898,.254,.096],[.78,.903,.213,.063]],-.45);
  }
  if(id==='airship'){
    const profiles=[[-6.77,.035],[-6.13,.42],[-4.5,.76],[-2,.97],[0,1],[2,.97],[4.5,.76],[6.13,.42],[6.77,.035]];
    loft(a,profiles.map(([z,r])=>ring('z',[0,5.42,z],2.74*r,2.5*r,16)),(p,n)=>{
      const belt=Math.abs(p.y-5.42);
      return belt<.91 ? cloth : shade(belt<1.68?0xe6bb70:0xffe1a5,n.y<0?.76:1);
    },{capStart:true,capEnd:true});
    for(const z of [-4.5,-2,2,4.5]){
      const k=Math.abs(z)===2?.97:.76;
      loft(a,[-.07,.07].map(d=>ring('z',[0,5.42,z+d],2.82*k,2.58*k,16)),brass);
    }
    a.prim(UNIT.cyl,0,5.42,-6.53,1.79,.27,1.79,brass,Math.PI/2);
    lamp(0,5.42,-6.71,.72);
  }
  if(id==='plane'){
    shell(a,cloth,[[-2.68,1.36,.63,.63],[-1.48,1.36,.71,.69],[.4,1.36,.58,.57],[2.94,1.52,.21,.25]]);
    a.prim(UNIT.cyl,0,1.36,-2.66,1.36,.33,1.36,iron,Math.PI/2)
      .prim(UNIT.cyl,0,1.36,-2.82,1.39,.08,1.39,trim,Math.PI/2);
  }
  if(id==='train'){
    lamp(0,2,-4,.91);
    a.prim(UNIT.cyl,0,2.99,-1.6,.68,.64,.68,brass)
      .prim(UNIT.cyl,0,3.29,-1.6,.78,.13,.78,iron);
    for(let i=-4;i<=4;i++)a.box(i*.3,.6,-4.24,.13,.85,.14,brass,.53);
  }
  if(id==='recovery'||id==='atv'){
    const scale=id==='atv'?.42:1,y=1.32*scale+(scale===1?0:.16),z=scale===1?-2.89:-1.14;
    a.box(0,y,z,1.26*scale,.66*scale,.13,iron);
    for(let i=-3;i<=3;i++)a.box(i*.16*scale,y,z-.076,.048,.54*scale,.042,brass);
    if(scale===1)a.box(0,.84,-2.95,2.51,.21,.3,iron);
  }
  for(const s of [-1,1]){
    if(id==='truck'||id==='medic'||id==='recovery'){
      const med=id==='medic';
      for(const z of med?[-2,1.9]:id==='truck'?[-2.5,1,2.4]:[-1.95,.94,2.2])
        mudguard(s*1.206,z,.53,.315,med?0xcab891:paint);
      const z=id==='truck'?-2.59:med?-2.19:-1.87;
      a.box(s*1.11,1.31,z,.22,.12,.93,iron);
      if(id==='truck')for(const k of [-.53,.6,1.7,2.81]){
        a.box(s*1.28,2.21,k,.06,.92,.069,team.truck,.73);
        a.box(s*1.28,2.21,k,.06,.92,.069,team.truck,-.73);
      }
    }
    const crest=(x:number,y:number,z:number,d:number)=>{
      a.box(x*s,y,z,.06,d,d,trim,Math.PI/4).box((x+.04)*s,y,z,.05,d*.77,d*.77,cloth,Math.PI/4)
        .box((x+.074)*s,y,z,.03,d*.32,d*.32,trim,Math.PI/4);
    };
    switch(id){
      case 'airship':
        for(const z of [-1.5,0,1.5]) a.box(s*1.28,.52,z,.09,.54,.085,brass);
        a.box(s*1.22,2.49,0,.077,.074,4.24,leather);
        crest(2.76,5.42,0,1.17);
        a.box(s*1.24,.75,0,.08,.2,5.45,cloth);
        break;
      case 'plane':
        for(const y of [1.11,2.79]) shell(a,cloth,[[-1.67,y,.19,.05],[-1.42,y,.4,.11],[-.25,y,.416,.093],[-.035,y,.24,.04]],s*4.39);
        a.box(s*.466,2.128,-.67,.066,.489,.073,brass);
        for(const h of [1.11,2.79])for(const x of [1.6,2.6,3.6])a.box(s*x,h,-.87,.052,.168,1.58,brass);
        a.box(s*2.2,1.95,-1.34,.04,3.19,.04,leather,0,0,s*1.03);
        crest(.51,1.44,.87,.48);
        break;
      case 'train':
        a.box(s*1.32,.59,-.04,.088,.13,6.38,brass);
        a.box(s*.78,1.77,-1.94,.077,.091,3.81,brass);
        crest(1.29,2,1.83,.83);
        a.box(s*1.26,2.59,1.94,.1,.1,4.01,brass).box(s*1.27,1.42,1.94,.1,.11,3.96,cloth);
        lamp(s*1.08,1.16,-4.09,.39);
        break;
      case 'sidecar':
        a.box(.45+s*.33,.99,-.44,.05,.36,.07,brass,.4);
        a.prim(UNIT.cyl,-.45+s*.19,.56,.12,.4,.16,.4,brass,0,0,Math.PI/2);
        if(s===1){crest(.88,.63,-.28,.24);lamp(-.45,1,-1.04,.33)}
        break;
      case 'recovery':
        crest(1.15,1.31,-1.57,.42);
        a.box(s*1.07,1.96,-2.23,.13,.72,.11,paint).box(s*1.1,1.96,-1.05,.1,.7,.1,paint);
        for(const z of [.31,1.2,2.1])a.box(s*1.16,1.41,z,.07,.48,.074,iron);
        lamp(.86*s,1.32,-2.94,.36);
        break;
      case 'amphibian':
        for(const z of [-1.55,0,1.55])mudguard(1.14*s,z,.445,.21,paint);
        a.box(1.02*s,1.51,-1.56,.12,.51,.14,paint).box(.49*s,1.21,-2.45,.07,.17,.53,iron,.4);
        a.prim(UNIT.cyl,1.22*s,1.25,.43,.63,.12,.63,0xcc5927,0,0,Math.PI/2);
        a.prim(UNIT.cyl,1.24*s,1.25,.43,.34,.128,.34,paint,0,0,Math.PI/2);
        break;
      case 'tank':case 'apc':{
        const tracked=id==='tank',x=tracked?2.03:1.88;
        if(!tracked) for(const z of [-2.1,0,2.1])mudguard(1.546*s,z,.57,.34,paint);
        else for(let z=-2.8;z<2.81;z+=1.12)a.prim(UNIT.cyl6,s*2.036,.52,z,.34,.093,.34,brass,0,0,Math.PI/2);
        for(let i=0;i<5;i++)a.box(s*.98,tracked?1.565:1.838,1.16+i*.142,.73,.057,.07,iron);
        for(const z of [-1.82,0,1.82]){
          a.box(x*s,1.18,z,.09,.41,1.65,paint,-.03,0,s*.15)
            .box(x*s,1.39,z,.12,.06,1.55,brass);
        }
        crest(x+.06,1.16,0,.31);
        lamp(s*1.19,1.28,tracked?-3.75:-3.29,.32);
        break;
      }
      case 'truck':case 'medic':{
        const med=id==='medic',x=med?1.19:1.23;
        for(const z of med?[-.92,2.64]:[-1,3.25])a.box(x*s,1.84,z,.085,1.54,.13,leather);
        a.box(s*x,1.23,med?.85:1.14,.082,.084,med?3.82:4.33,brass);
        if(med)for(const z of [-.35,2.04])a.box(x*s,2.25,z,.09,.35,.73,glass);
        for(const z of med?[-2,1.9]:[-2.5,1,2.4])a.box(x*s,1.13,z,.49,.12,1.26,med?0xc8b793:paint);
        break;
      }
      case 'rover':
        for(const z of [-1.35,1.35])mudguard(s*1.045,z,.47,.28,paint);
        a.box(s*.92,1.46,.97,.08,.93,.08,iron).box(s*1.12,.64,0,.36,.12,1.25,iron);
        for(const z of [-1.34,1.34])a.box(s*1.06,.92,z,.5,.09,1.18,brass);
        break;
      case 'atv':
        for(const z of [-.82,.82])mudguard(s*.663,z,.37,.222,cloth);
        lamp(s*.31,.94,-1.15,.23);
        for(const z of [-.82,.82])a.box(s*.65,.82,z,.43,.105,.67,cloth).box(s*.65,.83,z,.065,.13,.7,brass);
        break;
      case 'heli':
        for(const z of [-.08,.58,1.24])a.box(s*1.193,1.859,z,.057,.69,.063,iron);
        a.box(s*.58,2.16,-2.975,.069,.064,1.51,brass,.588);
        a.prim(UNIT.cyl,s*.78,2.79,.08,.68,2.26,.68,paint,Math.PI/2)
          .prim(UNIT.cyl,s*.78,2.79,-1.06,.56,.08,.56,iron,Math.PI/2);
        a.box(s*.97,1.74,-2.88,.09,.11,1.26,brass);
        break;
      case 'boat':
        for(const z of [-2.44,-1.33,-.3,.89,2.11,2.94])a.box(s*1.19,.92,z,.052,.305,.052,brass);
        a.prim(UNIT.cyl,s*1.393,.5,.92,.314,.063,.314,iron,0,0,Math.PI/2);
        for(const z of [.28,1.07,1.66])a.box(s*.91,1.55,z,.085,.74,.08,leather);
        a.box(s*.89,2.04,.96,.13,.16,2.1,brass).box(s*.81,2.44,1.51,.09,.95,.1,iron);
        if(s===1)a.box(0,2.91,1.51,1.74,.09,.1,iron).box(0,3.15,1.51,.82,.26,.24,cloth);
    }
  }
}
