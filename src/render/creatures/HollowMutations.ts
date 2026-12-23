import type { Color } from 'three/webgpu';
import type { ZombieKind } from '../../sim/Soldier';
import { type GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, type V3 } from './Sculpt';

type Parts=Record<'body'|'head'|'jaw'|'eyes'|'arm'|'hand'|'shin',GeoAcc>;
const sides=[-1,1] as const;
const bone=0xffe3b5, ink=0x191524;

// Each mutation is welded into the existing per-joint geometry. The extra
// details cost no additional actors, materials or draw calls in the swarm.
export function hollowMutations(kind:ZombieKind,p:Parts,ember:Color){
  if(kind==='skitter')skitter(p,ember);
  if(kind==='blight')blight(p,ember);
  if(kind==='colossus')goliath(p,ember);
}

function skitter({body,head,eyes,hand,arm}:Parts,ember:Color){
  const shell=0x2b4661, rim=0x8dd4dc;
  // Six eyes in deep sockets, a forked underbite and swept bat ears.
  for(const d of sides){
    for(let j=0;j<2;j++){
      const x=d*(.092+j*.077), y=.118-j*.045, z=-.137+j*.052;
      head.prim(UNIT.ico,x,y,z,.095,.094,.083,ink);
      eyes.prim(UNIT.ico,x+d*.01,y,z-.031,.066,.054,.054,0x50f3ff);
    }
    loft(head,[ring('y',[d*.124,-.108,-.145],.038,.038,6),
      ring('y',[d*.18,-.14,-.237],.027,.028,6)],bone,{capEnd:[d*.123,-.083,-.316]});
    fin(head,[d*.134,.158,.012],[d*.264,.115,.113],[d*.428,.193,.295],.04,shell);
    // Layered scales catch the light across the hunched back.
    for(let j=0;j<4;j++){
      const y=.53-j*.147;
      fin(body,[0,y,.24],[d*.232,y,.1],[d*.21,y-.224,.271],.062,shell);
      fin(body,[d*.075,y,.19],[d*.149,y,.21],[d*.23,y-.25,.415],.041,rim);
    }
  }
  for(let j=0;j<3;j++){
    const y=.61-j*.16;
    body.prim(UNIT.cone,0,y,.289,.102,.245,.095,ember,2.25);
  }
  for(const d of sides){
    fin(arm,[d*.08,.034,.044],[d*.09,-.19,.058],[d*.181,-.116,.293],.071,shell);
    hand.prim(UNIT.ico,d*.065,-.248,.014,.067,.166,.082,ember);
  }
  // Three ivory sickles, each with a glowing vein at the wrist.
  for(const d of [-1,0,1]){
    const x=d*.063;
    loft(hand,[ring('y',[x,-.37,-.022],.046,.061,6),
      ring('y',[x*1.31,-.49,-.124],.042,.063,6),
      ring('y',[x*1.63,-.64,-.137],.027,.045,6)],
      (c,n)=>n.z>.6?rim:bone,{capEnd:[x*1.82,-.767+Math.abs(d)*.044,-.076]});
  }
}

function blight({body,head,jaw,eyes,arm,hand}:Parts,ember:Color){
  const rind=0x587421, sap=0xa5c52f, spore=0xe6ff69;
  // A swollen seed pod with curved bands and splits down the belly.
  loft(body,[
    ring('y',[0,-.174,-.092],.161,.146,14),
    ring('y',[0,.043,-.097],.342,.351,14),
    ring('y',[0,.237,-.07],.319,.326,14),
    ring('y',[0,.451,.019],.233,.195,14),
  ],(c,n)=>n.y<-.31?0x394129:c.z>0?rind:sap,{capStart:true});
  for(const d of sides){
    for(let j=0;j<3;j++){
      const x=d*(.058+.077*j), z=-.412+.039*j;
      loft(body,[ring('y',[x*.52,-.142,-.223],.015,.037,5),
        ring('y',[x,.055,z],.021,.05,5),
        ring('y',[x,.221,z+.044],.022,.048,5),
        ring('y',[x*.69,.398,-.195],.018,.03,5)],rind);
    }
    body.prim(UNIT.ico,.146*d,.16,-.36,.11,.082,.093,ember);
    // Thick, asymmetric clusters of fungus mushroom out of its collar.
    for(let j=0;j<4;j++){
      const x=d*(.183+j*.053), y=.68-j*.037+d*.035, z=.164-(j%2)*.164;
      const r=.154-.018*j;
      body.prim(UNIT.ico1,x,y,z,r*2,r*2,r*2,rind);
      body.prim(UNIT.ico,x,y+.041,z-.035,r*1.82,r*1.82,r*1.82,sap);
      body.prim(UNIT.ico,x+.036*d,y+.083,z-r*.86,r*.62,r*.62,r*.58,ember);
    }
    head.prim(UNIT.ico,.16*d,-.063,-.111,.16,.163,.116,rind);
    eyes.prim(UNIT.ico,.178*d,-.054,-.148,.089,.075,.066,0x81de20);
    jaw.prim(UNIT.ico,.049*d,-.048,-.107,.094,.128,.091,ember);
    jaw.prim(UNIT.cone,.049*d,-.133,-.123,.039,.155,.04,spore,Math.PI-.12);
    hand.prim(UNIT.ico,.057*d,-.23,.052,.103,.122,.106,sap);
  }
  // The throat and lantern-like mouth open as the creature draws breath.
  jaw.prim(UNIT.ico1,0,-.07,-.014,.259,.226,.219,rind);
  jaw.prim(UNIT.ico,0,-.063,-.071,.202,.168,.176,ember);
  head.prim(UNIT.ico1,-.072,.163,.024,.336,.236,.286,rind);
  head.prim(UNIT.ico,-.091,.218,.002,.265,.168,.254,sap);
  for(let j=0;j<3;j++)eyes.prim(UNIT.ico,-.17+.077*j,.211+(j%2)*.047,-.105,.043,.046,.041,spore);
  arm.prim(UNIT.ico,0,-.12,-.085,.135,.17,.118,rind);
}

