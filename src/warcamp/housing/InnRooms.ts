import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import { MAT_WOOD, type Collider, type ColliderWorld } from '../../world/Colliders';
import { BACK_Z, BALCONY_Z, DOOR_WIDTH, DOOR_Z, FLOOR, INN, WINDOW_WIDTH, type InnRoom } from './InnPlan';
import { InnArt, both, cedar, beam, brass, oak, gold, walnut, iron, flowerBox, rail, planks, pi } from './InnArt';

const top=FLOOR-.21;
const jamb=DOOR_WIDTH/2;
type Paint={target:THREE.BufferAttribute;indices:number[];shades:number[]};
function finishMask(m:THREE.Mesh,grain:boolean):Paint {
  const target=m.geometry.getAttribute('color') as THREE.BufferAttribute;
  const indices:number[]=[],shades:number[]=[];
  for(let i=0;i<target.count;i++){
    if(target.getX(i)!==target.getY(i)||target.getX(i)!==target.getZ(i))continue;
    indices.push(i);
    shades.push(target.getX(i)*(grain?.84+.06*(Math.floor(i/36)*7%5):1));
  }
  return {target,indices,shades};
}
function recolor({target,indices,shades}:Paint,color:number){
  const c=new THREE.Color(color);
  for(let i=0;i<indices.length;i++){
    const k=shades[i];
    target.setXYZ(indices[i],c.r*k,c.g*k,c.b*k);
  }
  target.needsUpdate=true;
}

/** A suite doubles as a cutaway. Wall batches are individually cropped
 * from the viewing side, leaving genuine floor boards, rails and trim. */
