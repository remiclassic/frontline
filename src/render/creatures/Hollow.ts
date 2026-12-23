import { Color } from 'three/webgpu';
import type { ZombieKind } from '../../sim/Soldier';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, shade, type V3 } from './Sculpt';
import { hollowMutations } from './HollowMutations';

// Distinct silhouettes read in fog even before the glowing eyes come into focus.
const hide = {
  husk:   { fur:0x859e80, coat:0x354a47, lining:0x637671, light:0x9dff4c, build:1,    snout:.27 },
  runner: { fur:0xc99668, coat:0x614036, lining:0xab563a, light:0xffa21e, build:.85,  snout:.21 },
  howler: { fur:0xad9fb8, coat:0x342246, lining:0x733a8a, light:0xd567ff, build:.96,  snout:.31 },
  brute:  { fur:0x936761, coat:0x453034, lining:0x8e3026, light:0xff3422, build:1.36, snout:.29 },
  skitter:{ fur:0x718a9d, coat:0x262e44, lining:0x3b8ead, light:0x35eaff, build:1.09, snout:.22 },
  blight: { fur:0xa7ba6a, coat:0x35333b, lining:0x5a7629, light:0xc5ff20, build:1.26, snout:.23 },
  colossus:{fur:0x887e7c, coat:0x292936, lining:0x983d20, light:0xff7032, build:1.46, snout:.31 },
};
const bone=0xe7d6ad, shadow=0x211921, bark=0x47333a;
const sides=[-1,1] as const;