function goliath({body,head,jaw,eyes,arm,hand,shin}:Parts,ember:Color){
  const stone=0x62616a, lead=0x393742, edge=0x999197, brass=0xbb8250;
  // A chipped gravestone, with a stepped arched top and an inlaid sun.
  const slab=(z:number,w:number,top:number,depth:number,color:number)=>{
    const section=(y:number,x:number):V3[]=>[[-x,y,z-depth],[-x,y,z+depth],[x,y,z+depth],[x,y,z-depth]];
    loft(body,[section(.096,w),section(top-.151,w),section(top-.053,w*.73),
      section(top,w*.3)],color,{capStart:true,capEnd:true});
  };
  slab(.241,.244,1.203,.112,lead);
  slab(.241,.217,1.173,.121,edge);
  slab(.241,.197,1.14,.127,stone);
  for(const z of [.104,.38]){
    body.prim(UNIT.cyl,0,.96,z,.264,.024,.264,lead,Math.PI*.5);
    body.prim(UNIT.cyl,0,.96,z,.201,.03,.201,brass,Math.PI*.5);
    body.box(0,.96,z,.11,.139,.042,ember,0,0,Math.PI*.25);
  }
  // The brow plate and horns frame narrow ember slits.
  for(const d of sides){
    loft(head,[ring('y',[d*.124,.1,.051],.099,.098,7),
      ring('y',[d*.283,.148,.034],.067,.067,7),
      ring('y',[d*.339,.246,-.064],.037,.034,7)],
      (c,n)=>n.y<-.35?brass:bone,{capEnd:[d*.309,.329,-.16]});
    fin(head,[0,.106,-.205],[d*.069,.196,-.094],[d*.25,.087,-.091],.102,stone);
    fin(head,[0,.099,-.203],[0,.068,-.219],[d*.191,.092,-.146],.026,brass);
    head.box(d*.129,-.033,-.161,.134,.059,.081,lead,0,-d*.48,d*.16);
    eyes.prim(UNIT.ico,d*.121,.03,-.191,.149,.046,.034,0xff702e,0,-d*.41,d*.25);
    jaw.prim(UNIT.cone,d*.086,.016,-.121,.081,.198,.082,bone,.12,0,-d*.32);
    // Two bands strap the slab to its breastplate.
    body.box(d*.129,.308,-.156,.071,.556,.052,brass,.006,0,-d*.35);
    body.box(d*.129,.308,-.178,.04,.534,.025,lead,.006,0,-d*.35);
    body.box(0,.216+(d+1)*.20,.361,.562,.073,.05,brass);
    body.box(d*.21,.408,.366,.063,.577,.046,lead);
    for(let j=0;j<3;j++)body.prim(UNIT.ico,d*(.092+j*.036),.196+.113*j,-.20,.039,.043,.035,edge);
    body.prim(UNIT.cone,d*.239,.731,.174,.156,.382,.185,stone,.23,0,-d*.31);
    arm.prim(UNIT.cone,d*.088,.169,-.024,.171,.304,.148,edge,-.38,0,-d*.3);
  }
  body.box(0,.356,-.203,.17,.17,.084,lead,0,0,Math.PI*.25);
  body.box(0,.356,-.253,.109,.109,.029,ember,0,0,Math.PI*.25);
  arm.prim(UNIT.cyl6,0,-.044,0,.39,.226,.367,stone);
  arm.prim(UNIT.cyl6,0,-.134,0,.407,.053,.384,brass);
  arm.prim(UNIT.cyl6,0,.057,0,.401,.044,.376,lead);
  // Layered basalt fists with three fault lines and square stone knuckles.
  hand.prim(UNIT.cyl6,0,-.203,0,.259,.398,.267,ember);
  for(let j=0;j<3;j++){
    hand.prim(UNIT.cyl6,0,-.071-.134*j,0,.313,.117,.309,stone,0,.16*j);
    hand.box((j-1)*.093,-.42,-.059,.092,.171,.261,lead,0,0,(j-1)*.086);
    hand.box((j-1)*.093,-.432,-.194,.061,.121,.02,brass);
  }
  shin.prim(UNIT.cyl6,0,-.197,-.016,.201,.228,.216,stone);
  shin.prim(UNIT.cyl6,0,-.266,-.016,.218,.054,.241,brass);
}
