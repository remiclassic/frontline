import {BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three/webgpu';
import {mulberry32} from '../core/math';
import type {V3} from '../render/creatures/Sculpt';
import {FrostBlocks} from './FrostBlocks';
import type {FrostWorks} from './FrostfallWorks';

export const enum Art {
  Star,Beacon,Wings,Girder,
  Ochre,Route,Glass,Grate,
  Stone,Hazard,Brick,Ice,
  Snow,Paper,Shutter,Rust,
}

const oxblood='#8f312c',navy='#25333e',gold='#e7b665',ivory='#ffe4ae',brown='#472c26';
const palette=[oxblood,'#782729','#952f29',navy,
  '#cc8d36','#273431','#263948','#485157',
  '#736c64','#a09c94','#9f6a5b','#9fb6c3',
  '#cad5e1','#deceab','#68594f','#684037'];

/** One hand-painted sheet for the entire overhead railway, ripped
 * standards, damaged stop furniture and abandoned passenger stock. */
function citySheet(){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas'),ctx=sheet.getContext?.('2d');
  if(!ctx)return;
  const c=ctx,rnd=mulberry32(80473);
  sheet.width=sheet.height=1024;
  function rect(fill:string,x:number,y:number,w:number,h:number){
    c.fillStyle=fill;c.fillRect(x,y,w,h);
  }
  function path(fill:string,w:number,...a:number[]){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(w){c.lineWidth=w;c.strokeStyle=fill;c.stroke();}
    else{c.closePath();c.fillStyle=fill;c.fill();}
  }
  function ring(x:number,y:number,r:number,col:string,w:number){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  }
  function letters(s:string,x:number,y:number,h:number,w:number,col=ivory){
    c.font='900 '+h+'px Georgia';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w);
  }
  function rivet(x:number,y:number){
    rect('#17181f',x-3,y-2,7,7);rect('#b69a77',x-3,y-2,6,3);rect('#756753',x-2,y+1,5,3);
    rect('#31292057',x-1,y+4,3,3+rnd()*26);
  }
  function fracture(x:number,y:number,size=1){
    for(let i=0;i<12;i++){
      const a=x+(rnd()-.5)*48*size,b=y+19*size;
      path('#1c1821db',2.1*size,x,y,a,b);path('#fff6cf8d',1,x+1.6,y,a+1.6,b);
      if(i%3===1)path('#221a18ae',1,x,y,x+14,y+2,x+21,y-7);
      x=a;y=b;
    }
  }
  function crest(id:Art){
    rect('#5c231d',7,6,242,244);rect(palette[id],14,12,228,240);
    for(const s of [-1,1]){
      rect(gold,128+s*104,19,3,172);
      path(gold,3,128+105*s,188,128+83*s,188,128+72*s,195,128,211);
      path(ivory,1,128+89*s,31,128+52*s,31,128+41*s,23,128,23);
      for(let j=0;j<6;j++)path('#d59b50',0,128+(57+j*5)*s,167-j*9,128+(72+j*5)*s,165-j*9,128+(79+j*4)*s,155-j*9);
    }
    ring(128,102,64,gold,2);
    if(id===Art.Star){
      for(let i=0;i<12;i++){
        c.save();c.translate(128,102);c.rotate(i*Math.PI/6);
        path(i%2?gold:ivory,0,-5,5,-6,42,0,i%2?54:77,6,42,5,5);
        if(i%2===0)for(const s of [-1,1])path(ivory,3,0,27,13*s,41);
        c.restore();
      }
      ring(128,102,18,brown,6);
    }else if(id===Art.Beacon){
      ring(128,64,16,ivory,6);
      path(ivory,0,85,88,98,74,158,74,171,88);
      path(ivory,8,96,93,91,144,165,144,160,93);
      path(gold,0,128,85,144,122,128,138,111,122);
      for(const s of [-1,1])path(gold,4,128+21*s,60,128+43*s,45);
    }else{
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const r=128+s*21,y=92+11*j;
        path(ivory,0,r,y,r+s*(75-j*11),y-34,r+s*(65-j*11),y-21,r,y+7);
      }
      path(gold,0,128,43,150,99,128,159,106,99);
      path(brown,0,128,76,138,99,128,122,118,99);
    }
    letters(['NORTH GATE','HOLLOW','ARGENT'][id],128,181,16,117);
    for(let i=0;i<22;i++){
      const u=i*12;
      rect(i%2?'#2c0f1541':'#f49c5634',u,0,5+rnd()*13,256);
      path('#fbdca629',.93,u,0,u+4,248);
    }
    for(let i=0;i<78;i++){
      const x=i*3.4;
      c.clearRect(x,216+Math.sin(x*.093)*14+rnd()*31,3.6,80);
      if(rnd()<.12)c.clearRect(x,176+rnd()*53,1.4+rnd()*5,102);
    }
    for(let j=0;j<12;j++)c.clearRect(rnd()*245,35+rnd()*167,rnd()*8,1+rnd()*6);
  }
  palette.forEach((base,id)=>{
    c.save();c.translate((id%4)*256,Math.floor(id/4)*256);c.beginPath();c.rect(0,0,256,256);c.clip();
    rect(base,0,0,256,256);
    if(id<3)crest(id);
    else if(id===Art.Girder){
      c.clearRect(0,0,256,256);
      for(const [a,b] of [[-4,258],[260,-2]]){
        path('#232430',16,a,23,b,235);path('#5e5049',8,a,19,b,231);
        path('#b1966d',2,a,16,b,228);
      }
      for(const x of [2,239]){
        rect('#27313c',x,0,16,256);rect('#9d6e47',x,0,6,256);
      }
      for(const y of [0,226]){
        rect('#29303a',0,y,256,34);rect('#876850',0,y+2,256,18);rect('#af957b',0,y+4,256,4);
        for(let i=8;i<256;i+=24)rivet(i,y+11);
      }
    }else if(id===Art.Route){
      rect('#deab5c',0,0,256,256);rect('#19242c',3,9,250,238);
      letters('07',43,130,173,68,'#fdb650');
      rect(gold,83,32,2,189);
      letters('NORTH',166,79,99,140);letters('GATE',166,182,99,139);
      for(let i=0;i<42;i++)rect('#111b1d60',2,i*6,252,2);
    }else if(id===Art.Glass){
      const sky=c.createLinearGradient(58,-24,116,228);
      sky.addColorStop(0,'#acc2cf');sky.addColorStop(.48,'#405464');sky.addColorStop(1,'#1a1b22');
      c.fillStyle=sky;c.fillRect(0,0,256,256);
      for(let j=0;j<8;j++){
        const h=45+rnd()*115;
        rect('#192532c1',j*37-5,h,32,256);
        for(let k=0;k<6;k++)rect('#ffd39f3a',j*37+9,h+7+k*15,4,8);
      }
      for(let j=-7;j<=11;j++)path('#c8d9e31d',3+rnd()*18,j*31,0,j*31-109,256);
      for(let j=0;j<14;j++){
        const a=j*.46,x=185+Math.sin(a)*45,y=107+Math.cos(a)*44;
        path('#d6ebf7b5',1.22,185,107,x,y,x+Math.sin(a+.28)*162,y+Math.cos(a+.28)*174);
      }
      path('#151922',0,133,102,180,65,200,84,223,35,209,102,244,124,202,130,184,168,172,121);
      for(let j=0;j<45;j++)rect('#e9ececcc',j*6,247-rnd()*18,8,40);
      for(let j=0;j<3;j++){c.strokeStyle=j===2?'#858079':'#161c22';c.lineWidth=4;c.strokeRect(3+j*3,3+j*3,250-j*6,250-j*6);}
    }else if(id===Art.Grate||id===Art.Shutter){
      for(let y=3;y<256;y+=17){
        rect(id===Art.Grate?'#0f1824':'#3a302a',0,y,256,12);
        rect(id===Art.Grate?'#89898a':'#977761',0,y,256,3);
      }
      for(let x=7;x<256;x+=80)rect('#302d2b',x,0,7,256);
    }else if(id===Art.Ice){
      c.clearRect(0,0,256,256);
      for(let i=0;i<43;i++){
        const x=rnd()*256,w=rnd()*5+2,h=rnd()**2*229+17;
        path('#aac4d8',0,x-w,0,x+w,0,x+2,h);
        path('#dfeef7',0,x-w,0,x+1,0,x+2,h);
      }
      rect('#d8e5eb',0,0,256,9);
    }else if(id===Art.Paper){
      rect('#463c33',17,15,219,38);
      letters('FROSTFALL',127,36,34,207,'#f7e7c7');
      rect('#63584a',19,60,130,81);
      for(let i=0;i<24;i++)for(let j=0;j<3;j++)if(i>10||j===2)rect('#50453e',19+j*75,65+i*7,32+rnd()*36,3);
      rect('#a13d2c',31,77,108,43);letters('LOST',85,101,41,104);
      for(let i=0;i<18;i++)c.clearRect(i*15,232+rnd()*22,17,44);
    }else if(id===Art.Brick){
      for(let j=0;j<7;j++)for(let i=-1;i<4;i++){
        const x=i*80+(j%2)*40,y=j*38;
        rect(rnd()>.62?'#743b32':'#905349',x+4,y+4,77,35);
        rect('#cf936d',x+4,y+4,77,2);
      }
    }else if(id===Art.Snow||id===Art.Stone){
      for(let i=0;i<65;i++){
        const x=rnd()*256,y=rnd()*256;
        path(i%3?'#181c3120':'#fff8eb42',0,x,y,x+rnd()*38,y-3,x+rnd()*15,y+10);
      }
    }else{
      if(id===Art.Hazard){
        rect('#e5d2b5',0,32,256,136);
        for(let x=-70;x<310;x+=84)path('#aa4229',35,x,32,x-51,168);
      }
      if(id===Art.Ochre){
        for(const y of [37,161,180])rect(y===161?'#86392c':'#f7d796',0,y,256,y===161?20:5);
        for(let i=0;i<42;i++)rect('#82432e71',i*6,rnd()*60+188,3+rnd()*8,60);
      }
      for(let i=8;i<256;i+=36){rivet(i,13);rivet(i,237);}
      for(const x of [4,251])rect('#231c1c68',x,0,2,256);
    }
    if([Art.Stone,Art.Hazard,Art.Brick,Art.Paper,Art.Ochre].includes(id)){
      for(let i=0;i<3;i++)fracture(rnd()*256,rnd()*126,.36+rnd()*.48);
    }
    c.globalCompositeOperation='source-atop';
    for(let i=0;i<57;i++){
      const x=rnd()*256,y=rnd()*256;
      path('#321e1821',.4+rnd()*5,x,y,x+rnd()*7-3,y+1+rnd()*44);
    }
    for(let i=0;i<1400;i++)rect(i%3?'#22201c56':'#ffefc85c',rnd()*256,rnd()*256,.6+rnd()*3,.6+rnd()*2);
    c.restore();
  });
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return map;
}

