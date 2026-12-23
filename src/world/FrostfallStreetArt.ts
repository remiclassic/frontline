import { woodland } from './WoodlandBark';
import {stamp} from './BotanicalStamps';
import {BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {loft,ring,quad,tri,type V3} from '../render/creatures/Sculpt';
import type {FrostWorks} from './FrostfallWorks';
import {UNIT,type GeoAcc} from './Geo';

/** An asymmetric snow lip, with a long windward taper and an undercut
 * shadow along the leeward side. Dimensions are full widths. */
export function snowBank(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,h:number,yaw=0){
  const rnd=mulberry32((x*11633+z*7873+y*18869)|0),c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u:number,v:number,t:number):V3=>[x+c*u*w+s*v*d,y+t*h,z+c*v*d-s*u*w];
  const n=w+d>7?12:9;
  const start=a.vertexCount;
  const rim:V3[]=[],shelf:V3[]=[],cap:V3[]=[];
  const gust=(rnd()-.5)*.37;
  for(let i=0;i<n;i++){
    const t=(i+rnd()*.29)*Math.PI*2/n,u=Math.sin(t),v=Math.cos(t);
    const r=.43+rnd()*.18,lift=rnd()*.26+.54;
    rim.push(point(u*r,v*r,-.14));
    shelf.push(point(u*r*.77+gust*.38,v*r*.74-.05,lift*.62));
    cap.push(point(u*r*.42+gust*.83,v*r*.38-.09,lift+.13));
  }
  const peak=point(gust,-.08,1);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    quad(a,rim[i],rim[j],shelf[j],shelf[i],0xa1b5c9);
    quad(a,shelf[i],shelf[j],cap[j],cap[i],0xd5e2ee);
    tri(a,cap[i],cap[j],peak,0xf2f8ff);
  }
  // Round the upper facets. A dark, salt-stained bottom follows the shape.
  for(let i=start*3;i<a.pos.length;i+=3){
    const t=Math.min(1,Math.max(0,(a.pos[i+1]-y)/h));
    const U=(a.pos[i]-x)*c-(a.pos[i+2]-z)*s,V=(a.pos[i]-x)*s+(a.pos[i+2]-z)*c;
    const A=(U/w-gust*t)*h/w,B=(V/d+.08*t)*h/d;
    const nx=(A*c+B*s)*5,ny=.29+t,nz=(B*c-A*s)*5,l=Math.hypot(nx,ny,nz)||1;
    a.nor[i]=nx/l;a.nor[i+1]=ny/l;a.nor[i+2]=nz/l;
    a.col[i]=.28+.61*t;a.col[i+1]=.37+.57*t;a.col[i+2]=.52+.48*t;
  }
}

/** One local atlas for sewn cloth, worn boards, advertising and vehicle
 * skins. The mesh uses the same facade coordinates as the underlying props. */
export const enum Finish {Wine,Indigo,Canvas,Teal,Wood,Oak,Sheet,Glass,Transit,Medic,Freight,Ochre,Steel,Brick,Bus,Frost}
const colors=['#9d4036','#34516b','#d3b987','#346962','#845136','#603d32','#787368','#455968',
  '#bc8234','#c8c2ab','#4f6960','#bc883d','#425255','#914936','#246964','#d5e6f0'];