export class SuiteShell {
  readonly group=new THREE.Group();
  private gate?:Collider;
  private panel:THREE.Mesh;
  private walls:THREE.Mesh[]=[];
  private paint:Paint[]=[];
  private grain:Paint;
  private wallColor=-1;
  private floorColor=-1;
  constructor(readonly room:InnRoom,b:InnArt,private col:ColliderWorld) {
    const {id,x,y,z,w,d,door,balcony,windows}=room;
    this.group.name='Residence '+id;
    const face=new GeoAcc(),back=new GeoAcc(),floor=new GeoAcc(),panel=new GeoAcc();
    const width=w+.4,depth=d+.4,left=x-width/2,right=x+width/2;
    const section=(a:GeoAcc,side:string)=>{
      const m=b.mesh(a,id+' '+side,this.group);
      this.walls.push(m);this.paint.push(finishMask(m,false));
    };
    // A pocket door keeps the landings, furniture and interaction radius clear.
    for(const s of both){
      const span=width/2-jamb, u=door+s*(jamb+span/2);
      face.box(u,y+top/2,DOOR_Z,span,top,.32,0xffffff);
      b.block(u,y,DOOR_Z,span,top,.32);
      face.box(u,y+.168,DOOR_Z,span,.32,.365,cedar);
      face.box(u,y+.356,DOOR_Z,span,.056,.381,oak);
      face.box(door+s*(jamb+.087),y+1.306,DOOR_Z,.175,2.62,.4,beam);
      for(const h of [.127,2.249])face.box(door+s*(jamb+.087),y+h,DOOR_Z,.191,.085,.412,brass);
    }
    const doorH=2.48;
    face.box(door,y+(top+doorH)/2,DOOR_Z,DOOR_WIDTH,top-doorH,.32,0xffffff);
    b.block(door,y+doorH,DOOR_Z,DOOR_WIDTH,top-doorH,.32);
    face.box(door,y+doorH+.084,DOOR_Z,2.32,.169,.372,beam);
    face.box(x,y+top-.121,DOOR_Z,width,.25,.376,beam);
    b.sign(face,door,y+2.871,DOOR_Z+.203,.916,.38,[String(id)]);
    b.lamp(face,door+1.34,y+2.147,DOOR_Z+.397,.74);
    face.box(door+1.34,y+2.459,DOOR_Z+.28,.077,.075,.454,iron);
    section(face,'hall wall');

    panel.box(x,y+1.232,DOOR_Z,DOOR_WIDTH,2.464,.108,walnut);
    for(let j=0;j<9;j++)
      panel.box(x+(j-4)*.2,y+1.233,DOOR_Z,.19,2.44,.122,[cedar,0x79412b,0x835032][j%3]);
    for(const h of [.174,.806,2.18])panel.box(x,y+h,DOOR_Z,1.79,.119,.158,beam);
    for(const s of both){
      for(const h of [.18,.809,2.183])panel.box(x+s*.697,y+h,DOOR_Z,.067,.074,.164,brass);
      panel.box(x-.581,y+1.107,DOOR_Z+s*.073,.119,.289,.058,brass);
      panel.prim(UNIT.ico,x-.581,y+1.169,DOOR_Z+s*.115,.129,.129,.117,gold);
      panel.box(x,y+1.661,DOOR_Z+s*.071,.432,.432,.038,beam,0,0,Math.PI/4);
      panel.box(x,y+1.661,DOOR_Z+s*.096,.256,.256,.039,brass,0,0,Math.PI/4);
    }
    this.panel=b.mesh(panel,id+' sliding door',this.group);
    this.setDoor(false);

    const segment=(l:number,r:number,base:number,height:number)=>{
      back.box((l+r)/2,y+base+height/2,BACK_Z,r-l,height,.32,0xffffff);
      if(!base)back.box((l+r)/2,y+.164,BACK_Z,r-l,.324,.365,cedar);
    };
    let prev=left;
    for(const u of windows){
      const passage=balcony&&u===x;
      const half=WINDOW_WIDTH/2;
      segment(prev,u-half,0,top);
      segment(u-half,u+half,2.62,top-2.62);
      if(!passage){
        segment(u-half,u+half,0,.82);
        back.box(u,y+.815,BACK_Z,2.04,.107,.405,oak);
        back.box(u,y+.744,BACK_Z,1.934,.039,.39,brass);
        back.box(u,y+1.842,BACK_Z,1.833,.053,.124,brass);
        back.box(u,y+1.723,BACK_Z,.071,1.82,.134,cedar);
        // The diamond transom sits in the reveal, behind removable curtains.
        back.box(u,y+2.211,BACK_Z,1.831,.047,.103,oak);
        for(let j=-2;j<=2;j++)for(const s of both){
          back.box(u+j*.343,y+2.408,BACK_Z,.025,.504,.026,brass,0,0,s*.702);
        }
      }
      for(const s of both){
        const post=u+s*half;
        back.box(post,y+1.31,BACK_Z,.124,2.62,.369,beam);
        for(const h of [.368,2.504])back.box(post,y+h,BACK_Z,.159,.072,.388,brass);
        back.box(post,y+1.641,BACK_Z+.185,.041,1.55,.014,oak);
        back.box(u+s*.764,y+2.815,BACK_Z,.112,.426,.377,cedar,0,0,s*.763);
      }
      back.box(u,y+2.66,BACK_Z,2.071,.154,.366,beam);
      back.box(u,y+2.766,BACK_Z,2.173,.066,.391,oak);
      back.box(u,y+2.708,BACK_Z+.183,.205,.205,.025,brass,0,0,pi/4);
      back.box(u,y+2.708,BACK_Z+.192,.115,.115,.015,walnut,0,0,pi/4);
      prev=u+half;
    }
    segment(prev,right,0,top);
    back.box(x,y+top-.12,BACK_Z,width,.254,.386,beam);
    if(balcony){
      const half=width/2-jamb;
      for(const s of both)b.block(x+s*(half/2+jamb),y,BACK_Z,half,top,.32);
      b.block(x,y+2.62,BACK_Z,DOOR_WIDTH,top-2.62,.32);
      floor.box(x,y-.179,BALCONY_Z,width-.02,.241,2.6,beam);
      planks(floor,x,y,BALCONY_Z,width-.02,2.6);
      b.block(x,y-.3,BALCONY_Z,width,.3,2.6);
      rail(floor,x,y,-9.54,width-.165);
      // Full-height guard planes extend to the canopy. This stops double
      // jumps from adjacent homes as well as drops from the garden roof.
      b.block(x,y,-9.54,width,3.09,.151);
      for(const s of both){
        const u=x+s*(width/2-.078);
        rail(floor,u,y,-8.266,2.521,true);
        b.block(u,y,-8.266,.154,3.11,2.54);
        for(const v of [u,x+s*1.304]){
          floor.box(v,y+1.571,-9.517,.142,3.148,.149,beam);
          for(const h of [1.115,2.781])floor.box(v,y+h,-9.517,.173,.07,.179,brass);
        }
        // Slatted end screens give privacy without obscuring the vista.
        for(let j=1;j<7;j++){
          floor.box(u,y+1.994,-9.499+j*.354,.106,2.046,.141,cedar,0,.531);
        }
        flowerBox(floor,x+s*2.88,y+.617,-9.8,1.891);
      }
    }else b.block(x,y,BACK_Z,width,top,.32);
    section(back,'window wall');

    for(const s of both){
      const a=new GeoAcc(),u=x+s*(width/2-.08);
      a.box(u,y+top/2,z,.16,top,depth-.32,0xffffff);
      a.box(u,y+.14,z,.21,.284,depth-.318,cedar);
      a.box(u,y+.296,z,.227,.048,depth-.319,oak);
      const inside=u-s*.101;
      for(let j=0;j<14;j++){
        const v=z+(j-6.5)*.594;
        a.box(inside,y+.485,v,.022,.347,.572,j%2?oak:cedar);
      }
      a.box(inside,y+.688,z,.037,.075,depth-.321,beam);
      a.box(inside,y+.743,z,.028,.036,depth-.321,brass);
      for(const offset of [-2.822,0,2.822]){
        a.box(inside,y+1.918,z+offset,.036,2.317,.133,beam);
        for(const h of [.846,2.946])a.box(inside,y+h,z+offset,.038,.07,.166,brass);
      }
      a.box(u,y+top-.117,z,.214,.26,depth-.328,beam);
      a.box(inside,y+3.084,z,.031,.098,depth-.321,oak);
      for(const t of both)a.box(u,y+top/2,z+t*(depth/2-.263),.232,top,.207,beam);
      b.block(u,y,z,.16,top,depth-.32);
      section(a,s<0?'west wall':'east wall');
    }
    floor.box(x,y-.13,z,width,.146,depth,beam);
    planks(floor,x,y,z,width,depth,true);
    const m=b.mesh(floor,id+' oak floor',this.group);
    this.grain=finishMask(m,true);
    b.block(x,y-.21,z,width,.21,depth);
    this.finish(0xf3cb8d,0xad6b3c);
  }
  finish(wall:number,floor:number){
    if(this.wallColor!==wall){
      this.wallColor=wall;
      for(const entry of this.paint)recolor(entry,wall);
    }
    if(this.floorColor!==floor){
      this.floorColor=floor;
      recolor(this.grain,floor);
    }
  }
  setDoor(open:boolean){
    if(this.gate&&open){this.col.remove(this.gate);this.gate=undefined;}
    if(!this.gate&&!open){
      const r=this.room;
      this.gate=this.col.addBox(INN.x+r.door,INN.z+DOOR_Z,jamb,.075,0,INN.y+r.y,INN.y+r.y+2.48,MAT_WOOD);
    }
  }
  view(dt:number,cut:boolean,eye:THREE.Vector3){
    const r=this.room;
    const x=eye.x-INN.x,z=eye.z-INN.z;
    this.walls[0].visible=!cut||z<DOOR_Z;
    this.walls[1].visible=!cut||z>BACK_Z;
    this.walls[2].visible=!cut||x>r.x-r.w/2;
    this.walls[3].visible=!cut||x<r.x+r.w/2;
    const target=this.gate?0:DOOR_WIDTH;
    this.panel.position.x+=Math.sign(target-this.panel.position.x)*Math.min(Math.abs(target-this.panel.position.x),dt*7.2);
    this.panel.visible=this.walls[0].visible&&this.panel.position.x<DOOR_WIDTH;
  }
  dispose(){this.setDoor(true);}
}