export type Band=0|1|2;

/** A single shared sheet. Only indices change between near and far
 * detail, so moving the camera does not rebuild any street geometry. */
export class StreetBatch {
  private readonly p:number[]=[];
  private readonly color:number[]=[];
  private readonly uv:number[]=[];
  private readonly bands:number[][]=[[],[],[]];
  quad(tile:Art,a:V3,b:V3,c:V3,d:V3,band:Band=1,base=1,u=0,v=0,r=1,t=1){
    const first=this.p.length/3;
    for(const [i,q] of [a,b,c,d].entries()){
      this.p.push(...q);
      this.uv.push(((tile%4)+.01+(i===1||i===2?r:u)*.98)/4,1-((tile>>2)+.01+(i<2?v:t)*.98)/4);
      const k=i<2?base:base*.73;
      this.color.push(k,k,k);
    }
    this.bands[band].push(first,first+3,first+1,first+1,first+3,first+2);
  }
  build(){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.p,3));
    geo.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new Float32BufferAttribute(this.color,3));
    const [a,b,c]=this.bands;
    geo.setIndex(a.concat(b,c));
    geo.userData.ranges=[a.length,a.length+b.length,a.length+b.length+c.length];
    geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
    return geo;
  }
}

export class StreetSheet {
  private readonly zones=new Map<string,StreetBatch>();
  at(x:number,z:number,ramp=false){
    // The platforms below can see these retaining walls. Keep their
    // bounds independent of the surface-only portal culling test.
    const key=ramp?'ramps':Math.floor((x+50)/100)+'/'+Math.floor((z+50)/100);
    let batch=this.zones.get(key);
    if(!batch)this.zones.set(key,batch=new StreetBatch());
    return batch;
  }
  finish(city:FrostWorks){
    if(!this.zones.size)return;
    const map=citySheet();
    if(!map)return;
    const mat=new MeshStandardMaterial({map,side:DoubleSide,vertexColors:true,alphaTest:.49,roughness:.8,
      metalness:.085,emissiveMap:map,emissive:new Color(.067,.047,.039)});
    const blocks=city.world.scenery.children.find(o=>o instanceof FrostBlocks);
    let n=this.zones.size;
    for(const [key,batch] of this.zones){
      const geo=batch.build();
      blocks?.detail.push(geo);
      geo.addEventListener('dispose',()=>{if(!--n){map.dispose();mat.dispose();}});
      const mesh=new Mesh(geo,mat);
      mesh.name='Frostfall · tramway fittings '+key;
      mesh.receiveShadow=true;
      city.world.scenery.add(mesh);
    }
  }
}
