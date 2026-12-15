import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { LOOK } from '../render/Look';
import { frostBuildings, frostWalks } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';

type Lot=typeof frostBuildings[number];
const both=[-1,1];
const enum Tile {
  Brick, Limestone, Patina, Concrete, Cold, Soot, Fracture, Hearth,
  Parquet, Checker, Subway, Flagstone, Flute, Sunburst, Shutter, Lantern,
}
const colours=[
  '#905d50','#b1a599','#587972','#65616a','#677c93','#384052','#56657b','#b58551',
  '#937456','#bdb7ac','#9cb2a8','#666671','#53646a','#494450','#564943','#8f3933',
];

/** One hand-painted atlas covers the solid parts of buildings. Never fill
 * the open bays: players can still see and vault through those openings.
 * The side elevation's closed glass is divided into 15 unequal lights. */
function paint(scale:number){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024*scale;
  const c=sheet.getContext('2d');
  if(!c)return;
  c.scale(scale,scale);
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  const line=(color:string,w:number,...points:number[])=>{
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  };
  const rand=mulberry32(1297);
  colours.forEach((color,key)=>{
    c.save();c.translate((key%4)*256,Math.floor(key/4)*256);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    rect(color,0,0,256,256);
    const glass=key>=Tile.Cold&&key<=Tile.Hearth,cloth=key===Tile.Lantern;
    if(glass){
      const tint=c.createLinearGradient(20,0,120,256);
      tint.addColorStop(0,'#9ab4ca');tint.addColorStop(.39,color);tint.addColorStop(1,'#1f2635');
      c.fillStyle=tint;c.fillRect(0,0,256,256);
      for(let j=0;j<11;j++)rect('#1c242e57',j*26,rand()*73+62,24,240);
      for(let j=0;j<3;j++)for(let k=0;k<5;k++){
        const x=k*50+6,y=j*82+5;
        if(key===Tile.Hearth&&j&&rand()>.27){
          rect('#b16b32',x,y,49,81);
          rect('#ffd491',x+4,y+8,41,72);
          for(let q=0;q<4;q++)rect('#7c2c1d54',x+q*11,y+8,4,72);
        }else if(rand()<(key===Tile.Fracture?.47:.079)){
          rect('#20222c',x,y,51,82);
          const tip=x+rand()*32+7,drop=y+rand()*36+9;
          c.beginPath();c.moveTo(x,y);c.lineTo(tip,drop);c.lineTo(tip+7,y+14);c.lineTo(x+48,y+4);
          c.closePath();c.fillStyle='#566977';c.fill();
          line('#94b0b9',1,x,y,tip,drop,tip+7,y+14,x+48,y+4);
          line('#849ba7',1.5,x,y+80,x+rand()*46,y+68-rand()*29,x+46,y+80);
        } else {
          line('#d8edff4a',6,x+3,y+49,x+42,y+7);
          line('#bacfe255',2,x+3,y+57,x+43,y+14);
          rect('#18253252',x,y,51,16);
        }
      }
      for(let j=0;j<6;j++)rect('#202c39',j*50,0,7,256);
      for(let j=0;j<4;j++){
        const y=3+j*82;
        rect('#172332',0,y,256,7);rect('#9eb1bd',0,y-2,256,2);
        for(let i=0;i<29;i++)rect('#bad3db95',rand()*256,y-1,rand()*25,rand()*7);
      }
    }else if(cloth){
      // The foundry lamp was painted on the district's winter ration flags.
      for(let j=0;j<15;j++)rect('#420e1d26',j*17,0,4+rand()*11,256);
      const stamp='#ffe2a4';
      for(const s of both){
        line(stamp,3,128+107*s,5,128+107*s,162,128+71*s,189);
        line(stamp,11,128,89,128+32*s,89,128+46*s,157,128,157);
        line(stamp,7,128,71,128+19*s,71,128+44*s,81);
      }
      c.beginPath();c.arc(128,69,16,Math.PI,Math.PI*2);c.lineWidth=6;c.strokeStyle=stamp;c.stroke();
      c.beginPath();c.ellipse(128,126,19,23,0,0,Math.PI*2);c.fillStyle=stamp;c.fill();
      for(let j=-2;j<3;j++){
        const t=j*.56;
        line(stamp,7,128+36*Math.sin(t),70-36*Math.cos(t),128+65*Math.sin(t),70-65*Math.cos(t));
      }
    }else if(key===Tile.Flute||key===Tile.Sunburst){
      for(const s of both){
        for(let j=1;j<=5;j++){
          const x=128+s*22*j;
          rect('#191d2e82',x-10,0,19,256);rect('#cbae76',x-10,0,4,256);
          line('#cea666',3,x,232,x,99+j*14,128,50);
        }
      }
      if(key===Tile.Sunburst){
        line('#d8c29b',6,128,37,199,112,128,191,57,112,128,37);
        c.beginPath();c.arc(128,112,28,0,Math.PI*2);c.fillStyle='#f7bf70';c.fill();
      }
    }else{
      const [nx,ny]=[[7,15],[3,5],[4,4],[2,3],[],[],[],[],[2,14],[8,8],[10,16],[4,4],[],[],[1,22]][key];
      const w=256/nx,h=256/ny;
      for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){
        const x=w*(i+((key===Tile.Brick||key===Tile.Limestone||key===Tile.Parquet)&&j%2?.5:0)),y=j*h;
        const light=rand()>.55;
        rect(key===Tile.Checker&&(i+j)%2?'#5b6569':light?'#f2dcbd29':'#25152026',x,y,w,h);
        rect('#2523317c',x,y,w,1.8);rect('#fbebd132',x,y+2,w,1.5);
        rect('#211c254e',x,y,1.4,h);
        if(key===Tile.Parquet)for(let p=0;p<5;p++)rect('#28191234',x+w*rand(),y+h*rand(),w*rand(),.7);
        if(key===Tile.Shutter)rect('#19181c61',0,y,256,4.2);
      }
      // Corroded mortar, exposed undercoat, and branching stress cracks.
      for(let k=0;k<9;k++){
        const x=rand()*256,y=rand()*256;
        for(let j=0;j<42;j++){
          const t=rand()*6.28,r=rand()*17;
          rect(j%3?'#30262a34':'#e9dbc75e',x+Math.sin(t)*r,y+Math.cos(t)*r,2+rand()*5,1+rand()*5);
        }
      }
      for(let j=0;j<2;j++){
        const x=rand()*190,y=rand()*193;
        line('#16172094',1.25,x,y,x+8,y+17,x+5,y+26,x+19,y+34,x+15,y+42,x+28,y+53);
        line('#16172082',.85,x+5,y+26,x-10,y+32,x-18,y+48);
      }
    }
    const floor=key===Tile.Checker||key===Tile.Flagstone||key===Tile.Parquet;
    if(!floor){
      const shadow=c.createLinearGradient(0,0,0,256);
      shadow.addColorStop(0,'#17182896');shadow.addColorStop(.17,'#14111c13');
      shadow.addColorStop(.85,'#13142003');shadow.addColorStop(1,'#12182599');
      c.fillStyle=shadow;c.fillRect(0,0,256,256);
      for(let i=0;i<66;i++)rect('#20172022',rand()*256,0,1+rand()*6,rand()**3*164);
    }
    for(let i=0;i<1520;i++)rect(i%2?'#1c152232':'#faf3dc26',rand()*256,rand()*256,rand()*3.2,rand()*2.1);
    if(cloth){
      for(let j=0;j<128;j++)c.clearRect(j*2,253-66*Math.abs(j/64-1)-rand()**3*43,2,148);
    }
    c.restore();
  });
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return map;
}

