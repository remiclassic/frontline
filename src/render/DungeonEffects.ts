import * as T from 'three/webgpu';
import type { Match } from '../sim/Match';

/** Compact, pooled counterparts of the battlefield props in the fort scene. */
export class DungeonEffects {
  private readonly orb=new T.IcosahedronGeometry(1,1);
  private readonly diamond=new T.OctahedronGeometry(1);
  private readonly cube=new T.BoxGeometry(1,1,1);
  private readonly ember=new T.MeshBasicNodeMaterial({color:0xff9c43});
  private readonly cold=new T.MeshBasicNodeMaterial({color:0x91ffdf});
  private readonly mark=new T.MeshBasicNodeMaterial({color:0xffdb83,transparent:true,depthTest:false,depthWrite:false});
  private readonly haze=new T.MeshBasicNodeMaterial({color:0x7b8e98,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
  private readonly wood=new T.MeshStandardNodeMaterial({color:0x46474b});
  private readonly pool:T.Mesh[]=[];
  private used=0;
  constructor(private scene:T.Scene){this.haze.forceSinglePass=true}
  private prop(geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,size:number){
    let mesh=this.pool[this.used++];
    if(!mesh){
      mesh=new T.Mesh(geometry,material);
      this.pool.push(mesh);this.scene.add(mesh);
    }
    mesh.visible=true;mesh.geometry=geometry;mesh.material=material;
    mesh.position.set(x,y,z);mesh.rotation.set(0,0,0);
    mesh.scale.setScalar(size);mesh.renderOrder=material===this.mark?3:0;
    return mesh;
  }
  draw(m:Match|undefined,reduced:boolean){
    this.used=0;
    if(m){
      for(const {pos:p,smoke} of m.grenades)this.prop(this.orb,smoke?this.cold:this.ember,p.x,p.y,p.z,.115);
      for(const {pos:p} of m.missiles)this.prop(this.diamond,this.ember,p.x,p.y,p.z,.18);
      for(const cloud of m.smokes){
        const radius=cloud.r*Math.min(1,cloud.life*.65);
        for(let i=0;i<7;i++){
          const a=i*1.047+(reduced?0:m.time*.13),d=i?radius*.53:0;
          this.prop(this.orb,this.haze,cloud.x+Math.sin(a)*d,cloud.y+.3*Math.sin(i*5),cloud.z+Math.cos(a)*d,radius*.6);
        }
      }
      for(const b of m.ammoBoxes){
        this.prop(this.cube,this.wood,b.x,b.y+.18,b.z,1).scale.set(.68,.36,.46);
        this.prop(this.cube,this.cold,b.x,b.y+.24,b.z,1).scale.set(.69,.04,.47);
      }
      for(const b of m.sandbags){
        // Stagger the seams between the three courses of the low wall.
        for(let layer=0;layer<3;layer++){
          const count=layer===1?4:3,w=3/count;
          for(let i=0;i<count;i++){
            const shift=(i+.5)*w-1.5;
            const bag=this.prop(this.cube,this.wood,b.x+shift*Math.cos(b.yaw),b.y+.18+layer*.35,b.z-shift*Math.sin(b.yaw),1);
            bag.scale.set(w-.012,.343,.81-layer*.035);bag.rotation.y=b.yaw;
          }
        }
      }
      for(const s of m.built){
        if(!s.hp)continue;
        const mesh=this.prop(this.cube,this.wood,s.x,s.y+.48,s.z,1);
        mesh.scale.set(1.1,.99,1.1);mesh.rotation.y=s.yaw;
        this.prop(this.diamond,this.cold,s.x,s.y+1.24,s.z,.15);
      }
      for(const mark of m.marks){
        const s=mark.soldier;
        if(s&&s.state!=='alive')continue;
        const p=s?.pos??mark;
        this.prop(this.diamond,this.mark,p.x,p.y+(s?2.68:.6),p.z,.17).rotation.y=reduced?0:m.time*2;
      }
    }
    for(let i=this.used;i<this.pool.length;i++)this.pool[i].visible=false;
  }
  dispose(){
    for(const mesh of this.pool)mesh.removeFromParent();
    for(const item of [this.orb,this.cube,this.diamond,this.cold,this.mark,this.ember,this.haze,this.wood])item.dispose();
  }
}
