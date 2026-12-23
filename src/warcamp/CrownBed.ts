import * as T from 'three/webgpu'
import {cutBlock} from './IronwildArchitecture'
import {hash2,TAU} from '../core/math'
import {GeoAcc,UNIT} from '../world/Geo'
import {PaintedMesh} from '../world/Crownpine'
import {treeMat,worldMat} from '../render/Look'
import atlasURL from './ironwild-v6.png?url'
import {texture,uv} from 'three/tsl'

const {cos,sin}=Math
const rand=(i:number)=>hash2(i,13,46)

export function crownBed(simple=false){
  const bed=new T.Group(),g=new PaintedMesh(),soil=new GeoAcc()
  soil.prim(UNIT.cyl16,0,.092,0,2.36,.22,2.36,0x563626)
  soil.prim(UNIT.cyl16,0,.108,0,2.54,.191,2.54,0x443039)
  const seam=(i:number)=>(i+.18*rand(i%11))*TAU/11
  for(let i=0;i<11;i++){
    const p=cutBlock(i).attributes.position
    const h=.38+rand(i+10)*.058
    for(let j=0;j<p.count;j++){
      const u=p.getX(j)+.5,v=p.getY(j)+.5,w=p.getZ(j)
      const a=seam(i)+(seam(i+1)-seam(i))*(.012+u*.976),r=1.194+.36*w
      g.index.push(g.vertex([r*sin(a),v*h-.045,r*cos(a)],i%3?0xab8e7f:0xbba18e,
        .42+.71*v,.54+u*.41,.54+.25*v+.078*w))
    }
    const a=seam(i)+.16
    for(let k=0;k<3;k++){
      const b=a+k*.061
      soil.prim(UNIT.ico,1.36*sin(b),.04+rand(k+i)*.061,1.36*cos(b),.14,.124,.06,
        i%3?0x647030:0x726252,0,b,.41)
    }
  }
  const stone=worldMat.clone()
  const wash=texture(new T.TextureLoader().load(atlasURL),uv()).g.sub(.487).mul(2.26).add(1.064).clamp(.53,1.69)
  stone.colorNode=(worldMat.colorNode as T.Node<'vec3'>).mul(wash)
  bed.add(new T.Mesh(g.build(),stone),new T.Mesh(soil.build(),worldMat))
  const plants=new PaintedMesh()
  function leaf(x:number,y:number,z:number,a:number,l:number,width:number,rise:number,c:number,petal=false){
    let row:number[]=[]
    for(const t of [0,.54,1]){
      const next=[-1,0,1].map(s=>{
        const w=width*s*(t===0?.1:t===1?petal?.57:.055:1)
        const h=y+t*rise+(1-s*s)*width*.38+l*(petal?-.16:.22)*sin(t*Math.PI)
        return plants.vertex([x+l*t*cos(a)-w*sin(a),h,z+l*t*sin(a)+w*cos(a)],c,.42+.77*t+.12*s,0,0,(petal?.007:.046)*t,(petal?.05:.29)*t)
      })
      if(row.length)plants.join(row,next,false)
      row=next
    }
  }
  const n=simple?18:34
  for(let i=0;i<n;i++){
    const a=i*TAU/n,r=.77+.23*rand(i),x=r*cos(a),z=r*sin(a)
    const y=.33+.11*rand(i+45)
    for(let k=0;k<6;k++)leaf(x,.214,z,a+k*2.4,.21+.12*rand(k+i),k===5?.026:.105,y-.25+rand(i+k)*.12,
      [0x4f802f,0x86a336,0x2f672f][k%3])
    if(i%4===0){
      for(let k=0;k<5;k++)leaf((1+k*.082)*cos(a),.438-k*k*.011,(1+k*.082)*sin(a),a+(-1)**k*.81,.19,.076,-.077,0x729232)
    }
    if(i%3===0)continue
    const b=y+.125
    // Tapered stalk anchored in the soil. Keep the blossom seated in wind.
    let stem:number[]=[]
    for(const height of [.2,b+.018]){
      const row=[0,1,2].map(j=>plants.vertex([x+.012*cos(j*TAU/3),height,z-.012*sin(j*TAU/3)],0x5e802c,.85,0,0))
      if(stem.length)plants.join(stem,row)
      stem=row
    }
    for(let j=0;j<5;j++)leaf(x,b,z,a+j*TAU/5,.112,.062,.043,i%2?0xffecc1:0xff8290,true)
    for(let j=0;j<3;j++)leaf(x,b+.015,z,j*TAU/3,.042,.033,.026,0xffae24,true)
  }
  bed.add(new T.Mesh(plants.build(),treeMat))
  bed.children.forEach(m=>m.receiveShadow=true)
  return bed
}
