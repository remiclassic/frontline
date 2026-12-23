import { GeoAcc, UNIT } from '../world/Geo';
import type { TeamDef } from '../config';
import type { VehicleType } from '../sim/Vehicle';
import { loft, ring, shade, quad, type V3 } from './creatures/Sculpt';
import { envelope, fleetDetails } from './FleetDetails';
import { CULTURE } from './creatures/Culture';

const iron = 0x333033, leather = 0x603925, brass = 0xc79749, oak = 0x815733;

/** Bevel the tyre shoulders and recess the wheel centre. A single shared mesh
 * per size rotates with the existing suspension. */
export function carriageWheel(d: number, width: number) {
  const a = new GeoAcc(), h = width/2, r = d/2;
  // The tread tops define the rolling radius. Rail wheels keep a continuous tyre.
  const rail = width/d < .23, segments = 20;
  const slice = (x:number,k:number) => ring('x',[x,0,0],k*r,k*r,segments);
  const shoulder = (side:number) => [
    slice(side*h*1.002,.54), slice(side*h,.81), slice(side*h*.82,rail ? 1 : .94)
  ];
  loft(a,[...shoulder(-1),...shoulder(1).reverse()],
    (_,n)=>Math.abs(n.x)>.9 ? 0x393437 : 0x242126);
  if (!rail) for(let i=0;i<segments;i++){
    const angle=i*2*Math.PI/segments;
    const block=(radius:number,halfAngle:number,w:number):V3[]=>{
      const point=(side:number,t:number):V3=>[side*h*w,r*radius*Math.cos(t),r*radius*Math.sin(t)];
      return [point(-1,angle-halfAngle),point(1,angle-halfAngle),
        point(1,angle+halfAngle),point(-1,angle+halfAngle)];
    };
    loft(a,[block(.89,.15,.92),block(1,.115,.76)],i%2 ? 0x353136 : 0x302c30,{capEnd:true});
  }
  for(const side of [-1,1]){
    // Rolled bronze lip, dished centre and hexagonal axle nut.
    const rim=(x:number,k:number)=>slice(side*h*x,k);
    loft(a,[rim(.91,.57),rim(1.025,.55),rim(1.04,.48),rim(.72,.405),rim(.73,.19)],
      (p)=>Math.abs(p.x)>h*.98 ? 0xbb8a48 : Math.hypot(p.y,p.z)>r*.4 ? 0x795332 : iron);
    a.prim(UNIT.cyl6,side*h*.84,0,0,d*.235,h*.55,d*.235,brass,0,0,Math.PI/2);
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3, y=r*.31*Math.cos(t), z=r*.31*Math.sin(t);
      a.prim(UNIT.cyl6,side*h*.77,y,z,d*.055,h*.14,d*.055,0xad8654,0,0,Math.PI/2);
    }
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
    const body = type==='medic' ? 0xe1d8be : paint;
    shell(a,body,[[nose-.035,lamp,dx+.23,.275],[nose+.17,lamp,dx+.32,.32]]);
    a.box(0,lamp,nose-.046,dx*1.36,.5,.035,0x1e1c20);
    for(let i=-4;i<=4;i++) a.box(i*dx*.163,lamp,nose-.067,.039,.51,.028,body);
    for (const s of sides) {
      const xLamp=s*dx;
      a.prim(UNIT.cyl,xLamp,lamp,nose-.06,.396,.14,.396,iron,Math.PI/2)
        .prim(UNIT.cyl,xLamp,lamp,nose-.13,.32,.033,.32,brass,Math.PI/2)
        .prim(UNIT.cyl,xLamp,lamp,nose-.15,.274,.04,.274,0xffdf9b,Math.PI/2)
        .prim(UNIT.cyl6,xLamp*.77,lamp-.186,nose-.141,.092,.085,.092,0xe85023,Math.PI/2);
      if (small) continue;
      const x = truck ? 1.15 : 1.1, z = truck ? -2.35 : -1.95;
      a.box(s*x,1.76,z-.72,.099,1.74,.108,truck ? paint : 0xb5b39d)
        .box(s*x,1.76,z+.74,.099,1.74,.108,truck ? paint : 0xb5b39d)
        .box(s*(x+0.14),0.66,z+0.68,0.34,0.11,0.86,iron)
        .box(s*(x+0.13),1.93,z-0.65,0.34,0.049,0.055,iron)
        .box(s*(x+0.3),1.86,z-0.65,0.105,0.26,0.16,iron)
        .box(s*(x-0.06),1.134,z-0.03,0.71,0.15,1.48,truck ? paint : 0xb5b39d);
    }
    if (small) {
      locker(0,1.26,1.74,0.74,0.51);
      escutcheon(0.98,1,0.18,0.24);
      return;
    }
    const cab = truck ? -2.35 : -1.95;
    a.box(0,1.23,cab+.74,2.27,.65,.092,truck ? shade(paint,1.1) : 0xe4e6e1);
    a.box(0,1.26,cab-.72,2.27,.65,.092,truck ? paint : 0xe4e6e1);
    if (truck) {
      // Gather the canvas over the front lockers. From chase height both
      // rows of passengers and the centre aisle remain visible.
      shell(a,team.truck,[[-1.11,2.82,1.25,.08],[-.72,2.88,1.26,.115],[-.18,2.8,1.25,.069]]);
      a.prim(UNIT.cyl,0,2.795,-.18,.253,2.52,.253,shade(team.truck,1.19),0,0,Math.PI/2);
      for (const s of sides) {
        for (const z of [-1.01,1.35,3.25]) {
          a.box(s*1.204,2.102,z,.076,1.431,.074,leather);
          a.box(s*1.204,2.725,z,.102,.105,.121,brass);
        }
        a.box(s*1.204,2.804,1.16,.074,.074,4.28,iron);
        a.box(s*1.225,1.668,s < 0 ? 2.115 : 1.16,.094,.108,s < 0 ? 2.41 : 4.32,oak);
        if (s < 0) a.box(s*1.225,1.668,-.57,.094,.108,.86,oak);
        a.prim(UNIT.cyl,s*.88,2.795,-.18,.273,.131,.273,leather,0,0,Math.PI/2);
      }
      a.box(0,1.375,3.34,2.46,.38,.1,0x816043);
      for (const x of [-.89,0,.89]) a.box(x,1.375,3.41,.086,.4,.05,iron);
      escutcheon(1.263,1.438,1.35,.279);
    } else {
      for (const x of [-1,1]) a.box(x,1.82,x < 0 ? 2.56 : 2.79,.065,1.7,.064,0x868477);
    }
  } else if (type === 'atv') {
    locker(0,.991,1.095,.73,.39);
  } else if (type === 'heli') {
    for (const s of sides) {
      a.box(s*1.129,1.85,1.6,.066,1.48,.49,paint);
      a.box(s*1.17,1.45,1.5,.055,.064,.28,brass);
    }
    escutcheon(1.176,1.84,1.59,.33);
    for (const z of [4.54,4.8]) a.box(0,2,z,0.54,0.54,0.12,house.primary);
  } else if (type === 'boat') {
    for (const s of sides) {
      a.box(s*1.227,0.81,0.29,0.163,0.09,5.93,0xa06c42);
      a.box(s*.865,1.17,.88,.06,.51,1.54,paint);
      a.prim(UNIT.cyl,s*1.3,0.5,0.92,0.54,0.14,0.54,0xbe5b29,0,0,Math.PI/2);
    }
    locker(.52,1.01,.76,.51,.72);
  } else {
    const tank = type === 'tank', x = tank ? 1.65 : 1.53;
    for (const side of sides) {
      a.box(side*x,tank?1.18:1.31,0,0.72,0.11,tank?7.15:5.61,shade(paint,0.82));
      for (const z of [-1.82,0,1.82]) {
        a.box(side*x,1.314,z,0.66,0.155,1.72,paint);
        a.box(side*(x+0.33),1.311,z,0.054,0.101,1.3,house.primary);
      }
      locker(side*.91,tank?1.69:1.63,tank?1.93:1.19,.62,.57);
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
  fleetDetails(a,id,team);
  const paint=team.vehicle, house=CULTURE[team.faction], trim=house.trim, cloth=house.primary;
  const lamp=(x:number,y:number,z:number,d:number)=>{
    a.prim(UNIT.cyl,x,y,z,d,.16,d,brass,Math.PI/2)
      .prim(UNIT.cyl,x,y,z-.09,d*.72,.045,d*.72,0xffe6a0,Math.PI/2);
  };
  const mudguard=(x:number,z:number,r:number,w:number,tone:number)=>{
    // Rolled upper strip and dark turned-under lip. Wheel and guard stay independent.
    const s=Math.sign(x);
    const sections:V3[][]=[];
    for(let i=-3;i<=3;i++){
      const u=0.42*i, y=r+Math.cos(u)*r*1.18, dz=z+Math.sin(u)*r*1.33;
      sections.push([[x-w*s,y,dz],[x+w*s*.76,y,dz],[x+w*s,y-.05,dz],[x+w*s,y-.12,dz]]);
    }
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<3;j++){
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
    crown(2.686,cab,1.23,1.04,body);
    const front=truck?-3.62:med?-3.2:-2.79, y=truck?1.44:med?1.38:1.48;
    shell(a,body,[[front,y-.06,.96,.085],[front+.2,y,1.06,.12],[front+.5,y+.012,1.06,.13]]);
    a.box(truck||med ? 0 : -.12,2.052,truck?-3.191:med?-2.731:-2.241,.06,1.184,.056,brass,.1);
    if(med)crown(2.689,.85,1.22,1.97,0xf2e3c7);
  }
  if(id==='rover'){
    shell(a,paint,[[-2.14,1,.82,.14],[-1.9,1,.935,.205],[-.76,1,.945,.245]]);
    shell(a,shade(paint,1.055),[[-2.04,1.17,.43,.042],[-1.83,1.21,.51,.054],[-.79,1.245,.52,.06]]);
    a.box(0,1.289,-1.32,.18,.018,.99,cloth,.04);
    // A raked screen and an open tubular hoop leave the rear seats visible.
    a.box(0,2.32,-.57,1.87,.09,.09,iron)
      .box(0,1.255,-.81,1.86,.1,.1,iron)
      .prim(UNIT.cyl,0,2.34,.55,.119,1.8,.119,iron,0,0,Math.PI/2);
    for(const s of [-1,1]){
      a.prim(UNIT.cyl,s*.89,2.33,-.012,.091,1.14,.091,iron,Math.PI/2)
        .box(s*.89,1.79,-.69,.085,1.1,.09,iron,.222)
        .prim(UNIT.cyl,s*.89,1.74,.55,.118,1.22,.118,iron)
        .prim(UNIT.cyl,s*.89,1.78,.96,.095,1.38,.095,iron,-.62)
        .prim(UNIT.cyl,s*.89,2.34,.55,.153,.16,.153,iron)
        .box(s*.88,1.24,-.805,.134,.23,.16,paint,.22);
      a.box(s*.46,1.39,-.836,.61,.032,.033,iron,.22,0,s*.19)
        .box(s*.26,1.317,-.855,.035,.162,.038,iron,.22);
      a.box(s*.92,1.18,.02,.103,.054,1.46,shade(paint,1.14))
        .box(s*.98,1.092,.374,.06,.047,.216,iron)
        .box(s*.975,.938,-.53,.055,.28,.077,leather);
      for(const y of [.846,1.028])a.box(s*1.009,y,-.53,.036,.044,.12,brass);
      for(const z of [-1.77,-.95])a.box(s*.935,1.09,z,.066,.193,.068,brass);
      // Paired panniers with leather straps and keeper buckles.
      const x=s*.827;
      shell(a,0x586039,[[1.46,1.335,.185,.182],[1.51,1.335,.228,.226],
        [1.91,1.335,.228,.226],[1.96,1.335,.185,.182]],x);
      for(const z of [1.56,1.85]){
        a.box(x,1.335,z,.466,.47,.056,leather)
          .box(s*1.068,1.35,z,.033,.104,.103,brass)
          .box(s*1.087,1.35,z,.016,.055,.061,iron);
      }
      a.box(s*.773,.854,2.064,.198,.234,.084,iron)
        .box(s*.773,.876,2.115,.144,.138,.036,0xd43b27);
    }
  }
  if(id==='atv') shell(a,cloth,[[-1.16,.87,.28,.12],[-.84,.92,.438,.165],[-.38,.94,.305,.135]]);
  if(id==='boat')crown(2.566,.94,1.05,1.0,paint);
  if(id==='amphibian')crown(2.762,-.88,1.08,.91,team.truck);
  if(id==='airship')shell(a,leather,[[-3.28,.86,.24,.19],[-2.44,.61,1.29,.4],[2.35,.61,1.29,.4],[3,.82,.49,.26]]);
  if(id==='train')crown(3.636,1.99,1.47,2.09,paint);
  if(id==='sidecar'){
    mudguard(-.45,-1,.4,.154,paint);
    mudguard(.94,.45,.4,.166,paint);
    shell(a,leather,[[-.01,.9,.19,.061],[.43,.898,.254,.096],[.78,.903,.213,.063]],-.45);
  }
  if(id==='airship'){
    const profiles=envelope;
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
    shell(a,cloth,[[-2.68,1.36,.63,.63],[-1.53,1.36,.71,.69],[-1.31,1.02,.61,.221],
      [1.16,1.08,.57,.158],[1.47,1.12,.43,.207],[2.94,1.27,.21,.131]]);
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
    }
    if(['rover','truck','medic','recovery'].includes(id)){
      const small=id==='rover', z=small?-2.24:id==='truck'?-3.84:id==='medic'?-3.43:-3.1;
      const y=small?.51:.805, x=s*(small?.59:.81);
      if(s===1)a.box(0,y,z,small?2.07:2.59,.205,.18,iron);
      a.box(x,y,z,.173,.29,.236,brass).box(x,y,z-.122,.091,.17,.023,iron);
    }
    const crest=(x:number,y:number,z:number,d:number)=>{
      a.box(x*s,y,z,.06,d,d,trim,Math.PI/4).box((x+.04)*s,y,z,.05,d*.77,d*.77,cloth,Math.PI/4)
        .box((x+.074)*s,y,z,.03,d*.32,d*.32,trim,Math.PI/4);
    };
    switch(id){
      case 'airship':
        for(const z of [-1.5,0,1.5]) a.box(s*1.28,.52,z,.09,.54,.085,brass);
        a.box(s*1.19,2.729,0,.077,.074,5.03,leather);
        crest(2.76,5.42,0,1.17);
        a.box(s*1.24,.75,0,.08,.2,5.45,cloth);
        break;
      case 'plane':
        for(const y of [1.11,3.09]) shell(a,cloth,[[-1.67,y,.19,.05],[-1.42,y,.4,.11],[-.25,y,.416,.093],[-.035,y,.24,.04]],s*4.39);
        a.box(s*.466,2.128,-.67,.066,.489,.073,brass);
        for(const h of [1.11,3.09])for(const x of [1.6,2.6,3.6])a.box(s*x,h,-.87,.052,.168,1.58,brass);
        a.box(s*2.2,2.1,-1.34,.04,3.4,.04,leather,0,0,s*.947);
        crest(.51,1.44,.87,.48);
        break;
      case 'train':
        a.box(s*1.32,.59,-.04,.088,.13,6.38,brass);
        a.box(s*.78,1.77,-1.94,.077,.091,3.81,brass);
        crest(1.29,2,1.83,.83);
        a.box(s*1.26,2.143,1.94,.1,.1,4.01,brass).box(s*1.27,1.42,1.94,.1,.11,3.96,cloth);
        lamp(s*1.08,1.16,-4.09,.39);
        break;
      case 'sidecar':
        a.box(.45+s*.33,.886,-.44,.05,.176,.07,brass,.4);
        a.prim(UNIT.cyl,-.45+s*.19,.56,.12,.4,.16,.4,brass,0,0,Math.PI/2);
        if(s===1){crest(.88,.63,-.28,.24);lamp(-.45,.879,-1.04,.249)}
        break;
      case 'recovery':
        crest(1.15,1.31,-1.57,.42);
        a.box(s*1.07,2.04,s === 1 ? -1.85 : -2.18,.13,1.16,.11,paint).box(s*1.1,2.04,-.675,.1,1.16,.1,paint);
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
        else for(let i=0;i<25;i++){
          const z=(i-12)*.27;
          a.box(s*1.99,.205,z,.105,.183,.206,iron)
            .box(s*1.99,.928,z,.105,.124,.206,iron);
        }
        if(tracked) for(let z=-2.8;z<2.81;z+=1.12)a.prim(UNIT.cyl6,s*2.036,.52,z,.34,.093,.34,brass,0,0,Math.PI/2);
        for(let i=0;i<5;i++)a.box(s*.98,tracked?1.48:1.42,1.16+i*.142,.73,.057,.07,iron);
        for(const z of [-1.82,0,1.82]){
          a.box(x*s,1.18,z,.09,.41,1.65,paint,-.03,0,s*.15)
            .box(x*s,1.39,z,.12,.06,1.55,brass);
        }
        crest(x+.06,1.16,0,.31);

        break;
      }
      case 'truck':case 'medic':{
        const med=id==='medic',x=med?1.19:1.23;
        for(const z of med?[-.92,2.64]:[-1,3.25])a.box(x*s,1.84,z,.085,1.54,.13,leather);
        a.box(s*x,1.23,med?.85:1.14,.082,.084,med?3.82:4.33,brass);
        for(const z of med?[-2,1.9]:[-2.5,1,2.4])a.box(x*s,1.13,z,.49,.12,1.26,med?0xc8b793:paint);
        break;
      }
      case 'rover':
        a.box(s*1.12,.64,0,.36,.12,1.25,iron);
        for(let i=-3;i<=3;i++)a.box(s*1.134,.707,i*.158,.276,.024,.057,0x504944);
        for(const z of [-1.35,1.35]){
          shell(a,paint,[[z-.69,.604,.241,.058],[z-.48,.968,.286,.075],[z-.36,1.033,.289,.069],
            [z+.36,1.033,.289,.069],[z+.48,.968,.286,.075],[z+.69,.604,.241,.058]],s*1.035);
        }
        break;
      case 'atv':
        for(const z of [-.82,.82])mudguard(s*.663,z,.37,.222,cloth);
        lamp(s*.31,.94,-1.15,.23);

        break;
      case 'heli':
        a.box(s*1.108,2.418,.1,.057,.126,2.63,iron);
        // Follow the open cockpit corners from the curved nose to the visor.
        a.box(s*.795,2.017,-2.966,.074,.074,1.212,brass,-.983,.32);
        a.prim(UNIT.cyl,s*.78,2.79,.08,.68,2.26,.68,paint,Math.PI/2)
          .prim(UNIT.cyl,s*.78,2.79,-1.06,.56,.08,.56,iron,Math.PI/2);
        a.box(s*.99,1.514,-2.758,.076,.09,.474,brass);
        break;
      case 'boat':
        for(const z of [-2.44,-1.33,-.3,.89,2.11,2.94])a.box(s*1.19,.92,z,.052,.305,.052,brass);
        a.prim(UNIT.cyl,s*1.393,.5,.92,.314,.063,.314,iron,0,0,Math.PI/2);
        for(const z of [.08,1.66])a.box(s*.91,1.94,z,.085,1.183,.08,leather);
        a.box(s*.89,2.49,.96,.13,.16,2.1,brass).box(s*.81,2.72,1.51,.09,.42,.1,iron);
        if(s===1)a.box(0,2.91,1.51,1.74,.09,.1,iron).box(0,3.15,1.51,.82,.26,.24,cloth);
    }
  }
}
