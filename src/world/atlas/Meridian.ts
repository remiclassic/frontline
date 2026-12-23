import {carvedColumn,sunDisc} from './Carving';
import * as THREE from 'three/webgpu';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { quad } from '../../render/creatures/Sculpt';
import { limb } from '../Botany';
import { UNIT } from '../Geo';

export function meridian(base:MapDef):MapDef {
  return {...base,id:'meridian',name:'Noon Meridian',size:550,
    description:'Follow the moving shadow around the sundial to score. The brass mirrors mark the outer approaches.',
    terrain:{...base.terrain,seed:537,ponds:[{x:112,z:67,r:18,depth:3}]},
    hq:[{x:-230,z:0},{x:230,z:0}],modes:['koth','conquest','sandbox'],
    objectives:[
      {id:'A',name:'Caravan Wells',x:-157,z:35,r:20,site:'village'},
      {id:'B',name:'Western Observatory',x:-87,z:-64,r:18,site:'temple'},
      {id:'C',name:'Solar Dial',x:0,z:0,r:10,site:'plaza'},
      {id:'D',name:'Mirror Gardens',x:88,z:30,r:20,site:'ruins'},
      {id:'E',name:'Archive Steps',x:157,z:-50,r:20,site:'temple'},
    ],koth:2,
    roads:[[[-230,0],[-157,35],[0,0],[88,30],[230,0]],[[-185,15],[-87,-64],[0,0],[157,-50],[230,0]]],
    groves:[{x:0,z:0,r:68,clear:true}],trenches:[],fields:[],props:[],
  };
}

const gold=0xffbc4b, bronze=0x884122, teal=0x11787b, sand=0xf6cd8e, red=0xbc5631;
export function meridianShadow(group:THREE.Group,y:number,h:(x:number,z:number)=>number) {
  const mirrors:THREE.Group[]=[];
  const rimMat=new THREE.MeshStandardNodeMaterial({color:0xcc832d,metalness:.32,roughness:.32});
  const glass=new THREE.MeshStandardNodeMaterial({color:0xf4e6ba,roughness:.17,metalness:.18,side:THREE.DoubleSide});
  const face=new THREE.CircleGeometry(4.65,48),frame=new THREE.TorusGeometry(5,.53,8,48);
  const studs=new THREE.TorusGeometry(4.62,.14,6,48);
  for(const side of [-1,1])for(const z of [-24,0,24]){
    const x=side*(z?45:54),mirror=new THREE.Group();
    mirror.position.set(x,h(x,z)+15,z);
    mirror.add(new THREE.Mesh(face,glass),new THREE.Mesh(frame,rimMat),new THREE.Mesh(studs,rimMat));
    group.add(mirror);mirrors.push(mirror);
  }
  const shadow=new THREE.Group();
  const ray=new THREE.Mesh(new THREE.PlaneGeometry(4,29),new THREE.MeshBasicNodeMaterial({color:0x482f39,transparent:true,opacity:.62}));
  ray.rotation.x=-Math.PI/2;
  ray.position.z=14.5;
  shadow.add(ray);
  const rim=new THREE.Mesh(new THREE.RingGeometry(9.6,10,64),new THREE.MeshBasicNodeMaterial({color:0xffc94f}));
  rim.rotation.x=-Math.PI/2;
  rim.position.set(0,.015,21);
  shadow.add(rim);
  shadow.position.y=y+.16;
  group.add(shadow);
  return (point?:{x:number;z:number},seconds=0)=>{
    // Bisect the rotating sun direction and the line to the centre of the dial.
    const angle=seconds*Math.PI/90;
    for(const reflector of mirrors){
      const {x,z}=reflector.position;
      const d=Math.hypot(x,z);
      reflector.rotation.order='YXZ';
      reflector.rotation.y=Math.atan2(-x/d-.5*Math.sin(angle),-z/d-.5*Math.cos(angle));
      reflector.rotation.x=-.3+.12*Math.sin(angle+x);
    }
    shadow.visible=!!point;
    if(point)shadow.rotation.y=Math.atan2(point.x,point.z);
  };
}

