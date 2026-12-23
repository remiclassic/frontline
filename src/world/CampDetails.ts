import { markStreet } from '../render/StreetDetail';
import * as THREE from 'three/webgpu';
import { UNIT, type GeoAcc } from './Geo';
import { FINISH } from './Finishes';
import { MAT_SAND, MAT_WOOD } from './Colliders';
import { shade, tri, quad, type V3 } from '../render/creatures/Sculpt';
import { CULTURE } from '../render/creatures/Culture';
import { hash2 } from '../core/math';

export interface Frame {
  y0: number;
  hang?(x:number,y:number,z:number,drop:number):void;
  w(x:number,z:number): [number,number];
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number | THREE.Color,collide:boolean,mat?:number,yaw?:number):void;
  cyl(x:number,y:number,z:number,r:number,h:number,color:number,collide:boolean,mat?:number):void;
  beam(x:number,y:number,u:number,v:number,z:number,width:number,color:number):void;
  banner(x:number,y:number,z:number,s:number,cloth:number):void;
  prism(x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw?:number):void;
}

const glass = new THREE.Color(2.8,1.52,0.39);
const oak=0x74402a, dark=0x432a22, brass=0xf8b753;
const sides=[-1,1];
function palette(cloth:number) {
  const c=Object.values(CULTURE).find(c=>c.primary===cloth) ?? CULTURE.nwc;
  const trim = c===CULTURE.karst ? 0xffda8a : c===CULTURE.aurora ? 0xe4f3ff : c===CULTURE.nwc ? 0xffb545 : shade(c.trim,1.42);
  const timber=c===CULTURE.mdp?0x493a42:c===CULTURE.aurora?0x48383a:c===CULTURE.ironwood?0x503427:oak;
  return {trim,timber,c};
}

function at(f:Frame, x:number,y:number,z:number):V3 {
  const [u,v]=f.w(x,z);
  return [u,y+f.y0,v];
}

/** Embroidered cloth, reverse and obverse. The centre fold is subtle enough to carry the inlaid device. */
export function standard(a:GeoAcc,x:number,y:number,z:number,yaw:number,s:number,cloth:number) {
  const start=a.vertexCount;
  const {trim,c}=palette(cloth);
  const C=Math.cos(yaw), S=Math.sin(yaw);
  const p=(u:number,v:number,w:number):V3=>[x+s*(u*C+w*S),y-s*v,z+s*(w*C-u*S)];
  const bar=Math.min(0.135,s*0.06);
  a.box(x,y,z,s*1.28,bar,bar,0x845337,0,yaw);
  for (const side of sides) {
    if(s>1.3) {
      a.prim(UNIT.ico,...p(side*0.65,0,0),bar*1.72,bar*1.54,bar*1.58,trim);
      for (const u of [0.22,0.46]) a.box(...p(side*u,0,0),bar*0.81,bar*1.24,bar*1.24,trim,0,yaw);
    }
    const q=(u:number,v:number,layer=0)=>p(side*u,v,side*(0.006+0.018*Math.abs(u)+layer));
    for(const t of sides) {
      const edge=0.53*t;
      const band=(u:number,v:number,col:number)=>{
        const l=q(u,0.02), r=q(v,0.02), b=q(v,1.38-Math.abs(v)*0.58), d=q(u,1.38-Math.abs(u)*0.58);
        quad(a,l,d,b,r,col);
      };
      band(Math.min(0,edge),Math.max(0,edge),shade(cloth,t===side?1.19:0.89));
      const u=t*0.493;
      const piece=(l:V3,r:V3,b:V3,d:V3)=>quad(a,l,t>0?d:r,b,t>0?r:d,trim);
      piece(q(u,.016,.002),q(edge,.016,.002),q(edge,1.08,.002),q(u,1.09,.002));
      piece(q(0,1.319,.003),q(edge,1.011,.003),q(edge,1.08,.003),q(0,1.391,.003));
      const face=(x1:number,y1:number,x2:number,y2:number,x3:number,y3:number,col=trim,level=0.009)=>{
        const v=(x:number,y:number)=>q(t*x,y,level);
        const reverse=(x2-x1)*(y3-y1)>(x3-x1)*(y2-y1);
        const b=v(x2,y2),d=v(x3,y3);
        tri(a,v(x1,y1),reverse===(t>0)?d:b,reverse===(t>0)?b:d,col);
      };
      if(c===CULTURE.ironwood) {
        for(let j=0;j<3;j++)face(0,0.21+j*.19,0.17+j*.071,0.51+j*.19,0,0.47+j*.19);
        face(0,.84,.05,.84,0,.99);
        for(const h of [.494,.691])face(.029,h,.029,h-.102,.167,h+.056,cloth,.015);
      } else if (c===CULTURE.tidewater) {
        face(0,0.23,.281,.642,.017,.64);
        face(0,.718,.375,.635,.15,.868);
        face(0,.718,0,.868,.15,.868);
        face(.113,.841,.32,.837,.247,.797,cloth,.016);
        face(.071,.877,.297,.951,.246,.866);
        face(.001,.232,.098,.165,.001,.113);
      } else if(c===CULTURE.aurora) {
        face(0,.18,.085,.65,0,1);
        face(.026,.485,.346,.36,.052,.65);
        face(.026,.72,.346,.86,.052,.55);
        face(.059,.571,.344,.612,.059,.666);
        for(const h of [-1,1])face(.169,.6+h*.158,.289,.6+h*.137,.216,.6+h*.205);
      } else if(c===CULTURE.karst) {
        face(0,.373,.201,.576,0,.821);
        face(0,.18,.065,.35,0,.345);
        face(0,.99,.065,.81,0,.855);
        face(0,.491,.089,.58,0,.716,cloth,.016);
        for(const j of [-1,1])face(.351,.6+j*.294,.212,.6+j*.077,.133,.6+j*.155);
        face(.395,.6,.235,.565,.235,.628);
      } else {
        face(0,.469,.344,.469,0,.96);
        face(.337,.243,.27,.558,.042,.49);
        face(.211,.547,.059,.599,.115,.646,cloth,.015);
        if (c===CULTURE.mdp) {
          face(.331,.584,.416,.26,.42,.521);
          face(.273,.693,.453,.573,.341,.713);
        } else if(s>.92) {
          face(0,.104,.095,.237,0,.237);
          face(0,.24,.189,.157,.122,.263);
          face(0,.232,0,.267,.137,.261);
          face(0,.295,.106,.295,.086,.331);
          face(0,.295,0,.33,.086,.331);
        }
      }
      if (s>1.55) {
        // Gold cord follows the embroidered hem to a short tassel.
        face(.396,1.127,.414,1.176,.435,1.112);
        face(.416,1.15,.374,1.274,.463,1.269);
        face(.41,1.159,.429,1.267,.453,1.267,shade(trim,.76),.014);
        // Laurel leaves follow the pointed hem.
        for(let i=0;i<6;i++) {
          const t=i/6;
          const u=0.015+0.37*t, v=1.119-0.19*t-0.186*t*t;
          face(u,v,u+.079,v-.036-.06*t,u+.11-.058*t,v-.007-.059*t);
          face(u,v,u+.046,v-.05-.057*t,u+.016-.016*t,v-.084-.055*t);
        }
      }
    }
  }
  markStreet(a,start,'cloth',y-.1,.06);
}

