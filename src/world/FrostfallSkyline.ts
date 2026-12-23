import {
  BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh,
  MeshBasicMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {LOOK,worldMat} from '../render/Look';
import {GeoAcc,UNIT} from './Geo';
import {loft,quad,tri,type V3} from '../render/creatures/Sculpt';
import type {FrostWorks} from './FrostfallWorks';

const gold=new Color(2.82,1.29,.37),beacon=new Color(3.2,.18,.04);
const stone=0x867c76,glass=0x314758,iron=0x343947,ash=0x736f71,patina=0x3e6265,snow=0xd9e0ec;
const faces=[0xaa9580,0x827675,0x5f7382,0xb5a58b,0x718078,0x775852];
const goldLight=0xffc278,bronze=0xb58152;

/** One repeating elevation painting, shared by the whole distant city.
 * Each strip has its own window proportions, mullions and mechanical
 * floors. In the masonry strips the window head sits deep in its reveal. */
function elevations(){
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');
  c.width=1536;c.height=1024;
  const g=c.getContext('2d');
  if(!g)return;
  const rnd=mulberry32(864);
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    g.fillStyle=color;g.fillRect(x,y,w,h);
  };
  const recess=['#171e29','#1e2734','#374959','#142030','#283a49','#232732'];
  for(let style=0;style<6;style++)for(let j=0;j<32;j++){
    const y=j*32,n=[8,10,11,9,12,8][style],w=256/n;
    const deco=style===0||style===3;
    const litFloor=rnd()>.88,mechanical=(j+style*3)%11===1;
    for(let i=0;i<n;i++){
      const x=style*256+i*w,step=i%3===0;
      rect(['#ad9881','#776c66','#4a5865','#9a8d7b','#71817b','#83574b'][style],x,y,w+.8,32);
      const inset=[6,step?4:1.7,1.2,4,2,4.8][style],h=[26,20,29,27,22,24][style];
      const left=x+inset,size=w-2*inset;
      rect('#202533',left-1,y+1,size+2,h+3);
      const light=rnd()<(litFloor?.32:.07);
      rect(light?rnd()<.5?'#ffb365':'#ffdf9e':style===2&&rnd()<.37?'#617484':recess[Math.floor(rnd()*6)],
           left,y+3,size,h-1);
      rect('#151826b9',left,y+3,size,3+rnd()*4);
      rect('#131b2fe0',left,y,1.5,h);
      rect('#141828c4',x+w/2,y+2,1.6,h);
      rect('#141925cd',left,y+9,size,1.6);
      if(style===2)rect('#9dc3e453',left,y+11+rnd()*13,size,rnd()*7);
      if(mechanical){
        rect('#1f2127',left,y+3,size,h);
        for(let k=0;k<5;k++)rect(k===4&&i%3===0?'#e59045':'#575054',left,y+4+k*3.63,size,1.6);
      }
      rect('#c6d5d7c7',left-1,y+h+2,size+2,rnd()*2.6);
      if(deco){
        rect('#423d40',x,y,3.4,32);
        rect('#e2c199',x+3.3,y,2.21,32);
        rect('#1519318e',left,y+26,size,6);
        rect('#c19862',left+1,y+28,size-2,1.8);
      }
      if(!deco&&rnd()<.074){
        rect('#1c202d',left,y+10,size,h-9);
        rect('#546270',left,y+11,size*.3,h*.29);
        rect('#111826',left+size*.5,y+10,size*.3,h-10);
      }
      if(style===1||style===4)rect('#15151fc7',x,y+25,w,6);
      if(style===5)for(let t=0;t<6;t++)rect('#43344397',x,y+t*5,3.8,1.3);
      rect('#15152038',x,y,rnd()*w,32);
    }
    if(j%8===1){
      rect('#141523a6',style*256,y,256,8);
      rect('#bbaca1',style*256,y,256,2);
    }
  }
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;
  map.wrapT=RepeatWrapping;
  map.anisotropy=2;
  return map;
}

// All towers are outside the traversable districts. The chamfered
// outline is shared by their painted walls, cornices and crown lanterns.
function course(x:number,y:number,z:number,w:number,d:number,corner:number):V3[]{
  const u=w*.5,v=d*.5,k=Math.min(u,v)*corner;
  return [[x-u+k,y,z+v],[x+u-k,y,z+v],[x+u,y,z+v-k],[x+u,y,z-v+k],
    [x+u-k,y,z-v],[x-u+k,y,z-v],[x-u,y,z-v+k],[x-u,y,z+v-k]];
}
function lanternTower(a:GeoAcc,x:number,y:number,z:number,w:number,d:number){
  const ring=(h:number,r:number)=>course(x,y+h,z,w*r,d*r,.52);
  loft(a,[ring(0,.93),ring(3,.92),ring(9,.65),ring(20,.54),ring(31,.13)],iron,{capEnd:true});
  loft(a,[ring(6,.82),ring(7.2,.8)],bronze);
  loft(a,[ring(19,.56),ring(21,.54)],goldLight);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    a.box(x+Math.cos(t)*w*.269,y+15,z+Math.sin(t)*d*.269,.68,13,.68,gold);
  }
  a.box(x,y+33,z,.611,14,.611,bronze);
  a.prim(UNIT.ico,x,y+40,z,.94,1.63,.94,beacon);
}

