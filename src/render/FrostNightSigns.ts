import * as T from 'three/webgpu';
import {frostBuildings} from '../world/Frostfall';
import {GeoAcc,release} from '../world/Geo';
import {worldMat} from './Look';
import type {NightLight} from './FrostNightLight';

type Sign=[string,string,number,number,number];
const ruby=0xff4835,amber=0xffb55d,blue=0x4bceff,mint=0x38efbd,violet=0xba8eff;
// Side wall sign (+/-1) or front wall sign (+/-2), offset from centre.
// Keep all the brackets above the doors and out of the rooftop landings.
const marks:Sign[]=[
  ['aid','FINCH',-2,8,ruby],['cinema','CINEMA',2,-9,amber],
  ['aurora','AURORA',1,-8,blue],['glass','GLASS',-1,-7,amber],
  ['ward','MERCY',2,10,ruby],['arcade','ARCADE',-1,-7,mint],
  ['hs-hotel','HOTEL',-1,9.7,ruby],['hs-market','MARKET',1,7.7,amber],
  ['hs-refuge','BEDS',1,6.7,mint],['hs-ash','ASH',1,8.6,ruby],
  ['hs-bath','BATHS',1,7.3,blue],['hs-belfry','BELL',1,7.3,ruby],
  ['fm-mall','ARGENT',-1,9.1,amber],['fm-trust','GILT',1,6.6,violet],
  ['fm-suites','SUITES',-1,8.4,violet],['fm-exchange','CROWN',-1,8.1,blue],
];

function marquees(){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext?.('2d');
  if(!ctx)return;
  canvas.width=1024;canvas.height=1152;
  for(const [i,[,text,,,color]] of marks.entries()){
    ctx.save();ctx.translate((i%8)*128,(i>>3)*512);
    ctx.beginPath();ctx.rect(0,0,128,512);ctx.clip();
    const tone='#'+color.toString(16).padStart(6,'0');
    ctx.fillStyle='#181e28';ctx.fillRect(0,0,128,512);
    ctx.shadowColor=tone;ctx.shadowBlur=6;
    ctx.strokeStyle=tone;ctx.lineWidth=3;
    ctx.strokeRect(8,11,112,490);ctx.strokeRect(14,17,100,478);
    for(const y of [39,472]){
      ctx.beginPath();
      ctx.moveTo(23,y);ctx.lineTo(49,y);ctx.lineTo(64,y-12);ctx.lineTo(79,y);
      ctx.lineTo(64,y+12);ctx.lineTo(49,y);ctx.moveTo(79,y);ctx.lineTo(104,y);
      ctx.stroke();
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    const dy=384/text.length,fs=Math.min(87,dy*.994);
    ctx.font='700 '+fs+'px Georgia';
    for(let j=0;j<text.length;j++){
      const y=66+(j+.5)*dy;
      ctx.strokeStyle=tone;ctx.lineWidth=3.6;ctx.strokeText(text[j],64,y,78);
      ctx.fillStyle='#fff1d1';ctx.fillText(text[j],64,y,78);
    }
    ctx.restore();
  }
  // Last Bell shares the atlas. Keep the dial just behind its real hands.
  ctx.save();ctx.translate(64,1088);
  const glass=ctx.createRadialGradient(0,0,2,0,0,60);
  glass.addColorStop(0,'#ffe5a3');glass.addColorStop(.84,'#efba69');glass.addColorStop(1,'#cf793c');
  ctx.beginPath();ctx.arc(0,0,60,0,Math.PI*2);ctx.fillStyle=glass;ctx.fill();
  ctx.strokeStyle='#723722';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#462325';
  for(let i=0;i<60;i++){
    if(i%5)ctx.fillRect(-.78,-55,1.56,4);
    else ctx.fillRect(-2.1,-55,4.2,i%15?9:14);
    ctx.rotate(Math.PI/30);
  }
  ctx.restore();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

export class FrostNightSigns {
  private readonly root=new T.Group();
  private readonly steel=new GeoAcc();
  private readonly labels=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  private readonly points:{x:number;y:number;z:number;side:number;color:number}[]=[];
  constructor(parent:T.Group){
    const map=marquees();
    if(!map)return;
    this.labels.map=map;
    const pos:number[]=[],uv:number[]=[],ix:number[]=[];
    for(const [i,[id,,dir,offset,color]] of marks.entries()){
      const b=frostBuildings.find(b=>b.id===id)!;
      const front=Math.abs(dir)===2,sign=Math.sign(dir);
      const x=b.x+(front?offset:sign*(b.w/2+1.42)),z=b.z+(front?sign*(b.d/2+1.42):offset);
      const h=Math.min(7.26,b.levels*4-3.86),y=11.87+h*.5,w=h*.265;
      const box=(u:number,v:number,d:number,a:number,r:number,q:number,c:number)=>
        this.steel.box(x+(front?d:u),y+v,z+(front?u:d),front?q:a,r,front?a:q,c);
      box(0,0,0,w+.151,h+.19,.337,0x26303d);
      for(const s of [-1,1]){
        box(0,s*(h*.5+.14),0,w+.19,.147,.523,0xbc8754);
        box(-sign*1.18,s*h*.36,0,.99,.213,.18,0x282735);
        const first=pos.length/3;
        for(let j=0;j<4;j++){
          const a=j&1,v=j>>1,q=s*(a-.5)*w;
          pos.push(x+(front?s*.183:q),y+(v-.5)*h,z+(front?-q:s*.183));
          uv.push(((i%8)+.013+.974*a)/8,1-((i>>3)+.993-.986*v)*512/1152);
        }
        ix.push(first,first+1,first+2,first+1,first+3,first+2);
      }
      box(0,h*.5+.26,0,w+.18,.132,.552,0xd7e6f1);
      this.points.push({x,y,z,side:dir,color});
    }
    const dial=pos.length/3;
    for(let j=0;j<4;j++){
      const a=j&1,v=j>>1;
      pos.push(100+(a-.5)*3.48,21.27+(v-.5)*3.48,-261.01);
      uv.push(a/8,v/9);
    }
    ix.push(dial,dial+1,dial+2,dial+1,dial+3,dial+2);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
    this.root.name='Frostfall · old electric marquees';
    this.root.add(new T.Mesh(this.steel.build(),worldMat),new T.Mesh(geo,this.labels));
    parent.add(this.root);
  }
  draw(batch:NightLight,eye:T.Vector3,night:number,blackout:boolean){
    this.root.visible=eye.y>7.35;
    this.labels.color.setScalar(blackout?.11:.51+night*1.49);
    if(!this.root.visible||night<.005||blackout)return;
    for(const {x,y,z,side,color} of this.points){
      const k=batch.fade(x,y,z,83);
      if(!k)continue;
      const axis=Math.abs(side)===2,s=Math.sign(side);
      batch.glow(x,y,z,6.39,11.4,color,k*.29);
      batch.plane(x-(axis?0:s*.99),y,z-(axis?s*.99:0),11,13,axis?'z':'x',color,k*.53);
      batch.plane(x+(axis?0:s*.87),8.112,z+(axis?s*.87:0),5,6,'y',color,k*.29);
    }
  }
  dispose(){
    this.root.removeFromParent();release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    this.labels.map?.dispose();this.labels.dispose();
  }
}