export function lantern(f:Frame,x:number,y:number,z:number,s=1) {
  const b=(u:number,v:number,w:number,h:number,d:number,c:number|THREE.Color)=>
    f.box(x+u*s,y+v*s,z,w*s,h*s,d*s,c,false);
  b(0,0,.244,.322,.228,glass);
  b(0,-.07,.354,.07,.336,dark);
  b(0,.322,.356,.066,.338,dark);
  b(0,.391,.15,.053,.14,brass);
  for(const t of sides) {
    b(t*.128,0,.036,.327,.268,oak);
    f.beam(x+t*.116*s,y,x-t*.116*s,y+.322*s,z+.129*s,.02*s,dark);
  }
}

function chart(f:Frame,a:GeoAcc,x:number,y:number,z:number,cloth:number) {
  const b=(u:number,v:number,d:number,w:number,h:number,th:number,c:number)=>f.box(x+u,y+v,z+d,w,h,th,c,false);
  b(0,-.06,0,1.59,1.45,.134,dark);
  b(0,0,.088,1.44,1.29,.058,0xffdfa6);
  b(0,1.36,0,1.81,.111,.5,oak);
  for(let j=0;j<6;j++){
    const v=(i:number)=>y+.57+.245*Math.sin(i*1.97),u=x-.63+.21*j;
    f.beam(u,v(j),u+.22,v(j+1),z+.137,.047,0x356995);
    b(u-x,.89+.102*Math.sin(j),.151,.076,.084,.04,j%2?cloth:0x456639);
  }
  const p=(u:number,v:number):V3=>at(f,x+u,y+v,z+.124);
  for (const [u,v] of [[-.55,1.07],[-.46,1.04],[-.41,.18],[-.31,.14],[.5,.73],[.46,.64]]) {
    tri(a,p(u-.072,v),p(u+.072,v),p(u,v+.143),0x748251);
    tri(a,p(u,v+.03),p(u+.072,v),p(u,v+.143),0x364e35);
  }
  for (const u of [.21,.377,.49]) {
    tri(a,p(u-.127,1),p(u+.107,1),p(u,1.18),0x87623a);
    tri(a,p(u,1),p(u+.107,1),p(u,1.18),0xbd9159);
  }
  for(const t of sides) {
    for(const v of [.058,1.2])b(t*.64,v,.139,.054,.057,.031,brass);
    b(t*.38,-.21,.167,.38,.48,.053,0xf3d497);
    for(let i=0;i<4;i++)b(t*.38,-.12+i*.082,.2,.211+Math.cos(i)*.057,.019,.024,0xa16b45);
    b(t*.38,.173,.214,.064,.067,.033,cloth);
  }
}

