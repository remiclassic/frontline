import * as T from 'three/webgpu';
import {GeoAcc,UNIT,release} from '../world/Geo';

const pearl=0xfff8cd, gold=0xffcd66, ink=0x263450, jade=0x188778;
type Point=[number,number];

// Coordinates in millimetres. One double-sided wing mesh per hinge.
// Inlay each eyespot as concentric rings so it reads from both sides.
function wing(){
  const a=new GeoAcc();
  function triangle(p:Point,q:Point,r:Point,y:number,color:number){
    const c=new T.Color(color);
    for(const [x,z] of [p,q,r]){
      a.pos.push(x,y,z);
      a.col.push(c.r,c.g,c.b);
      a.nor.push(0,1,0);
    }
  }
  function panel(center:Point,outline:Point[],height:number){
    const [x,z]=center;
    const circle=(angle:number,r:number):Point=>[x+Math.cos(angle)*r,z+Math.sin(angle)*r];
    const cut=(p:Point,r:number):Point=>[x+(p[0]-x)*r,z+(p[1]-z)*r];
    outline.forEach((p,i)=>{
      const q=outline[(i+1)%outline.length];
      const t=Math.atan2(p[1]-z,p[0]-x),u=Math.atan2(q[1]-z,q[0]-x);
      const spot=(v:number):Point[]=>[center,circle(v,5),circle(v,8),circle(v,11),circle(v,14)];
      const left=[...spot(t),cut(p,.87),p],right=[...spot(u),cut(q,.87),q];
      const palette=[pearl,ink,gold,jade,[0xacfba4,0xc6ffc0,0x91f8ba][i%3],i<4?ink:jade];
      for(let j=0;j<palette.length;j++){
        triangle(left[j],left[j+1],right[j+1],height,palette[j]);
        if(j)triangle(left[j],right[j+1],right[j],height,j===4?0x6ee8b2:palette[j]);
      }
    });
  }
  panel([54,42],[[5,1],[35,-4],[70,1],[93,17],[98,42],[91,61],[75,76],[55,85],[39,81],[22,70],[9,48]],0);
  // Long swept streamers ending in a gold teardrop.
  const tail:Point[]=[[33,74],[46,76],[59,100],[78,114],[87,133],[69,125],[48,106]];
  for(let i=1;i<tail.length-1;i++){
    triangle(tail[0],tail[i],tail[i+1],-1,i===3?gold:i%2?jade:0x72e2ac);
  }
  panel([79,-19],[[3,-27],[44,-51],[85,-65],[122,-70],[144,-64],[136,-41],[138,-23],[128,-9],[124,6],[104,16],[78,14],[56,21],[26,16],[4,9]],3);
  return a.build();
}

function body(){
  const a=new GeoAcc();
  for(let i=0;i<6;i++){
    const r=21-i*2;
    a.prim(UNIT.ico,0,19,9+i*8,r,r,15,i%2?0x7bbda1:pearl);
  }
  a.prim(UNIT.ico1,0,21,-8,31,29,46,pearl)
    .prim(UNIT.ico,0,22,-30,27,25,25,0xc5ffe4);
  for(const s of [-1,1]){
    a.prim(UNIT.ico,s*10,25,-36,9,11,11,ink)
      .prim(UNIT.ico,s*11,29,-39,4,4,4,pearl);
    for(let i=0;i<3;i++){
      a.box(s*13,11,i*16-23,3,24,3,ink,0,0,s*.65);
      a.box(s*21,1.5,i*16-25,6,3,7,gold);
    }
    a.box(s*20,34,-52,2.5,3,50,gold,.35,-s*.65);
    for(let i=0;i<6;i++){
      a.box(s*(12+i*4),30+i*2,-42-i*5,14-i,2,3,pearl,0,s*.37);
    }
  }
  return a.build();
}

/** Feet at the origin, head toward -Z. Parent owns placement and scale. */
export class MoonMoth {
  readonly root=new T.Group();
  private thorax=new T.Group();
  private finish=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  private wings=wing();
  private fur=body();
  private left=new T.Mesh(this.wings,this.finish);
  private right=new T.Mesh(this.wings,this.finish);
  private time=0;
  private beat=0;
  constructor(){
    this.root.name='The Fortieth Moon';
    this.root.add(this.thorax);
    this.thorax.scale.setScalar(.001);
    this.thorax.add(new T.Mesh(this.fur,this.finish),this.left,this.right);
    this.left.scale.x=-1;
    this.left.position.set(-5,21,0);
    this.right.position.set(5,21,0);
    this.tick(0,false,false);
  }
  tick(dt:number,flying:boolean,reduced:boolean){
    this.time+=dt;
    this.beat+=dt*(reduced?2:26);
    const stretch=Math.pow(Math.max(0,Math.sin(this.time*1.25)),8);
    const angle=reduced?.32+.04*Math.sin(this.time):
      flying?.54+.68*Math.sin(this.beat):.29+.055*Math.sin(this.time*3)+.67*stretch;
    this.left.rotation.z=-angle;
    this.right.rotation.z=angle;
    this.thorax.position.y=flying&&!reduced?.005*Math.cos(this.beat):0;
    this.finish.color.setScalar(.97+.03*Math.cos(this.time*2));
  }
  dispose(){
    this.root.removeFromParent();
    release(this.root);
    this.wings.dispose();
    this.fur.dispose();
    this.finish.dispose();
  }
}

