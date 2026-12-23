import * as T from 'three/webgpu';
import { GeoAcc } from '../world/Geo';
import { both } from '../render/creatures/Fox';
import { finish } from '../render/creatures/Finish';
import { loft, quad, ring, shade, tri, type V3 } from '../render/creatures/Sculpt';

// Millimetres relative to the neck socket. The face looks down local -Z.
// The eye sockets, lids and gaze share one tangent plane on each cheek.
const ink=0x261414, tawny=0xc27734, honey=0xe49a4c, cream=0xffdfa8;
const umber=0x50281c, chestnut=0x71351e, russet=0x984923;
const eyeY=196;
const eyeZ=(x:number)=>-151+(x-68)*.46;
const front:V3=[0,0,-1];

function fur(a:GeoAcc,name:string) {
  const g=a.build().scale(.001,.001,.001);
  g.name='Rowan · '+name;
  return g.setAttribute('finish',finish(a,'head:lion'));
}

// A curved tapered lock. Its wide axis lies across the surface of the mane,
// with a brighter ridge where the clump turns towards the light.
function lock(a:GeoAcc,root:V3,knee:V3,point:V3,width:number,depth:number,color:number,normal:V3=front,low=false) {
  const p=new T.Vector3(...root), q=new T.Vector3(...knee), r=new T.Vector3(...point);
  const tangent=r.clone().sub(p).normalize();
  const across=new T.Vector3(...normal).cross(tangent).normalize();
  const out=tangent.cross(across).normalize();
  const rows=(low?[0,.52]:[0,.32,.62,.84]).map(t=>{
    const c=p.clone().lerp(q,t).lerp(q.clone().lerp(r,t),t);
    const k=(.74+.45*Math.sin(t*3.8))*(1-t*t);
    return Array.from({length:low?4:7},(_,i):V3=>{
      const theta=i*2*Math.PI/(low?4:7);
      return c.clone().addScaledVector(across,width*k*Math.sin(theta))
        .addScaledVector(out,depth*k*Math.cos(theta)).toArray();
    });
  });
  loft(a,rows,(_,n)=>shade(color,.93+.18*n.y+.07*n.dot(out)),{capStart:true,capEnd:point});
}

function mane(a:GeoAcc,low:boolean) {
  // Continuous ruff under the separate locks. The dark bib meets the collar.
  const rows:V3[]=[[-104,54,94],[-57,151,154],[51,213,180],[160,231,185],[236,203,164],[310,139,119],[339,66,64]];
  loft(a,rows.map(([y,w,d])=>ring('y',[0,y,39],w,d-11,low?9:16,{jitter:.045})),
    (p,n)=>p.y<30?0x4d2114:n.y>.3?chestnut:0x602913,{capStart:true,capEnd:true});
  both(a,()=>{
    const side:V3=[.85,0,-.52];
    lock(a,[75,282,-68],[130,217,-121],[203,205,-115],46,29,russet,front,low);
    lock(a,[129,229,-50],[213,172,-59],[250,113,-91],57,44,chestnut,side,low);
    lock(a,[91,171,-111],[179,134,-138],[206,74,-136],44,30,russet,front,low);
    lock(a,[129,132,-91],[219,63,-62],[211,-12,-47],60,44,0x6c2d17,side,low);
    lock(a,[86,114,-126],[157,41,-127],[112,-42,-112],51,34,chestnut,front,low);
    lock(a,[44,56,-109],[89,-13,-147],[28,-92,-100],51,47,0x5b2414,front,low);
    // Sweep the outside locks back and down, leaving space for the ears.
    for(let i=0;i<6;i++) {
      const t=i*.29, x=Math.cos(t), z=Math.sin(t), delta=27*Math.sin(i*4);
      const normal:V3=[x,0,z];
      lock(a,[151*x,253+delta,34+127*z],[232*x,195,48+174*z],[258*x,112+delta,76+174*z],
        49,39,i%2?0x883a19:chestnut,normal,low);
      lock(a,[175*x,155,35+137*z],[236*x,58+delta,42+161*z],[200*x,-20+delta,56+139*z],
        50,48,i%2?0x71331b:umber,normal,low);
      if(!low)lock(a,[107*x,298,13+91*z],[168*x,304,55+131*z],[204*x,213+delta,91+141*z],
        37,29,i%2?0x94451c:chestnut,normal);
    }
    if(!low){
      lock(a,[78,259,-94],[156,189,-125],[189,195,-139],27,17,0xac552a);
      lock(a,[101,187,-115],[183,157,-153],[215,142,-124],29,17,0x793116);
      lock(a,[111,147,-128],[180,102,-157],[182,45,-131],28,19,0x8c3e1b);
      lock(a,[84,91,-134],[132,18,-157],[71,-33,-152],35,20,0x70301a);
      lock(a,[22,35,-130],[55,-15,-165],[0,-62,-141],28,22,0x7b341b);
    }
  });
  // Asymmetric crest swept over the crown.
  lock(a,[-68,251,-75],[-152,357,15],[-135,336,119],66,49,0x803517,[-1,1,0],low);
  lock(a,[59,253,-72],[153,326,8],[125,318,138],69,52,0x843919,[1,1,0],low);
  lock(a,[-8,262,-79],[-32,387,-53],[-101,362,116],84,53,chestnut,[0,1,-.76],low);
  lock(a,[-4,265,-113],[5,344,-112],[107,342,43],52,33,russet,[.2,1,-1],low);
  lock(a,[17,265,-120],[-41,341,-144],[-143,288,-35],43,29,0x98431a,[0,1,-1],low);
  if(!low)lock(a,[-2,303,-81],[-41,369,-87],[-86,382,-12],38,20,0xa24b20,[.3,1,-.9]);
}

