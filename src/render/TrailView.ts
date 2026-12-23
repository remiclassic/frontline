import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { TrailEncounter } from '../sim/TrailEncounter';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';

/** The same register locates the find on the field, compass and atlas.
 * Site geometry is outside the collision layer. It leaves the centre open. */
export class TrailView{
  private g=new T.Group();
  private mark=new T.Mesh(new T.OctahedronGeometry(.48),new T.MeshBasicNodeMaterial({color:0x78fff7}));
  private site?:T.Mesh;
  private index=-1;
  constructor(private game:Game,private event:TrailEncounter){
    game.gr.scene.add(this.g);this.g.add(this.mark);
  }
  private build(){
    this.site?.removeFromParent();this.site?.geometry.dispose();
    const a=new GeoAcc(),t=this.event,kind=t.step.task;
    const tin=0x465762,gold=0xe4af4e,sea=0x55cec6,mud=0x744636,black=0x142336;
    if(kind==='drive'||kind==='race'){
      for(const side of [-1,1]){
        a.box(side*7,4,0,.46,9,.46,tin);
        for(let i=0;i<5;i++)a.box(side*7,i*1.42,0,.53,.52,.53,gold);
        a.box(side*7,8,0,1.25,1.25,.6,sea,0,0,.785);
        a.box(side*6.2,6.4,0,1.5,2.6,.14,0xa43426);
      }
    }else if(kind==='cache'||kind==='lift'||t.t.id==='cage'){
      const h=kind==='cache'?.82:2.3;
      a.box(0,.19,0,2.2,.38,1.68,mud).box(0,h+.14,0,2.2,.34,1.68,mud);
      for(let j=-3;j<=3;j++)for(const s of [-1,1])a.box(j*.32,h/2,s*.77,.072,h,.08,j%3?tin:gold);
      for(const s of [-1,1])a.box(1.04*s,h/2,0,.08,h,1.6,black);
      a.box(0,h*.68,.86,.38,.4,.15,gold);
      a.prim(UNIT.ico1,0,h*.54,0,1.38,h*.66,.9,kind==='cache'?gold:sea);
    }else{
      a.prim(UNIT.cyl16,0,.24,0,3.5,.68,3.5,black);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4,x=1.27*Math.sin(angle),z=1.27*Math.cos(angle);
        const h=i%2?.91:1.67;
        a.box(x,h/2,z,.5,h,.5,tin,0,angle);
        a.box(x,h-.2,z,.55,.12,.55,gold,0,angle);
        a.box(x,h+.04,z,.26,.19,.26,sea,0,angle);
      }
      a.box(0,1.6,0,1.2,1.2,.32,gold,0,0,.785);
      a.box(0,1.6,0,.77,.77,.41,black,0,0,.785);
      a.box(0,1.6,0,.32,.32,.43,sea,0,0,.785);
    }
    this.site=new T.Mesh(a.build(),sharedMat);
    this.g.add(this.site);this.index=t.index;
  }
  update(dt:number){
    const t=this.event;
    this.g.visible=t.static;
    if(!t.static)return;
    if(this.index!==t.index)this.build();
    this.g.position.copy(t.target);
    this.mark.position.y=3.3;
    if(!this.game.settings.data.reducedMotion)this.mark.rotation.y+=dt*1.7;
    this.mark.scale.setScalar(.68+.8*t.progress);
  }
  dispose(){
    this.g.removeFromParent();this.site?.geometry.dispose();
    this.mark.geometry.dispose();this.mark.material.dispose();
  }
}