function form(kind:ZombieKind) {
  const {fur,coat,lining,light,build,snout}=hide[kind];
  const brute=kind==='brute', stag=kind==='howler', hare=kind==='runner';
  const skitter=kind==='skitter', blight=kind==='blight', giant=kind==='colossus';
  const dark=shade(fur,.58);
  const ember=new Color(light).multiplyScalar(3.5);
  const body=new GeoAcc(), head=new GeoAcc(), jaw=new GeoAcc(), eyes=new GeoAcc();
  const arm=new GeoAcc(), hand=new GeoAcc(), thigh=new GeoAcc(), shin=new GeoAcc(), foot=new GeoAcc();
  const tube=(a:GeoAcc,c:number,...rows:[number,number,number,number?][])=>{
    loft(a,rows.map(([y,w,d,z=0])=>ring('y',[0,y,z],w,d,8)),c,{capStart:true,capEnd:true});
  };

  // Tattered livery, a sunken chest and a jagged mantle of bristles.
  loft(body,[
    ring('y',[0,-.09,0],.224,.155,16,{lift:i=>i%2?.024:-.06-(i%3)*.033}),
    ring('y',[0,.115,0],.165,.122,16),
    ring('y',[0,.42,.045],.256,.18,16),
    ring('y',[0,.526,.038],.214,.137,16),
    ring('y',[0,.61,-.025],.129,.116,16),
  ],(c,n)=>Math.abs(c.x)<.09&&n.z<-.6?shadow:c.y>.43?lining:coat,{capStart:true,capEnd:true});
  tube(body,bark,[.05,.192,.142],[.119,.183,.14]);
  tube(body,lining,[.42,.273,.195,.028],[.485,.302,.184,.029],[.566,.178,.14]);
  body.prim(UNIT.ico,0,.425,-.163,.095,.158,.063,ember);
  for(const d of sides){
    for(let j=0;j<3;j++){
      const y=.38-j*.075;
      fin(body,[d*.02,y,-.146],[d*.023,y-.038,-.143],[d*(.2-j*.014),y-.08,-.096],.021,shade(bone,.85-j*.065));
      const x=(.1+j*.055)*d;
      fin(body,[x-.075,.46,.05],[x+.075,.435,.09],
        [x*1.5,.7-j*.047,.22-j*.035],.12,brute?dark:lining);
    }
    // Long points on the back accentuate the hunched shoulder line.
    fin(body,[0,.47,.18],[.24*d,.43,.13],[.115*d,.13,.245],.044,lining);
  }

  // Skull, patchy facial blaze, sunken black sockets and a split upper lip.
  loft(head,[
    ring('z',[0,.03,.181],.096,.1,10),
    ring('z',[0,.016,.06],.206,.198,10),
    ring('z',[0,.008,-.066],.201,.185,10),
    ring('z',[0,.007,-.16],.14,.105,10),
    ring('z',[0,-.034,-snout],brute||giant?.101:.062,.048,10),
  ],(c,n)=>Math.abs(c.x)<.051&&c.z<-.03?bone:n.y<-.24?dark:fur,{capStart:true,capEnd:true});
  head.prim(UNIT.ico,0,-.012,-snout,.15*(brute||giant?1.55:1),.095,.07,shadow);
  // The mandible rotates around the hinge at the back of the muzzle.
  tube(jaw,dark,[-.047,.088,.064,-.052],[-.016,.118,.089,-.069],[0,.103,.092,-.063]);
  jaw.prim(UNIT.ico,0,.001,-.072,.193,.042,.18,shadow);
  jaw.prim(UNIT.ico,0,.01,-.085,.093,.048,.112,ember);
  for(const d of sides){
    head.prim(UNIT.ico,.094*d,.026,-.155,.176,.163,.077,shadow,0,-d*.32,d*.29);
    eyes.prim(UNIT.ico,.094*d,.024,-.198,.121,.08,.036,light,0,-d*.32,d*.38);
    eyes.prim(UNIT.ico,.092*d,.024,-.212,.023,.051,.015,0xfff1cd,0,-d*.32,d*.25);
    fin(head,[d*.022,.082,-.184],[d*.108,.115,-.158],[d*.194,.11,-.101],.058,dark);
    fin(head,[d*.098,-.032,-.121],[d*.178,.043,-.021],[d*.254,-.111,.02],.111,fur);
    fin(head,[d*.119,-.05,-.102],[d*.16,-.064,-.026],[d*.198,-.164,.044],.067,dark);
    for(let j=0;j<2;j++){
      const x=d*(.045+j*.045),z=-snout*.74+j*.046;
      head.prim(UNIT.cone,x,-.083,z,.043,.082-j*.022,.04,bone,Math.PI);
    }
    if(brute){
      // Boar tusks curl outwards from the lower jaw.
      loft(jaw,[ring('y',[d*.055,-.025,-.102],.048,.048,6),
        ring('y',[d*.137,.018,-.16],.04,.042,6),
        ring('y',[d*.166,.091,-.189],.025,.022,6)],bone,{capEnd:[d*.165,.169,-.174]});
    }
    const base:V3=[d*.118,.123,.036];
    const tip:V3=skitter?[d*.38,.197,.285]:blight||giant?[d*.283,.165,.062]:
      hare ? [d*.215,.497,.28] : stag||brute ? [d*.311,.227,.115] :
      d===1 ? [.228,.385,.07] : [-.258,.258,.114];
    const mid:V3=[(tip[0]+base[0])*.5,(tip[1]+base[1])*.5,(tip[2]+base[2])*.5];
    loft(head,[ring('y',base,.102,.066,7),ring('y',mid,hare?.057:.071,.047,7)],
      (c,n)=>n.z<-.61?lining:dark,{capEnd:tip});
    if(stag){
      loft(head,[ring('y',[d*.092,.13,.013],.046,.041,6),ring('y',[d*.163,.283,.071],.036,.031,6),
        ring('y',[d*.318,.364,.048],.023,.024,6)],bone,{capEnd:[d*.371,.539,.027]});
      for(let j=0;j<2;j++){
        const x=d*(.16+.088*j);
        head.prim(UNIT.cone,x,.374+j*.031,.059,.048,.212,.05,bone,.16,0,d*.22);
        eyes.prim(UNIT.ico,x-d*.021,.476+j*.031,.079,.049,.098,.048,light,.16,0,d*.22);
      }
    }
  }
  tube(arm,coat,[-.356,.086,.082],[-.156,.097,.092],[.02,.12,.123],[.077,.078,.082]);
  tube(arm,lining,[-.187,.105,.103],[-.102,.112,.104]);
  if(brute){
    tube(arm,bark,[-.128,.152,.143],[.012,.181,.157],[.105,.127,.113]);
    for(const z of [-.082,.058])arm.prim(UNIT.cone,0,.14,z,.114,.209,.091,ember,z*3);
  }
  tube(hand,fur,[.036,.081,.073],[-.086,.089,.091],[-.286,.052,.061],[-.41,.086,.067,-.031]);
  for(const y of [-.215,-.153])hand.prim(UNIT.cyl6,0,y,0,.17,.051,.172,bark,-.1,0,.21);
  if(!skitter&&!giant)for(const x of [-.059,0,.059]){
    const z=-.059+Math.abs(x)*.44;
    hand.prim(UNIT.cone,x,-.47,z,.056,.193,.057,bone,Math.PI+.32,0,x*2);
  }
  tube(thigh,coat,[.058,.102,.102],[-.074,.117,.117],[-.438,.074,.081]);
  tube(shin,dark,[.054,.078,.084],[-.144,.094,.083],[-.432,.057,.066]);
  tube(shin,lining,[-.099,.099,.091],[-.038,.094,.094]);
  tube(foot,bark,[.041,.074,.083],[-.041,.103,.165,-.068],[-.09,.1,.164,-.068]);
  for(const x of [-.055,0,.055])foot.prim(UNIT.ico,x,-.064,-.197,.064,.042,.116,bone);
  hollowMutations(kind,{body,head,jaw,eyes,arm,hand,shin},ember);
  return {build,body:body.build(),head:head.build(),jaw:jaw.build(),eyes:eyes.build(),
    arm:arm.build(),hand:hand.build(),thigh:thigh.build(),shin:shin.build(),foot:foot.build()};
}

const models=new Map<ZombieKind,ReturnType<typeof form>>();
export function hollowForm(kind:ZombieKind) {
  let model=models.get(kind);
  if(!model)models.set(kind,model=form(kind));
  return model;
}