function muzzle(a:GeoAcc,low:boolean) {
  const sides=low?8:14;
  const section=(y:number,x:number,d:number,z:number)=>ring('y',[0,y,z],x,d,sides);
  loft(a,[
    section(40,69,77,-62),section(91,112,98,-72),section(153,148,122,-34),
    section(208,146,123,-32),section(253,129,109,-27),section(287,91,80,-21)
  ],(c,n)=>n.y<-.25?0x925023:c.y>230?honey:c.y<118?0xaf5e29:tawny,{capStart:true,capEnd:[0,305,-19]});
  // Angular lower jaw and short cream chin tuft.
  loft(a,[section(30,48,34,-153),section(48,79,56,-149),section(81,89,62,-148),
    section(109,77,45,-145)],(_,n)=>n.y<-.24?0xb48357:0xe9bf88,
    {capStart:[0,16,-168],capEnd:true});
  lock(a,[0,73,-194],[0,48,-225],[0,12,-194],43,17,cream,front,low);
  both(a,()=>{
    lock(a,[53,188,-123],[104,155,-153],[156,134,-107],35,26,0xc7712b,front,low);
    lock(a,[39,148,-125],[110,121,-128],[135,76,-81],37,25,0x994820,front,low);
    if(!low)lock(a,[31,72,-182],[51,47,-207],[28,25,-197],22,14,0xf3cc92);
  });

  // The two whisker pads meet under the nose. A thin ink edge turns down at the corners.
  const pad=(x:number,y:number,z:number,w:number,h:number)=>ring('z',[x,y,z],w,h,sides);
  both(a,()=>{
    loft(a,[pad(45,112,-119,52,53),pad(43,118,-169,53,48),pad(36,121,-209,44,37),
      pad(25,121,-232,27,22)],(p,n)=>n.y<-.45?0xd9a66c:p.y>139?0xffe7b9:cream,
      {capStart:true,capEnd:[19,124,-237]});
    const lip:V3[]=[[0,97,-228],[24,92,-224],[57,80,-205],[76,78,-184],[86,72,-169]];
    for(let j=1;j<lip.length;j++){
      const [x,y,z]=lip[j-1], [u,v,w]=lip[j];
      quad(a,[x,y,z],[x,y+5,z],[u,v+5,w],[u,v,w],ink);
    }
    if(!low)for(const i of [-1,0,1]){
      // Three whiskers arc out from each pad, thinning towards the mane.
      const root:V3=[49,121+i*8,-235], mid:V3=[79,114+i*12,-215];
      const end:V3=[129-i*4,97+i*19,-184];
      const raised=([x,y,z]:V3):V3=>[x,y+2.1,z];
      quad(a,root,raised(root),raised(mid),mid,0xac7041);
      tri(a,mid,raised(mid),end,0xffd897);
    }
  });
  // Warm bridge, dark trapezoid nose, cleft and paired nostrils.
  loft(a,[pad(0,194,-120,54,37),pad(0,170,-166,39,33),pad(0,148,-219,47,25)],
    (_,n)=>n.y>.3?0xe19a50:0xb76530,{capStart:true,capEnd:[0,143,-235]});
  const nose:V3[]=[[-46,144,-222],[-32,156,-229],[0,159,-233],[32,156,-229],[46,144,-222],
    [31,132,-234],[0,116,-242],[-31,132,-234]];
  for(let j=0;j<nose.length;j++)tri(a,[0,143,-250],nose[j],nose[(j+1)%nose.length],j<4?0x61352a:0x2a1717);
  both(a,()=>{
    tri(a,[11,140,-248],[28,145,-241],[36,140,-235],0x150e0c);
    quad(a,[0,98,-229],[0,119,-244],[3,119,-243],[2,98,-229],ink);
  });
}

