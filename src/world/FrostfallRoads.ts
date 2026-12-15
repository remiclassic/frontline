import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {LOOK} from '../render/Look';
import type {FrostWorks} from './FrostfallWorks';

/** A stretch of thawing asphalt. Paint once per world, varying orientation
 * and cropping at crossings. Keep the traffic markings above the glaze. */
export function winterRoads({world}:FrostWorks){
  if(typeof document==='undefined')return;
  const rnd=mulberry32(27391),c=document.createElement('canvas');
  const detail=LOOK.detail.value>.5;
  c.width=detail?512:256;c.height=c.width*3;
  const g=c.getContext('2d');
  if(!g)return;
  g.scale(c.width/512,c.height/1536);
  const grain=(x:number,z:number,w:number,d:number,ink:string)=>{
    g.fillStyle=ink;
    g.beginPath();
    for(let i=0;i<13;i++){
      const a=i*Math.PI*2/13,k=.59+.5*rnd();
      g.lineTo(x+k*Math.cos(a)*w,z+k*Math.sin(a)*d);
    }
    g.closePath();g.fill();
  };
  // The wheel paths have a translucent dark centre, a raised grey ribbon
  // along each edge and a staggered tread. Both lanes drift off centre.
  const line=(x:number,z:number)=>x+6*Math.sin(z*.0041)+3*Math.sin(z*.0082+x);
  for(const x of [123,188,323,388]){
    for(let i=0;i<235;i++){
      const z=rnd()*1536,u=line(x,z);
      grain(u,z,4+rnd()*6,2+rnd()*34,'#182b401b');
      if(i%2)grain(u+(rnd()<.5?11:-11),z,rnd()*5,rnd()*18,'#dce6f33c');
    }
    for(let j=0;j<230;j++){
      if(rnd()<.27)continue;
      g.save();g.translate(line(x,j*6.7),j*6.7);
      g.rotate(.24);
      g.fillStyle='#182b4066';g.fillRect(-6,0,5.2,2.8);g.fillRect(.6,-1,5,2.44);
      g.restore();
    }
  }
  for(const s of [-1,1]){
    // Salt, ice shards and dense powder collect outside the running lanes.
    for(let i=0;i<440;i++){
      const edge=rnd(),z=1536*rnd(),x=256+s*(153+82*edge);
      grain(x,z,2+edge*rnd()*23,2+edge*rnd()*37,rnd()<.24?'#7287965a':'#e7f2ff61');
    }
    for(let i=0;i<2;i++){
      const x=256+s*224,z=324+646*i;
      g.fillStyle='#424e5aee';g.fillRect(x-9,z-16,18,32);
      for(let j=0;j<7;j++){g.fillStyle='#151d26ee';g.fillRect(x-7,z-13+j*4,14,2);}
    }
  }
  for(let i=0;i<56;i++){
    const x=rnd()*460+26,z=rnd()*1536;
    grain(x,z,5+rnd()*26,8+rnd()*57,rnd()>.7?'#c6e1ed40':'#1121304a');
    if(i%4)continue;
    g.beginPath();g.moveTo(x,z);
    let px=x,pz=z;
    for(let j=0;j<24;j++){
      px+=(rnd()-.52)*24;pz+=4+rnd()*8;
      g.lineTo(px,pz);
      if(j%7===2){g.lineTo(px+13,pz+4);g.lineTo(px+19,pz+12);g.moveTo(px,pz);}
    }
    g.lineWidth=1.2;g.strokeStyle='#1c263696';g.stroke();
  }
  for(let i=0;i<2200;i++){
    g.fillStyle=rnd()<.48?'#efefee69':'#151b2a58';
    g.fillRect(30+rnd()*452,rnd()*1536,1+2*rnd(),1+4*rnd());
  }
  // Faint, alternating footprints turn toward a side street and vanish.
  for(let j=0;j<28;j++){
    g.save();
    g.translate(23+7*j+4*Math.sin(j*.23)+(j%2)*9,1000-18*j);
    g.rotate(.38+(j%2?.18:-.17));
    g.fillStyle='#1b293e7a';g.fillRect(-2,-5,4,6);g.fillRect(-2,2,4,3);
    g.restore();
  }
  // Fade at the ends to prevent seams between mirrored sections.
  g.globalCompositeOperation='destination-in';
  for(const x of [false,true]){
    const fade=g.createLinearGradient(0,0,x?512:0,x?0:1536);
    fade.addColorStop(0,'#0000');fade.addColorStop(.065,'#000');fade.addColorStop(.935,'#000');fade.addColorStop(1,'#0000');
    g.fillStyle=fade;g.fillRect(0,0,512,1536);
  }
  const pos:number[]=[],uv:number[]=[];
  function strip(x:number,z:number,horizontal:boolean,length:number){
    const flip=rnd()>.5,reverse=rnd()>.5;
    for(const j of [0,3,2,0,2,1]){
      const u=Number(j===1||j===2),v=Number(j>1);
      const left=(u-.5)*14,forward=(v-.5)*length;
      pos.push(x+(horizontal?forward:left),8.021,z+(horizontal?-left:forward));
      uv.push(flip?1-u:u,reverse?1-v:v);
    }
  }
  for(let z=-250;z<=100;z+=50)for(let x=-125;x<=125;x+=50){
    const cut=Math.abs(x)===25&&(z===-100||z===-50||z===-200||z===50);
    strip(x+(cut?Math.sign(x)*4:0),z,true,cut?42:50);
  }
  for(let x=-150;x<=150;x+=50)for(let z=-225;z<=75;z+=50){
    if(x!==0)strip(x,z,false,36);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const mat=new MeshStandardMaterial({map,roughness:.44,metalness:.1,transparent:true,depthWrite:false,opacity:.86});
  geo.addEventListener('dispose',()=>{map.dispose();mat.dispose();});
  const layer=new Mesh(geo,mat);
  layer.receiveShadow=true;layer.name='Frostfall · thawed wheel paths';
  world.scenery.add(layer);
}
