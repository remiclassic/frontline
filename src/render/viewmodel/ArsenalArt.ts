import type { ArsenalItem } from '../../core/Arsenal';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fine, loft, mix, ring, shade, tri, type V3 } from '../creatures/Sculpt';
import { enchanted } from './Enchanted';
import { closed } from './Tailoring';
import { markSurface, markInlay } from './Surfaces';
import { carving, marquetry, type Pattern } from './Marquetry';

const gilt=0xedbd63, ink=0x242331, leather=0x773d32;
export function enamel(item:ArsenalItem,finish?:number[]){
  const craft=carving(item);
  const paint=finish?.[0]??craft.lacquer;
  return [paint,finish?.[1]??mix(ink,paint,.24),finish?.[2]??mix(ink,paint,.13)];
}

// A narrow roll of brass follows the arch. Recessed runs of coloured wood
// continue around the back, so the near camera sees the same curved pattern.
export function carvedStock(a:GeoAcc,item:ArsenalItem,end:number,tint:number){
  const p=carving(item);
  const wood=p.wood, color=p.trim;
  const shape=p.arc;
  const cross=(t:number,width:number,low:number,high:number):V3[]=>{
    const z=65+(end-65)*t, bottom=-low,top=high;
    return [[-width*.66,top,z],[width*.66,top,z],[width,top-8,z],[width,bottom+8,z],
      [width*.68,bottom,z],[-width*.68,bottom,z],[-width,bottom+8,z],[-width,top-8,z]];
  };
  const tail=shape[2];
  const rings=[cross(0,21,33,36),cross(.18,20,21,32),cross(.46,22,shape[0],shape[1]),
    cross(.85,26,tail,42),cross(1,25,tail-5,38)];
  const start=a.pos.length;
  loft(a,rings,(_,n)=>n.y>.63?shade(wood,1.28):n.y<-.6?shade(wood,.55):n.y>.12?shade(wood,1.12):wood,closed);
  markSurface(a,start,'timber');
  const heel=a.pos.length;
  loft(a,[cross(.9,27,tail+2,44),cross(.955,28,tail+2,43),cross(1.04,27,tail-4,40),
    cross(1.07,24,tail-9,36)],(_,n)=>n.z>.6?ink:shade(leather,n.y>.1?1.24:.75),closed);
  markSurface(a,heel,'hide');
  const inlay=a.pos.length;
  loft(a,[cross(.855,27,tail+2,44),cross(.901,27,tail+2,44)],color);
  for(const side of [-1,1]){
    const top=rings.map(r=>r[side>0?1:0]);
    const path=top.map(([x,y,z])=>[x,y+1,z] as V3);
    const edge=(x:number,y:number,z:number,w:number):V3[]=>[[x-w,y,z],[x,y+1.5,z],[x+w,y,z],[x,y-1,z]];
    const seam=a.pos.length;
    loft(a,path.map(([x,y,z])=>edge(x,y,z,2.4)),color);
    markInlay(a,seam,.65);
    if(fine())loft(a,path.map(([,y,z])=>edge(side*6,y,z,3.1)),tint);
  }
  markSurface(a,inlay,'metal');
  if(item.family!=='hunt'&&item.family!=='launcher'){
    marquetry(a,p,end,tint);
    if(fine()){
      const cap=a.pos.length, z=65+(end-65)*1.07, y=(44-tail)*.5;
      const rim=(dz:number,r:number)=>ring('z',[0,y,z+dz],15*r,Math.min(34,tail*.43+6)*r,6);
      loft(a,[rim(-.2,1.15),rim(2,1.06),rim(3.2,.93)],color,closed);
      loft(a,[rim(3.3,.93),rim(4,.76)],shade(tint,.79),closed);
      const rose=(h:number,n:number)=>ring('z',[0,y,z+h],n,n,8);
      loft(a,[rose(3,11),rose(6,9),rose(7,7)],color,closed);
      a.prim(UNIT.ico,0,y,z+7,13,16,6,item.color);
      for(const k of [-1,1])a.prim(UNIT.ico,0,y+k*17,z+5,5,9,3,color);
      markSurface(a,cap,'enamel');
    }
  }
}

function fox(a:GeoAcc,s:number,x:number,y:number,z:number,r:number){
  const point=(u:number,v:number,d=0):V3=>[s*(x+d),y+v*r,z+u*r];
  const facet=(A:V3,B:V3,C:V3,col:number)=>s>0?tri(a,C,B,A,col):tri(a,A,B,C,col);
  for(const k of [-1,1]){
    const t=(u:number,v:number,h=0)=>point(u*k,v,h);
    const face=(A:V3,B:V3,C:V3,c:number)=>k>0?facet(A,B,C,c):facet(B,A,C,c);
    face(t(0,-.64,3),t(.92,.01,1),t(.73,1,1),gilt);
    face(t(0,-.64,3),t(.73,1,1),t(0,.48,2),0xc27a33);
    face(t(0,-.86,4),t(.82,-.08,2),t(.18,-.18,4),0xffe1aa);
    face(t(.13,-.16,5),t(.62,.14,4),t(.37,-.19,4),ink);
  }
  a.prim(UNIT.ico,s*(x+4),y-.74*r,z,5,r*.33,r*.36,ink);
}

