import * as T from 'three/webgpu';
import {GeoAcc, UNIT, sharedMat, release} from '../world/Geo';

const black=0x0e141f, oil=0x1d2737, iron=0x36465c, edge=0x708399,
  brass=0xd79742, gold=0xf4c271, crimson=0xa51923;
const axle=Math.PI/2;

// The feather blanks taper to a chisel edge, with a raised folded spine.
function blade(a:GeoAcc,x:number,z:number,y:number,length:number,width:number,sweep:number,c:number){
  const l=length,w=width/2;
  const vertices=[[0,0,0],[l*.28,0,-w],[l*.88,0,-w*.68],[l,0,w*.32],
    [l*.67,0,w],[l*.21,0,w*.82],[l*.44,8,0],[l*.44,-4,0]];
  const cos=Math.cos(sweep),sin=Math.sin(sweep);
  const points=vertices.map(([u,h,v])=>new T.Vector3(x+u*cos-v*sin,y+h,z+u*sin+v*cos));
  const n=new T.Vector3(),v=new T.Vector3();
  function face(i:number,j:number,k:number,col:number){
    n.subVectors(points[j],points[i]).cross(v.subVectors(points[k],points[i])).normalize();
    const tint=new T.Color(col);
    for(const p of [points[i],points[j],points[k]]){
      a.pos.push(p.x,p.y,p.z);a.nor.push(n.x,n.y,n.z);a.col.push(tint.r,tint.g,tint.b);
    }
  }
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    face(j,i,6,i===2?edge:i<2?c:oil);
    face(i,j,7,i===2?edge:i<2?oil:iron);
  }
}

function wing(){
  const a=new GeoAcc();
  a.prim(UNIT.ico1,54,0,9,144,54,85,iron)
    .box(112,2,0,166,24,33,black)
    .box(113,15,-5,140,6,10,brass);
  for(let i=0;i<6;i++)blade(a,12+i*24,0,1-i,135,45,1.1-i*.075,i%2?iron:oil);
  for(let i=0;i<5;i++)blade(a,8+i*26,-21,19-i,110,41,.86-i*.08,i%2?oil:iron);
  a.prim(UNIT.cyl,30,24,1,44,15,44,brass)
    .prim(UNIT.cyl6,30,33,1,27,8,27,black)
    .box(30,38,1,19,3,5,edge)
    .prim(UNIT.cyl,175,12,0,39,11,39,edge)
    .prim(UNIT.cyl,175,19,0,22,6,22,brass);
  // The underside becomes the outer flank when the primaries fold.
  a.prim(UNIT.cyl,40,-26,4,45,10,45,brass)
    .prim(UNIT.cyl6,40,-32,4,27,7,27,black)
    .box(40,-36,4,19,3,5,edge)
    .box(110,-18,0,93,6,11,crimson)
    .prim(UNIT.cyl,175,-12,0,29,9,29,brass);
  const tips=new GeoAcc();
  for(let i=0;i<7;i++){
    blade(tips,0,4*i,7-i*2,266-i*i*3,46,.025+i*.129,i%2?iron:oil);
    blade(tips,0,4*i,19-i*2,139-i*6,35,.025+i*.129,i%2?oil:iron);
  }
  tips.box(61,23,4,99,7,13,crimson,0,-.03)
    .box(47,24,3,10,9,16,gold);
  const shoulder=new T.Mesh(a.build(),sharedMat);
  const wrist=new T.Mesh(tips.build(),sharedMat);
  wrist.position.x=175;
  shoulder.add(wrist);
  return {shoulder,wrist};
}

