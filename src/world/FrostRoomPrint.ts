import {BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {LOOK} from '../render/Look';
import type {V3} from '../render/creatures/Sculpt';

/** The evacuation bureau's printed ephemera survived on both sides of
 * North Gate. All 48 addresses share the same weathered sheet. */
export const enum Print {
  Passage,Missing,Hold,Departures,
  Ticket,Hospital,Quilt,Curtain,
  Planks,Rubble,Cavity,Duct,
  Stain,Steps,Grate,Tag,
}

const paper='#e8d8b5',snow='#fff2d7',red='#a63c32',ink='#232c36',teal='#23555d';
const paints=[teal,paper,red,'#27333c',paper,paper,'#255055','#c8c1a8',
  '#7c5236','#786755','#131719','#766655','#342923','#463728','#453b36','#ad8040'];

function printSheet(){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas'),ctx=sheet.getContext?.('2d');
  if(!ctx)return;
  const c=ctx,rnd=mulberry32(171991),res=LOOK.detail.value>.5?384:256;
  sheet.width=sheet.height=res*4;
  c.scale(res/256,res/256);
  function rect(color:string,x:number,y:number,w:number,h:number){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function shape(color:string,width:number,...a:number[]){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let j=2;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    else{c.closePath();c.fillStyle=color;c.fill();}
  }
  function disc(color:string,x:number,y:number,r:number){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function type(s:string,x:number,y:number,h:number,w:number,color=paper,serif=false){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+h+'px '+(serif?'Georgia':'Arial');c.fillText(s,x,y,w);
  }
  function frame(color:string,x:number,y:number,w:number,h:number,r:number){
    c.strokeStyle=color;c.lineWidth=r;c.strokeRect(x,y,w,h);
  }
  function anchor(x:number,y:number,size:number){
    c.save();c.translate(x,y);c.scale(size,size);
    disc(teal,0,-14,5);disc(paper,0,-14,2);
    shape(teal,4,-14,6,-7,14,0,17,7,14,14,6);
    shape(teal,4,0,17,0,-10);shape(teal,3,-7,-7,7,-7);
    c.restore();
  }
  function ship(){
    rect('#a24335',0,0,256,53);
    type('LEAVE THE OLD WORLD',128,15,13,217,snow);
    type('NEW LANDS',128,36,29,222,snow,true);
    disc('#dc9a4a',138,115,49);
    for(let j=0;j<11;j++){
      const t=j*Math.PI/10;
      shape('#ebc88282',3,138+Math.cos(t)*50,115-Math.sin(t)*50,138+Math.cos(t)*108,115-Math.sin(t)*61);
    }
    shape('#739f97',0,0,110,24,86,63,116,89,96,144,121,223,83,256,120,256,191,0,190);
    for(const x of [39,178,212]){
      shape(paper,0,x-12,106,x,91,x+15,103,x+2,100,x-2,109,x-4,101);
    }
    rect('#2e6c74',0,160,256,49);
    for(let i=0;i<71;i++)rect('#f2e3bf62',rnd()*256,169+rnd()*39,8+rnd()*18,1.5);
    shape(ink,0,14,137,214,130,242,121,209,162,183,176,43,176);
    shape(red,0,38,165,206,161,183,176,43,176);
    rect(paper,42,116,162,17);rect(paper,63,103,112,15);
    for(let i=0;i<13;i++)rect(teal,51+i*11,120,7,6);
    for(let i=0;i<15;i++)disc('#ebb35f',46+i*10,147,2);
    for(const x of [84,118]){
      rect(red,x,84,19,20);rect(ink,x,79,19,7);
      for(let i=0;i<5;i++)disc('#e7d2a4af',x+8-i*7,74-i*3,4+i);
    }
    shape(ink,2,156,104,156,70);shape(red,0,156,70,179,74,156,79);
    type('LAST CROSSING',128,216,21,222,snow,true);
    type('ONE CASE PER PASSENGER',128,236,12,222);
    frame(paper,5,5,246,246,4);
  }
  function portrait(){
    rect('#715740',20,53,216,128);
    for(let i=0;i<8;i++){
      const h=20+rnd()*77;
      rect('#4b3529',21+i*26,181-h,23,h);
    }
    for(const [x,y,s] of [[88,98,1.18],[171,116,.91]]){
      c.save();c.translate(x,y);c.scale(s,s);
      shape('#342825',0,-37,65,-31,32,0,10,34,38,39,65);
      shape('#cd9963',0,-34,-33,-10,-23,9,-23,34,-37,26,0,33,9,0,30,-32,10,-27,0);
      shape('#e4cfac',0,-27,-3,0,11,29,-4,26,14,0,28,-26,13);
      for(const d of [-1,1]){
        disc(ink,10*d,-3,3);disc(paper,10*d-.7,-3.8,.9);
        shape('#5f4030',0,26*d,-29,23*d,-10,12*d,-18);
      }
      disc(ink,0,10,4);
      shape(red,9,-29,24,9,34,28,27);shape(red,8,7,36,13,61);
      c.restore();
    }
    type('MISSING',128,28,33,218,red);
    type('SEEN AT NORTH GATE',128,201,18,221,ink);
    type('LEAVE WORD AT FINCH',128,229,13,222,red,true);
    frame(ink,7,8,242,239,3);
  }
  for(const [key,base] of paints.entries()){
    c.save();c.translate(key%4*256,(key>>2)*256);
    c.beginPath();c.rect(0,0,256,256);c.clip();rect(base,0,0,256,256);
    if(key===Print.Passage)ship();
    else if(key===Print.Missing)portrait();
    else if(key===Print.Hold){
      rect(ink,11,9,234,53);type('STOP',128,36,41,191,snow);
      shape(paper,8,63,164,128,75,193,164,63,164);
      rect(paper,122,106,12,29);disc(paper,128,148,6);
      type('DO NOT OPEN',128,191,24,213,snow);
      type('THEY HEAR US',128,223,19,201,snow,true);
      frame(paper,5,5,246,246,4);
    }else if(key===Print.Departures){
      type('NEW LANDS',128,26,24,213,snow,true);
      type('FINAL DEPARTURES',128,51,16,207,'#fba848');
      for(const [j,s] of ['FINCH','GLASS','HOLLOW','ARGENT','BEACON'].entries()){
        const y=65+j*35;
        rect('#101920',11,y,234,31);
        type(s,55,y+15,16,78);
        type(['17.10','18.25','19.00','20.45','22.30'][j],123,y+15,15,51);
        type(j===0?'SAILED':'CANCELLED',196,y+15,16,84,j===0?'#91c9a6':'#f57b4b');
      }
      frame('#c3a16d',4,4,248,248,4);
    }else if(key===Print.Ticket){
      rect(teal,8,9,240,61);type('NEW LANDS',128,41,40,226,snow,true);
      anchor(43,134,1.7);
      type('ONE WAY',160,113,31,150,ink);type('BERTH  6',161,155,24,156,red);
      for(let y=0;y<256;y+=17)rect(ink,80,y+4,3,6);
      rect(red,8,194,240,48);type('Nº 07451',128,218,34,222,snow,true);
    }else if(key===Print.Hospital){
      for(let j=0;j<8;j++)for(let i=0;i<8;i++){
        const x=i*32,y=j*32;
        rect(j>5?'#4f7c79':'#ccbfad',x,y,31,31);
        if(i%3)rect('#56393328',x,y,31,31);
      }
      rect(red,99,28,58,133);rect(red,57,67,142,57);
      type('LAST WARD',125,219,22,208,snow);
    }else if(key===Print.Quilt||key===Print.Curtain){
      for(let j=0;j<85;j++){
        rect(j%2?'#251c2354':'#fff3cc57',j*3,0,1,256);
        rect(j%2?'#261e2542':'#fff3cc52',0,j*3,256,1);
      }
      if(key===Print.Quilt){
        for(let j=0;j<4;j++){
          rect('#862e3199',0,64*j,256,26);rect('#993a4370',64*j,0,23,256);
          rect('#eed9aeab',0,64*j+14,256,3);rect('#eed9aeab',64*j+13,0,3,256);
        }
      }else{
        for(let j=0;j<8;j++){
          rect('#392e2735',j*32,0,9,256);rect('#fff9d856',j*32+18,0,6,256);
        }
        for(let i=0;i<42;i++)c.clearRect(i*6.17,214+rnd()*40,7,69);
        for(let i=0;i<10;i++)c.clearRect(rnd()*256,134+rnd()*76,1+rnd()*7,107);
      }
    }else if(key===Print.Planks){
      for(let j=0;j<287;j++){
        const u=rnd()*256,v=rnd()*256;
        shape(j%3?'#371d177d':'#f6cd8244',1+rnd()*3,u,v,u+rnd()*81,v+1,u+186,v+rnd()*6);
      }
      for(const x of [18,236])for(const y of [46,187]){disc(ink,x,y,8);disc('#968b7e',x-1,y-2,5);}
    }else if(key===Print.Rubble||key===Print.Stain){
      c.clearRect(0,0,256,256);
      for(let j=0;j<110;j++){
        const t=rnd()*6.28,r=119*rnd(),u=128+r*Math.cos(t),v=128+r*Math.sin(t);
        disc('#887d7195',u,v,1+rnd()*(key===Print.Rubble?5:10));
      }
      if(key===Print.Rubble){
        for(let j=0;j<39;j++){
          const u=19+rnd()*205,v=19+rnd()*205,w=rnd()*24;
          shape('#77695f',0,u,v,u+w,v+4,u+w*.55,v+w*.71);
          shape(j%3?'#988c7c':'#e7dabb',0,u,v-3,u+w,v+1,u+w*.55,v+w*.71-4);
        }
      }else for(let j=0;j<9;j++){
        let x=128,y=128;
        for(let k=0;k<8;k++){
          const u=x+Math.sin(j*.7)*12+rnd()*13-6,v=y+Math.cos(j*.7)*12+rnd()*13-6;
          shape('#736961',1.74,x,y,u,v);x=u;y=v;
        }
      }
    }else if(key===Print.Cavity){
      for(const x of [52,124,208]){
        rect('#514339',x,0,13,256);rect('#251e1a',x,0,7,256);
      }
      for(const y of [25,159])rect('#413e39',0,y,256,16);
      for(let j=0;j<21;j++){
        const x=j*13;
        rect('#846c5c',x,0,14,4+rnd()*24);rect('#756457',x,237+rnd()*20,14,31);
      }
    }else if(key===Print.Duct||key===Print.Grate){
      const grate=key===Print.Grate;
      if(grate)for(let y=8;y<252;y+=14){
        rect('#171920',0,y,256,12);rect('#957a64',0,y,256,2);
      }
      for(const x of [4,247]){
        rect('#211f22',x-2,0,13,256);rect('#9a8364',x,0,8,256);
        for(let j=0;j<14;j++)disc('#332822',x+4,j*19,3);
      }
    }else if(key===Print.Steps){
      c.clearRect(0,0,256,256);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        c.save();c.translate(127+39*s,j*82+(s===1?34:72));c.rotate(s*.18);
        rect('#908779c9',-10,9,20,10);
        for(let k=0;k<5;k++)shape('#94877dcd',2.56,-12,-21+5*k,0,-15+5*k,11,-21+5*k);
        for(let k=0;k<37;k++)c.clearRect(rnd()*28-14,rnd()*44-22,2+rnd()*4,1+rnd()*3);
        c.restore();
      }
    }else{
      frame(paper,5,5,246,246,5);
      type('OLD WORLD',128,42,36,216,paper,true);
      type('EVACUATION',128,89,29,215,ink);
      type('BAGGAGE',128,127,23,198,ink);
      type('07451',128,192,72,189,paper);
    }
    c.globalCompositeOperation='source-atop';
    for(let j=0;j<17;j++)rect('#39232433',rnd()*256,0,2+rnd()*8,1+rnd()*111);
    for(let j=0;j<646;j++)rect(j%2?'#38292758':'#ffe3aa49',rnd()*256,rnd()*256,rnd()*5,rnd()*3);
    c.restore();
  }
  const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return new MeshStandardMaterial({map,roughness:.84,side:DoubleSide,vertexColors:true,alphaTest:.45,
    emissiveMap:map,emissive:new Color(.11,.084,.059)});
}

let shared:MeshStandardMaterial|undefined,refs=0;

export class RoomPaper {
  private p:number[]=[];
  private uv:number[]=[];
  private rgb:number[]=[];
  private ix:number[]=[];
  quad(id:Print,a:V3,b:V3,c:V3,d:V3,k=1,u=0,v=0,r=1,t=1){
    const start=this.p.length/3;
    for(const [i,pos] of [a,b,c,d].entries()){
      this.p.push(...pos);this.rgb.push(k,k,k);
      this.uv.push(((id%4)+.01+(i===1||i===2?r:u)*.98)/4,1-((id>>2)+.01+(i<2?v:t)*.98)/4);
    }
    this.ix.push(start,start+3,start+1,start+1,start+3,start+2);
  }
  face(id:Print,x:number,y:number,z:number,w:number,h:number,s=1,k=1){
    const u=s*w/2,v=h/2;
    this.quad(id,[x-u,y+v,z],[x+u,y+v,z],[x+u,y-v,z],[x-u,y-v,z],k);
  }
  side(id:Print,x:number,y:number,z:number,w:number,h:number,s=1,k=1){
    const u=s*w/2,v=h/2;
    this.quad(id,[x,y+v,z+u],[x,y+v,z-u],[x,y-v,z-u],[x,y-v,z+u],k);
  }
  floor(id:Print,x:number,y:number,z:number,w:number,d:number,yaw=0,k=1){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const p=(u:number,v:number):V3=>[x+c*u*w+s*v*d,y,z+c*v*d-s*u*w];
    this.quad(id,p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),k);
  }
  mesh(){
    const mat=shared??=printSheet();
    if(!mat)return;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere();
    refs++;
    g.addEventListener('dispose',()=>{
      if(!--refs){mat.map?.dispose();mat.dispose();shared=undefined;}
    });
    const mesh=new Mesh(g,mat);mesh.receiveShadow=true;
    mesh.name='Evacuation bureau · printed matter';
    return mesh;
  }
}