function badge(a:GeoAcc,item:ArsenalItem,wide:number,p:Pattern,tint:number){
  const at=item.base==='pdw'?-111:-136,span=item.base==='pdw'?63:121, x=wide*.5;
  const start=a.pos.length;
  for(const s of [-1,1]){
    const point=(z:number,y:number,d:number):V3=>[s*(x+d),y,z];
    const stripe=(v:number,h:number,q:number,c:number)=>{
      const rail=(u:number,w:number):V3[]=>[point(at+u,v-w,q),point(at+u,v,q+1),point(at+u,v+w,q),point(at+u,v,q-1)];
      loft(a,[rail(-span*.64,.12),rail(-span*.32,h),rail(0,h),rail(span*.41,h),rail(span*.53,.15)],c,closed);
    };
    stripe(-12,21,2,ink);stripe(-12,17,4,tint);
    const halo=a.pos.length;
    stripe(7,1.6,4,p.trim);stripe(-31,1.5,4,p.trim);
    markInlay(a,halo,.72);
    const r=item.base==='pdw'?17:23;
    const bezel=(d:number,k:number)=>ring('x',[s*(x+d),-11,at],r*k,r*k,8,{rot:Math.PI/8});
    loft(a,[bezel(3,1.1),bezel(6,1),bezel(8,.84)],(_,n)=>n.y<-.2?shade(p.trim,.65):p.trim,closed);
    loft(a,[bezel(8,.82),bezel(9,.72)],item.id==='rifle'?0x712532:ink,closed);
    const seal=a.pos.length;
    if(item.id==='rifle')fox(a,s,x+9,-10,at,r*.69);
    else{
      for(let i=0;i<p.petals;i++){
        const t=i*Math.PI*2/p.petals+.16, u=r*.49;
        a.prim(UNIT.ico,s*(x+10),-11+u*Math.cos(t),at+u*Math.sin(t),4,r*.48,r*.18,p.trim,t);
      }
      a.prim(UNIT.ico,s*(x+11),-11,at,10,r*.72,r*.72,item.color);
    }
    markInlay(a,seal);
    if(fine()&&span>70)for(let j=-2;j<=2;j++){
      a.prim(UNIT.ico,s*(x+5),-12,at+(j<0?-25:25)+j*11,3,6,6,p.trim);
    }
  }
  markSurface(a,start,'enamel');
}

function band(a:GeoAcc,z:number,r:number,width:number,c:number){
  a.prim(UNIT.cyl,0,11,z,r*2,width,r*2,c,Math.PI/2);
}

export function adorn(a:GeoAcc,item:ArsenalItem,wide:number,end:number,front:number,length:number,tint:number){
  const {family}=item, p=carving(item);
  const start=a.pos.length;
  // Embroidered leather and the two-tone maker's mark are visible from above.
  for(const s of [-1,1]){
    a.box(22*s,42,-86,8,3,241,p.trim);
    a.box(22*s,44,-82,5,2,208,leather);
    const thread=a.pos.length;
    if(fine())for(let k=0;k<9;k++)a.box(s*22,45.2,10-22*k,3,1.3,8,0xf6d9a4,0,.38*s);
    markInlay(a,thread,.91);
    for(const z of [50,-54])a.prim(UNIT.cyl6,s*22,43,z,9,4,9,p.trim);
  }
  if(fine())for(const side of [-1,1]){
    // Engraved seams continue across the shaded panel facing the player.
    const x=side*(wide*.5+1);
    const line=a.pos.length;
    a.box(x,29,-92,3,2,276,p.trim);
    a.box(x,-21,0,3,3,107,p.trim);
    for(let j=0;j<3;j++)a.box(x,2,23+j*11,4,28-j*4,5,j===1?item.color:p.trim,.29);
    markInlay(a,line,.72);
    a.box(x,4,-60,3,5,73,shade(p.trim,.59));
    for(let j=0;j<5;j++)a.box(x,19,-133-j*17,4,12,6,j===0?p.trim:tint,.45);
  }
  markSurface(a,start,'metal');
  if(family==='launcher'||family==='hunt'){
    enchanted(a,item,wide,end,front,length,tint);
    return;
  }
  badge(a,item,wide,p,tint);
  const from=a.pos.length;
  const span=length-front;
  const heavy=family==='heavy',scope=family==='sniper', bell=family==='shotgun';
  const r=heavy?34:bell?38:family==='battle'?26:scope?19:16;
  const last=front+span*(heavy||scope?.84:bell?.99:family==='battle'?.65:.4);
  const cut=(z:number,k:number)=>ring('z',[0,11,-z],r*k,r*k,10);
  loft(a,[cut(front,1.08),cut(front+6,1.1),cut((last+front)*.5,bell?.7:.89),cut(last-5,bell?1.32:.88),cut(last,bell?1.37:.79)],
    (_,n)=>shade(tint,n.y>.27?1.29:n.y<-.3?.63:.93),closed);
  const rings=a.pos.length;
  band(a,-front-5,r*1.14,7,p.trim);band(a,-last,bell?r*1.4:r*.97,9,p.trim);
  markInlay(a,rings,.84);
  if(scope||family==='marksman'){
    band(a,-length+14,scope?27:19,scope?54:29,ink);
    for(const z of [-248,-225,-65])a.prim(UNIT.cyl,0,88,z,66,8,66,p.trim,Math.PI/2);
  }else if(heavy||family==='light'){
    for(const s of [-1,1])for(let i=0;i<3;i++)
      a.box(s*(wide/2+3),0,-239+i*16,6,58-6*i,9,i===0?p.trim:leather,.14);
  }
  markSurface(a,from,'metal');
}
