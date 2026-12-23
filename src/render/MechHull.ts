import { MECH_COLORS, type MechLoadout } from '../core/Mechs';
import { UNIT } from '../world/Geo';
import { fin, type V3 } from './creatures/Sculpt';
import { MechForge, brass, bronze, coal, crest, edge, gold, half, inlay, ivory, nickel, sides, steel } from './MechForge';

type Frame=MechLoadout['frame'];
const oak=0xac693c,leather=0x4f3028,glass=0x1c2831;

export function hookHeight(frame:Frame){
  return (frame==='siege'?1.48:frame==='scout'?.331:.533)+.108;
}

/** All y coordinates on the upper carriage start at the turntable. The cockpit
 * is recessed into the roof with a pilot behind its brass window mullions. */
export function hull(a:MechForge,l:MechLoadout,near:boolean){
  const paint=MECH_COLORS[l.paint],scout=l.frame==='scout',siege=l.frame==='siege';
  a.prim(UNIT.cyl,0,.06,0,1.35,.36,1.25,coal);
  a.prim(UNIT.cyl,0,.18,0,1.46,.09,1.36,brass);
  a.plate(0,.82,0,1.92,1.26,1.42,steel);
  a.plate(0,1.03,-.17,1.96,.88,1.35,paint);
  a.plate(0,.92,.77,1.51,1.25,.62,leather);
  a.plate(0,1.86,.22,1.24,.99,1.06,glass);
  a.plate(0,2.34,.01,1.39,.18,1.4,coal);
  a.plate(0,2.416,.01,1.32,.108,1.33,paint);
  a.box(0,1.46,-.77,1.54,.075,.16,brass);
  for(const s of sides){
    a.beam(.73*s,1.43,-.79,.578*s,2.32,-.54,.118,steel);
    a.prim(UNIT.cyl,.84*s,1.36,.7,.25,1.26,.25,coal);
    a.prim(UNIT.cyl,.84*s,1.93,.7,.304,.14,.304,brass);
    a.plate(.82*s,1.04,-.845,.26,.46,.195,bronze);
    a.plate(.65*s,.38,-.66,.49,.41,.33,steel,0,0,.21*s);
    a.plate(.72*s,.73,.89,.39,.91,.63,paint);
    a.plate(.758*s,1.38,.92,.38,.16,.55,brass);
  }
  // A pointed escutcheon and two articulated faulds below the belly.
  a.plate(0,.822,-.885,1.245,1.25,.164,brass);
  a.plate(0,.817,-.951,1.17,1.21,.092,paint);
  a.prim(UNIT.prism,0,.145,-.923,1.11,.32,.116,brass,Math.PI);
  a.prim(UNIT.prism,0,.172,-.967,1.04,.298,.056,paint,Math.PI);
  if(!near){
    // Preserve the pilot and role silhouettes as small fittings drop away.
    a.prim(UNIT.ico,0,1.829,-.425,.473,.621,.426,oak);
    if(scout){
      a.box(0,2.647,0,.098,.341,.098,steel);
      a.plate(0,2.809,-.09,.609,.257,.445,steel);
    }else if(l.frame==='support'){
      a.box(0,1.829,.966,.701,1.364,.498,steel);
      a.beam(0,2.403,.93,1.423,3.159,.48,.206,brass);
      a.box(1.454,2.799,.48,.049,.723,.049,coal);
    }
    return;
  }
  crest(a,l.crest,0,.84,-1.021,.776,inlay(l));
  const wheat=l.paint==='ivory'?bronze:gold;
  for(const s of sides){
    for(const y of [.35,1.289])a.rivet(.499*s,y,-1.003,.071);
    for(let k=0;k<4;k++){
      a.prim(UNIT.ico,.125*s*(k+1),.24+.087*k,-1.015,.052,.155,.028,wheat,0,0,-.98*s);
      a.prim(UNIT.ico,.12*s*(k+1),.134+.095*k,-1.015,.052,.134,.028,wheat,0,0,-1.65*s);
    }
    a.plate(.32*s,-.088,-.74,.34,.61,.089,paint,.095,0,.08*s);
    a.box(.329*s,-.32,-.765,.331,.046,.1,brass,.095,0,.08*s);
    a.beam(.746*s,1.47,-.857,.594*s,2.322,-.61,.044,gold);
    a.beam(.662*s,1.48,.537,.56*s,2.324,.432,.081,brass);
    a.beam(.687*s,1.5,-.05,.591*s,2.294,-.03,.069,brass);
    a.beam(.245*s,1.465,-.816,.21*s,2.3,-.586,.04,brass);
    a.box(.615*s,2.414,-.019,.074,.063,1.019,brass);
    a.plate(.867*s,1.6,.7,.262,.337,.265,steel);
    a.prim(UNIT.cyl,.84*s,2.014,.7,.21,.04,.21,coal);
    // Protected oil lamps and polished corner rails.
    for(const x of [-.103,.103])a.box(.82*s+x,1.051,-1.004,.028,.282,.035,brass);
    for(const y of [.892,1.221])a.plate(.82*s,y,-.966,.264,.079,.198,brass);
    a.box(.815*s,1.037,-.995,.248,.023,.053,bronze);
    a.plate(.94*s,.797,-.15,.154,.61,.57,brass);
    for(let i=0;i<5;i++)a.box(1.019*s,.585+i*.109,-.14,.036,.059,.45,coal,-.1);
    a.prim(UNIT.cyl,.724*s,1.061,1.074,.16,.599,.16,coal);
    a.prim(UNIT.cyl,.726*s,.486,1.089,.169,.509,.169,bronze);
    for(let j=0;j<3;j++)a.prim(UNIT.cyl,.724*s,.882+j*.147,1.079,.183,.054,.183,gold);
  }
  // The rear is visible in chase view. Give it its own radiator, fittings
  // and enamel badge instead of a flat back plate.
  a.plate(0,.962,1.078,1.211,1.17,.14,brass);
  a.plate(0,.969,1.138,1.134,1.085,.069,coal);
  for(let j=0;j<7;j++)a.box(0,.569+.13*j,1.193,.991,.086,.087,steel,-.25);
  a.disc(0,.957,1.23,.654,.093,gold,true);
  a.disc(0,.957,1.28,.59,.042,paint,true);
  crest(a,l.crest,0,.965,1.311,.427,inlay(l));
  a.box(0,2.321,-.663,1.235,.066,.07,gold);
  a.plate(0,2.496,0,.57,.076,.74,brass);
  a.box(0,2.556,0,.353,.056,.041,coal);
  // Hinged rear shutter and the grab bar over the cooling fins.
  a.plate(0,1.91,.781,.967,.637,.089,steel);
  a.plate(0,1.896,.823,.789,.46,.046,paint);
  for(const s of sides){
    a.box(s*.364,1.91,.852,.056,.444,.029,brass);
    for(const y of [1.716,2.076])a.rivet(.364*s,y,.875,.052,nickel);
    a.box(s*.228,1.719,.895,.043,.051,.128,bronze);
  }
  for(let i=0;i<3;i++)a.box(0,2.009-i*.069,.863,.518,.037,.051,coal,-.18);
  a.box(0,1.72,.964,.486,.042,.044,brass);
  a.plate(0,1.56,-.519,.961,.22,.326,oak);
  // Fox pilot wearing a leather flying hood.
  a.prim(UNIT.ico1,0,1.672,-.355,.544,.466,.357,leather);
  a.prim(UNIT.ico1,0,1.881,-.429,.422,.394,.397,leather);
  a.prim(UNIT.ico1,0,1.872,-.506,.381,.336,.337,0xdb7630);
  for(const s of sides){
    a.prim(UNIT.cone4,.133*s,2.051,-.501,.178,.233,.153,oak,0,0,-s*.21);
    a.prim(UNIT.cone4,.135*s,2.039,-.537,.091,.147,.117,leather,0,0,-s*.215);
    a.prim(UNIT.ico1,.074*s,1.824,-.599,.193,.103,.175,ivory);
    a.disc(.087*s,1.899,-.647,.069,.05,coal);
    a.rivet(.09*s,1.91,-.681,.019,ivory);
  }
  a.prim(UNIT.ico,0,1.844,-.695,.092,.063,.07,coal);
  if(scout){
    // Paired optical rangefinders and two tall aerials distinguish the scout.
    a.prim(UNIT.cyl,0,2.626,.06,.121,.32,.121,steel);
    a.plate(0,2.809,-.09,.609,.257,.445,steel);
    for(const s of sides){
      a.disc(.151*s,2.809,-.329,.24,.096,brass);
      a.disc(.151*s,2.809,-.387,.196,.036,glass);
      a.disc(.151*s,2.809,-.412,.156,.024,0xffac43);
      a.beam(s*.73,1.83,.79,s*1.03,2.909,.95,.036,edge);
    }
  }else if(l.frame==='support'){
    a.plate(0,1.829,.966,.701,1.364,.498,steel);
    a.beam(0,2.403,.93,1.423,3.159,.48,.206,brass);
    a.beam(.027,2.05,.937,1.321,3.08,.525,.115,steel);
    a.disc(1.424,3.147,.48,.307,.245,coal);
    a.disc(1.424,3.147,.48,.187,.281,gold);
    a.box(1.454,2.799,.48,.034,.723,.034,coal);
    a.beam(1.454,2.488,.48,1.544,2.351,.48,.068,edge);
    a.beam(1.544,2.351,.48,1.674,2.47,.48,.061,edge);
  }else if(siege) {
    a.plate(0,2.336,-.656,1.15,.171,.148,steel);
    for(const s of sides)a.rivet(.464*s,2.326,-.737,.074);
  }
}