/** Fluted triangular fins climb the upper setbacks in pairs. The warm
 * reveals and the long stepped points read against a whiteout sky. */
function ribs(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,h:number,hero:boolean){
  for(let edge=0;edge<4;edge++){
    const axis=edge%2===0,s=edge<2?1:-1,span=axis?w:d,reach=axis?d:w;
    const p=(u:number,v:number,r:number):V3=>axis?[x+s*u,y+v,z+s*(reach/2+r)]:[x+s*(reach/2+r),y+v,z-s*u];
    const count=hero?3:1;
    for(let i=-count;i<=count;i++){
      const u=i*span*(hero?.103:.256);
      const foot=h*(hero?.04:.19),rise=hero?3.3:1.56,thick=span*(hero?.041:.052);
      const v=h+rise*(hero?2.73-.62*Math.abs(i):1.66-.89*Math.abs(i));
      const left=p(u-thick,foot,.12),right=p(u+thick,foot,.12),middle=p(u,foot,1.28);
      const top=p(u,v,1.21);
      quad(a,left,middle,top,p(u-thick,v-rise,.12),0x837568);
      quad(a,middle,right,p(u+thick,v-rise,.12),top,0xc6a683);
      tri(a,p(u-thick,v-rise,.12),top,p(u,h-.6,-.11),snow);
      tri(a,top,p(u+thick,v-rise,.12),p(u,h-.6,-.11),snow);
      if(hero){
        const hi=v-rise*.73,lo=foot+h*.08;
        const stroke=thick*.29;
        quad(a,p(u-stroke,lo,1.32),p(u+stroke,lo,1.32),p(u+stroke,hi,1.32),p(u-stroke,hi,1.32),goldLight);
        if(i%2===0){
          const q=p(u,hi-.19,1.38);
          a.box(q[0],q[1],q[2],.58,4.2,.58,gold);
        }
      }
    }
  }
}

function rupture(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,r:()=>number){
  // A collapsed service floor. Keep the lift shaft, walls of unequal
  // height, a few exposed columns and the lip of the tilted deck.
  const u=x-w*.16;
  loft(a,[course(u,y,z,w*.42,d*.61,.08),course(u+.78,y+14,z,w*.42,d*.61,.08)],ash,{capEnd:true});
  for(let i=0;i<6;i++){
    const h=2+r()*13;
    a.box(x+w*(i-2.5)/7,y+h*.5,z+d*.31,.57,h,.57,iron,0,0,-.04);
    if(i%2)a.box(x+w*(i-2.5)/7,y+h,z+d*.31,.16,4,.16,iron,.25);
  }
  for(const j of [-1,1]){
    const v=z+j*.48*d;
    for(let i=-2;i<=2;i++){
      const p=x+w*i/6,q=p+w*.166;
      const h=y+2+r()*8;
      const low:V3=[p,y,v],high:V3=[q,y,v],tip:V3=[p,h,v],point:V3=[q,h+r()*6-3,v];
      if(j===1)quad(a,low,high,point,tip,iron);
      else quad(a,high,low,tip,point,stone);
    }
  }
  a.box(x+w*.15,y+5,z,w*.61,1.44,d*.83,iron,0,.14,-.39);
  a.box(x+w*.15,y+5.79,z,w*.61,.21,d*.83,snow,0,.14,-.39);
}

/** The viaduct hides the bases. Tiered silhouettes, mechanical crowns,
 * spandrels and tower beacons cost one opaque batch plus one facade draw. */