function dressedInterior(f:Frame,a:GeoAcc,command:boolean,medic:boolean,cloth:number,wall:number,trim:number) {
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|THREE.Color)=>f.box(x,y,z,w,h,d,c,false);
  const green=0x285d4c, sand=0xedcb96;
  for (let i=0;i<14;i++) b(0,-.13,-3.28+i*.5,wall*2,.193,.49,i%3?0x976544:0x814e33);
  b(0,.066,.29,1.95,.015,4.98,cloth);
  for(const t of sides) {
    b(t*.881,.082,.29,.053,.013,4.97,trim);
    b(0,.082,.29+t*2.42,1.81,.013,.053,trim);
    // Ledger shelves. Low bunks are tucked along the far side of the aisle.
    const u=t*(wall-.411);
    if (t===1 && !command || !medic && !command) {
      f.box(u,.026,-1.24,.818,.48,2.35,oak,true,MAT_WOOD);
      b(u,.506,-1.24,.864,.17,2.36,0xf9eacc);
      b(u,.675,-1,.88,.083,1.65,cloth);
      b(u,.673,-2.1,.7,.153,.457,0xffe9c8);
    } else {
      f.box(u,.02,-1.85,.696,.72,2.48,oak,true,MAT_WOOD);
      for(let j=0;j<3;j++) {
        const y=.74+.51*j;
        b(u,y,-1.85,.75,.081,2.58,dark);
        for(let i=0;i<5;i++) {
          const z=-2.79+i*.468, c=[green,0x956839,sand,cloth][(i+j)%4];
          b(u,y+.081,z,.317,.179+.184*hash2(i,j,41),.36,c);
          b(u-.163*t,y+.157,z,.023,.054,.31,trim);
        }
      }
    }
    b(u,0,-3.18,.13,2.37,.13,dark);
    b(t*1.48,1.83,-3.22,.031,.59,.031,dark);
    lantern(f,t*1.48,1.52,-3.18,.82);
  }
  if(command) {
    chart(f,a,0,.91,-3.315,cloth);
    f.cyl(0,.05,-1.7,.72,.74,oak,true,MAT_WOOD);
    f.cyl(0,.783,-1.7,.921,.106,0xc58146,false);
    b(0,.891,-1.7,1.22,.014,.92,0xffdea9);
    for(let i=0;i<6;i++) {
      b(-.49+i*.19,.907,-1.6+Math.sin(i)*.135,.207,.011,.069,0x427f9b);
      if(i%2===0)f.cyl(-.46+i*.19,.91,-1.81+Math.cos(i)*.16,.046,.108,i===2?0x397275:cloth,false);
    }
    lantern(f,.69,.89,-1.45,.82);
  } else if(medic) {
    f.box(0,.04,-2.88,2.31,.82,.84,oak,true,MAT_WOOD);
    b(0,.86,-2.88,2.43,.07,.89,0xe7c28c);
    for(let j=0;j<4;j++) {
      const x=-.82+j*.16;
      b(x,.93,-2.67,.127,j%2?.22:.264,.122,green);
      b(x,1.11,-2.67,.072,.143,.096,oak);
      b(x,1.026,-2.6,.097,.061,.023,0xffeaca);
    }
    for(let i=0;i<3;i++)b(.51,.93+i*.137,-2.92,.911-i*.07,.131,.728,i%2?sand:0xffefcd);
  }
}