export function lamps(a:MechForge){
  for(const s of sides){
    a.plate(.82*s,1.051,-.968,.205,.289,.075,0xffbc45);
    a.box(.816*s,1.066,-1.009,.097,.221,.013,0xffeca8);
    a.plate(.759*s, .727,1.223,.164,.115,.045,0xff7136);
  }
}

export function standard(a:MechForge,l:MechLoadout){
  const paint=MECH_COLORS[l.paint];
  a.prim(UNIT.cyl,0,-.866,0,.049,1.78,.049,bronze);
  a.prim(UNIT.cone,0,.099,0,.106,.208,.106,gold);
  a.prim(UNIT.ico,0,.012,0,.121,.132,.121,brass);
  a.box(.443,-.297,0,.894,.51,.043,paint);
  for(const y of [-.063,-.537])a.box(.45,y,0,.871,.022,.049,gold);
  a.box(.071,-.296,0,.033,.5,.046,brass);
  for(const s of sides){
    a.prim(UNIT.prism,.934,-.285+.14*s,0,.212,.25,.039,paint,0,0,-half);
    crest(a,l.crest,.47,-.289,s*.029,.383,inlay(l));
  }
}

function hinge(a:MechForge,y:number,z:number,d:number,w:number,near:boolean){
  a.prim(UNIT.cyl,0,y,z,d,w,d,coal,0,0,half);
  if(!near)return;
  for(const [scale,extra,c] of [[.85,.058,edge],[.67,.087,brass],[.43,.13,steel],[.2,.155,gold]]){
    a.prim(UNIT.cyl,0,y,z,d*scale,w+extra,d*scale,c,0,0,half);
  }
}

