import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,MeshStandardNodeMaterial,SRGBColorSpace} from 'three/webgpu';
import {cameraPosition,float,mix,normalize,positionWorld,smoothstep,texture,uv as surfaceUV,vec3,vec4} from 'three/tsl';
import {lightField} from '../render/LightField';
import {mulberry32} from '../core/math';
import {LOOK} from '../render/Look';
import type {FrostWorks} from './FrostfallWorks';
import {frostBuildings} from './Frostfall';

// The same field drives the salt line and the physical roughness. A puddle
// shows the reflected sky between crusts of chalky ice, with dark, damp lips.
function slush(g:CanvasRenderingContext2D,r:CanvasRenderingContext2D,w:number,rnd:()=>number){
  const h=3*w,base=g.createImageData(w,h),relief=r.createImageData(w,h);
  const seed=Float32Array.from({length:256*256},()=>rnd()-.5);
  function noise(x:number,y:number){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const k=(a&255)+((b&255)<<8),j=((a+1)&255)+((b&255)<<8);
    return (seed[k]*(1-u)+seed[j]*u)*(1-v)+(seed[(k+256)&65535]*(1-u)+seed[(j+256)&65535]*u)*v;
  }
  const sat=(x:number)=>Math.min(1,Math.max(0,x));
  for(let i=0;i<h;i++){
    const v=i*512/w,swing=6*Math.sin(v*.0041);
    for(let j=0;j<w;j++){
      const u=j*512/w,k=(j+i*w)*4;
      const big=noise(u/85,v/122),slow=noise(u/31,v/39),frost=noise(u/8,v/14),fine=rnd()-.5;
      const wear=big+slow*.62+frost*.41+fine*.15;
      const edge=Math.abs(u-256-swing);
      const groove=Math.abs(Math.abs(edge-100)-32);
      const tire=sat((14-groove+frost*8)/9);
      const ridge=sat(1-Math.abs(groove-16)*.22);
      const snow=sat((wear+(edge-157)*.012+.14+ridge*.34-tire*.73)*2);
      const water=sat((-big-.53*slow-.24*frost-.19+ridge*-.23)*8)*(1-snow);
      const level=104+wear*32+fine*41-tire*29-water*(34+fine*27)+snow*(110-wear*13)+ridge*13;
      const shade=base.data;
      shade[k]=level-3+snow*4;shade[k+1]=level+7;shade[k+2]=level+12+water*9;shade[k+3]=185+snow*55+water*41;
      const roughness=152+85*snow-113*water+fine*39-tire*25;
      relief.data[k]=relief.data[k+1]=relief.data[k+2]=roughness;
      relief.data[k+3]=255;
    }
  }
  g.putImageData(base,0,0);r.putImageData(relief,0,0);
}

function sole(g:CanvasRenderingContext2D,x:number,y:number,turn:number,left:boolean){
  g.save();g.translate(x,y);g.rotate(turn+(left?-.13:.13));
  g.fillStyle='#ecf4ff9c';g.beginPath();g.ellipse(0,.8,3.4,7,0,0,Math.PI*2);g.fill();
  g.fillStyle='#243745ac';g.beginPath();g.ellipse(0,-2.6,3.1,4.65,0,0,Math.PI*2);g.fill();
  g.fillRect(-2.63,2,5.26,3.85);
  g.fillStyle='#90a6b5b8';
  for(let j=-2;j<=0;j++)g.fillRect(-2.46,j*1.8,4.92,.65);
  g.restore();
}

/** A stretch of thawing asphalt. Paint once per world, varying orientation
 * and cropping at crossings. Keep the traffic markings above the glaze. */