/** A tied-open pavilion. All extents are local, with the entrance towards +Z. */
export function campDetails(f:Frame & {groundedBox:Frame['box']},a:GeoAcc,yaw:number,role:'command'|'medic'|undefined,canvas:number,cloth:number,weather?:'rain'|'snow'|'dust') {
  const command=role==='command', medic=role==='medic';
  const {trim,timber}=palette(cloth);
  const binding=medic?0x205440:role?cloth:shade(canvas,.51);
  const wall=command?2.51:medic?2.2:1.86;
  const eave=command?2.54:2.32, span=wall+(command?.94:.67);
  const rise=command?2.58:medic?1.51:1.27, apex=eave+rise;
  const p=(x:number,y:number,z:number)=>at(f,x,y,z);
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|THREE.Color)=>f.box(x,y,z,w,h,d,c,false);
  const clothQuad=(l:V3,r:V3,u:V3,v:V3,col:number)=>{
    quad(a,l,r,u,v,col);
    quad(a,l,v,u,r,shade(col,.84));
  };
  // Each bolt sags between the three trusses and the fore and aft eaves.
  const roof=(side:number,u:number,t:number):V3=>{
    const slack=Math.sin(Math.PI*u);
    const bow=slack*(.089+.113*Math.sin(2*Math.PI*t)**2)+.072*Math.cos(t*Math.PI/2);
    return p(side*span*u,apex-rise*u-bow,t*3.84);
  };
  b(0,apex-.102,0,.124,.16,8.02,timber);
  b(0,eave-.097,3.636,wall*2,.17,.162,dark);
  f.box(0,-.36,-3.435,wall*2,.36+eave,.126,shade(canvas,.82),true,MAT_SAND);
  for(const sign of sides) {
    f.box(sign*wall,-.31,0,.089,.31+eave,6.96,shade(canvas,.83),true,MAT_SAND);
    f.box(sign*(wall+1.04)/2,-.31,3.446,wall-1.04,.31+eave,.107,canvas,true,MAT_SAND);
    for(let i=0;i<6;i++)for(let j=-6;j<6;j++){
      const pt=(ii:number,jj:number)=>roof(sign,ii/6,jj/6);
      let tone=shade(canvas,1.081-.025*i+.046*Math.cos(1.77*j));
      if(command && (j===-6 || j===5)) tone=shade(cloth,1.23-i*.061);
      if(j===-1 || j===0) tone=shade(tone,.84);
      if(weather) {
        if(weather==='snow' && i<2 && j>-6 && j<5) tone=i===0?0xf0f6f8:0xdce0e0;
        else tone=shade(tone,.912+hash2(j,sign,124)*.147);
      }
      clothQuad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),tone);
    }
    if(weather) {
      // Narrow bands follow the sag of the existing canvas. Each band
      // ends at a buckle over a guy post. The entry stays full width.
      for(const j of [-5,0,5]) {
        const strap=(i:number,delta:number):V3=>{
          const [x,y,z]=roof(sign,i/6,(j+delta)/6);
          return [x,y+.034,z];
        };
        for(let i=0;i<6;i++) {
          const left=sign<0?.089:-.089;
          quad(a,strap(i,left),strap(i,-left),strap(i+1,-left),strap(i+1,left),shade(binding,1.166));
        }
        b(sign*(span+.058),eave-.169,j*.64,.051,.224,.179,trim);
        b(sign*(span+.089),eave-.127,j*.64,.031,.147,.097,dark);
      }
      for(const t of sides) {
        b(sign*(wall+.054),.103,1.728*t,.097,.276,3.335,binding);
        b(sign*(wall+.076),.371,1.728*t,.094,.043,3.316,trim);
        b(sign*(wall+.072),1.124,1.728*t,.071,.571,1.377,shade(canvas,.397));
        for(let i=0;i<3;i++)
          b(sign*(wall+.132),1.132+i*.201,1.728*t,.109,.13,1.39,shade(canvas,.804+i*.07));
      }
      if(role) {
        b(sign*(wall-.109),.076,3.516,.168,eave-.113,.184,timber);
        b(sign*(wall-.109),.098,3.523,.223,.278,.206,binding);
        b(sign*(wall-.109),.371,3.529,.241,.067,.219,trim);
        // Gold-thread seams above the opening fan out from the ridge.
        for(const k of [2,4]) {
          const u=sign*span*k/7;
          f.beam(0,apex-.15,u,eave+.02,3.88,.027,shade(canvas,.63));
          a.prim(UNIT.ico,...p(u,eave+.091,3.912),.089,.177,.078,trim);
        }
      }
    }
    for (let i=0;i<7;i++) {
      const pleat=(k:number,side:number)=>p(sign*span*k/7,eave,side*(3.811+.046*(k%2)));
      const col=command?shade(canvas,i%2?.817:1.14):shade(canvas,i%2?.893:1.081);
      for(const z of sides) {
        const peak=roof(sign,0,z);
        tri(a,pleat(i,z),peak,pleat(i+1,z),col);
        tri(a,pleat(i+1,z),peak,pleat(i,z),col);
      }
    }
    b(sign*span,eave-.149,0,.085,.188,7.7,binding);
    for(let j=-6;j<6;j++) {
      const z=j*.64, u=sign*(span+.041);
      const l=p(u,eave-.106,z), r=p(u,eave-.106,z+.64), t=p(u+.034*sign,eave-.304,z+.34);
      tri(a,l,t,r,binding);tri(a,r,t,l,binding);
    }
    for (const z of [-3.52,0,3.52]) {
      b(sign*wall,-.21,z,.161,eave+.31,.155,timber);
      b(sign*wall,eave-.293,z,.198,.17,.194,trim);
      f.beam(sign*span,eave-.03,0,apex-.086,z,.112,timber);
      f.beam(sign*wall,eave-.66,sign*(wall-.64),eave-.027,z,.095,oak);
      f.beam(sign*span,eave,sign*(span+.441),.181,z,.027,0xe9c47a);
      f.groundedBox(sign*(span+.441),-.11,z,.089,.495,.089,timber,false);
      b(sign*(span+.441),.261,z,.106,.08,.107,trim);
    }
    // Double seam with a bordered ribbon over the front edge.
    for(const z of sides){
      f.beam(0,apex+.04,sign*span,eave,z*3.876,.141,timber);
      f.beam(0,apex+.067,sign*span,eave+.066,z*3.946,.049,trim);
      f.beam(0,apex-.092,sign*(span-.202),eave-.045,z*3.932,.128,binding);
      f.beam(0,apex-.18,sign*(span-.314),eave-.092,z*3.978,.039,trim);
      a.prim(UNIT.ico,...p(sign*span,eave+.04,3.92*z),.245,.3,.279,trim);
    }
    // Raised drapery pulled apart with a leather belt. Keep the aisle full height.
    const fold=(i:number,row:number):V3=>{
      const u=i/8;
      const x=row===0?.84+(wall-.84)*u:row===1?1.47+.397*u:1.03+(wall-1.03)*u;
      const y=row===0?eave:row===1?1.08:.06+.069*Math.sin(i*1.6);
      return p(sign*x,y,3.618+(i%2?.105:0)-(row===1?.056:0));
    };
    for(let j=0;j<2;j++)for(let i=0;i<8;i++) {
      clothQuad(fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1),shade(canvas,i%2?1.15:.849));
    }
    b(sign*1.66,1.008,3.62,.472,.144,.149,binding);
    b(sign*1.66,1.026,3.708,.089,.098,.026,trim);
    f.beam(sign*1.67,1.05,sign*1.87,.719,3.748,.04,timber);
    if(role) {
      const x=command?sign*1.292:sign*1.597, z=command?3.879:3.88;
      if(f.hang) f.hang(x,eave-.04,z,eave-1.91);
      else lantern(f,x,1.697,z,1.11);
      b(x,eave-.057,3.677,.105,.085,.573,timber);
    }
    // Draped swags and gold binding frame the entrance.
    const fabric=(j:number,k:number)=>{
      const u=j/7;
      const x=span*u, arch=Math.sin(Math.PI*u);
      const y=eave+(command?.63*(1-u):.076)-arch*(command?.43:.122);
      return p(sign*x,y-[0,.097,.264,.301][k],3.951+.067*arch+(k===2?.046:0));
    };
    for(let j=0;j<7;j++)for(let k=0;k<3;k++){
      const col=k===2?trim:shade(binding,k===0?1.31:1.02);
      clothQuad(fabric(j,k),fabric(j+1,k),fabric(j+1,k+1),fabric(j,k+1),col);
    }
    if(role) {
      // Turned standards at the canvas corners. The pennant points back
      // along the ridge so that the silhouette stays out of the doorway.
      const u=sign*(span-.08), h=eave+(command?1.53:.96);
      b(u,eave-.26,3.876,.096,h-eave+.39,.096,timber);
      for(const v of [eave+.07,h-.58,h])b(u,v,3.876,.157,.107,.157,trim);
      a.prim(UNIT.ico,...p(u,h+.18,3.876),.19,.39,.19,trim);
      const flag=(i:number,low:boolean)=>{
        const t=i/5;
        return p(u+sign*(t*.62+.15*Math.sin(t*6)),h-.07-.21*t-(low?.52*(1-t*.76):0),3.87-t*1.42);
      };
      for(let i=0;i<5;i++)clothQuad(flag(i,false),flag(i,true),flag(i+1,true),flag(i+1,false),i?binding:trim);
      // Scallops under the embroidered edging, tucked above the opening.
      for(let i=0;i<7;i++){
        const [x,h,z]=fabric(i,3), [u,v,w]=fabric(i+1,3);
        const tip:V3=[(x+u)/2,(h+v)/2-(i<3?.08:.174),(z+w)/2+.052];
        tri(a,[x,h,z],[u,v,w],tip,binding);
        tri(a,[u,v,w],[x,h,z],tip,binding);
        if(i>=3)a.prim(UNIT.ico,...tip,.065,.125,.064,trim);
      }
    }
  }
  for(let i=0;i<4;i++) b(0,-.17,3.686+.324*i,2.343,.296-.025*i,.309,i%2?0xa06336:0xb77c4b);
  if(command) {
    f.banner(0,4.163,4.095,1.3,cloth);
    for(const s of sides) {
      // Secured bundles of folded awnings either side of the planning desk.
      for(let j=0;j<3;j++){
        const x=s*(2.03+(j===2?.19:j*.36)),h=j===2?.5:.189;
        a.prim(UNIT.cyl,...p(x,h,2.27),.36,1.31,.36,j===2?cloth:canvas,Math.PI/2,yaw);
        for(const k of sides)a.prim(UNIT.cyl,...p(x,h,2.27+.38*k),.393,.083,.393,dark,Math.PI/2,yaw);
      }
      for(let j=0;j<5;j++) {
        const t=j*.224+.92;
        f.beam(s*t,eave+.29,s*(t+.46),apex-rise*(t+.46)/span-.21,3.935,.062,trim);
      }
    }
    for(const u of [-2.997,-1.648]) b(u,-.21,4.037,.122,2.2,.119,timber);
    chart(f,a,-2.318,.486,4.084,cloth);
    // Twin uprights carry the great standard. Brace the tenons into the ridge truss.
    for(const sign of sides) {
      b(sign*1.55,2.548,-.31,.14,5.98,.14,dark);
      f.beam(sign*1.55,2.581,sign*wall,2.411,-.31,.159,timber);
      f.beam(sign*1.55,3.493,sign*wall,2.536,-.31,.119,dark);
      for(const y of [4,5.64,7.79,8.11])b(sign*1.55,y,-.31,.181,.115,.183,trim);
      a.prim(UNIT.ico,...p(sign*1.55,8.569,-.31),.317,.711,.308,trim);
    }
    f.banner(0,8.123,-.31,2.555,cloth);
    // Parabolic relay reflector with a turned rim and rim-mounted pickup.
    const mast=-2.12;
    for(const s of sides) {
      b(mast+s*.364,0,-2.8,.114,6.131,.127,timber);
      for(let i=0;i<3;i++)f.beam(mast+s*.364,3.232+i*.928,mast-s*.364,4.16+i*.928,-2.8,.079,timber);
    }
    b(mast,5.964,-2.8,1.31,.172,1.19,oak);
    b(mast,6.08,-2.8,.25,.61,.22,dark);
    const normal=new THREE.Vector3(-.701,.58,.415).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    const axis=new THREE.Vector3(0,1,0).cross(normal).normalize();
    const tangent=normal.clone().cross(axis);
    const dish=(r:number,j:number,h:number):V3=>{
      const q=new THREE.Vector3(...p(mast,6.788,-2.8)).addScaledVector(normal,h);
      return q.addScaledVector(axis,r*Math.cos(j*Math.PI/8)).addScaledVector(tangent,r*Math.sin(j*Math.PI/8)).toArray();
    };
    for(let j=0;j<16;j++) {
      tri(a,dish(0,0,0),dish(.957,j,.255),dish(.957,j+1,.255),j%2?0xefdfbe:0xffebc6);
      tri(a,dish(0,0,-.121),dish(.957,j+1,.125),dish(.957,j,.125),timber);
      quad(a,dish(.957,j,.125),dish(.957,j+1,.125),dish(.957,j+1,.255),dish(.957,j,.255),trim);
    }
    a.prim(UNIT.ico,...dish(0,0,.857),.213,.227,.201,trim);
    for(const j of [2,8,14]) {
      const pt=dish(.94,j,.232),q=dish(0,0,.857);
      const v=new THREE.Vector3(...q).sub(new THREE.Vector3(...pt));
      a.box(pt[0]+v.x/2,pt[1]+v.y/2,pt[2]+v.z/2,.038,.038,v.length(),dark,-Math.asin(v.y/v.length()),Math.atan2(v.x,v.z));
    }
  } else if(medic) {
    b(0,eave+.202,3.979,.277,.869,.072,binding);
    b(0,eave+.501,3.979,.865,.281,.085,binding);
    for(let i=0;i<2;i++) {
      const x=2.04+.171*i;
      f.box(x,-.03+i*.58,3.947,.941,.584,.788,greenCase,true,MAT_WOOD);
      b(x,.478+i*.58,3.947,1.007,.086,.841,oak);
      b(x,.032+i*.58,4.361,.463,.422,.045,0xffefcc);
      b(x,.075+i*.58,4.389,.094,.322,.026,binding);
      b(x,.192+i*.58,4.389,.329,.092,.026,binding);
      if(weather) for(const s of sides) {
        b(x+s*.341,.006+i*.58,3.947,.077,.565,.855,dark);
        b(x+s*.341,.339+i*.58,4.386,.109,.109,.034,trim);
      }
    }
  }
  a.prim(UNIT.ico,...p(0,apex+.102,3.947),.282,.518,.295,trim);
  dressedInterior(f,a,command,medic,binding,wall,trim);
}
const greenCase=0x486048;


