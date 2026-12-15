import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshStandardMaterial, SRGBColorSpace, Uint8BufferAttribute } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { LOOK } from '../render/Look';
import { frostBuildings, frostWalks, frostBridges } from './Frostfall';
import { Tile,panelArt } from './FrostfallPanels';
import type { FrostWorks } from './FrostfallWorks';

type Lot=typeof frostBuildings[number];
const both=[-1,1];
const colours=[
  '#905d50','#b1a599','#587972','#65616a','#677c93','#384052','#56657b','#b58551',
  '#937456','#bdb7ac','#9cb2a8','#666671','#53646a','#494450','#564943','#8f3933',
];

/** One hand-painted atlas covers the solid parts of buildings. Never fill
 * the open bays: players can still see and vault through those openings.
 * The side elevation's closed glass is divided into 15 unequal lights. */
function paint(scale:number){
  const sheet=document.createElement('canvas');
  sheet.width=1024*scale;sheet.height=2048*scale;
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
  Array.from({length:32},(_,key)=>key).forEach(key=>{
    const color=colours[key];
    c.save();c.translate((key%4)*256,Math.floor(key/4)*256);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    if(color)rect(color,0,0,256,256);
    const glass=key>=Tile.Cold&&key<=Tile.Hearth,cloth=key===Tile.Lantern;
    if(key>=Tile.Sash){
      panelArt(c,key,rand);
      // Weathering follows the solid parts of pierced metal and glazing.
      c.globalCompositeOperation='source-atop';
    }else if(glass){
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
    const floor=key===Tile.Checker||key===Tile.Flagstone||key===Tile.Parquet||key===Tile.Snow;
    if(!floor){
      const shadow=c.createLinearGradient(0,0,0,256);
      shadow.addColorStop(0,'#0f111ead');shadow.addColorStop(.14,'#14111c1a');
      shadow.addColorStop(.76,'#13142003');shadow.addColorStop(1,'#12182583');
      c.fillStyle=shadow;c.fillRect(0,0,256,256);
      const reveal=c.createLinearGradient(0,0,256,0);
      reveal.addColorStop(0,'#0e111c8a');reveal.addColorStop(.11,'#13142007');
      reveal.addColorStop(.91,'#13142006');reveal.addColorStop(1,'#0e111c71');
      c.fillStyle=reveal;c.fillRect(0,0,256,256);
      for(let i=0;i<47;i++){
        const x=rand()*256,h=rand()**3*129,w=2+rand()*9;
        rect('#231c2632',x,0,w,h);
        rect('#4f352a2c',x+.62*w,0,w*.31,h*1.35);
      }
    }
    for(let i=0;i<780;i++)rect(i%2?'#1c152232':'#faf3dc26',rand()*256,rand()*256,rand()*3.2,rand()*2.1);
    if(cloth){
      for(let j=0;j<128;j++)c.clearRect(j*2,253-66*Math.abs(j/64-1)-rand()**3*43,2,148);
    }
    c.restore();
  });
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const glow=document.createElement('canvas');
  glow.width=512;glow.height=1024;
  const lamps=glow.getContext('2d')!;
  lamps.fillStyle='#000';lamps.fillRect(0,0,512,1024);
  for(const t of [Tile.Hearth,Tile.Grocer,Tile.Salon,Tile.Beacon]){
    const x=t%4*128,y=Math.floor(t/4)*128;
    lamps.drawImage(sheet,x*2*scale,y*2*scale,256*scale,256*scale,x,y,128,128);
  }
  const emissiveMap=new CanvasTexture(glow);
  emissiveMap.colorSpace=SRGBColorSpace;
  return {map,emissiveMap};
}

class Skin {
  private pos:number[]=[];
  private uv:number[]=[];
  private index:number[]=[];
  private tone:number[]=[];
  // Local width and height vectors describe the entire panel. Counter-
  // clockwise winding makes façades, floors and interior walls one-sided.
  panel(k:Tile,x:number,y:number,z:number,w:number,h:number,axis:'x'|'y'|'z',s=1,
        value=1,lower=value,flip=false,across=false){
    const left=k%4*256+3,top=Math.floor(k/4)*256+3;
    const base=this.pos.length/3;
    this.index.push(base,base+1,base+2,base,base+2,base+3);
    for(let i=0;i<4;i++){
      const u=Number(i===1||i===2),v=Number(i>1);
      const a=(u-.5)*w*s,b=(v-.5)*h;
      this.pos.push(x+(axis==='x'?0:a),y+(axis==='y'?0:b),z-(axis==='y'?b:axis==='x'?a:0));
      const t0=across?v:u;
      this.uv.push((left+250*(flip?1-t0:t0))/1024,1-(top+250*(across?u:1-v))/2048);
      const t=Math.min(255,Math.round((v?value:lower)*255));
      this.tone.push(t,t,t);
    }
  }
  /** Wrap a continuous surface around a pair of quarter-circle ends.
   * The reception counters have the same profile as their structural
   * mesh, so grout and casing lines meet cleanly at the corners. */
  counter(k:Tile,x:number,y:number,z:number,r:number,h:number,span:number){
    const left=k%4*256+3,top=Math.floor(k/4)*256+3;
    const strip=(x0:number,z0:number,x1:number,z1:number,u:number,v:number)=>{
      const base=this.pos.length/3;
      this.index.push(base,base+1,base+2,base,base+2,base+3);
      this.pos.push(x0,y,z0,x1,y,z1,x1,y+h,z1,x0,y+h,z0);
      for(const [l,m] of [[u,1],[v,1],[v,0],[u,0]]){
        this.uv.push((left+250*l)/1024,1-(top+25+133*m)/2048);
        const t=m?176:234;
        this.tone.push(t,t,t);
      }
    };
    for(const s of both){
      const v=z+s*span;
      if(s===1)strip(x-r,z,x-r,v,.05,.63);
      else strip(x-r,v,x-r,z,.37,.95);
      for(let j=0;j<3;j++){
        const a=j*Math.PI/6,b=a+Math.PI/6;
        const x0=x-r*Math.cos(a),z0=v+s*r*Math.sin(a),x1=x-r*Math.cos(b),z1=v+s*r*Math.sin(b);
        if(s===1)strip(x0,z0,x1,z1,.63+j*.12,.75+j*.12);
        else strip(x1,z1,x0,z0,.25-j*.12,.37-j*.12);
      }
    }
  }
  build(){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.pos,3));
    geo.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new Uint8BufferAttribute(this.tone,3,true));
    geo.setIndex(this.index);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
}