export function shoulder(a:MechForge,l:MechLoadout,side:number,near:boolean){
  const scout=l.frame==='scout',siege=l.frame==='siege',paint=MECH_COLORS[l.paint];
  hinge(a,0,0,.607,.771,near);
  a.plate(0,-.372,.043,.489,.664,.524,steel,-.198);
  a.plate(0,.168,0,.798,scout?.469:.851,1.039,coal,0,0,-side*.226);
  a.plate(0,.245,0,.813,scout?.326:.684,1.113,paint,0,0,-side*.226);
  if(siege){
    a.plate(0,1.051,0,.921,.862,1.314,steel,.067);
    a.plate(0,1.067,-.637,.901,.792,.133,brass,.067);
    a.plate(0,1.067,-.69,.859,.767,.119,coal,.067);
    if(near)for(let i=0;i<=6;i++){
      const x=i===6?0:.266*Math.sin(i*1.047),y=i===6?0:.257*Math.cos(i*1.047);
      a.disc(x,1.061+y,-.757,.221,.087,edge);
      a.disc(x,1.061+y,-.802,.175,.039,coal);
    }
  }
  if(!near)return;
  for(const s of sides){
    a.box(s*.244,.245-s*side*.053,0,.068,scout?.347:.708,1.12,brass,0,0,-side*.226);
    a.rivet(s*.245,.3-s*side*.053,-.568,.062);
    a.prim(UNIT.cyl,s*.192,-.534,-.011,.077,.499,.074,nickel,-.145);
    a.prim(UNIT.cyl,s*.192,-.407,-.032,.114,.324,.114,brass,-.145);
  }
  const y=hookHeight(l.frame)-.108;
  for(const s of sides)a.box(s*.138,y+.046,0,.047,.137,.078,coal);
  a.box(0,y+.108,0,.309,.047,.078,brass);
  a.plate(0,.209,-.587,.336,.256,.065,steel);
  for(let k=-1;k<=1;k++)a.box(k*.086,.21,-.626,.026,.154,.014,nickel,0,0,-.198);
}

/** Each frame has its own heraldic silhouette. Keep the outer sweep at
 * distance and fold the extra inlay into the near casting only. */