function eyes(a:GeoAcc,expression:GeoAcc,lids:GeoAcc,low:boolean){
  const socket=[[30,189],[42,199],[66,208],[89,211],[105,207],[97,195],[77,183],[54,183]];
  // Fan winding follows the eye outline clockwise when viewed along +Z.
  const lens=(g:GeoAcc,outline:number[][],x:number,y:number,d:number,color:number,bulge=0)=>{
    const edge=outline.map(([u,v]):V3=>[u,v,eyeZ(u)-d]);
    for(let j=0;j<edge.length;j++)tri(g,[x,y,eyeZ(x)-d-bulge],edge[j],edge[(j+1)%edge.length],color);
  };
  both(a,()=>{
    lens(a,socket,68,eyeY,2,ink,4);
    const inset=socket.map(([x,y])=>[68+(x-68)*.84,eyeY+(y-eyeY)*.73]);
    lens(a,inset,68,eyeY,5,0xffe7bd,3);
  });
  const live=low?a:expression;
  both(live,()=>{
    const disc=(x:number,y:number,w:number,h:number,d:number,color:number)=>
      lens(live,ring('z',[x,y,0],w,h,low?7:14),x,y,d,color,1);
    disc(61,eyeY+2,16,13,9,0x361814);
    disc(61,eyeY+2,13.6,11,11,0xe08b29);
    disc(60,eyeY+3,9,9,13,0x160e0f);
    disc(55,eyeY+6,3,3,15,0xfff8d9);
    // A heavy swept brow in three planes, dark at the socket.
    const arch=(x:number,y:number,r:number,d:number)=>ring('x',[x,y,eyeZ(x)-7],d,r,low?5:8);
    loft(live,[arch(16,205,10,11),arch(37,212,15,19),arch(78,225,19,21),arch(101,223,14,14)],
      (_,n)=>n.y>.19?0xffdaa0:n.y<-.22?0x502316:0xa85d2b,{capStart:true,capEnd:[129,205,-99]});
  });
  both(lids,()=>{
    const arc=socket.map(([x,y])=>[x,y-eyeY]);
    lens(lids,arc,68,0,18,0xb86c2d,3);
    quad(lids,[36,-4,eyeZ(36)-21],[36,0,eyeZ(36)-21],[96,3,eyeZ(96)-21],[96,-1,eyeZ(96)-21],ink);
  });
}

function ear(low:boolean) {
  const a=new GeoAcc(), n=low?8:14;
  const loop=(w:number,h:number,z:number)=>ring('z',[0,24,z],w,h,n);
  const rim=loop(44,50,-12), inner=loop(34,39,-17);
  loft(a,[loop(34,42,15),loop(47,53,1),rim],(_,n)=>n.y>.4?0xeeac5c:0x9c4b20,{capStart:[0,22,23]});
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    quad(a,rim[i],rim[j],inner[j],inner[i],0xe49a51);
    tri(a,inner[i],inner[j],[0,20,1],i<n/2?0x68301e:0x4a2015);
  }
  return fur(a,'ear');
}

export function lionHead(level:0|1) {
  const a=new GeoAcc(), expression=new GeoAcc(), lids=new GeoAcc(), low=level===1;
  mane(a,low);
  muzzle(a,low);
  eyes(a,expression,lids,low);
  const round=ear(low);
  return {
    head:fur(a,'lion'), expression:fur(expression,'gaze'), lids:fur(lids,'blink'),
    ears:[round,round], earPos:[.154,.25,-.079] as V3, earScale:[1,1,1] as V3, earRest:[.04,-.49,-.14] as V3,
    eyeY:eyeY/1000, eyeHeight:.019, eyeAxis:{z:-.003,gain:.6},
    headY:.55, headScale:1.23,
  };
}