/** Projecting lantern gallery. The square truss below carries an eight-sided roof. */
export function lookout(f:Frame,a:GeoAcc,yaw:number,cloth:number,snow:boolean) {
  const {timber,trim,c}=palette(cloth);
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|THREE.Color)=>f.box(x,y,z,w,h,d,c,false);
  const p=(x:number,y:number,z:number)=>at(f,x,y,z);
  for(const u of sides)for (const v of sides) {
    b(u*1.95,-2,v*1.95,.344,13.43,.344,timber);
    b(u*1.95,-1.84,v*1.95,.52,2.67,.52,dark);
    for(let i=0;i<3;i++) {
      const y=i*3.35;
      f.beam(u*1.95,y,-u*1.95,y+3.35,v*1.963,.19,timber);
      a.box(...p(u*1.96,y+1.675,0),.19,Math.hypot(3.9,3.35),.19,timber,Math.atan2(v*3.9,3.35),yaw);
      b(u*1.95,y+.71,v*1.95,.407,.183,.407,trim);
    }
    f.beam(u*1.95,8.51,u*3.14,9.97,v*1.95,.237,dark);
    b(u*1.94,10.39,v*1.94,.19,2.81,.19,dark);
    f.beam(u*1.94,12.07,u*1.111,13.07,v*1.94,.161,timber);
  }
  for(const s of sides){
    for(const y of [3.26,6.62,9.81]) {
      b(0,y,s*1.98,4.63,.2,.223,dark);
      b(s*1.98,y,0,.22,.2,4.63,dark);
    }
    b(s*.37,-.51,-2.36,.119,11.53,.121,oak);
  }
  for(let j=0;j<28;j++)b(0,j*.386,-2.36,.874,.085,.092,timber);
  const count=8;
  const e=(j:number,r:number,y:number):V3=>p(r*Math.sin((j+.5)*Math.PI/4),y,r*Math.cos((j+.5)*Math.PI/4));
  for(let j=0;j<count;j++) {
    // Hipped roof facets overhang a layered fascia; roof breaks at the lower third.
    const angle=(j+1)*Math.PI/4, color=snow?0xdceaf6:shade(cloth,j%2?.72:.87);
    const beam=(r:number,y:number,w:number,h:number,d:number,col:number|THREE.Color)=>
      a.box(...p(Math.sin(angle)*r,y,Math.cos(angle)*r),w,h,d,col,0,angle+yaw);
    beam(3.07,10.14,2.62,.332,.231,timber);
    beam(3.194,10.233,2.654,.064,.048,trim);
    beam(3.08,11.17,2.66,.168,.236,trim);
    beam(3.09,10.66,2.61,.083,.169,timber);
    a.box(...e(j,3.293,10.76),.152,1.42,.152,dark,0,yaw+angle);
    a.prim(UNIT.ico,...e(j,3.293,11.52),.23,.32,.23,trim);
    beam(2.092,13.01,1.93,.213,.312,dark);
    beam(1.948,11.065,1.72,1.376,.118,oak);
    beam(1.922,12.194,1.46,.906,.121,glass);
    beam(2.023,12.036,.088,1.426,.094,oak);
    beam(2.055,12.129,1.69,.107,.108,timber);
    const skin=[ [3.446,13.04],[2.43,13.46],[.174,15.27] ];
    for(let i=0;i<2;i++) {
      const [r,y]=skin[i], [R,Y]=skin[i+1];
      quad(a,e(j,r,y),e(j+1,r,y),e(j+1,R,Y),e(j,R,Y),color);
      const t=(j+.5)*Math.PI/4;
      a.box(...e(j,(r+R)*.5,(y+Y)*.5),.122,.107,Math.hypot(r-R,Y-y)+.095,i?dark:timber,Math.atan2(Y-y,r-R),yaw+t);
    }
    beam(3.17,13.021,2.757,.133,.148,trim);
    if(snow){
      beam(3.193,13.14,2.711,.136,.232,FINISH.snow[1]);
      for(const t of sides) {
        const h=.36+.48*hash2(j,t,442);
        const pt=p(Math.sin(angle)*3.187+t*.763*Math.cos(angle),13.037-h*.5,
                   Math.cos(angle)*3.187-t*.763*Math.sin(angle));
        a.prim(UNIT.cone4,...pt,.152,h,.163,FINISH.snow[1],Math.PI,yaw);
      }
    } else {
      const end=(u:number,h:number,r:number)=>p(r*Math.sin(angle)+u*Math.cos(angle),h,
        r*Math.cos(angle)-u*Math.sin(angle));
      // A two-tone pelmet between gallery brackets. Longer scallops on
      // the desert watchtowers shade the upper third of each light.
      const tip=c===CULTURE.karst?12.369:12.611;
      for(const t of sides){
        const l=t<0?-1.309:0,r=t<0?0:1.309;
        const drop=(u:number)=>u?12.908:tip;
        quad(a,end(l,12.997,3.154),end(l,drop(l),3.179),end(r,drop(r),3.179),end(r,12.997,3.154),cloth);
        quad(a,end(l,drop(l),3.179),end(l,drop(l)-.068,3.194),
          end(r,drop(r)-.068,3.194),end(r,drop(r),3.179),trim);
      }
    }
  }
  a.prim(UNIT.cyl,...p(0,10.114,0),6.711,.438,6.711,timber,0,yaw+Math.PI/8);
  a.prim(UNIT.cyl,...p(0,12.98,0),6.633,.094,6.633,dark,0,yaw+Math.PI/8);
  b(0,14.54,0,.12,3.02,.13,dark);
  f.cyl(0,15.013,0,.479,.158,trim,false);
  a.prim(UNIT.cone,...p(0,15.552,0),.88,.716,.863,snow?FINISH.snow[1]:timber,0,yaw);
  f.cyl(0,15.891,0,.137,.195,trim,false);
  a.prim(UNIT.ico,...p(0,17.619,0),.289,.513,.289,trim);
  f.banner(0,11.195,3.307,2.61,cloth);
}