function armHeraldry(a:MechForge,l:MechLoadout,near:boolean){
  const paint=MECH_COLORS[l.paint], trim=inlay(l);
  for(const sign of sides){
    if(l.frame==='support'){
      // A bloom of protective leaves around the luminous jade centre.
      for(const h of sides){
        const tip:V3=[sign*.204,h*.264,-1.532];
        fin(a,[sign*.265,0,-.954],[sign*.069,h*.278,-1.067],tip,.113,paint);
        if(near)fin(a,[sign*.259,h*.091,-1.045],[sign*.181,h*.247,-1.113],tip,.122,brass);
      }
      if(near)a.prim(UNIT.ico,sign*.294,0,-1.14,.078,.122,.332,0x70ffd0);
    }else if(l.frame==='siege'){
      // Broad sloping shoulders like the paws of the stone lions at the gate.
      for(const h of sides){
        const tip:V3=[sign*.443,h*.262,-.892];
        fin(a,[sign*.335,h*.027,-1.134],[sign*.149,h*.096,-1.758],tip,.16,paint);
        if(near)fin(a,[sign*.384,h*.089,-1.156],[sign*.186,h*.124,-1.677],tip,.101,gold);
      }
    }else{
      const swift=l.frame==='scout',x=swift?.124:.26;
      const tip:V3=[sign*(swift?.291:.318),swift?.218:.307,-.877];
      fin(a,[sign*x,.089,-1.734],[sign*x,-.132,-1.051],tip,.124,paint);
      if(near){
        fin(a,[sign*(x+.043),.062,-1.627],[sign*(x+.062),.013,-1.207],tip,.101,gold);
        fin(a,[sign*x,-.038,-1.486],[sign*x,-.14,-1.372],
          [sign*(x+.093),-.164,-.935],.079,swift?trim:bronze);
      }
    }
    if(!near)continue;
    // Faceted brooch under the three dark vents. The rim retains contrast
    // on ivory and black custom paint alike.
    a.prim(UNIT.cyl6,sign*.368,-.132,-.481,.29,.033,.29,coal,0,0,half)
      .prim(UNIT.cyl6,sign*.387,-.132,-.481,.237,.021,.237,brass,0,0,half)
      .prim(UNIT.ico,sign*.401,-.132,-.481,.052,.197,.16,paint)
      .prim(UNIT.ico,sign*.425,-.132,-.481,.034,.111,.087,trim);
    for(const z of [-.65,-.314])a.prim(UNIT.ico,sign*.363,-.132,z,.034,.065,.063,nickel);
  }
}

/** One arm ends in a gauntlet or a field clamp, the other is a frame-specific
 * tool. The whole forearm pivots at the elbow. */
export function forearm(a:MechForge,l:MechLoadout,side:number,near:boolean){
  const paint=MECH_COLORS[l.paint],scout=l.frame==='scout',support=l.frame==='support';
  hinge(a,0,0,.52,.544,near);
  if(side<0&&!scout){
    a.plate(0,-.35,-.129,.583,.743,.627,steel,.326);
    a.plate(0,-.43,-.344,.695,.67,.428,paint,.29);
    a.box(0,-.636,-.315,.656,.079,.489,brass,.302);
    if(near)for(const x of sides){
      a.box(x*.203,-.421,-.567,.052,.399,.024,brass,.29);
      a.rivet(x*.203,-.303,-.539,.061,nickel);
    }
    a.plate(0,-.838,-.315,.422,.411,.493,coal,.224);
    if(support){
      for(const s of sides){
        a.beam(.119*s,-.836,-.31,.332*s,-1.145,-.479,.158,brass);
        a.beam(.332*s,-1.145,-.479,.171*s,-1.306,-.634,.124,steel);
      }
    }else if(near){
      for(let i=-1;i<=1;i++){
        a.plate(i*.153,-1.011,-.371,.139,.36,.382,steel,.433);
        a.plate(i*.153,-1.146,-.468,.135,.144,.231,edge,.108);
      }
      a.plate(.223,-.955,-.597,.175,.295,.199,edge,.497,0,.31);
    }
    return;
  }
  a.plate(0,0,-.412,.609,.615,.947,steel);
  a.plate(0,.033,-.48,.715,.664,.689,paint);
  for(const z of [-.254,-.725])a.plate(0,.033,z,.741,.681,.079,brass);
  a.disc(0,0,-.838,.551,.228,coal);
  if(l.frame==='assault'){
    for(let i=0;i<6;i++){
      const x=.174*Math.sin(i*1.047),y=.174*Math.cos(i*1.047);
      a.disc(x,y,-1.418,.132,1.094,steel);
      if(near){
        a.disc(x,y,-1.979,.134,.116,nickel);
        a.disc(x,y,-2.043,.091,.026,coal);
      }
    }
    for(const z of [-1.04,-1.669,-1.872])a.disc(0,0,z,.532,.091,brass,true);
  }else if(l.frame==='siege'){
    a.prim(UNIT.cone,0,0,-1.533,.839,1.331,.839,edge,-half);
    for(let i=0;i<6;i++)a.disc(0,0,-.993-i*.186,.845-i*.12,.083,i%2?steel:brass);
  }else if(support){
    a.disc(0,0,-1.138,.556,.478,bronze);
    for(let i=0;i<6;i++)a.disc(0,0,-.959-i*.071,.581,.052,brass);
    a.disc(0,0,-1.416,.416,.201,steel);
    a.disc(0,0,-1.526,.27,.029,0x7fe2b8);
  }else{
    a.disc(0,0,-1.445,.197,1.129,steel);
    for(const z of [-1.05,-1.276,-1.811])a.disc(0,0,z,.249,.138,brass);
    a.disc(0,0,-2.047,.306,.383,edge);
    a.disc(0,0,-2.24,.235,.026,coal);
  }
  armHeraldry(a,l,near);
  if(!near)return;
  for(let k=0;k<3;k++)a.box(.363*side,.125,-.613+.122*k,.021,.169,.069,coal,.143);
  for(const x of [-.264,.264])a.rivet(x,.248,-.825,.063);
  a.disc(0,-.22,-.344,.16,.816,bronze);
}