function dress(a:Skin,b:Lot){
  const {x,z,w,d,kind,id,levels}=b,W=w/2,D=d/2;
  const rand=mulberry32(3*x+z*457);
  const apartment=kind==='home',clinic=kind==='clinic',shop=kind==='shop';
  const stone=clinic||id==='hs-hotel'||id==='hs-law',deco=kind==='lab'||kind==='relay';
  const mile=id.startsWith('fm-'),gilt=deco||mile&&kind!=='depot'||id==='hs-hotel'||id==='arcade'||id==='cinema';
  const body=stone?Tile.Limestone:deco?Tile.Granite:shop?mile?Tile.Limestone:Tile.Patina:Tile.Brick;
  const trim=gilt?Tile.Beacon:apartment?Tile.Flute:body;
  const floor=clinic||kind==='lab'?Tile.Checker:apartment||shop?Tile.Parquet:Tile.Flagstone;
  const interior=clinic?Tile.Infirmary:apartment?Tile.Wallpaper:deco?Tile.Granite:shop?Tile.Joinery:Tile.Brick;
  const soot=.76+.24*rand();
  if(id==='aid'||id==='hs-refuge'){
    a.counter(Tile.Infirmary,x+3.12,10.588,z+2.71,.837,.786,1.68);
    a.counter(Tile.Joinery,x+3.12,8.239,z+2.71,.557,.74,1.68);
    a.panel(Tile.Vine,x+2.201,10.95,z+4.069,1.12,1.17,'x',-1);
    a.panel(Tile.Vine,x+2.952,10.911,z+5.239,1.23,1.22,'z');
    a.panel(Tile.Vine,x-2.469,11.023,z-4.18,1.434,1.227,'z');
  }
  if(id==='hs-hotel'){
    a.counter(Tile.Joinery,x+3,8.119,z+2.7,.582,.898,2.44);
    a.panel(Tile.Joinery,x+3,9.225,z+2.7,1.227,5.047,'y',1,.86,.9,false,true);
  }
  for(let n=0;n<levels;n++){
    const y=8+4*n;
    const dx=(w-.74)/5,dz=(d-.74)/5;
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      // Leave a generous stair opening. Retain the structural slab as a
      // second finish wherever a tile would overlap the flights.
      const u=(i-2)*dx,v=(j-2)*dz;
      const stairs=u-dx/2< -3.4&&u+dx/2> -6.6&&Math.abs(v)<4+dz/2;
      if(n&&stairs)continue;
      const edge=i===0||i===4;
      const tone=edge?.57:stairs?.63:.93;
      a.panel(floor,x+u,y+.034,z+v,dx,dz,'y',1,tone*(j===0?.62:1),tone*(j===4?.62:1),!!((i+j+n)%2));
      if(!stairs&&(!n||clinic||gilt))
        a.panel(Tile.Coffer,x+u,y+3.727,z+v,dx,dz,'y',-1,edge?.48:.74);
    }
    // Dado panels and a patterned partition interrupt the long axis of
    // the corridor. The room controls and the hinged leaf stay in front.
    const full=clinic||kind==='lab';
    a.panel(full?interior:Tile.Joinery,x+2.866,y+(full?1.84:.566),z+2.71,5.44,full?3.65:1.1,'x',-1);
    a.panel(interior,x+2.866,y+1.854,z-4.61,2.683,3.65,'x',-1);
    a.panel(interior,x+4.92,y+1.86,z-5.71,3.54,3.67,'z');
    for(const s of both){
      const front=z+s*(D+.038);
      const walk=frostWalks.some(p=>p.floor===n&&(s===1?p.a===b:p.b===b));
      if(n&&!walk){
        a.panel(n%3===1||n===levels-1?trim:deco?Tile.Flute:body,x,y+1.55,front,4.32,3.02,'z',s,soot);
        a.panel(interior,x,y+1.55,z+s*(D-.368),4.29,3.02,'z',-s,.87);
      }
      a.panel(Tile.Eaves,x,y+3.69,front+s*.29,w+.51,.389,'z',s,soot);
      a.panel(Tile.Eaves,x+s*(W+.334),y+3.622,z,d,.36,'x',s,soot);
      for(const j of both){
        const side=x+j*(W+7.45)/2;
        const shopfront=!n&&shop;
        const face=shopfront?(id==='bakery'||id==='co-op'||id==='hs-pantry'?Tile.Grocer:
          j===1||mile?Tile.Salon:Tile.Shutter):rand()<.19?Tile.Spall:body;
        a.panel(face,side,y+1.55,front,W-7.45,3.02,'z',s,soot,n?.84:.61,j<0&&!shopfront);
        if(n&&W>=11&&!(n===1&&(j===1||id==='hs-refuge'||id==='hs-ash'))){
          const outer=rand()>.82?Tile.Shutter:n%2&&apartment?Tile.Hearth:rand()>.72?Tile.Fracture:Tile.Cold;
          a.panel(outer,side,y+1.89,front+s*.028,W-9.6,2.29,'z',s);
        }
        const u=x+j*5,back=z+s*(D-.376),flip=rand()>.5;
        const sash=gilt||apartment&&n%2?Tile.Fanlight:Tile.Sash;
        a.panel(sash,u,y+1.927,z+s*(D-.096),4.916,2.25,'z',s,1,.93,flip);
        a.panel(sash,u,y+1.927,z+s*(D-.244),4.916,2.25,'z',-s,.93,.84,!flip);
        if((n>0||clinic)&&rand()<.115)
          a.panel(Tile.Vine,u+j*1.741,y+2.39,front+s*.136,1.76,2.58,'z',s);
        a.panel(n?body:Tile.Plinth,u,y+.42,front,4.96,.8,'z',s,.86,.43);
        a.panel(body,x+j*W/2,y+3.35,front,W,.56,'z',s,.82);
        a.panel(interior,side,y+1.78,back,W-7.45,3.64,'z',-s,.84,.59,j<0);
        a.panel(clinic?Tile.Subway:Tile.Joinery,u,y+.41,back,4.97,.8,'z',-s,.88,.63);
        a.panel(clinic?Tile.Subway:Tile.Granite,x+j*W/2,y+3.38,back,W,.665,'z',-s,.81);
        if(gilt&&W>=10.5)
          a.panel(Tile.Reed,x+j*7.74,y+2,z+s*(D+.581),.423,3.926,'z',s,.76);
      }
      for(let i=-2;i<=2;i++){
        const v=z+i*(d-2)/5;
        const r=rand(),lit=(id==='hs-refuge'||id==='hs-market')?r<.73:(apartment||shop||clinic)&&r<.265;
        const glass=shop&&!n&&i!==0?(mile||id==='arcade'?Tile.Salon:Tile.Grocer)
          :lit?Tile.Hearth:r<.11?Tile.Shutter:r<.39?Tile.Soot:r<.63?Tile.Fracture:Tile.Cold;
        a.panel(glass,x+s*(W+.115),y+2,v,(d-2)/5-.22,2.22,'x',s);
        a.panel(n?body:Tile.Plinth,x+s*(W+.014),y+.48,v,(d-2)/5,.94,'x',s,soot,n?.77:.58);
        const inner=clinic&&Math.abs(i+n)%3!==0?Tile.Subway:interior;
        a.panel(inner,x+s*(W-.367),y+1.82,z+i*(d-.72)/5,(d-.72)/5,3.69,'x',-s,clinic?1:.96,.78,(i+n)%2===0);
      }
      if(n===0&&(id==='aid'||id==='hs-refuge'||id==='co-op'||id==='hs-ash'||id==='dispatch'||id==='fm-exchange'||id==='hs-hotel')){
        a.panel(Tile.Lantern,x-(W+7.4)/2,y+3.8,z+s*(D+.47),Math.min(3.4,W-7.5),5.36,'z',s);
      }
    }
  }
  const roof=8+levels*4;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const u=(i-1.5)*w/4,v=(j-1.5)*d/4;
    if(u-w/8< -3.4&&u+w/8> -6.6&&Math.abs(v)<4+d/8)continue;
    a.panel(Tile.Snow,x+u,roof+.009,z+v,w/4,d/4,'y',1,j===0?.74:.98,j===3?.74:.98,i%2===1);
  }
  for(const s of both)for(const j of both){
    a.panel(Tile.Granite,x+j*(W+2)/2,roof+.294,z+s*(D-.416),W-2,.53,'z',-s,.92,.56);
  }
}

