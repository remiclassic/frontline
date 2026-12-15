import {
  BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh,
  MeshBasicMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {LOOK,worldMat} from '../render/Look';
import {GeoAcc,UNIT} from './Geo';
import type {FrostWorks} from './FrostfallWorks';

const gold=new Color(2.82,1.29,.37),beacon=new Color(3.2,.18,.04);
const stone=0x867c76,glass=0x314758,iron=0x343947,ash=0x736f71,patina=0x3e6265,snow=0xd9e0ec;
const faces=[stone,iron,ash,glass,patina,0x5e4947];

/** One repeating elevation painting, shared by the whole distant city.
 * Three strips: masonry piers, office ribbons and oxidised curtain wall. */
function elevations(){
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');
  c.width=768;c.height=1024;
  const g=c.getContext('2d');
  if(!g)return;
  const rnd=mulberry32(864);
  for(let style=0;style<3;style++)for(let i=0;i<8;i++)for(let j=0;j<32;j++){
    const x=style*256+i*32,y=j*32;
    g.fillStyle=['#99918a','#666570','#3f596c'][style];
    g.fillRect(x,y,32,32);
    const inset=[7,1,2][style],h=[23,17,28][style];
    g.fillStyle='#1c2938';g.fillRect(x+inset-1,y+1,34-2*inset,h+2);
    const light=rnd()<.065;
    g.fillStyle=light?rnd()<.5?'#ffc676':'#ffe7b9':['#2b4052','#485867','#536b7e','#394150','#303846'][Math.floor(rnd()*5)];
    g.fillRect(x+inset,y+4,32-2*inset,h-3);
    g.fillStyle='rgba(19,30,45,.56)';
    g.fillRect(x+15,y+2,1.5,h);
    g.fillRect(x+inset,y+8,32-2*inset,1.5);
    g.fillStyle='rgba(223,234,244,.43)';
    g.fillRect(x+inset-2,y+h+2,36-2*inset,rnd()*2);
    if(style===0){g.fillRect(x+3,y,1.5,32);g.fillRect(x+29,y,1,32);}
  }
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;
  map.wrapT=RepeatWrapping;
  map.anisotropy=2;
  return map;
}

/** The viaduct hides the bases. Tiered silhouettes, mechanical crowns,
 * spandrels and tower beacons cost one opaque batch plus one facade draw. */
export function frostSkyline({world}:FrostWorks){
  const a=new GeoAcc(),rnd=mulberry32(1787),map=elevations();
  const xyz:number[]=[],uv:number[]=[],col:number[]=[];
  function shaft(x:number,y:number,z:number,w:number,h:number,d:number,family:number,variant:number){
    const c=faces[variant];
    a.box(x,y+h/2,z,w,h,d,c);
    if(map)for(const side of [-1,1])for(const along of [false,true]){
      const tint=new Color(c).lerp(new Color(0xffffff),.65).multiplyScalar((along?.74:1)*(side===1?1:.78));
      const left=family/3+.001,offset=.03*Math.floor(16*rnd());
      for(const k of [0,1,2,0,2,3]){
        const u=Number(k===1||k===2),v=Number(k>1);
        const dx=side*(along?.5:.98*(u-.5)),dz=side*(along?-.98*(u-.5):.5);
        xyz.push(x+dx*w+(along?side*.08:0),y+v*h,z+dz*d+(along?0:side*.08));
        uv.push(left+u*.331,offset+v*h/116);
        const l=v?1.12:.48;
        col.push(tint.r*l,tint.g*l,tint.b*l);
      }
    }
    a.box(x,y+h+.2,z,w+.96,.65,d+.96,iron);
    a.box(x,y+h+.57,z,w+1,.24,d+1,snow);
    if(family===0){
      for(const s of [-1,1])for(const j of [-1,0,1]){
        a.box(x+s*w*.5,y+h*.51,z+j*d*.45,.92,h*1.02,1.21,stone);
        a.box(x+j*w*.45,y+h*.51,z+s*d*.5,1.21,h*1.02,.92,stone);
      }
    }
  }
  function tower(x:number,z:number,w:number,h:number,d:number,hero=false){
    const variant=hero?0:Math.floor(6*rnd()),style=hero?0:variant%3;
    const tiers=h<45?1:h<90?2:hero?4:3;
    let y=7;
    for(let k=0;k<tiers;k++){
      const height=tiers===1?h:k===0?h*.62:h*.38/(tiers-1);
      shaft(x,y,z,w,height,d,style,variant);
      y+=height+.56;
      if(hero||k>0&&style===0){
        for(const s of [-1,1])for(const j of [-1,1]){
          const u=x+s*(w*.49),v=z+j*d*.49;
          a.box(u,y-height*.41,v,1.65,height*.91,1.65,stone);
          a.box(u,y-1,v,.76,9,.76,gold);
          a.prim(UNIT.cone4,u,y+4.15,v,1.9,3.8,1.9,patina);
        }
      }
      if(style!==0&&!hero){x+=(rnd()-.5)*w*.17;z+=(rnd()-.5)*d*.18;}
      w*=.79;d*=.79;
    }
    if(hero||style===0&&h>88){
      a.prim(UNIT.cyl,x,y+3,z,w*.73,6,d*.73,patina);
      a.prim(UNIT.cyl,x,y+6.8,z,w*.66,2,d*.66,gold);
      a.prim(UNIT.cone,x,y+13,z,w*.7,11,d*.7,iron);
      a.box(x,y+20,z,.56,14,.56,stone);
      a.prim(UNIT.ico,x,y+27,z,.91,1.5,.91,beacon);
    }else{
      a.box(x,y+1.23,z,w*.63,2.5,d*.52,iron);
      if(rnd()>.35){
        a.box(x,y+6,z,.43,12,.43,ash);
        a.box(x,y+12,z,.54,.86,.54,beacon);
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<15;i++)tower(side*(205+rnd()*12),-275+i*32,22+8*rnd(),24+rnd()*65,22+8*rnd());
    for(let j=-5;j<=5;j++)tower(34*j,side<0?-305:197,25+6*rnd(),25+rnd()*43,19+8*rnd());
    for(let i=-9;i<=9;i++){
      tower(side*(262+rnd()*30),i*39-40,26+rnd()*19,51+rnd()*122,25+rnd()*11,i===1);
      const hero=i===(side<0?0:-2);
      tower(i*42,side<0?-367:268,hero?45:26+rnd()*13,hero?234:39+rnd()*114,29+rnd()*12,hero);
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
  const mat=new MeshBasicMaterial({map,vertexColors:true});
  mat.addEventListener('dispose',()=>map.dispose());
  const elevationsMesh=new Mesh(geo,mat);
  elevationsMesh.name='Frostfall · city elevations';
  elevationsMesh.onBeforeRender=()=>{mat.color.setScalar(1-LOOK.night.value*.71);};
  world.scenery.add(elevationsMesh);
}