export const buildMeridian:typeof buildSunspire=(site,col,nav)=>{
  const {h,acc}=site, a=acc(0,0), y=h(0,0);
  const solid=(x:number,z:number,w:number,d:number,top:number)=>{
    col.addBox(x,z,w/2,d/2,0,h(x,z)-2,top);
    nav.blockRect(x,z,w/2,d/2,0);
  };
  // Hexagonal pavers fitted around the dial. A raised brass inlay sits
  // above the tiles so the moving shadow remains legible on both renderers.
  for(let row=-12;row<=12;row++)for(let cell=-11;cell<=11;cell++){
    const x=3.1177*(cell+.5*(row&1)),z=row*2.7,r=Math.hypot(x,z);
    if(r<4||r>34)continue;
    a.prim(UNIT.cyl6,x,y+.031,z,3.54,.062,3.54,[0xc38559,0xdca36f,0xeac389,0xeeb979][(row*3+cell*7)&3]);
  }
  // A graduated floor with twelve brass hour marks and turquoise quarter points.
  a.prim(UNIT.cyl16,0,y-.12,0,74,.34,74,sand);
  for(let i=0;i<96;i++){
    const t=i*Math.PI/48, x=Math.sin(t),z=Math.cos(t);
    for(const r of [8,13,29,34])
      a.box(x*r,y+.065,z*r,r*.067,.035,r===34?.68:.22,r===34?teal:bronze,0,t);
    a.box(x*31,y+.086,z*31,i%8?.18:.8,.06,i%8?1:3,i%24?bronze:teal,0,t);
    if(i%8===0)a.box(x*11,y+.085,z*11,1.4,.04,1.4,gold,0,t+.785);
  }
  for(const [height,width,color] of [[.4,12,bronze],[1,11,gold],[1.6,10,teal],[2.2,9,gold]])
    a.prim(UNIT.cyl16,0,y+height,0,width,.7,width,color);
  solid(0,0,8,8,y+2.55);
  for(const side of [-1,1]){

    // Tapered brass gnomon with two raised edge rails, an enamel core
    // and engraved lines that converge at the tip of the needle.
    const outer=2.5*side;
    const at=(u:number,v:number,depth:number):[number,number,number]=>[
      -4+23*v+(11-10.91*v)*u,y+2+34*v,outer*(1-.94*v)+side*depth];
    for(let k=0;k<16;k++){
      const v=k/16,t=(k+1)/16;
      for(let j=0;j<7;j++){
        const u=j/7,w=(j+1)/7;
        const pts=[at(u,v,0),at(w,v,0),at(w,t,0),at(u,t,0)];
        if(side<0)pts.reverse();
        quad(a,pts[0],pts[1],pts[2],pts[3],j===0||j===6?gold:j===3?0xcd7531:0x81452b);
        if(j<6)limb(a,at(w,v,.04),at(w,t,.04),.077,.066,0xf4be54);
      }
      if(k%2===0)limb(a,at(.06,v,.08),at(.94,v,.08),.071,.071,gold);
      for(const u of [0,1]){
        const L=at(u,v,0),H=at(u,t,0);
        const A:[number,number,number]=[L[0],L[1],0],B:[number,number,number]=[H[0],H[1],0];
        quad(a,L,H,B,A,gold);quad(a,A,B,H,L,gold);
      }
    }
    limb(a,at(.12,0,.08),at(.12,1,.08),.29,.1,gold);
    for(const [r,c] of [[8,bronze],[7,gold],[5.7,teal],[4.8,gold],[4,bronze],[2,gold]])
      a.prim(UNIT.cyl16,0,y+5,side*(2.6+(8-r)*.08),r,.46,r,c,Math.PI/2);
  }
  // A graduated bronze relief follows the sloping face of the gnomon.
  // Build the spokes and pierced rims in the plane of the blade.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const t=.12+j*.128,r=(1-t)*2.75,X=1.5+17.55*t,Y=y+2+34*t,Z=side*(.32+2.5*(1-.94*t));
      const ring=new THREE.TorusGeometry(r,r*.092,6,44).toNonIndexed();
      a.prim(ring,X,Y,Z,1,1,1,bronze);
      a.prim(ring,X,Y,Z+side*.09,.83,.83,.83,gold);
      ring.dispose();
      for(let n=0;n<12;n++){
        const theta=n*Math.PI/6;
        a.prim(UNIT.ico1,X+r*.47*Math.cos(theta),Y+r*.47*Math.sin(theta),Z+side*.1,r*.71,r*.12,.17,n%2?bronze:gold,0,0,theta);
      }
      a.prim(UNIT.ico1,X,Y,Z+side*.18,r*.55,r*.55,.43,teal);
    }
  }
  // Broken aqueducts, with each vault assembled from radial sandstone voussoirs.
  for(const side of [-1,1]){
    const z=side*59, top=y+24;
    for(let i=-5;i<=5;i++){
      if(i===side*3 || (side===1 && Math.abs(i)<3) || (side===-1 && i>=-2 && i<=0))continue;
      const x=i*16,b=h(x,z),g=acc(x,z);
      g.box(x,(top+b)/2-2,z,3.6,top-b+4,4,sand);
      solid(x,z,3.6,4,top);
      for(const k of [-1,1])carvedColumn(g,x+k*1.36,b,z+2,.64,top-b,sand,bronze);
      for(const k of [0,2,11])g.box(x,top-k,z,4.6,.8,5,red);
      if(i===5||i+1===side*3 || (side===1 && i===-3))continue;
      for(let j=0;j<13;j++){
        const t=(j+.5)*Math.PI/13;
        g.box(x+8+7*Math.cos(t),top-10+7*Math.sin(t),z,2,1.8,4,j===6?gold:sand,0,0,t);
      }
      for(const [k,c] of [[0,red],[1,teal],[2,sand]])g.box(x+8,top-k,z,16,1,4.6,c);
    }
    for(const z of [-24,0,24]){
      const x=side*(z?45:54),b=h(x,z),g=acc(x,z);
      solid(x,z,5,5,b+11);
      for(const [k,w,c] of [[0,7,red],[1,6,sand],[2,5,teal],[9,5,gold]])
        g.prim(UNIT.cyl,x,b+k,z,w,2,w,c);
      g.prim(UNIT.cyl,x,b+5,z,3,8,3,sand);
      // Each reflector pivots in a carved stone yoke over its own foundation.
      for(const s of [-1,1]){
        const u=x+s*5.6;
        g.prim(UNIT.cyl,u,b+7,z,1.27,16,1.27,sand);
        for(const k of [1,3,10,14])g.prim(UNIT.cyl,u,b+k,z,1.73,.52,1.73,k===10?teal:gold);
        g.prim(UNIT.ico1,u,b+15,z,2.2,2.2,2.2,bronze);
        col.addCyl(u,z,.7,b,b+16);
        nav.blockRect(u,z,.7,.7,0);
      }
    }
  }

  const tower=(x:number,z:number,ht:number,w:number)=>{
    const b=h(x,z),g=acc(x,z);
    g.box(x,b+ht/2-2,z,w,ht+4,w,0xe09c66);
    solid(x,z,w,w,b+ht+.5);
    for(const k of [0,1,ht-3,ht-1,ht])g.box(x,b+k,z,w+1,.52,w+1,k===ht-1?teal:sand);
    for(const side of [-1,1]){
      g.box(x+side*w*.41,b+ht/2,z+w*.48,.5,ht,.72,sand);
      g.box(x+side*w*.21,b+ht-2,z+w*.502,w*.23,1.35,.18,bronze);
      g.box(x+side*w*.42,b+ht+1,z,w*.18,2,w,gold);
    }
    g.box(x,b+ht*.48,z+w*.51,w*.38,ht*.64,.14,teal);
    g.box(x,b+ht*.58,z+w*.53,w*.22,.9,.16,gold,0,0,.785);
    g.prim(UNIT.dome,x,b+ht+.3,z,w*.85,w*.9,w*.85,red);
    g.prim(UNIT.cone,x,b+ht+w*.51,z,.9,3,.9,gold);
  };
  // Gilded brass ribs subdivide the dial's shadow-casting blade.
  for(const side of [-1,1]){
    for(let j=0;j<18;j++){
      const t=j*Math.PI/9;
      a.box(3.7*Math.cos(t),y+5+3.7*Math.sin(t),side*3.02,1.2,.18,.23,gold,0,0,t);
    }
  }
  // A segmented processional wall, with four breaks for the roads.
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32,x=37*Math.sin(t),z=37*Math.cos(t),v=acc(x,z);
    if(i%16<2||i%16>14 || (z>0&&Math.abs(Math.abs(x)-15)<4.4))continue;
    for(const [k,w,c] of [[-.5,2,red],[.14,1.7,sand],[.45,1.4,teal],[.62,1.65,gold]])
      v.box(x,y+k,z,3.7,.34,w,c,0,t);
    if(i%4===2){
      for(const [k,w,c] of [[.6,2,bronze],[1.1,1.6,sand],[1.6,1.5,teal],[2,1.75,gold]])
        v.box(x,y+k,z,w,.55,w,c,0,t);
      v.prim(UNIT.cone,x,y+3,z,1,2,1,gold);
      solid(x,z,1.8,1.8,y+2.2);
    }
    col.addBox(x,z,1.85,.83,t,y-.85,y+.75);
    nav.blockRect(x,z,1.85,.83,t);
  }
  for(let i=0;i<48;i++){
    const t=i*Math.PI/24;
    a.box(19*Math.sin(t),y+.062,19*Math.cos(t),.07,.02,28,0xcd9858,0,t);
    a.box(27*Math.sin(t),y+.084,27*Math.cos(t),.82,.03,.82,i%3?bronze:teal,0,t+.785);
  }
  // A dressed entrance over the southern archive stair.
  for(const s of [-1,1]){
    tower(5+s*5,48,7,3.5);
    for(let j=0;j<3;j++){
      const x=s*(31+j*8),z=37+5*j,v=acc(x,z),b=h(x,z);
      v.prim(UNIT.cyl,x,b+5,z,.8,11,.8,bronze);
      for(let k=0;k<10;k++){
        const t=k*Math.PI/5;
        v.prim(UNIT.ico,x+2*Math.sin(t),b+10+.6*(k%3),z+2*Math.cos(t),1.5,.65,6,k%2?0x598333:0x8e9c3b,.38,t);
      }
      col.addCyl(x,z,.44,b,b+10);
    }
    for(let i=0;i<3;i++){
      const x=s*(44+10*i),z=17-i*10,b=h(x,z),v=acc(x,z);
      v.box(x,b+1,z,9,2.2,8,red);
      solid(x,z,9,8,b+2);
      for(let j=0;j<4;j++)v.box(x,b+2.2+j*.32,z,9-j*.6,.34,8-j*.6,j%2?gold:sand);
    }
  }
  for(let j=0;j<17;j++){
    const t=(j+.5)*Math.PI/17;
    for(const [r,c] of [[4,bronze],[4.6,gold],[5.25,sand]])
      acc(5,48).box(5+r*Math.cos(t),h(5,48)+3+r*Math.sin(t),48,.72,1.05,4,c,0,0,t);
  }
  // Armillary sphere on the summit. The axis and three inclined circles share a hub.
  const cx=-24,cz=-105,cy=h(cx,cz),g=acc(cx,cz);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8,x=cx+15*Math.sin(t),z=cz+15*Math.cos(t);
    carvedColumn(g,x,cy-3,z,1.16,15.6,sand,gold);
    for(const k of [0,10,12])g.prim(UNIT.cyl,x,cy+k,z,3,1,3,k?gold:teal);
    solid(x,z,2,2,cy+13);
    sunDisc(g,x-1.3,cy+10,z,1.27,bronze,teal);
  }
  for(let k=0;k<4;k++)g.prim(UNIT.cyl16,cx,cy+12+k*.7,cz,36-k,1,36-k,[red,teal,gold,sand][k]);
  col.addBox(cx,cz,12,12,0,cy+11.5,cy+14.6);
  g.prim(UNIT.ico1,cx,cy+24,cz,12,12,12,bronze);
  for(const tilt of [-1.24,-.32,.58,1.48]){
    const ring=new THREE.TorusGeometry(11+tilt,.85,5,42).toNonIndexed();
    g.prim(ring,cx,cy+24,cz,1,1,1,tilt>0?gold:0xd68b39,tilt,.22,0,0);
    ring.dispose();
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)tower(cx+side*(22+i*12),cz+i*9,23-i*3,7+i);
    tower(cx+side*10,-69,17,7);
    for(let i=0;i<16;i++){
      const x=cx+side*(21+i*3),z=-85+i*.96;
      acc(x,z).prim(UNIT.ico,x,h(x,z)-1,z,13,13+7*Math.sin(i*4),13,i%3?0xb56041:0xd68054,0,i,.34);
    }
    for(let i=0;i<4;i++)tower(side*(65+12*i),12+8*i,10+i%3*5,9);
    for(let i=0;i<3;i++){
      const x=side*(126+48*i),z=-158-14*i,v=acc(x,z);
      const foundation=Math.min(h(x-22,z),h(x+22,z),h(x,z+22),h(x,z-22))-4;
      const rise=34+i*7,span=49+6*i;
      // Set the lowest course into the hillside. Recessed joints and
      // a gilded cap keep the silhouette legible in the afternoon haze.
      for(let j=0;j<24;j++){
        const w=span*(1-j/24),b=foundation+rise*j/24;
        v.box(x,b+rise/48,z,w,rise/24+.05,w,j>21?gold:j%5?0xd28d57:0xc2794c);
        if(j<20)for(let k=-1;k<=1;k++)
          v.box(x+w*(k*.27+(j%2)*.12),b+rise/48,z+w*.5,.12,rise/24,.11,bronze);
      }
      v.prim(UNIT.cone4,x,foundation+rise+.74,z,3,1.5,3,gold,0,.785);
      for(let j=0;j<6;j++){
        const w=span*(1-j/6);
        col.addBox(x,z,w*.5,w*.5,0,foundation+rise*j/6,foundation+rise*(j+1)/6);
      }
      nav.blockRect(x,z,span*.5,span*.5,0);
    }
  }
  for(let i=0;i<23;i++){
    const t=(i+.5)*Math.PI/23;
    acc(cx,-69).box(cx+8*Math.cos(t),h(cx,-69)+9+8*Math.sin(t),-69,2,1.2,5,i%4?sand:gold,0,0,t);
  }
  for(let i=0;i<68;i++){
    const z=-37-i,x=cx*Math.min(1,i/31),b=h(x,z);
    acc(x,z).box(x,b-.36,z,10,1,1.1,i%5?sand:red);
    for(const side of [-1,1])acc(x,z).box(x+side*5,b-.1,z,1,1.4,1.1,i%6?red:gold);
  }
  // The archive can be entered from either ramp. Both ends are open at floor level.
  for(let i=-3;i<=3;i++){
    const x=157+6*i,z=-50,b=h(x,z),v=acc(x,z);
    v.box(x,9,z,6.04,1,19,sand);
    for(let j=0;j<19;j++){
      const t=(j+.5)*Math.PI/19;
      v.box(x,4.4+3.58*Math.sin(t),z+8*Math.cos(t),1.3,1.23,1.42,j===9?gold:sand,Math.PI/2-t);
    }
    for(const side of [-1,1]){
      const p=z+side*6;
      v.box(x,6.9,p,.1,3.5,.1,bronze);
      v.prim(UNIT.cyl6,x,5,p,.85,1.55,.85,gold);
      v.prim(UNIT.cone,x,6,p,1.5,.82,1.5,bronze);
    }
    col.addBox(x,z,3,9.5,0,8.5,9.5);
    for(const side of [-1,1]){
      const p=z+side*9;
      v.box(x,5,p,6.1,8,1,red);
      solid(x,p,6,1,9);
      v.box(x,5,p-side*.6,5,5,.4,teal);
      for(const r of [1,2]){
        const ring=new THREE.TorusGeometry(r,.09,4,24).toNonIndexed();
        v.prim(ring,x,b+3,p-side*.9,1,1,1,gold,0,0);
        ring.dispose();
      }
      for(let j=0;j<8;j++)v.prim(UNIT.ico,x+2*Math.cos(j*2),b+3+1.7*Math.sin(j*2),p-side, .35,.35,.35,sand);
    }
  }
  // Strata follow the canyon rim. The cleft through the centre stays
  // open from the archive threshold to the observatory stair.
  for(const s of [-1,1])for(let j=0;j<40;j++){
    const z=-76-3.3*j,x=-24+19*Math.sin((z+105)*.042)*-1+s*(48+8*Math.sin(j*.61));
    const b=h(x,z),v=acc(x,z);
    for(let k=0;k<5;k++){
      const w=9+2*Math.cos(k*2.7+j),y=b+k*1.86-7.4;
      v.prim(UNIT.ico1,x+w*.24*s,y,z,w,5.3,10,[0x834536,0x93503c,0xb76643,0xd68c5a,0xebab71][k],.13,.33*j,.055);
    }
  }
  // Eroded outcrops and broken courses climbing to the observatory.
  for(const side of [-1,1])for(let i=0;i<20;i++){
    const x=-24+side*(28+i*3.7),z=-109+21*Math.sin(i*1.1),b=h(x,z),v=acc(x,z);
    const height=9+8*Math.cos(i*3)+.13*i;
    for(let n=0;n<6;n++){
      const w=14-1.24*n,cap=b+height*(n-1)*.21;
      v.prim(UNIT.ico1,x+Math.sin(i+n),cap,z,w,4+height*.31,w*1.6,
        [0x863e35,0xa04e3b,0xaa5c49,0xc27450][(i+n)%4],.06,i,.09);
    }
    col.addCyl(x,z,4.3,b-4,b+height);
    nav.blockRect(x,z,4.3,4.3,0);
  }
  // Cliff houses step back from the two walls of the ravine. Bedrock
  // varies sharply across each footprint, so footings reach its lowest corner.
  for(const s of [-1,1])for(let tier=0;tier<3;tier++)for(let i=0;i<8;i++){
    if((i*5+tier*7+(s+1))%9===0)continue;
    const x=-18+s*(46+i*10+3*tier),z=-75-tier*17-3*Math.sin(i*3.5+s);
    if(Math.hypot(x+87,z+64)<20)continue;
    const v=acc(x,z),w=7+(i+tier)%3;
    const foot=[h(x-4,z-4),h(x+4,z-4),h(x-4,z+4),h(x+4,z+4)];
    const floor=Math.min(...foot)-1,roof=Math.max(...foot)+5+(i*7+tier*5)%8;
    const plaster=[0xd99862,0xd07049,0xeab67a,0xf3cf97][(i+tier*3)&3];
    v.box(x,(roof+floor)*.5,z,w,roof-floor,8,plaster);
    col.addBox(x,z,w*.5,4,0,floor,roof+.6);
    nav.blockRect(x,z,w*.5,4,0);
    for(const [dy,paint] of [[-4.3,bronze],[-.6,red],[0,sand],[.47,plaster]])
      v.box(x,roof+dy,z,w+.61,.39,8.7,paint);
    for(const dx of [-2,0,2]){
      const u=x+dx;
      v.box(u,roof-2.47,z+4.06,1.2,2.4,.18,0x482e2b);
      v.prim(UNIT.cyl16,u,roof-1.3,z+4.09,1.2,.16,1.2,0x482e2b,Math.PI*.5);
      v.box(u,roof-3.65,z+4.26,1.52,.25,.62,sand);
      v.box(u,roof-2.35,z+4.19,.1,2.38,.12,gold);
    }
    if(i%3===tier){
      v.prim(UNIT.cyl16,x,roof+1.2,z,w*.8,1.4,w*.8,bronze);
      v.prim(UNIT.dome,x,roof+1.91,z,w*.84,w*.72,w*.84,i%2?teal:red);
      v.prim(UNIT.cone,x,roof+2.35+w*.36,z,.79,2.1,.79,gold);
    }else{
      for(let j=-3;j<=3;j++){
        v.box(x+j,roof-1,z+5,1.05,.18,2.4,j%3?(s===1?teal:red):sand,.31);
        v.box(x+j,roof-1.65,z+6.1,1,.55,.16,j%3?red:sand);
      }
      for(const dx of [-1,1]){
        v.box(x+dx*2.96,roof-2.67,z+5.91,.14,2.92,.14,bronze);
        v.box(x+dx*2.65,roof+.96,z+3,.82,1.38,1,sand);
      }
      v.box(x,roof-4,z+5.1,7,.41,2.83,bronze);
    }
  }
  // A pair of open water rills frame the southern stair.
  for(const side of [-1,1])for(let i=0;i<18;i++){
    const x=side*20,z=37+i*.69,y=h(x,z),v=acc(x,z);
    v.box(x,y+.095,z,2,.18,.77,0x298997);
    for(const s of [-1,1])v.box(x+s,y+.17,z,.33,.42,.75,i%4?sand: bronze);
    for(let j=0;j<4;j++)v.box(x-.54+j*.35,y+.2,z+.2*Math.sin(i+j),.3,.034,.058,0xb8f1e9);
  }
  // Planted courts and tiered ashlar retaining walls flank the long stairs.
  for(const side of [-1,1]){
    for(let tier=0;tier<4;tier++){
      const z=-57-tier*10;
      for(let j=0;j<11;j++){
        const x=-20+side*(14+j*4),b=h(x,z),v=acc(x,z);
        const cap=b+.65;
        for(let k=0;k<3;k++)v.box(x,cap-.65-1.3*k,z,3.98,1.27,3.4,k===1?0xbe6441:0xcf8b5e);
        v.box(x,cap,z,4.05,.36,3.81,sand);
        if(j%3===0){
          v.box(x,cap+1,z,1.87,2.1,2.54,red);
          v.box(x,cap+2.11,z,2.19,.41,2.93,gold);
          v.box(x,cap+1,z+1.3,1,1.6,.15,teal);
          col.addBox(x,z,.97,1.29,0,b,cap+2.3);
        }else{
          for(let n=0;n<6;n++)v.prim(UNIT.ico,x+1.4*Math.cos(n),cap+.43,z+.86*Math.sin(n),2,1.45,1.7,n%2?0x6a832b:0x485c27);
          for(let n=0;n<5;n++)v.prim(UNIT.ico,x+1.45*Math.cos(n),cap+1,z+.8*Math.sin(n),.8,.7,.9,n%2?0xfba650:0xc34228);
        }
      }
    }
    // Old arches on the outer road. Recessed lintels and a double cornice.
    for(let i=0;i<11;i++){
      const z=-45+8*i,x=side*(61+Math.abs(i-5)*1.5),b=h(x,z),v=acc(x,z);
      v.box(x,b+5,z,3,13,2.1,red);
      for(let j=0;j<4;j++)v.box(x,b+j*3.6,z,3.4,.46,2.6,j===2?gold:sand);
      solid(x,z,3,2.1,b+11);
      if(i===10)continue;
      for(let j=0;j<11;j++){
        const t=(j+.5)*Math.PI/11;
        v.box(x,b+6+3.85*Math.sin(t),z+4+3.85*Math.cos(t),3.7,1.31,1.23,j===5?gold:sand,Math.PI/2-t);
      }
      v.box(x,b+10.8,z+4,4.2,.99,8.3,red);
      v.box(x,b+11.5,z+4,4.67,.47,8.3,sand);
    }
    // Stairs inset in the embankment at the foot of the dial.
    for(let i=0;i<19;i++){
      const x=side*15,z=35+i*.74,b=h(x,z),v=acc(x,z);
      v.box(x,b-.36,z,6,.91,.79,i%4?sand:0xdd9363);
      col.addBox(x,z,3,.38,0,b-.77,b+.095);
      for(const k of [-1,1]){
        v.box(x+k*3,b+.42,z,.68,1.4,.81,red);
        v.box(x+k*3,b+1.12,z,.78,.2,.81,gold);
      }
    }
  }
  // Date palms around the caravan wells, with alternating leaflets
  // along each curved frond and a pair of hanging fruit clusters.
  for(const [x,z] of [[-29,61],[-41,52],[29,53],[40,60],[-59,-41],[49,-52],[-153,29],[-174,37]]){
    const v=acc(x,z),b=h(x,z),H=10+3*Math.sin(x);
    for(let j=0;j<16;j++){
      v.prim(UNIT.cyl,x,b+H*(j+.5)/16,z,.88,H/15,.88,j%2?0x67412b:0x956138);
    }
    col.addCyl(x,z,.44,b,b+H);
    nav.blockRect(x,z,.44,.44,0);
    for(let i=0;i<13;i++){
      const t=i*2.4+x,u=Math.sin(t),w=Math.cos(t);
      const pt=(k:number):[number,number,number]=>[x+u*k*.52,b+H+k*(.79-i*.028)-k*k*.065,z+w*k*.52];
      for(let j=0;j<10;j++){
        limb(v,pt(j),pt(j+1),.085,.061,0x768238);
        const [X,Y,Z]=pt(j);
        for(const s of [-1,1]){
          const d=.84*Math.sin(j*.3);
          v.prim(UNIT.ico,X+s*w*d,Y-.29,Z-s*u*d,2*d+.17,.14,.67,i%2?0x3d612d:0x637735,0,t,s*-.46);
        }
      }
    }
  }
  // A raised tent and trader's wares on the near edge of the bazaar.
  for(const [x,z] of [[-24,58],[-35,59],[29,58]]){
    const v=acc(x,z),b=h(x,z);
    for(const sign of [-1,1]){
      for(const t of [-1,1]){
        const u=x+4.5*sign,w=z+t*3.7;
        v.prim(UNIT.cyl,u,b+3,w,.28,8,.28,bronze);
        v.prim(UNIT.ico1,u,b+7.3,w,.65,1.1,.65,gold);
        col.addCyl(u,w,.16,b,b+7);
      }
      for(let i=-5;i<=5;i++){
        v.box(x+i,b+7.3+.013*i*i,z+sign*2,1.02,.27,4.31,i%3===0?0xbd5d38:x< -26?teal:red,sign*.38);
        v.box(x+i,b+6.21+.013*i*i,z+sign*4.03,1,.74,.12,gold);
        v.prim(UNIT.cone4,x+i,b+5.5+.013*i*i,z+sign*4.03,1.25,.85,.2,teal,Math.PI);
      }
    }
    v.box(x,b+.65,z,8.5,1.48,3.1,bronze);
    solid(x,z,8.5,3.1,b+1.4);
    for(let j=0;j<15;j++){
      const u=x+3.38*Math.cos(j*2.4),w=z+1.12*Math.sin(j*2.4);
      v.prim(UNIT.ico1,u,b+2,w,.96,1.4,.96,j%3?red:teal);
      v.prim(UNIT.cyl,u,b+2.71,w,.61,.23,.61,gold);
    }
  }
  // Terraced caravan stalls on the southern lip and around the well.
  for(const [x,z] of [[-27,51],[-35,47],[-45,47],[-55,47],[28,51],[38,51],[-160,22],[-148,22],[-136,22],[-170,45],[-158,45]]){
    const b=h(x,z),v=acc(x,z);
    for(const s of [-1,1])for(const k of [-1,1]){
      v.box(x+4*s,b+2,z+3*k,.23,5, .23,bronze);
      v.prim(UNIT.ico,x+4*s,b+4.6,z+3*k,.52,.7,.52,gold);
    }
    for(let i=-4;i<=4;i++){
      v.box(x+i,b+4.1+.03*i*i,z,1.03,.25,7,i%3?red:sand);
      v.box(x+i,b+3.7+.03*i*i,z+3.5,1,.8,.15,i%3?red:sand);
      v.prim(UNIT.ico1,x+i,b+1.56,z,1,1.2,1,i%3?0xd48643:teal);
    }
    for(let j=-3;j<=3;j++){
      const d=b+.67+.13*Math.sin(j*3);
      v.prim(UNIT.ico1,x+j,d,z+1.93,.88,1.5,.88,j%2?0xbc532b:0xce8b4f);
      v.prim(UNIT.cyl,x+j,d+.64,z+1.93,.48,.39,.48,red);
      v.prim(UNIT.cyl,x+j,d+.85,z+1.93,.55,.13,.55,gold);
      v.prim(UNIT.cyl,x+j,d+.92,z+1.93,.39,.04,.39,bronze);
      v.box(x+j,b+3.13+.04*j*j,z+3.57,.9,.14,.14,gold);
    }
    v.box(x,b+.45,z,8,1.3,2,bronze);
    solid(x,z,8,2,b+1.15);
  }
};