class Skin {
  private pos:number[]=[];
  private uv:number[]=[];
  // Local width and height vectors describe the entire panel. Counter-
  // clockwise winding makes façades, floors and interior walls one-sided.
  panel(k:Tile,x:number,y:number,z:number,w:number,h:number,axis:'x'|'y'|'z',s=1){
    const left=k%4*256+3,top=Math.floor(k/4)*256+3;
    for(const i of [0,1,2,0,2,3]){
      const u=Number(i===1||i===2),v=Number(i>1);
      const a=(u-.5)*w*s,b=(v-.5)*h;
      this.pos.push(x+(axis==='x'?0:a),y+(axis==='y'?0:b),z-(axis==='y'?b:axis==='x'?a:0));
      this.uv.push((left+250*u)/1024,1-(top+250*(1-v))/1024);
    }
  }
  build(){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.pos,3));
    geo.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
}

function dress(a:Skin,b:Lot){
  const {x,z,w,d,kind,id,levels}=b,W=w/2,D=d/2;
  const rand=mulberry32(3*x+z*457);
  const apartment=kind==='home',clinic=kind==='clinic',shop=kind==='shop';
  const stone=clinic||id==='hs-hotel'||id==='hs-law',deco=kind==='lab'||kind==='relay';
  const body=stone?Tile.Limestone:deco?Tile.Concrete:shop?Tile.Patina:Tile.Brick;
  const trim=deco?Tile.Sunburst:apartment?Tile.Flute:body;
  const floor=clinic||kind==='lab'?Tile.Checker:apartment||shop?Tile.Parquet:Tile.Flagstone;
  for(let n=0;n<levels;n++){
    const y=8+4*n;
    const dx=(w-.74)/5,dz=(d-.74)/5;
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      // Leave a generous stair opening. Retain the structural slab as a
      // second finish wherever a tile would overlap the flights.
      const u=(i-2)*dx,v=(j-2)*dz;
      if(n&&u-dx/2< -3.4&&u+dx/2> -6.6&&Math.abs(v)<4+dz/2)continue;
      a.panel(floor,x+u,y+.029,z+v,dx,dz,'y');
    }
    for(const s of both){
      const front=z+s*(D+.038);
      const walk=frostWalks.some(p=>p.floor===n&&(s===1?p.a===b:p.b===b));
      if(n&&!walk)a.panel(n%3===1||n===levels-1?trim:deco?Tile.Flute:body,x,y+1.55,front,4.32,3.02,'z',s);
      for(const j of both){
        const side=x+j*(W+7.45)/2;
        a.panel(!n&&shop?Tile.Shutter:body,side,y+1.55,front,W-7.45,3.02,'z',s);
        if(n&&W>=11&&!(n===1&&(j===1||id==='hs-refuge'||id==='hs-ash'))){
          const outer=rand()>.82?Tile.Shutter:n%2&&apartment?Tile.Hearth:rand()>.72?Tile.Fracture:Tile.Cold;
          a.panel(outer,side,y+1.89,front+s*.028,W-9.6,2.29,'z',s);
        }
        a.panel(body,x+j*5,y+.42,front,4.96,.8,'z',s);
        a.panel(body,x+j*W/2,y+3.35,front,W,.56,'z',s);
        a.panel(clinic?Tile.Subway:body,side,y+1.78,z+s*(D-.365),W-7.45,3.64,'z',-s);
      }
      for(let i=-2;i<=2;i++){
        const v=z+i*(d-2)/5;
        const r=rand(),lit=(id==='hs-refuge'||id==='hs-market')?r<.8:(apartment||shop)&&r<.15;
        const glass=lit?Tile.Hearth:r<.11?Tile.Shutter:r<.39?Tile.Soot:r<.63?Tile.Fracture:Tile.Cold;
        a.panel(glass,x+s*(W+.115),y+2,v,(d-2)/5-.22,2.22,'x',s);
        a.panel(body,x+s*(W+.014),y+.48,v,(d-2)/5,.94,'x',s);
        a.panel(clinic?Tile.Subway:body,x+s*(W-.367),y+1.82,z+i*(d-.72)/5,(d-.72)/5,3.69,'x',-s);
      }
      if(n===0&&(id==='aid'||id==='hs-refuge'||id==='co-op'||id==='hs-ash')){
        a.panel(Tile.Lantern,x-(W+7.4)/2,y+3.8,z+s*(D+.47),Math.min(3.4,W-7.5),5.36,'z',s);
      }
    }
  }
}