export function frostSurfaces({world}:FrostWorks){
  if(typeof document==='undefined')return;
  const detail=LOOK.detail.value>.5,painted=paint(detail?1:.75);
  if(!painted)return;
  const {map,emissiveMap}=painted;
  const mat=new MeshStandardMaterial({map,roughness:.79,metalness:.09,alphaTest:.49,
    vertexColors:true,emissiveMap,emissive:0xffdec6,emissiveIntensity:.64,
    ...(detail?{bumpMap:map,bumpScale:.029}:{})});
  const groups=new Map<string,Skin>();
  for(const b of frostBuildings){
    const key=Math.floor(b.x/150)+' '+Math.floor(b.z/150);
    let skin=groups.get(key);
    if(!skin)groups.set(key,skin=new Skin());
    dress(skin,b);
  }
  for(const b of frostBridges){
    const skin=groups.get(Math.floor(b.a.x/150)+' '+Math.floor(b.a.z/150))!;
    const n=Math.ceil((b.across?b.w:b.d)/4.9);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5;
      skin.panel(Tile.Parquet,b.x+(b.across?t*b.w:0),8.021+4*b.a.levels,
        b.z+(b.across?0:t*b.d),b.across?b.w/n:b.w,b.across?b.d:b.d/n,'y',1,.82,.77,i%2===1,b.across);
    }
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
    mesh.geometry.addEventListener('dispose',()=>{if(!--count){mat.dispose();map.dispose();emissiveMap.dispose();}});
    world.scenery.add(mesh);
  }
}
