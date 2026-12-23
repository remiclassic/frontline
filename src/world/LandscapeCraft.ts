import { Color } from 'three/webgpu';
import type { DistrictSite } from './District';
import { UNIT, type GeoAcc } from './Geo';
import { gonfalon } from './WonderCraft';
import { limb } from './Botany';
import { cascade } from './Orchard';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { rosette, spires } from './BorderPlants';
import { roadDist, trenchDist } from './Layout';

const sides=[-1,1],pi=Math.PI, brass=0xf0b54e, warm=new Color(2.76,1.31,.33);
const finishes={
  priory:[0x807468,0xc7ac84,0x463335,0x364963,0x9d3235],
  astrolabe:[0x46635b,0xd9bf8f,0x503739,0x147565,0x116556],
  mill:[0x8b715e,0xe4bd84,0x563531,0x983f31,0x196163],
  relay:[0x58617a,0xbecfe0,0x34344c,0x395583,0x315898],
  quarry:[0x645970,0xd3a574,0x4c3141,0x914136,0x863528],
  shrine:[0x6e4741,0xf2cb8e,0xa62d27,0x135b5f,0xaf3023]
};
type Order=keyof typeof finishes;

/** Roofed lookout lantern on a stepped octagonal pier. The narrow footprint
 * is checked at ground level, the wider gallery hangs above head height. */
function lookout(w:DistrictSite,x:number,z:number,style:Order,k:number,turn=0) {
  if(!w.clear(x,z,4.1*k,4.1*k,turn)||roadDist(x,z)<4.3||trenchDist(x,z)<3.6)return;
  const a=w.acc(x,z),y=w.h(x,z),[stone,lip,post,roof,cloth]=finishes[style];
  const arcane=style==='astrolabe', ice=style==='relay', temple=style==='shrine';
  const tier=ice||arcane||temple;
  const at=(i:number,r:number,h:number):V3=>[x+k*r*Math.sin(turn+i*pi/4),y+h*k,z+k*r*Math.cos(turn+i*pi/4)];
  const drum=(h:number,r:number,height:number,c:number|Color)=>
    a.prim(UNIT.cyl,x,y+h*k,z,r*k*2,k*height,r*k*2,c,0,turn+pi/8);
  drum(2.91,1.53,7.93,stone);
  w.solid(x,y-1,z,2.85*k,6.9*k+1,2.85*k,turn);
  w.reserve(x,z,1.67*k,1.67*k,turn);
  for(const [h,r,d,c] of [[.28,1.88,1.3,stone],[.93,1.78,.27,lip],[1.31,1.63,.26,post],
    [5.09,1.62,.18,lip],[6.43,1.81,.41,post],[6.82,2.16,.34,lip],[7,2.28,.18,post],
    [8.2,.81,2.31,warm],[9.36,2.24,.29,post],[9.61,2.61,.19,brass]] as const)drum(h,r,d,c);
  for(let i=0;i<8;i++){
    const t=turn+i*pi/4;
    const bar=(r:number,h:number,b:number,v:number,d:number,c:number|Color)=>
      a.box(...at(i,r,h),k*b,v*k,d*k,c,0,t);
    bar(1.44,3.36,.62,2.87,.16,post);
    bar(1.54,3.41,.246,2.54,.106,i%2?warm:0x333342);
    bar(1.54,1.935,.87,.162,.51,lip);
    bar(1.64,8.18,.201,2.31,.201,post);
    bar(1.64,9.031,.443,.21,.44,brass);
    limb(a,at(i,1.38,5.28),at(i,2.01,6.78),k*.176,k*.239,post,4);
    for(const h of [7.26,7.91])limb(a,at(i,1.68,h),at(i+1,1.68,h),.081*k,.081*k,post,4);
    if(i%4===0)gonfalon(a,at(i,1.955,6.44),t,k*1.34,3.96*k,cloth,arcane?'sprig':'star');
    if(i%2&&style==='priory')cascade(a,...at(i,1.9,6.86),k*.86,t,k*2.53,'lilac');
    if(i%2&&ice)a.prim(UNIT.cone,...at(i,2,6.21),.41*k,1.52*k,.41*k,0xa1dbff,pi);
  }
  a.prim(UNIT.cone,...at(0,0,11.46),k*5.82,k*3.73,k*5.82,ice?0xd7e3f5:roof,0,turn+pi/8);
  if(tier) {
    drum(12.27,1.28,1.24,lip);
    drum(12.81,1.48,.22,brass);
    a.prim(UNIT.cone,...at(0,0,14.02),k*3.72,k*2.56,k*3.72,roof,0,turn+pi/8);
  }
  const cap=tier?15.11:13.19;
  drum(cap,.134,1.95,brass);
  a.prim(UNIT.ico,...at(0,0,cap+.73),k*.51,k*.83,k*.51,arcane?warm:brass);
  if(style==='mill'){
    // Four tapered sails. The hub projects far enough to clear the gallery.
    const p=(r:number,t:number,d:number):V3=>[x+k*r*Math.cos(t)*Math.cos(turn)+k*d*Math.sin(turn),
      y+k*(7.3+r*Math.sin(t)),z-k*r*Math.cos(t)*Math.sin(turn)+k*d*Math.cos(turn)];
    limb(a,p(0,0,0),p(0,0,3.73),.27*k,.33*k,post,7);
    for(let i=0;i<4;i++){
      const t=i*pi/2+.42;
      limb(a,p(0,t,3.22),p(5.72,t,3.22),.13*k,.075*k,post,5);
      for(let j=0;j<6;j++)a.box(...p(1.77+j*.697,t+.173,3.2),.681*k,(.52+.156*j)*k,.087*k,
        j===5?cloth:0xffdea9,0,turn,t+.22);
    }
  }
}