/** Quartermaster's wicket on the mountain side, behind the medicine pavilion. */
export function stockade(f:Frame,a:GeoAcc,cloth:number,yaw:number,height:(x:number,z:number)=>number) {
  const {trim,timber}=palette(cloth);
  for(let i=-86;i<=86;i++) {
    const u=i*.482;
    if(Math.abs(u)<2.41 || Math.abs(u)>20.5&&Math.abs(u)<24.7) continue;
    const [x,z]=f.w(u,0), y=height(x,z), h=1.673+.452*Math.sin(i*.089)+hash2(i,1,91)*.29;
    const col=shade(timber,.923+hash2(i,2,51)*.246);
    a.box(x,y+(h-.71)/2,z,.468,h+.71,.396,col,0,yaw);
    a.prim(UNIT.cone4,x,y+h+.263,z,.659,.571,.593,shade(col,1.26),0,yaw+Math.PI/4);
    if(i%12===0) {
      a.box(x,y+1.03,z,.58,2.628,.598,dark,0,yaw);
      a.prim(UNIT.cone4,x,y+2.653,z,.821,.689,.821,col,0,yaw+Math.PI/4);
      a.box(x,y+2.259,z,.61,.152,.61,trim,0,yaw);
    }
    if (i%4===0) for (const t of [.423,1.144]) {
      const [px,pz]=f.w(u,.228);
      a.box(px,y+t,pz,1.97,.177,.13,dark,0,yaw);
    }
  }
  for (const t of sides) {
    f.box(t*2.342,-.82,0,.48,5.14,.596,timber,false);
    f.beam(t*2.342,2.88,t*1.19,4.02,0,.244,timber);
    f.box(t*2.342,3.76,0,.533,.197,.712,trim,false);
    lantern(f,t*2.342,2.15,.44,1.331);
    f.box(t*2.342,2.71,.264,.153,.13,.718,dark,false);
    f.banner(t*5.031,3.85,.396,1.49,cloth);
    f.box(t*5.031,2.79,.302,.139,1.167,.157,timber,false);
    for(const y of [.64,2.671,4.054]) {
      f.box(t*2.342,y,0,.543,.188,.636,dark,false);
      f.box(t*2.342,y+.046,.332,.362,.094,.046,trim,false);
    }
    f.box(t*2.342,3.987,.838,.203,.212,1.529,dark,false);
    a.box(...at(f,t*2.342,3.542,.912),.189,.174,1.329,timber,-.767,yaw);
    f.box(0,4.137,t*1.47,6.83,.18,.177,dark,false);
    f.box(0,4.244,t*1.545,6.856,.074,.091,trim,false);
    for(const s of sides) {
      a.box(...at(f,s*3.319,4.831,t*.775),.167,.149,2.056,timber,t*.685,yaw);
    }
    for(let j=0;j<3;j++) {
      const v=(j+.52)/3;
      a.box(...at(f,0,5.536-v*1.27,t*v*1.552),6.725,.084,.727,
        shade(cloth,.715+j*.113),t*.687,yaw);
    }
  }
  f.box(0,3.943,0,6.21,.293,.871,timber,false);
  f.prism(0,4.18,0,3.04,1.27,6.65,shade(cloth,.77),Math.PI/2);
  f.box(0,5.444,0,7.01,.182,.229,dark,false);
  for(const t of sides)f.box(t*3.379,5.403,0,.144,.263,.284,trim,false);
  f.banner(0,4.182,1.541,1.461,cloth);
}

