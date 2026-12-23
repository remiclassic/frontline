import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh,
  MeshStandardMaterial, SRGBColorSpace } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { LOOK } from '../render/Look';
import type { V3 } from '../render/creatures/Sculpt';

/** A single sheet of weathered finishes for the railway and the west
 * station precinct. Insets at the UV edges prevent mip bleeding. */
export const enum Finish {
  Ceramic,Brick,Platform,Vault,
  Coach,Window,Headcode,Poster,
  Asphalt,Gantry,Parking,Banner,
  Gutter,Grille,Iron,Carpet
}
let shared:MeshStandardMaterial|undefined,users=0;
const colors=['#a28f7d','#7e5344','#746e66','#514b46',
  '#a04636','#1c2836','#312f2e','#253e43',
  '#615d59','#726b61','#5c5146','#852e29',
  '#a7b7c4','#434242','#595951','#6d2f2e'];

function enamel(){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas'),context=sheet.getContext?.('2d');
  if(!context)return;
  const c=context;
  const unit=LOOK.detail.value>.5?384:256,rnd=mulberry32(50418);
  sheet.width=sheet.height=4*unit;
  c.scale(unit/384,unit/384);
  function rect(p:string,x:number,y:number,w:number,h:number){
    c.fillStyle=p;c.fillRect(x,y,w,h);
  }
  function line(p:string,w:number,...points:number[]){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineWidth=w;c.strokeStyle=p;c.stroke();
  }
  function text(t:string,x:number,y:number,size:number,max:number,p='#eed7a9'){
    c.fillStyle=p;c.font='900 '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';
    c.fillText(t,x,y,max);
  }
  function pool(x:number,y:number,rx:number,ry:number,color:string){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'#14121900');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function crack(x:number,y:number,n:number){
    for(let i=0;i<n;i++){
      const u=x+rnd()*23-11,v=y+3+rnd()*14;
      if(i%4===1)line('#262325a8',.7,x,y,x+12,y-2,x+18,y+7);
      line('#151b22bd',1.7,x,y,u,v);line('#ffd9b539',.8,x+1,y,u+1,v);
      x=u;y=v;
    }
  }
  const brass='#d99742',cream='#eddbb0',dark='#20232c',blue='#285355';
  colors.forEach((base,key)=>{
    c.save();c.translate((key%4)*384,Math.floor(key/4)*384);
    c.beginPath();c.rect(0,0,384,384);c.clip();
    rect(base,0,0,384,384);
    if(key<=Finish.Vault){
      const brick=key===Finish.Brick,wall=key===Finish.Ceramic;
      const sx=brick?48:wall?32:key===Finish.Platform?48:96,sy=brick?24:sx;
      for(let row=0;row<384/sy;row++)for(let j=-1;j<384/sx;j++){
        const x=sx*j+(brick&&(row&1)?sx/2:0),y=row*sy;
        const fill=wall&&row>7?row===8?'#184549':'#376465':base;
        rect('#373632',x,y,sx,sy);
        rect(fill,x+1,y+1,sx-2,sy-2);
        rect(rnd()<.42?'#ffd9a722':'#181c2461',x+1,y+1,sx-2,sy-2);
        line('#fff2ce6e',1.24,x+2,y+sy-2,x+2,y+2,x+sx-3,y+2);
        if(rnd()<.12)rect('#2b2220b0',x+1,y+1,sx*.3,3+rnd()*6);
      }
      if(wall){
        for(const y of [42,238,251,338]){
          rect(blue,0,y,384,9);rect(brass,0,y+9,384,3);
        }
        for(let j=0;j<8;j++)line('#d4b777',4,j*48,276,j*48+24,300,j*48+48,276);
      }else if(key===Finish.Platform){
        rect('#b87b31',323,0,39,384);rect('#423833',366,0,18,384);
        for(let j=0;j<32;j++)for(let u=0;u<3;u++){
          rect('#52341e',326+12*u,j*12+2,7,7);rect('#f5bf62',327+12*u,j*12+1,6,6);
        }
        c.save();c.translate(307,192);c.rotate(-Math.PI/2);text('STAND CLEAR',0,0,17,260);c.restore();
        rect('#b3a07e',15,0,6,384);rect('#372d28',21,0,3,384);
        pool(246,179,193,292,'#fed6a777');
      }else if(key===Finish.Vault){
        for(const i of [6,94,190,286,379]){
          rect('#201f24',i,0,9,384);rect('#88735b',i,0,2,384);
          for(let j=10;j<384;j+=24)rect('#b8a796',i+2,j,4,4);
        }
      }
    }else if(key===Finish.Window){
      const g=c.createLinearGradient(0,0,82,375);
      g.addColorStop(0,'#64818b');g.addColorStop(.41,'#213644');g.addColorStop(.88,'#121e27');
      c.fillStyle=g;c.fillRect(0,0,384,384);
      for(let j=0;j<5;j++)rect('#111d2c83',j*87,100+rnd()*96,74,260);
      for(let i=0;i<6;i++)line('#d8eeff18',9+rnd()*21,201+i*38,0,-11+i*37,384);
      for(let j=0;j<8;j++)line('#c0d7da82',1.8,282,209,238+rnd()*93,157+rnd()*98,rnd()*384,rnd()*384);
      for(const s of [0,1])rect('#dde5e221',s*359,0,26,384);
      for(let j=0;j<11;j++){
        c.strokeStyle=j<5?'#1d222a':'#665847';c.lineWidth=2;
        c.strokeRect(j,j,384-j*2,384-j*2);
      }
      line('#192329',6,14,84,370,84);
      line('#a4ada4',2,14,78,370,78);
      pool(82,63,125,106,'#deb97788');
    }else if(key===Finish.Headcode){
      rect('#e0b871',0,0,384,384);rect('#191716',5,10,374,364);
      text('07',56,177,245,77,'#fac562');
      rect('#846237',101,42,3,295);
      text('NORTH',239,112,127,244);text('GATE',239,255,127,224);
      for(let j=0;j<65;j++)rect('#00000033',0,j*6,384,1);
    }else if(key===Finish.Poster){
      rect('#f7dab6',13,12,358,360);rect('#25424d',18,17,348,350);
      text('METROPOLITAN',192,55,39,296);
      text('TRANSFER   •   07',192,91,17,246);
      rect(brass,43,113,298,3);
      line('#c65c3c',11,57,272,57,221,128,151,327,151);
      line('#dcbd64',11,68,322,141,249,256,249,321,185);
      for(const [x,y] of [[57,272],[94,186],[186,151],[277,151],[72,317],[157,249],[227,249],[287,217]]){
        rect(dark,x-8,y-8,16,16);rect(cream,x-5,y-5,10,10);
      }
      text('07   NORTH GATE',246,317,21,183);text('02   HOLLOW STN',246,342,18,182);
    }else if(key===Finish.Coach||key===Finish.Iron||key===Finish.Grille){
      if(key===Finish.Coach){
        rect(cream,0,17,384,33);rect('#cba872',0,54,384,5);
        rect('#451e22',0,310,384,52);
        for(const y of [120,129,281])rect('#562b2c',0,y,384,4);
        text('N   G   R',192,209,66,200,'#edcb8a');
      }
      if(key===Finish.Grille){
        for(let j=0;j<20;j++){
          rect('#151315',18,14+j*18,348,12);
          rect('#998576',18,14+j*18,348,3);
        }
        for(let j=0;j<5;j++)rect('#4c4543',26+j*81,10,7,364);
      }
      for(const x of [3,370]){
        rect('#1e2025',x,0,13,384);rect('#957d64',x+1,0,9,384);
        for(let j=10;j<384;j+=32){rect('#30281d',x+2,j,7,8);rect('#e4c6ab',x+2,j,6,4);}
      }
      for(let j=0;j<24;j++)pool(rnd()*384,rnd()*384,5+rnd()*14,8+rnd()*53,'#ac4e238a');
    }else if(key===Finish.Asphalt){
      for(let j=0;j<4;j++)rect('#3b3431',j*96,0,2,384);
      rect('#231e1b',0,180,384,2);rect('#998571',0,182,384,1);
      for(let j=0;j<12;j++)pool(rnd()*384,rnd()*384,26+rnd()*101,rnd()*88,'#151e2791');
      for(const u of [118,271]){
        line('#151c2466',20,u,-1,u+13,171,u-4,385);
        for(let j=0;j<58;j++){
          const x=u+Math.sin(j*.06)*14;
          line('#12191d68',3,x-8,j*7,x,j*7-3,x+8,j*7);
        }
      }
      pool(196,246,78,139,'#89c4df74');
    }else if(key===Finish.Gantry||key===Finish.Parking){
      rect('#31323a',0,293,384,93);rect('#b16d34',0,245,384,44);
      for(let j=-1;j<9;j++)line('#282322',21,48*j,289,48*j+26,245);
      if(key===Finish.Parking){
        rect('#9f472b',17,19,350,216);text('P',191,128,191,238);
        text('− 01',192,334,52,289);
      }else{
        text('ARGENT',114,105,48,176);
        text('NIGHT SERVICE',113,146,21,180);
        line(cream,24,218,129,328,129);line(cream,24,286,80,335,129,286,178);
      }
    }else if(key===Finish.Banner){
      for(let j=0;j<18;j++)rect(j%2?'#431c2337':'#b4644e44',j*23,0,12+rnd()*16,384);
      for(const sign of [-1,1]){
        rect(cream,192+sign*155,23,6,290);
        line('#dda559',6,192,355,192+sign*157,314);
      }
      for(let j=0;j<12;j++){
        const t=Math.PI*j/6,u=Math.sin(t),v=Math.cos(t);
        line(cream,12,192,158,192+u*104,158+v*81);
        for(const side of [-1,1])line(cream,6,192+u*72,158+v*56,192+u*82+v*16*side,158+v*65-u*13*side);
      }
      text('ARGENT',192,279,52,262,'#ebc38d');
      for(let j=0;j<43;j++)c.clearRect(j*9,333+Math.abs(21-j)*.65+rnd()*42,10,69);
      for(let j=0;j<6;j++)c.clearRect(4+rnd()*376,300+rnd()*52,2+rnd()*5,92);
    }else if(key===Finish.Carpet){
      for(const x of [19,32,62,324,354,365])rect('#c3925e',x,0,4,384);
      for(let j=0;j<4;j++)for(const s of [-1,1]){
        line('#b98051',6,190,j*96,190+98*s,j*96+48,190,j*96+96);
        line('#c69e67',3,190,j*96+22,190+49*s,j*96+48,190,j*96+74);
      }
    }else{
      for(let j=0;j<28;j++)pool(rnd()*384,rnd()*384,rnd()*178,20+rnd()*89,'#eaeff699');
      for(let j=0;j<138;j++)c.clearRect(j*3,rnd()*74-19,4,rnd()*72);
    }
    // Broken glaze, runoff and pitted edges. Larger stains are independent
    // of the tiny chips so they still read through distant mips.
    if(key!==Finish.Window&&key!==Finish.Headcode&&key!==Finish.Banner){
      for(let j=0;j<4;j++)crack(rnd()*384,rnd()*370,3+Math.floor(rnd()*13));
      for(let j=0;j<20;j++)pool(rnd()*384,rnd()*384,7+rnd()*66,8+rnd()*85,'#29180d69');
      if(key!==Finish.Asphalt&&key!==Finish.Platform){
        for(let j=0;j<50;j++)rect(j%3?'#2b1c122e':'#bd6c322b',rnd()*384,0,1+rnd()*6,4+rnd()*115);
      }
    }
    for(let j=0;j<820;j++)rect(j%2?'#121a2643':'#f9dcac39',rnd()*384,rnd()*384,rnd()*5,.7+rnd()*3);
    c.restore();
  });
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return new MeshStandardMaterial({map,roughness:.72,metalness:.13,alphaTest:.49,vertexColors:true,
    emissiveMap:map,emissive:new Color(.105,.075,.057),
    ...(LOOK.detail.value>.5?{bumpMap:map,bumpScale:.026}:{})});
}

