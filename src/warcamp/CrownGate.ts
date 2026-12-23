import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { fin, loft, quad, ring, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from '../world/Geo';

const sides=[-1,1];
const grit=0x736877, stone=0x958796, cap=0xc8b3a9, joint=0x594e5c;
const iron=0x44343c, copper=0xa36a3a, gold=0xf3b545, ivory=0xffe3b4;
const amber=new Color(2.12,.84,.14);

/** A seated fox carved from pale limestone. Each forepaw has its own
 * shoulder and wrist. The sweeping tail is cut into the outside haunch. */
function guardian(a:GeoAcc,x:number,y:number,z:number,side:number) {
  const facing=-side*.27, c=Math.cos(facing), s=Math.sin(facing);
  const p=(u:number,v:number,w:number):V3=>[x+c*u+s*w,y+v,z-s*u+c*w];
  // For a mirrored pair, turn the stone before cutting the eye sockets.
  const profile=(axis:'y'|'z',rows:number[][],paint:number,n=8)=>{
    const rings=rows.map(([u,v,w,rx,ry])=>ring(axis,[u,v,w],rx,ry,n).map(q=>p(...q)));
    loft(a,rings,paint,{capEnd:true,capStart:true});
  };
  const flank=0xddb587, breast=0xfce0b4, cream=0xffedc5, incision=0x574045;
  profile('y',[[0,.04,-.26,.77,.78],[0,.48,-.32,.88,.83],[0,1.24,-.23,.77,.78],
    [0,2.22,.08,.76,.75],[0,2.76,.22,.68,.62],[0,3.45,.21,.46,.52]],flank,10);
  profile('y',[[0,1.47,.55,.06,.09],[0,2.37,.44,.69,.65],
    [0,2.81,.32,.78,.63],[0,3.28,.28,.49,.49]],breast);
  for(const t of sides) {
    profile('y',[[.612*t,.058,-.45,.384,.608],[.752*t,.63,-.426,.437,.671],
      [.786*t,1.229,-.377,.357,.572],[.643*t,1.735,-.279,.144,.278]],flank);
    profile('y',[[.39*t,.09,.677,.218,.241],[.378*t,.456,.615,.146,.175],
      [.416*t,1.33,.438,.224,.232],[.511*t,2.038,.264,.285,.391],[.45*t,2.364,.168,.19,.206]],breast);
    profile('y',[[.409*t,0,.83,.269,.433],[.409*t,.181,.828,.274,.39],
      [.407*t,.286,.726,.204,.31]],cream);
  }
  // Horizontal sections of skull, receding below the cheekbones.
  profile('y',[[0,2.99,.428,.373,.453],[0,3.23,.397,.749,.663],
    [0,3.549,.294,.882,.734],[0,3.851,.231,.678,.638],[0,4.046,.166,.383,.337]],breast,10);
  for(const t of sides) {
    profile('y',[[.475*t,3.691,.191,.371,.309],[.674*t,4.034,.145,.274,.211],
      [.985*t,4.71,.207,.033,.032]],cream,6);
    const base=p(.387*t,3.823,.487), outer=p(.802*t,3.906,.392), tip=p(.909*t,4.482,.267);
    tri(a,base,t>0?outer:tip,t>0?tip:outer,0xc88558);
    fin(a,p(.21*t,3.127,.73),p(.482*t,3.568,.821),p(1.028*t,3.377,.277),.246,ivory);
    // Inlaid obsidian with a narrow sunlit brow.
    a.prim(UNIT.ico,...p(.415*t,3.575,.942),.276,.193,.129,incision,0,facing+t*.46,t*.36);
    a.prim(UNIT.ico,...p(.435*t,3.71,.868),.47,.114,.194,cream,0,facing+t*.45,t*.36);
  }
  profile('z',[[0,3.302,.757,.641,.316],[0,3.282,1.153,.367,.209],
    [0,3.32,1.414,.169,.105]],cream);
  a.prim(UNIT.ico,...p(0,3.368,1.426),.374,.252,.218,incision,0,facing);
  // Faceted tail changes direction from the hind leg to the edge of the plinth.
  const tail=[[.42,.62,-.87,.24],[.98,.437,-.59,.35],[1.18,.421,-.064,.41],
    [1.132,.39,.462,.341],[.961,.462,.925,.241],[.909,.677,1.188,.025]];
  const sections=tail.map(([u,v,w,r])=>ring('z',[side*u,v,w],r,r,7).map(q=>p(...q)));
  loft(a,sections.slice(0,4),flank);
  loft(a,sections.slice(3),ivory,{capEnd:true});
}

/** The new outer arch springs from the edges of the existing stair. A
 * second arch and open oak doors still lead into the playable table hall.
 * Above the terrace a raised grille stops well short of the player camera. */
export function crownGate(a:GeoAcc) {
  const z=-16.68, rear=z-2.93, spring=11.732, top=19.618, radius=4.265;
  const steps=8, angle=Math.acos(.82/(radius+.82));
  const point=(s:number,i:number,r:number,d:number):V3=>[
    s*((radius+.82+r)*Math.cos(i*angle/steps)-.82),spring+(radius+.82+r)*Math.sin(i*angle/steps),z+d];
  for(const s of sides) {
    // Backing wall with a vaulted soffit. The two halves meet on the centreline.
    for(let i=0;i<steps;i++){
      const base=(k:number,d:number)=>point(s,k,0,d);
      const edge=(k:number,d:number):V3=>[base(k,d)[0],top,z+d];
      const j=s>0?i:i+1,k=s>0?i+1:i;
      quad(a,base(j,0),edge(j,0),edge(k,0),base(k,0),grit);
      quad(a,base(k,-2.93),edge(k,-2.93),edge(j,-2.93),base(j,-2.93),stone);
      quad(a,base(j,0),base(k,0),base(k,-2.93),base(j,-2.93),joint);
      const start=point(s,i+.019,0,.49),end=point(s,i+.981,0,.49);
      // Keep radial end cuts flush with the apex instead of overlapping the keystone.
      const out=(q:number,w:number,d:number):V3=>{
        const [x,y,depth]=point(s,q,w,d);
        return [x-s*w*Math.cos(angle)*q/steps,y,depth];
      };
      for(const [lo,hi,d,paint] of [[0,.206,.49,0xd49243],[.212,.899,.39,i%2?0xbba79b:0xac9997],[.918,1.099,.443,cap]]) {
        const l=j+s*.019, r=k-s*.019;
        quad(a,out(l,lo,d),out(l,hi,d),out(r,hi,d),out(r,lo,d),paint);
        quad(a,out(l,hi,d),out(l,hi,0),out(r,hi,0),out(r,hi,d),grit);
      }
      quad(a,s>0?start:end,s>0?end:start,base(k,0),base(j,0),copper);
    }
    // Adjacent wall and the lintel of the side gallery.
    const x=s*7.032;
    a.box(x,15.626,z-1.465,5.54,7.998,2.93,grit);
    for(let row=0;row<9;row++){
      const n=row%2===0?3:4;
      for(let i=0;i<n;i++){
        const u=4.28+5.5*(i+.5)/n;
        a.box(s*u,12.14+row*.88,z+.032,5.5/n-.031,.846,.185,
          [0x918593,0x887e8c,0x8b8091,0x837c8a][Math.floor(hash2(i,row,s)*4)]);
      }
    }
    for(const h of [12.05,17.78,19.39])a.box(x,h,z+.112,5.638,.182,.41,stone);
    // Roll the gate jambs over the original balustrades.
    for(const [u,w,bottom] of [[4.49,.49,7.72],[9.417,.674,8.67]]) {
      const h=top-bottom;
      a.box(u*s,bottom+h*.5,z-.446,w,h,1.337,grit);
      for(let i=0;i<9;i++){
        a.box(u*s,bottom+h*(i+.5)/9,z+.277,w+.094,h/9-.034,.363,i%2?stone:0xab9a95);
      }
      for(const v of [bottom+.29,spring-.32,18.116,19.04])a.box(u*s,v,z+.123,w+.366,.274,1.013,cap);
    }
    // A corbelled shelf over the flower beds leaves the upper balcony
    // walkable to its original edge. The shelf clears the lower beds by 2m.
    const gx=6.031*s,gz=-12.401;
    for(const [h,w,d,c] of [[8.43,2.837,.444,grit],[8.773,2.79,.234,cap],[9.68,2.372,1.68,stone],
      [10.366,2.61,.257,grit],[10.553,2.954,.214,cap],[10.749,3.078,.197,ivory]]) {
      a.box(gx,h,gz,w,d,w,c);
    }
    a.box(gx,8.061,-13.543,2.395,.39,.487,grit);
    for(const t of sides)a.box(gx+t*.859,8.246,-13.018,.488,.234,1.414,cap,-.107);
    a.box(gx,9.682,gz+1.207,1.7,1.14,.102,joint);
    a.box(gx,9.682,gz+1.267,.742,.742,.069,copper,0,0,.785);
    a.box(gx,9.682,gz+1.315,.483,.483,.069,gold,0,0,.785);
    guardian(a,gx,10.845,gz,s);
    const u=4.41*s;
    a.box(u,11.36,z+.63,.19,1.167,.279,iron);
    a.prim(UNIT.cyl,u,11.87,z+.713,.62,.157,.62,copper)
      .prim(UNIT.ico,u,12.31,z+.713,.58,.88,.58,amber)
      .prim(UNIT.cone4,u,12.87,z+.713,.95,.628,.95,iron,0,.785);
  }
  a.box(0,top+.029,z-1.419,20.137,.32,3.381,cap);
  a.box(0,top+.299,z-1.493,20.657,.259,3.646,stone);
  for(let i=-6;i<=6;i++){
    const u=i*1.582;
    a.box(u,top+.916,z-.061,.94,1.01,.779,grit);
    a.box(u,top+1.474,z-.061,1.046,.138,.877,cap);
    a.box(u,18.941,z+.169,.43,.889,.442,stone,.229);
  }
  a.box(0,17.213,z+.474,1.096,1.129,.316,gold,0,0,.785);
  for(let i=-5;i<=5;i++) {
    const x=i*.707, end=spring+Math.sqrt((radius+.82)**2-(Math.abs(x)+.82)**2);
    const h=end-13.47;
    a.box(x,13.47+h/2,z-1.546,.197,h+.118,.23,iron);
    a.prim(UNIT.cone4,x,13.278,z-1.546,.268,.439,.283,copper,Math.PI,.785);
  }
  for(const y of [13.64,14.56,15.48]) {
    const w=(Math.sqrt((radius+.82)**2-(y-spring)**2)-.82)*2;
    a.box(0,y,z-1.402,w+.164,.197,.18,iron);
    for(let i=-2;i<=2;i++)if(Math.abs(i*1.414)<w*.5)a.box(i*1.414,y,z-1.29,.114,.114,.104,gold);
  }
  // Tie the parapet back to the stone hall above the cross passage.
  a.box(0,18.633,rear-1.528,15.5,2.567,3.081,grit);
}