export function frostSkyline({world}:FrostWorks){
  const a=new GeoAcc(),rnd=mulberry32(1787),map=elevations();
  const xyz:number[]=[],uv:number[]=[],col:number[]=[],index:number[]=[];
  function shaft(x:number,y:number,z:number,w:number,h:number,d:number,variant:number,lean:number,hero:boolean){
    const c=faces[variant];
    const bevel=variant===0||variant===3?.28:variant===2?.19:.073;
    const foot=course(x,y,z,w,d,bevel),head=course(x+lean,y+h,z,w,d,bevel);
    if(!map)loft(a,[foot,head],c);
    const tint=new Color(c).lerp(new Color(0xffffff),.69);
    const start=Math.floor(rnd()*24)/32,end=start+Math.max(1,Math.round(h/3.72))/32;
    if(map)for(let j=0;j<8;j++){
      const next=(j+1)%8,p=[foot[j],foot[next],head[next],head[j]];
      const light=[.99,.81,.62,.55,.68,.76,.84,.92][j];
      const left=variant/6+.001,span=j%2?.025:.164;
      const base=xyz.length/3;
      index.push(base,base+1,base+2,base,base+2,base+3);
      for(let k=0;k<4;k++){
        const u=Number(k===1||k===2),v=Number(k>1);
        xyz.push(...p[k]);
        uv.push(left+u*span,v?end:start);
        const l=(v?1.025:y>10?.58:.29)*light*(hero?1.21:1);
        col.push(tint.r*l,tint.g*l,tint.b*l);
      }
    }
    const lip=course(x+lean,y+h+.32,z,w+1.04,d+1.04,bevel);
    loft(a,[head,lip],iron);
    loft(a,[lip,course(x+lean,y+h+.64,z,w+1.08,d+1.08,bevel)],snow,{capEnd:true});
    if(!lean&&(hero||(variant===0||variant===3)&&h>20))ribs(a,x,y,z,w,d,h,hero);
  }
  function tower(x:number,z:number,w:number,h:number,d:number,hero=false){
    // The station district opens through the viaduct into the west end.
    // Push the outer two rows back behind the new service boundary.
    if(x< -184&&x> -310&&Math.abs(z)<145)x-=115;
    const variant=hero?3:Math.floor(6*rnd()),style=variant%3;
    const tiers=hero?4:h<45?1:h<90?2:3;
    const ruin=!hero&&rnd()<.174,tilt=ruin?(rnd()-.5)*.18:0;
    const step=hero?.74:.64+rnd()*.19;
    let y=7;
    for(let k=0;k<tiers;k++){
      const height=hero?[.43,.26,.19,.12][k]*h:tiers===1?h:k===0?h*.63:h*.37/(tiers-1);
      shaft(x,y,z,w,height,d,variant,height*tilt,hero);
      y+=height+.62;
      x+=height*tilt;
      if(k===tiers-1)break;
      if(style!==0&&!hero){x+=(rnd()-.5)*w*.17;z+=(rnd()-.5)*d*.18;}
      w*=step;d*=step;
    }
    if(ruin){
      rupture(a,x,y,z,w,d,rnd);
    }else if(hero||style===0&&h>118){
      lanternTower(a,x,y,z,w,d);
    }else if(style===2&&h>62){
      loft(a,[course(x,y,z,w*.73,d*.71,.2),course(x,y+9,z,w*.64,d*.58,.38)],patina,{capEnd:true});
      for(let j=-1;j<=1;j++)a.box(x+j*.21*w,y+10,z,.328,j===0?23:14,.328,iron);
      a.prim(UNIT.ico,x,y+21.61,z,.95,1.22,.95,beacon);
    }else{
      a.box(x,y+1.23,z,w*.63,2.5,d*.52,iron);
      if(rnd()>.35){
        a.box(x,y+6,z,.43,12,.43,ash);
        a.box(x,y+12,z,.54,.86,.54,beacon);
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const hero=i===10;
      tower(side*(207+rnd()*12),-275+i*32,hero?35:22+8*rnd(),hero?119:24+rnd()*51,hero?31:22+7*rnd(),hero);
    }
    for(let j=-5;j<=5;j++){
      const hero=side<0?j===0:j===2;
      tower(34*j,side<0?-309:197,hero?37:25+6*rnd(),hero?126:25+rnd()*46,hero?29:19+8*rnd(),hero);
    }
    for(let i=-9;i<=9;i++){
      tower(side*(262+rnd()*30),i*39-40,26+rnd()*19,i===1?189:51+rnd()*107,25+rnd()*11,i===1);
      const hero=i===(side<0?0:-2);
      tower(i*42,side<0?-367:268,hero?45:26+rnd()*13,hero?232:39+rnd()*114,29+rnd()*12,hero);
    }
  }
  const silhouette=new Mesh(a.build(),worldMat);
  silhouette.name='Frostfall · old city crowns';
  world.scenery.add(silhouette);
  if(!map)return;
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new Float32BufferAttribute(col,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  const mat=new MeshBasicMaterial({map,vertexColors:true});
  mat.addEventListener('dispose',()=>map.dispose());
  const elevationsMesh=new Mesh(geo,mat);
  elevationsMesh.name='Frostfall · city elevations';
  elevationsMesh.onBeforeRender=()=>{mat.color.setScalar(1-LOOK.night.value*.71);};
  world.scenery.add(elevationsMesh);
}