/** Garland between two existing structural points. The catenary and lamp
 * drops are baked into one opaque batch, including the alternating shades. */
export function festiveLine(a:GeoAcc,start:V3,end:V3,sag:number,n:number,ink:number,light=warm) {
  const p=(i:number):V3=>[start[0]+(end[0]-start[0])*i/n,start[1]+(end[1]-start[1])*i/n-4*sag*i/n*(1-i/n),start[2]+(end[2]-start[2])*i/n];
  for(let i=1;i<=n;i++){
    limb(a,p(i-1),p(i),.045,.045,0x593231,4);
    if(i===n||i%2===0)continue;
    const [x,y,z]=p(i),r=i%4===3?.31:.244;
    a.prim(UNIT.cyl6,x,y-.56,z,r*1.64,r*2.27,r*1.64,light);
    for(const t of sides)a.prim(UNIT.cyl6,x,y-.56+t*r*1.16,z,r*1.86,.096,r*1.86,ink);
    a.box(x,y-.18,z,.053,.39,.053,ink);
    a.prim(UNIT.ico,x,y-.66-r*1.75,z,.13,.36,.13,brass);
  }
}

// Stone stiles at the cloister and split rail fencing beside the railmen's
// trail. The rails are carried only between consecutive surveyed posts.
function verge(w:DistrictSite,x:number,z:number,yaw:number,fall:boolean) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const sign of sides){
    let last:V3|undefined;
    for(let i=0;i<5;i++){
      const k=sign*(2.51+.44*Math.cos(i*1.1)), d=3.32+i*2.02;
      const u=x+k*c-d*s, v=z-k*s-d*c, a=w.acc(u,v), y=w.h(u,v);
      const near=fall?0x684239:0x88796e, trim=fall?0xeb9a40:0xe6c69a;
      if(i<4)for(let j=0;j<26;j++){
        const t=j*2.4,angle=t*2.6+i;
        const px=u+Math.cos(t)*j*.056,pz=v+Math.sin(t)*j*.052;
        const q=(r:number,l:number,lift:number):V3=>{
          const dx=px+r*Math.cos(angle)+l*Math.sin(angle),dz=pz+r*Math.sin(angle)-l*Math.cos(angle);
          return [dx,w.h(dx,dz)+lift,dz];
        };
        const m=q(0,0,.126), tip=q(.24,0,.109),base=q(-.12,0,.091);
        const colour=fall?[0xa53421,0xf19821,0xd24f21,0xefab26][j%4]:[0x607426,0x779631,0x9eae29][j%3];
        for(const side of sides){
          const edge=q(.011,side*.112,.081);
          tri(a,base,edge,tip,colour);tri(a,tip,edge,base,colour);
          tri(a,base,m,edge,colour);tri(a,edge,m,tip,colour);
        }
      }
      if(!w.clear(u,v,.63,.63,0)||roadDist(u,v)<3.05) {last=undefined;continue}
      const h=fall?1.08:(i%3?.95:1.7),width=fall?.212:.546;
      a.box(u,y+h*.5-.09,v,width,h+.18,width,near,0,yaw);
      for(const dy of [.18,h-.13])a.box(u,y+dy,v,width+.082,.112,width+.082,trim,0,yaw);
      if(i%3===0&&!fall){
        a.box(u,y+h+.196,v,.423,.498,.423,warm);
        a.prim(UNIT.cone4,u,y+h+.621,v,1.156,.435,1.156,0x2b5447,0,yaw+pi/4);
        a.prim(UNIT.ico,u,y+h+.904,v,.162,.264,.162,brass);
      }
      if(last){
        for(const lift of [.426,.802])limb(a,[last[0],last[1]+lift,last[2]],[u,y+lift,v],.092,.088,fall?0x92552e:0x614336,5);
      }
      last=[u,y,v];
      spires(a,u,y,v+.26,.94,fall?0xf87628:0xe5a6f3);
    }
  }
}