export class ArsenalRaven {
  readonly root=new T.Group();
  private chassis=new T.Group();
  private head=new T.Group();
  private legs=new T.Group();
  private tail=new T.Group();
  private wings=[wing(),wing()];
  private optic=new T.MeshBasicMaterial({color:0xff3017,toneMapped:false});
  private clock=0;
  private spread=0;
  constructor(){
    this.root.name='Black Arsenal · Recon raven';
    // Millimetres inside the model. Parent owns world placement and scale.
    this.root.add(this.chassis);
    this.chassis.scale.setScalar(.001);
    this.chassis.add(this.legs,this.head,this.tail);
    this.legs.position.y=115;
    this.head.position.set(0,251,-65);
    this.tail.position.set(0,162,99);
    const a=new GeoAcc(),h=new GeoAcc(),feet=new GeoAcc(),fan=new GeoAcc(),lights=new GeoAcc();
    a.prim(UNIT.ico1,0,180,8,175,182,279,black,.39)
      .prim(UNIT.ico1,0,226,-61,149,140,142,oil)
      .prim(UNIT.cyl,0,256,-65,118,23,118,brass)
      .prim(UNIT.cyl,0,258,-65,122,12,122,black)
      .box(0,252,52,33,25,106,iron,.41);
    for(let i=0;i<4;i++)a.box(0,268-i*10,22+i*23,47,7,9,i===0?brass:black,.41);
    h.prim(UNIT.ico1,0,54,-12,153,143,177,black)
      .prim(UNIT.ico1,0,81,-11,154,101,162,oil)
      .prim(UNIT.cone4,0,48,-131,90,145,72,iron,-1.47)
      .prim(UNIT.cone4,0,29,-121,77,128,48,black,-1.49)
      .prim(UNIT.cone4,0,39,-187,23,35,26,edge,Math.PI);
    for(const s of [-1,1]){
      const x=s*36;
      feet.prim(UNIT.ico, x,-22,10,57,82,65,iron)
        .prim(UNIT.cyl,x,-66,6,20,77,20,brass,.28)
        .prim(UNIT.cyl,x,-63,7,30,33,30,black,.28)
        .prim(UNIT.cyl,x,-94,-3,30,26,30,brass,0,0,axle);
      for(let j=-1;j<=1;j++){
        feet.box(x+j*12,-102,-23,11,11,51,iron,.09,-j*.29)
          .prim(UNIT.cone4,x+j*19,-108,-46,13,19,16,gold,Math.PI);
      }
      feet.box(x,-103,15,14,11,48,iron,-.13);
      h.prim(UNIT.cyl,s*64,60,-34,61,25,61,iron,0,0,axle)
        .prim(UNIT.cyl,s*78,60,-34,49,10,49,brass,0,0,axle)
        .prim(UNIT.cyl,s*84,60,-34,38,8,38,black,0,0,axle)
        .box(s*64,89,-31,38,15,92,edge,-.27)
        .box(s*51,34,21,32,14,94,iron,-.3);
      lights.prim(UNIT.cyl,s*90,60,-34,29,8,29,0xffffff,0,0,axle);
      h.box(s*32,41,71,32,27,16,iron);
      for(let j=0;j<3;j++)h.box(s*(21+j*10),43,81,5,15,7,brass);
      const {shoulder}=this.wings[s<0?0:1];
      shoulder.position.set(s*72,224,-54);
      shoulder.scale.x=s;
      this.chassis.add(shoulder);
    }
    // Rear status slit remains visible over the captain's shoulder.
    lights.box(0,68,73,54,9,8,0xffffff);
    h.box(0,68,68,68,20,12,black)
      .box(-53,116,52,6,77,6,iron,.48)
      .box(-53,151,70,9,12,9,brass,.48);
    for(let i=-3;i<=3;i++)blade(fan,0,0,6-Math.abs(i)*3,201-Math.abs(i)*14,43,axle+i*.113,iron);
    this.tail.add(new T.Mesh(fan.build(),sharedMat));
    this.chassis.add(new T.Mesh(a.build(),sharedMat));
    this.head.add(new T.Mesh(h.build(),sharedMat),new T.Mesh(lights.build(),this.optic));
    this.legs.add(new T.Mesh(feet.build(),sharedMat));
    this.tick(0,false,false);
  }
  tick(dt:number,flying:boolean,reduced:boolean){
    const t=this.clock+=dt;
    this.spread+=((flying?1:0)-this.spread)*(reduced?1:1-Math.exp(-dt*12));
    const f=this.spread,beat=reduced?0:Math.sin(t*15);
    const scan=reduced?0:Math.tanh(3*Math.sin(t*1.26));
    this.head.rotation.set(.035+.16*f+(reduced?0:.068*Math.sin(t*3)),scan*(.61-.47*f),-.05*scan,'YXZ');
    this.tail.rotation.x=.42-.39*f+.12*f*beat;
    this.legs.rotation.x=-1.25*f;
    this.optic.color.setRGB(1,reduced?.025:.04+.035*Math.cos(t*5),.009);
    for(const {shoulder,wrist} of this.wings){
      shoulder.rotation.set(1.48*(1-f),-1.55*(1-f),-.22*(1-f)+.81*f*beat,'YZX');
      wrist.rotation.set(0,-.03*(1-f)-.15*f,.14*(1-f)+.37*f*(reduced?0:Math.sin(t*15-.85)));
    }
  }
  dispose(){
    this.root.removeFromParent();
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    release(this.root);
    this.optic.dispose();
  }
}