/** Indexed faces with per-corner baked falloff. Existing collisions and
 * room openings are authoritative. No material owns a gameplay surface. */
export class FrostFinishes {
  private pos:number[]=[];
  private uv:number[]=[];
  private rgb:number[]=[];
  private ix:number[]=[];
  quad(tile:Finish,p:V3,u:V3,v:V3,low=1,high=low){
    const base=this.pos.length/3;
    for(let i=0;i<4;i++){
      const x=i&1,y=i>>1;
      this.pos.push(p[0]+(x-.5)*u[0]+(y-.5)*v[0],p[1]+(x-.5)*u[1]+(y-.5)*v[1],p[2]+(x-.5)*u[2]+(y-.5)*v[2]);
      this.uv.push((tile%4+.007+x*.986)/4,1-((tile>>2)+.993-y*.986)/4);
      const k=y?high:low;
      this.rgb.push(k,k,k);
    }
    this.ix.push(base,base+1,base+2,base+1,base+3,base+2);
  }
  face(tile:Finish,x:number,y:number,z:number,w:number,h:number,side=1,low=1,high=low){
    this.quad(tile,[x,y,z],[w*side,0,0],[0,h,0],low,high);
  }
  side(tile:Finish,x:number,y:number,z:number,w:number,h:number,side=1,low=1,high=low){
    this.quad(tile,[x,y,z],[0,0,-w*side],[0,h,0],low,high);
  }
  ground(tile:Finish,x:number,y:number,z:number,w:number,d:number,brightness=1){
    this.quad(tile,[x,y,z],[w,0,0],[0,0,-d],brightness);
  }
  mesh(name:string){
    if(!this.ix.length)return;
    const mat=shared??=enamel();
    if(!mat)return;
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.pos,3));
    geo.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
    geo.setIndex(this.ix);geo.computeVertexNormals();
    users++;
    const release=()=>{
      // Carriages share a geometry and their disposal traversal may visit it twice.
      geo.removeEventListener('dispose',release);
      if(!--users){mat.map?.dispose();mat.dispose();shared=undefined;}
    };
    geo.addEventListener('dispose',release);
    const mesh=new Mesh(geo,mat);mesh.name=name;
    return mesh;
  }
}