// A sheltered ferry stop built over the bank. Pilings stay out of the
// bridge lanes. The long struts and notched eaves show through the mist.
function ferry(w:DistrictSite,x:number,z:number,t:number) {
  const a=w.acc(x,z),y=w.h(x,z),s=Math.sin(t),c=Math.cos(t);
  if(!w.clear(x,z,4.56,3.48,t)||roadDist(x,z)<5.46)return;
  const p=(u:number,h:number,d:number):V3=>[x+c*u+s*d,y+h,z-s*u+c*d];
  const post=0x563627,wood=0xa46139,tile=0x2a5a54;
  for(const side of sides){
    for(const k of sides) {
      const u=side*1.86,d=k*1.35,[px,,pz]=p(u,0,d),ground=w.h(px,pz);
      const top=y+5.109;
      a.box(px,(ground+top)/2-.265,pz,.344,top-ground+.53,.339,post,0,t);
      w.solid(px,ground-.5,pz,.344,top-ground+.5,.339,t);
      for(const h of [1.59,3.76,4.47])a.box(...p(u,h,d),.451,.137,.45,brass,0,t);
      limb(a,p(u,3.31,d),p(side*.611,4.62,d),.158,.116,wood,4);
      if(k>0)gonfalon(a,p(u,4.22,d+.271),t,.831,1.764,0xa1323e,'wheel');
    }
    a.box(...p(0,4.69,side*1.35),5.42,.33,.327,wood,0,t);
    for(let j=0;j<5;j++)a.box(...p(0,6.11-j*.317,side*(.219+.486*j)),5.27+j*.131,.204,.767,
      j%2?0x397267:tile,side*.552,t);
    a.box(...p(0,4.759,side*2.393),6.12,.155,.127,brass,0,t);
    festiveLine(a,p(-1.8,4.57,side*1.39),p(1.8,4.57,side*1.39),.42,6,post);
  }
  a.box(...p(0,6.36,0),5.949,.193,.29,wood,0,t);
  for(let j=0;j<5;j++){
    const [x,,z]=p((j-2)*1.08,0,-1.91);
    rosette(a,x,w.h(x,z),z,1.69,j,[0x24452f,0x738238,0x93aa4d],true);
  }
}