export function winterRoads({world}:FrostWorks){
  if(typeof document==='undefined')return;
  const rnd=mulberry32(27391),c=document.createElement('canvas');
  const detail=LOOK.detail.value>.5;
  c.width=detail?512:320;c.height=c.width*4;
  const rough=document.createElement('canvas');
  rough.width=c.width;rough.height=c.height;
  const g=c.getContext('2d');
  const r=rough.getContext('2d');
  if(!g||!r)return;
  slush(g,r,c.width,rnd);
  g.scale(c.width/512,c.width/512);
  g.save();g.beginPath();g.rect(0,0,512,1536);g.clip();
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
      g.fillStyle='#101d29ae';g.fillRect(-6,0,5.2,2.8);g.rotate(-.5);g.fillRect(.6,.25,5,2.44);
      g.restore();
    }
  }
  for(const s of [-1,1]){
    // Salt, ice shards and dense powder collect outside the running lanes.
    for(let i=0;i<440;i++){
      const edge=rnd(),z=1536*rnd(),x=256+s*(153+82*edge);
      grain(x,z,2+edge*rnd()*23,2+edge*rnd()*37,rnd()<.24?'#7287965a':'#f0f6ff87');
    }
    for(let i=0;i<2;i++){
      const x=256+s*224,z=324+646*i;
      g.fillStyle='#424e5aee';g.fillRect(x-9,z-16,18,32);
      for(let j=0;j<7;j++){g.fillStyle='#151d26ee';g.fillRect(x-7,z-13+j*4,14,2);}
    }
  }
  for(let i=0;i<56;i++){
    const x=rnd()*460+26,z=rnd()*1536;
    if(i%3===0){
      const w=9+rnd()*25,d=12+rnd()*59;
      // Thin pools, with the upside-down streaks of the nearest lamps.
      grain(x,z,w+3,d+4,'#17212dc7');
      grain(x,z,w,d,'#738b9dda');
      for(let j=0;j<16;j++){
        const f=rnd()-.5;
        g.fillStyle=j%4===0?'#fbd29c75':'#c0e0f077';
        g.fillRect(x-w*.26+rnd()*w*.34,z+f*d*1.31,2+rnd()*w*.47,.6+rnd()*1.53);
      }
    }else grain(x,z,5+rnd()*26,8+rnd()*57,rnd()>.7?'#c6e1ed40':'#1121304a');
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
  // A boot track leaves the pavement and crosses one set of wheel ruts.
  for(let j=0;j<28;j++){
    sole(g,23+7*j+4*Math.sin(j*.23)+(j%2)*9,1000-18*j,.38,j%2===0);
    if(j!==6)sole(g,452+13*Math.sin(j*.17)+(j%2)*9,840-26*j,-.1,j%2===1);
  }
  // Fade at the ends to prevent seams between mirrored sections.
  g.globalCompositeOperation='destination-in';
  for(const x of [false,true]){
    const fade=g.createLinearGradient(0,0,x?512:0,x?0:1536);
    fade.addColorStop(0,'#0000');fade.addColorStop(.024,'#000');fade.addColorStop(.976,'#000');fade.addColorStop(1,'#0000');
    g.fillStyle=fade;g.fillRect(0,0,512,1536);
  }
  g.restore();
  // The bottom quarter of the atlas carries the kerbside flagstones, joint
  // shadows, melt patches and a second trail of boots. Same material pass.
  r.fillStyle='#bbbbbb';r.fillRect(0,c.width*3,c.width,c.width);
  g.fillStyle='#292d34dc';g.fillRect(0,1536,512,512);
  for(let row=0;row<12;row++)for(let col=-1;col<8;col++){
    const x=col*64+(row%2)*32,y=1536+row*512/12;
    g.fillStyle=['#8f9393','#837e75','#91918c','#8d949e','#7d8289'][Math.floor(rnd()*5)];
    g.fillRect(x+.76,y+.7,62.56,41.45);
    g.fillStyle='#dfe5e5c1';g.fillRect(x+.9,y+.8,62,1.32);g.fillRect(x+.85,y+1,1,40);
    g.fillStyle='#252e38a0';g.fillRect(x+62,y+2,1.2,40);
  }
  for(let i=0;i<2700;i++){
    const x=rnd()*512,z=1536+rnd()*512;
    if(i<290)grain(x,z,4+18*rnd(),4+29*rnd(),i%4?'#ebf0ff59':'#20323a73');
    else{
      g.fillStyle=i%2?'#e1eaf570':'#22263768';
      g.fillRect(x,z,rnd()*3+.7,rnd()*2+.6);
    }
  }
  for(let i=0;i<17;i++)sole(g,251+Math.sin(i*.31)*31+i%2*11,2016-i*27,-.18,i%2===0);
  const pos:number[]=[],uv:number[]=[];
  function strip(x:number,z:number,horizontal:boolean,length:number){
    const flip=rnd()>.5,reverse=rnd()>.5;
    for(const j of [0,3,2,0,2,1]){
      const u=Number(j===1||j===2),v=Number(j>1);
      const left=(u-.5)*14,forward=(v-.5)*length;
      pos.push(x+(horizontal?forward:left),8.021,z+(horizontal?-left:forward));
      uv.push(flip?1-u:u,.252+.748*(reverse?1-v:v));
    }
  }
  for(let z=-250;z<=100;z+=50)for(let x=-125;x<=125;x+=50){
    const cut=Math.abs(x)===25&&(z===-100||z===-50||z===-200||z===50);
    strip(x+(cut?Math.sign(x)*4:0),z,true,cut?42:50);
  }
  for(let x=-150;x<=150;x+=50)for(let z=-225;z<=75;z+=50){
    if(x!==0)strip(x,z,false,36);
  }
  for(let z=-100;z<=100;z+=50){
    for(const x of [-175,-222,-264])strip(x,z,true,x===-175?50:44);
    if(z<100)for(const x of [-200,-244])strip(x,z+25,false,36);
  }
  function pavement(x:number,z:number,horizontal:boolean,w:number,d:number){
    const pieces=Math.ceil(d/10),direction=rnd()<.5;
    for(let i=0;i<pieces;i++)for(const j of [0,3,2,0,2,1]){
      const u=Number(j===1||j===2),v=Number(j>1),width=(u-.5)*w,along=((i+v)/pieces-.5)*d;
      pos.push(x+(horizontal?along:width),8.069,z+(horizontal?-width:along));
      uv.push(.5+(direction?-width:width)/11,.002+v*.245);
    }
  }
  for(const b of frostBuildings)for(const side of [-1,1]){
    const W=b.w/2,D=b.d/2;
    if(D<17.3)pavement(b.x,b.z+side*(D+17.33)/2,true,17.33-D,34.66);
    if(W<17.3)pavement(b.x+side*(W+17.33)/2,b.z,false,17.33-W,b.d);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const relief=new CanvasTexture(rough);
  const mat=new MeshStandardNodeMaterial({map,roughnessMap:relief,roughness:.96,metalness:.13,
    ...(detail?{bumpMap:relief,bumpScale:.032}:{}),transparent:true,depthWrite:false,opacity:.96});
  // Contact shade from the same collision and lamp atlas as the terrain.
  // Keep puddles dark when seen from overhead. Near grazing angles they
  // pick up the sky and a broken warm reflection of the lamps ahead.
  const paint=texture(map,surfaceUV()),field=texture(lightField,positionWorld.xz.div(LOOK.worldSpan).add(.5));
  mat.colorNode=vec4(paint.rgb.mul(field.r.mul(-.61).add(1)),paint.a);
  const warm=vec3(1,.46,.16).mul(LOOK.night.mul(.55).add(.54));
  const beam=field.g.mul(smoothstep(14,27,field.b.mul(127.5).sub(8)).oneMinus());
  const pool=warm.mul(beam).mul(paint.rgb.add(.095));
  if(detail){
    const eye=normalize(cameraPosition.sub(positionWorld));
    const salt=texture(relief,surfaceUV()).g;
    const wet=smoothstep(.17,.64,salt).oneMinus();
    const angle=smoothstep(.015,.76,eye.y).oneMinus();
    const footprint=positionWorld.xz.sub(eye.xz.mul(float(3).div(eye.y.max(.16))).mul(salt.mul(.48).add(.84)));
    const mirror=texture(lightField,footprint.div(LOOK.worldSpan).add(.5));
    const sky=mix(LOOK.mid,LOOK.hor,angle).mul(.36);
    const bounce=mirror.g.mul(mirror.g).mul(1.42);
    mat.emissiveNode=pool.add(sky.add(warm.mul(bounce)).mul(wet).mul(angle).mul(LOOK.detail));
  }else mat.emissiveNode=pool;
  geo.addEventListener('dispose',()=>{map.dispose();relief.dispose();mat.dispose();});
  const layer=new Mesh(geo,mat);
  layer.receiveShadow=true;layer.name='Frostfall · thawed wheel paths';
  world.scenery.add(layer);
}