/** Hip and shin are each one unit long. The rig resolves their exact length
 * from the planted ankle and hip anchors while the sole stays level. */
export function leg(a:MechForge,l:MechLoadout,part:'hip'|'shin'|'foot',near:boolean){
  const paint=MECH_COLORS[l.paint],scout=l.frame==='scout',siege=l.frame==='siege';
  if(part==='foot'){
    const w=scout?.611:siege?1.017:.83;
    a.plate(0,.142,-.133,w,.284,1.096,coal);
    a.plate(0,.282,-.078,w*.866,.291,.872,steel);
    a.plate(0,.372,-.222,w*.81,.24,.581,paint,.218);
    if(near)for(const s of sides){
      a.plate(w*.243*s,.157,.332,w*.394,.277,.205,steel);
      a.box(w*.243*s,.18,.438,w*.253,.037,.022,brass);
    }
    if(near)for(let k=-1;k<=1;k++){
      a.plate(w*.289*k,.18,-.535,w*.265,.286,.504,k?edge:brass,-.18);
      a.box(w*.289*k,.071,-.73,w*.225,.099,.104,coal);
    }
    return;
  }
  const shin=part==='shin';
  hinge(a,0,0,shin?.483:.428,scout?.337:.55,near);
  a.plate(0,-.51,0,scout?.233:.45,.815,scout?.258:.51,steel);
  if(near)for(const s of sides){
    const x=s*(scout?.159:.231);
    a.prim(UNIT.cyl,x,-.484,.096,.094,.935,.094,nickel);
    a.prim(UNIT.cyl,x,-.307,.096,.151,.489,.151,bronze);
    a.prim(UNIT.cyl,x,-.53,.096,.165,.068,.165,brass);
  }
  const w=scout?.399:siege?.799:.64,h=scout?.454:shin?.704:.616;
  const y=shin?-.516:-.414;
  a.plate(0,y,-.136,w,h,scout?.32:.605,paint,-.07);
  a.plate(0,y-h*.395,-.142,w+.039,.082,scout?.354:.664,brass,-.07);
  if(!near)return;
  const back=scout?.152:.263;
  a.prim(UNIT.cyl,0,-.513,back,.097,.91,.097,nickel);
  a.prim(UNIT.cyl,0,-.671,back,.156,.434,.156,steel);
  for(const y of [-.488,-.802])a.prim(UNIT.cyl,0,y,back,.177,.069,.177,brass);
  a.plate(0,-.163,back,.22,.086,.117,bronze);
  for(const s of sides){
    a.box(s*w*.346,y+.05,scout?-.297:-.436,.046,h*.58,.02,brass,-.07);
    a.rivet(s*w*.346,y+.148,scout?-.306:-.442,.051,nickel);
  }
  if(shin){
    a.plate(0,0,-.19,w*.88,.396,.326,steel);
    a.plate(0,0,-.34,w*.61,.286,.133,brass);
    a.rivet(0,-.002,-.409,.141,coal);
  }else{
    a.box(0,y,-.405,.077,h,.085,brass);
  }
  for(const s of sides){
    a.rivet(w*.344*s,y-h*.406,scout?-.319:-.472,.052);
  }
}