export function hearth(a:GeoAcc,x:number,y:number,z:number) {
  for(let i=0;i<11;i++) {
    const u=i*2*Math.PI/11;
    a.prim(UNIT.ico,x+.726*Math.sin(u),y+.114,z+.726*Math.cos(u),.599,.379,.47,i%2?0x7e6551:0x897059,0,u);
  }
  for(let i=0;i<5;i++)a.prim(UNIT.cyl6,x,y+.19,z,.172,1.074,.17,i%2?0x562718:0x362b24,.082*i,1.87*i,Math.PI/2);
  a.prim(UNIT.ico,x,y+.22,z,.731,.165,.75,glass);
}


/** Supply racks with linen cases, bundles, spare tools and a travel chest. */
export function stores(f:Frame,cloth:number) {
  const {trim,timber}=palette(cloth);
  for (const side of sides) {
    const x=side*.614;
    f.box(x,-.128,0,1.178,.889,.834,greenCase,true,MAT_WOOD);
    f.box(x,.725,0,1.2,.123,.875,shade(oak,1.18),false);
    for(const t of sides)f.box(x+.317*t,0,0,.089,.877,.916,dark,false);
    f.box(x,.418,.456,.241,.244,.108,trim,false);
    f.box(x,.499,.512,.138,.071,.034,dark,false);
    f.box(side*1.138,-.24,-.329,.137,2.019,.147,timber,false);
    // Lift handles and metal corner plates fitted to the two cases.
    for(const u of sides){
      f.box(x+u*.539,.632,.422,.099,.195,.067,trim,false);
      f.box(x+u*.539,.061,.422,.099,.167,.067,FINISH.iron[0],false);
      f.box(x+u*.127,.314,.494,.039,.146,.061,dark,false);
    }
    f.box(x,.295,.502,.289,.046,.061,dark,false);
    f.box(side*1.138,1.758,-.329,.177,.117,.19,trim,false);
  }
  f.box(0,1.517,-.348,2.51,.154,.21,dark,false);
  for(let i=0;i<5;i++) {
    const x=-.276+.275*i;
    f.beam(x,.852,x+.114,1.87+(i%3)*.146,-.167,.081,i%2?oak:0xb9884b);
    f.box(x+.09,1.682+(i%3)*.151,-.162,.097,.154,.107,trim,false);
    if(i%2)f.box(x+.09,1.818+(i%3)*.145,-.162,.273,.115,.094,0x52473f,false);
  }
  for(let i=0;i<3;i++)f.box(-.79,.861+i*.147,.071,.772,.137,.68,i%2?cloth:0xfad59d,false);
  for(const sign of sides) {
    f.box(-.79+sign*.185,.852,.071,.056,.456,.712,FINISH.leather[0],false);
    f.box(-.79+sign*.185,1.035,.434,.087,.072,.035,trim,false);
  }
  lantern(f,.273,.929,.139,.992);
}

export function aidSign(f:Frame,a:GeoAcc) {
  const green=0x205440, linen=0xffefcf;
  const p=(x:number,y:number)=>at(f,x,y,0);
  for(const t of sides) {
    f.box(t*.536,-.097,0,.081,3.227,.08,oak,false);
    f.box(t*.536,3.014,0,.114,.144,.112,brass,false);
  }
  f.box(0,2.921,0,1.35,.076,.079,dark,false);
  for(const side of sides) {
    const l=p(-.434,2.91),r=p(.434,2.91),u=p(.434,1.52),v=p(-.434,1.52),tip=p(0,1.148);
    quad(a,l,side>0?v:r,u,side>0?r:v,linen);
    tri(a,v,side>0?tip:u,side>0?u:tip,green);
  }
  f.box(0,1.882,0,.179,.712,.05,green,false);
  f.box(0,2.166,0,.591,.171,.064,green,false);
}