export function frostSurfaces({world}:FrostWorks){
  if(typeof document==='undefined')return;
  const detail=LOOK.detail.value>.5,map=paint(detail?1.5:1);
  if(!map)return;
  const mat=new MeshStandardMaterial({map,roughness:.82,metalness:.07,alphaTest:.48,
    ...(detail?{bumpMap:map,bumpScale:.023}:{})});
  const groups=new Map<string,Skin>();
  for(const b of frostBuildings){
    const key=Math.floor(b.x/150)+' '+Math.floor(b.z/150);
    let skin=groups.get(key);
    if(!skin)groups.set(key,skin=new Skin());
    dress(skin,b);
  }
  for(const s of both){
    const row=groups.get((s===1?'0':'-1')+' 0')!;
    row.panel(Tile.Lantern,s*9.98,11.95,105.69,2.46,4.24,'z',1);
    row.panel(Tile.Lantern,s*9.98,11.95,105.43,2.46,4.24,'z',-1);
    row.panel(Tile.Brick,13.5*s,15.74,113.982,8.12,4.7,'z',-1);
    row.panel(Tile.Brick,13.5*s,15.74,123.421,8.12,4.7,'z',1);
  }
  let count=groups.size;
  for(const skin of groups.values()){
    const mesh=new Mesh(skin.build(),mat);
    mesh.name='Frostfall · masonry and glass';
    mesh.receiveShadow=true;
    mesh.geometry.addEventListener('dispose',()=>{if(!--count){mat.dispose();map.dispose();}});
    world.scenery.add(mesh);
  }
}