export function landscapeCraft(w:DistrictSite){
  const place=(style:Order,sites:number[][])=>{
    for(const [x,z,k,yaw] of sites)lookout(w,x,z,style,k,yaw);
  };
  switch(w.map.id){
    case 'valley':
      verge(w,-143,118,-2.31,false);
      festiveLine(w.acc(-130,130),[-139,w.h(-139,137)+5.88,137],[-120,w.h(-120,124)+6.73,124],1.523,20,0x385344);
      place('priory',[[-105,157,1.63],[-124,158,1.19],[99,-92,1.12]]);
      place('mill',[[113,-63,1.51,-1.74]]);
      for(const t of sides){
        const x=t*305,h=w.h(x,8);
        festiveLine(w.acc(x,8),[x,15.43+h,-8],[x,15.43+h,9],3,10,0x94382d);
        festiveLine(w.acc(x,8),[x,15.43+h,9],[x,15.43+h,26],3,10,0x94382d);
      }
      break;
    case 'ironwood':place('astrolabe',[[-19,13,1.73],[3,-4,2.18],[-62,-19,1.13],[-41,-40,1.16]]);break;
    case 'hollowlands':place('astrolabe',[[-66,-107,1.27],[-25,-104,1.51],[-59,-69,.82],[-30,-65,.99]]);break;
    case 'dreadmarsh':
      place('astrolabe',[[-9,-36,1.86],[21,-40,1.31]]);
      ferry(w,-46,16,-.57);
      ferry(w,-26,24,-1.47);
      ferry(w,24,-26,2.53);
      break;
    case 'jungle':place('astrolabe',[[-93,-152,2.21],[-46,-157,2.58]]);break;
    case 'big-valley':
      for(const [x,z] of [[80,215],[-158,-45],[235,-85]]){
        place('mill',[[x-33,z+16,1.34,-2.49],[x+35,z+18,1.95,-2.32]]);
      }
      break;
    case 'briarwood':
      verge(w,-52,20,-1.19,true);
      place('priory',[[-18,-4,1.741],[-23,24,1.13],[-6,1,1.39]]);
      break;
    case 'bellgarden':place('shrine',[[22,-24,1.43],[-21,-31,1.98],[-28,-13,.98]]);break;
    case 'shatterpeaks':
      place('quarry',[[3,-121,1.51],[45,-117,1.17],[42,-146,1.91]]);
      // Stepped ore veins emerge from the steep faces above the road.
      for(let i=0;i<19;i++){
        const t=i*2*pi/19,r=29+Math.sin(5*t)*2.6;
        const x=23+r*Math.cos(t),z=-103+r*Math.sin(t),y=w.h(x,z);
        // The south saddle is the approach on foot. Keep the outcrops on
        // the walls of the bowl and out of the saddle and chapel steps.
        if(z>-87||roadDist(x,z)<5.2||y<23||w.h(x-3*Math.cos(t),z-3*Math.sin(t))>y-2.37)continue;
        const a=w.acc(x,z);
        for(let j=-2;j<=2;j++){
          const u=x+1.66*j*Math.sin(t),v=z-1.66*j*Math.cos(t);
          const h=w.h(u,v),height=3.1+2.59*Math.cos(j*.74);
          a.prim(UNIT.cyl6,u,h+height*.5-3,v,2.66,height+6,2.74,j%2?0x566078:0x626b85,0,t);
          a.prim(UNIT.cyl6,u,h+height,v,2.83,.39,2.83,0xd7ebff,0,t);
          if(j%2===0){
            a.prim(UNIT.cyl6,u,h+height+1.14,v,1.15,2.49,1.21,0x41a8c0,0,t);
            a.prim(UNIT.cone,u,h+height+3,v,1.19,1.36,1.2,0x9bffff,0,t);
          }
        }
      }
      break;
    case 'ember-pass':place('relay',[[-113,61,2.11],[-164,82,1.21],[-129,92,1.62],[-76,54,2.74]]);break;
  }
}