function paint(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const context=c.getContext('2d');if(!context)return;
  const g=context;
  const rnd=mulberry32(82649);
  function line(x:number,y:number,u:number,v:number,color:string,width:number){
    g.strokeStyle=color;g.lineWidth=width;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  colors.forEach((color,i)=>{
    g.save();g.translate((i%4)*256,Math.floor(i/4)*256);g.beginPath();g.rect(0,0,256,256);g.clip();
    g.fillStyle=color;g.fillRect(0,0,256,256);
    if(i<4){
      for(let j=0;j<256;j+=2){
        line(j,0,j+3,256,'#f8e7ce28',.65);
        line(0,j,256,j+3,'#27172135',.7);
      }
      for(const x of [6,247]){
        line(x,0,x,256,'#32262c6a',5);
        for(let k=2;k<256;k+=6)line(x,k,x,k+3,'#fbe6ad9e',1.3);
      }
      for(let j=0;j<7;j++){
        const x=rnd()*204,y=120+rnd()*120;
        g.fillStyle=j%2?'#35190930':'#dbb66d4e';
        g.fillRect(x,y,20+rnd()*39,11+rnd()*32);
      }
      for(const y of [221,229])line(0,y,256,y,'#d4b26a',3);
    }else if(i<6){
      for(let j=0;j<250;j++){
        const y=rnd()*256,x=rnd()*256;
        line(x,y,x+68+rnd()*115,y+rnd()*4-2,rnd()>.45?'#1d0e0965':'#ffd49242',rnd()*2+.5);
      }
      for(let j=0;j<6;j++){
        const y=j*256/6;
        line(0,y,256,y,'#271a1b',3);line(0,y+2,256,y+2,'#b8885b',1);
        for(const x of [8,248]){g.fillStyle='#261f20';g.beginPath();g.arc(x,y+21,2.6,0,Math.PI*2);g.fill();}
      }
    }else if(i===Finish.Glass){
      const sky=g.createLinearGradient(0,0,0,256);
      sky.addColorStop(0,'#798591');sky.addColorStop(.41,'#263641');sky.addColorStop(1,'#192732');
      g.fillStyle=sky;g.fillRect(0,0,256,256);
      for(let j=0;j<11;j++)line(j*32-18,0,j*32-95,245,'#c7deec13',rnd()*20+6);
      for(let j=0;j<13;j++){
        const t=j*.483,u=128+Math.sin(t)*70,v=117+Math.cos(t)*70;
        line(128,117,u,v,'#c4d3d9c7',2);
        line(u,v,u+Math.sin(t+.34)*95,v+Math.cos(t+.34)*95,'#c4d3d9a8',1.4);
      }
      g.fillStyle='#101823';g.beginPath();
      for(let j=0;j<17;j++){
        const t=j*Math.PI*2/17,r=23+rnd()*59;
        g.lineTo(118+Math.sin(t)*r,143+Math.cos(t)*r);
      }
      g.closePath();g.fill();
    }else{
      for(let j=0;j<2;j++){
        const y=16+j*218;
        line(0,y,256,y,'#1e25366c',4);line(0,y+3,256,y+3,'#e2d0a793',2);
      }
      for(let j=0;j<7;j++)for(const y of [10,246]){
        const x=12+j*38;
        g.fillStyle='#322f31bb';g.fillRect(x,y,4,4);
        line(x+1,y,x+1,y+rnd()*87,'#4b231d3c',4);
      }
      if(i>=8&&i<=10){
        if(i===9){
          g.fillStyle='#a82b20';g.fillRect(107,37,42,117);g.fillRect(69,74,118,42);
        }else{
          g.font='bold 102px Georgia';g.textAlign='center';g.fillStyle='#fff0bd';
          g.fillText(i===8?'07':'F • C',128,133,212);
        }
        g.textAlign='center';g.font='bold 29px Georgia';g.fillStyle=i===9?'#5e2621':'#fff0bd';
        g.fillText(['CITY TRAM','RELIEF','COLD STORE'][i-8],128,195,228);
      }
    }
    for(let j=0;j<700;j++){
      const x=rnd()*256,y=rnd()*256,edge=Math.min(x,256-x,y,256-y);
      const damp=edge<21&&i>5;
      g.fillStyle=damp?(rnd()>.44?'#80381e9a':'#241d2364'):(rnd()>.43?'#2016144d':'#ffc99747');
      g.fillRect(x,y,rnd()*(damp?10:4),rnd()*(damp?15:3));
    }
    g.restore();
  });
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;return map;
}

type Sheet={p:number[];uv:number[]};
const batches=new WeakMap<FrostWorks,Sheet[]>();
export function finish(city:FrostWorks,id:Finish,a:V3,b:V3,c:V3,d:V3,u0=0,v0=0,u1=1,v1=1){
  if(typeof document==='undefined')return;
  let rows=batches.get(city);
  if(!rows){rows=Array.from({length:3},()=>({p:[],uv:[]}));batches.set(city,rows);}
  const layer=rows[a[2]< -105?0:a[2]<70?1:2],x=id%4,y=Math.floor(id/4);
  for(const j of [0,1,2,0,2,3]){
    layer.p.push(...[a,b,c,d][j]);
    const u=j===1||j===2?u1:u0,v=j>=2?v1:v0;
    layer.uv.push((x+.009+.982*u)*.25,1-(y+.009+.982*v)*.25);
  }
}
export function buildStreetFinish(city:FrostWorks){
  const rows=batches.get(city);if(!rows)return;
  batches.delete(city);
  const map=paint();if(!map)return;
  const mat=new MeshStandardMaterial({side:DoubleSide,map,roughness:.79});
  let n=0;
  for(const {p,uv} of rows){
    if(!p.length)continue;
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    geo.computeBoundingSphere();n++;
    geo.addEventListener('dispose',()=>{if(--n===0){map.dispose();mat.dispose();}});
    const mesh=new Mesh(geo,mat);mesh.receiveShadow=true;
    mesh.name='Frostfall · painted salvage and winter cloth';
    city.world.scenery.add(mesh);
  }
}

/** Folded canvas, stitched piping and a frayed scalloped hem. Runs along Z. */
export function tarpaulin(city:FrostWorks,x:number,z:number,y:number,d:number,w:number,drop:number,id:Finish){
  const a=city.acc(x,z),rnd=mulberry32((x*703+z*2387)|0),n=Math.round(d/.57),span=3;
  function point(i:number,k:number):V3{
    const t=i/n,p=k/span;
    return [x+w*p,y-drop*p-.15*Math.sin(Math.PI*p)-.19*Math.sin(Math.PI*t)+.047*Math.sin(i*1.64+p),
      z+d*(t-.5)];
  }
  for(let i=0;i<n;i++){
    const tint=i%5===1&&id!==Finish.Canvas?Finish.Canvas:id;
    for(let k=0;k<span;k++){
      finish(city,tint,point(i,k),point(i+1,k),point(i+1,k+1),point(i,k+1),0,k/span,1,(k+1)/span);
    }
    const p=point(i,span),q=point(i+1,span),l=.17+rnd()*.17;
    const v:V3=[q[0],q[1]-l,q[2]],u:V3=[p[0],p[1]-l,p[2]];
    finish(city,tint,p,q,v,u,0,.72,1,1);
    if(i%3!==1){
      const tip:V3=[p[0]+Math.sign(w)*.035,(u[1]+v[1])*.5-.13,p[2]+d/n*.48];
      tri(a,u,tip,v,0x976539);tri(a,v,tip,u,0x976539);
    }
    if(rnd()>.35){
      a.prim(UNIT.ico,p[0]-w*.08,p[1]+drop*.1,p[2]+.22,Math.abs(w)*.39,.19+rnd()*.13,.59+rnd()*.73,0xe6f2fa,0,0,-Math.atan(drop/w));
      if(i%3===0)a.prim(UNIT.cone4,p[0],p[1]-.13,p[2]+.21,.12,.66,.12,0xc4dae9,Math.PI);
    }
  }
}

const amber=new Color(2.35,.97,.25);
/** Snow sits along the spine of each branch, leaving short dark needles
 * exposed underneath. Offset whorls break the silhouette of the crown. */
export function winterSpruce(a:GeoAcc,x:number,z:number,s:number,turn:number){
  if(stamp(a,'snowpine',x,7.92,z,s*.76,turn))return;
  const rnd=mulberry32((x*97+z*131)|0),lean=(rnd()-.5)*.41;
  loft(a,[ring('y',[x,7.92,z],.36*s,.34*s,6),
    ring('y',[x+.08*lean,8+.58*s,z],.22*s,.2*s,6,{rot:.26}),ring('y',[x+lean,8+6.63*s,z],.055*s,.053*s,6)],0x4d3b32);
  for(let j=0;j<8;j++){
    const f=j/8,radius=2.07-1.64*f,h=2.3+4.69*f,n=8-Math.floor(j*.44);
    for(let i=0;i<n;i++){
      const theta=i*6.283/n+turn+j*1.47+.14*rnd(),c=Math.cos(theta),t=Math.sin(theta);
      const span=(.8+rnd()*.49)*radius,sag=.31+rnd()*.56;
      const p=(u:number,y:number,v:number):V3=>[x+lean*h/6.63+s*span*(c*u+t*v),8+(h+y-u*sag)*s,z+s*span*(t*u-c*v)];
      const l=p(.68,-.25,-.38),r=p(.6,-.24,.33),tip=p(1,-.18,.047),base=p(0,.32,0),k=p(.48,.22,0);
      const bark=i%2?0x26403e:0x153639;
      tri(a,base,r,tip,bark);tri(a,base,tip,l,bark);
      tri(a,base,l,k,bark);tri(a,base,k,r,bark);
      tri(a,k,l,tip,bark);tri(a,k,tip,r,bark);
      if((j<3&&rnd()<.18)||j===0&&i%3===0)continue;
      const u=p(.6,-.085,-.351),v=p(.54,-.082,.32),m=p(.43,.39,0),end=p(.97,-.065,.045),b=p(0,.39,0);
      quad(a,b,u,end,m,0xbfd2dd);
      quad(a,b,m,end,v,0xe6f0fb);
      tri(a,u,l,tip,0x64818e);tri(a,tip,r,v,0x516d73);
    }
  }
  a.prim(UNIT.cone,x+lean,8+6.79*s,z,.49*s,1.36*s,.55*s,0xeaf2f7);
}

/** Slender, forked street trees. Broken branches carry a narrow ridge
 * of snow on their upper surface. All limbs join the local scenery batch. */
export function winterElm(a:GeoAcc,x:number,z:number,s:number,yaw:number){
  const rnd=mulberry32((x*23113+z*5377)|0);
  function grow(base:V3,t:number,len:number,rise:number):V3{
    return [base[0]+len*s*Math.sin(t),base[1]+rise*s,base[2]+len*s*Math.cos(t)];
  }
  function stem(start:V3,end:V3,r:number,q:number,trunk=false){
    const sides=trunk?6:3;
    loft(a,[ring('y',start,r*s,r*s,sides),ring('y',end,q*s,q*s,sides)],
      (_,n)=>n.y>.45?0xb4c5d5:woodland?(n.x<-.2?0x625444:0x38332b):n.x<-.2?0x4e433e:0x322d2d);
  }
  let p:V3=[x,7.89,z];
  const root=grow(p,yaw,.13,2.43);
  const knee=grow(p,yaw-.63,.095,.59);
  stem(p,knee,.39,.234,true);
  stem(knee,root,.234,.18,true);
  for(let i=0;i<4;i++) stem(knee,grow(p,yaw+i*1.57,.54+.085*i,-.085),.139,.048);
  p=root;
  for(let i=0;i<8;i++){
    const t=yaw+i*2.4+rnd()*.72,b=grow(p,t,.93+rnd()*.73,.69+rnd()*.84);
    stem(p,b,.115,.067);
    for(const j of [-1,1]){
      const k=t+j*(.24+rnd()*.81),c=grow(b,k,.67+rnd()*.75,.48+rnd());
      stem(b,c,.069,.039);
      for(const turn of [-.66,.48])stem(c,grow(c,k+turn,.26+rnd()*.73,.4+rnd()*.63),.041,.008);
    }
    const next=grow(p,t+1,.11+rnd()*.18,.44+rnd()*.34);
    stem(p,next,.19-.018*i,.172-.018*i,true);p=next;
  }
}

export function hangingLamp(a:GeoAcc,x:number,y:number,z:number,s:number){
  const black=0x302b2b;
  a.prim(UNIT.cyl6,x,y-.43*s,z,.046*s,.89*s,.046*s,black);
  a.prim(UNIT.cone,x,y-.89*s,z,.78*s,.36*s,.78*s,black);
  a.prim(UNIT.cyl6,x,y-1.37*s,z,.53*s,.81*s,.53*s,amber);
  for(const t of [1.05,1.44,1.77])a.prim(UNIT.cyl6,x,y-t*s,z,.62*s,.06*s,.62*s,black);
  for(const t of [-1,1])a.box(x+t*.225*s,y-1.37*s,z+.15*s,.049*s,.71*s,.057*s,black);
}
