import * as T from 'three/webgpu';
import { smoothstep, TAU } from '../../core/math';
import type { WildBeast } from '../../sim/WildBeast';
import { GeoAcc, UNIT } from '../../world/Geo';
import type { Terrain } from '../../world/Terrain';
import { fin, loft, ring } from '../creatures/Sculpt';
import { Instances } from './Instances';

const pose=new T.Object3D(),head=new T.Matrix4(),local=new T.Matrix4();
const rock=0x57515a, ore=0xd99341;

function segment(){
  const a=new GeoAcc();
  loft(a,[ring('z',[0,0,-.232],.441,.46,8),ring('z',[0,0,.016],.559,.566,8),
    ring('z',[0,0,.228],.428,.471,8)],
    (p,n)=>p.z>.155?0x683a2f:n.y>.23?ore:0x8a4a33,{capStart:true,capEnd:true});
  fin(a,[-.107,.416,-.084],[.107,.421,-.084],[0,.781,.177],.119,0x735245);
  return a.build();
}
function crown(){
  const a=new GeoAcc();
  loft(a,[ring('z',[0,0,.304],.491,.489,10),ring('z',[0,.041,-.116],.599,.586,10),
    ring('z',[0,0,-.355],.516,.541,10)],(p,n)=>n.y<-.19?0x704232:ore,{capStart:true});
  loft(a,[ring('z',[0,0,-.354],.518,.541,10),ring('z',[0,0,-.416],.332,.347,10),
    ring('z',[0,0,-.235],.237,.249,10)],(p,n)=>n.z>-.5?0x321b28:0x78372f,{capEnd:true});
  for(const s of [-1,1]){
    a.prim(UNIT.ico1,s*.336,.319,-.324,.352,.2,.245,0x351b23,0,-s*.51,.57*s);
    fin(a,[s*.155,.424,-.501],[s*.429,.339,-.217],[s*.653,.691,.176],.176,0xba6725);
  }
  for(let i=0;i<12;i++){
    const u=i*TAU/12,x=Math.sin(u),y=Math.cos(u);
    fin(a,[.361*x-.094*y,.361*y+.094*x,-.383],[.361*x+.094*y,.361*y-.094*x,-.383],
      [.241*x,.241*y,-.561],.076,0xffdf95);
  }
  return a.build();
}
function scoop(s:number){
  const a=new GeoAcc();
  loft(a,[ring('z',[0,0,.178],.166,.116,7),ring('z',[s*.177,.029,-.244],.239,.241,7),
    ring('z',[s*.122,.123,-.476],.169,.191,7)],rock,{capStart:true,capEnd:[-s*.151,.291,-.656]});
  for(let i=0;i<3;i++){
    const y=i*.126-.059;
    fin(a,[s*.217,y,-.241],[s*.239,.076+y,-.366],[s*.391,y-.041,-.679],.169,0x9295a1);
  }
  return a.build();
}

/** The moving mound remains visible while the plated body dives below the
 * surface, so its trajectory is readable before the eruption. */
export class Burrowers {
  private readonly plates;
  private readonly head;
  private readonly claws;
  private readonly eyes;
  private readonly dirt;
  private readonly parts;
  constructor(parent:T.Group,light:T.Material){
    this.plates=new Instances(parent,'Earth rings',segment(),40,undefined,true);
    this.head=new Instances(parent,'Burrower',crown(),8,undefined,true);
    this.claws=[1,-1].map(s=>new Instances(parent,'Spade',scoop(s),8));
    this.dirt=new Instances(parent,'Mound',new GeoAcc().prim(UNIT.ico,0,0,0,1,1,1,0x855a3c).build(),128);
    const a=new GeoAcc();
    for(const s of [-1,1])a.prim(UNIT.ico1,s*.376,.32,-.429,.259,.086,.125,0xffb341,0,-s*.49,.58*s);
    this.eyes=new Instances(parent,'Burrow eyes',a.build(),8,light);
    this.parts=[this.head,this.plates,...this.claws,this.dirt,this.eyes];
  }
  reset(){for(const item of this.parts)item.reset();}
  finish(){for(const item of this.parts)item.finish();}
  dispose(){for(const item of this.parts)item.dispose();}

  add(b:WildBeast,t:number,terrain:Terrain){
    const {pos,state,progress:u,yaw}=b,c=Math.cos(yaw),s=Math.sin(yaw);
    const ground=terrain.heightAt(pos.x,pos.z),depth=ground-pos.y;
    const appear=state==='windup'?smoothstep(0,.81,u):state==='attack'?1-smoothstep(.14,.54,u):0;
    const fall=state==='fallen'?smoothstep(.01,.91,u):0;
    if(depth>.12||appear>0){
      for(let i=0;i<16;i++){
        const phase=(i*.31+t*1.89)%1, a=i*2.39996;
        const scale=(1-.78*appear)*(.42+.363*Math.sin(Math.PI*phase));
        const r=.42+appear*phase*1.83;
        pose.position.set(pos.x+r*Math.sin(a),ground+.14+appear*Math.sin(Math.PI*phase)*1.89,pos.z+r*Math.cos(a));
        pose.rotation.set(a,phase*4,a);
        pose.scale.set(scale,scale*.86,scale);
        pose.updateMatrix();
        this.dirt.put(pose.matrix);
      }
    }
    if(depth>=1.36)return;
    const clock=t*(3+b.speed*1.24)+b.uid;
    for(let i=0;i<=5;i++){
      const z=-.53+.311*i;
      const sway=Math.sin(clock-i*.91)*.095;
      pose.position.set(pos.x+s*z+c*sway,pos.y+.619+sway*.59+
        .33*appear*(1-i*.25)-.051*i-.25*fall,pos.z+c*z-s*sway);
      pose.rotation.set(.439*appear+.08*Math.cos(clock),yaw+.136*Math.cos(clock-i*.91),1.54*fall,'YXZ');
      pose.scale.setScalar(i>2?1-(i-2)*.144:1);
      pose.updateMatrix();
      if(i>0){this.plates.put(pose.matrix);continue;}
      head.copy(pose.matrix);
      this.head.put(head);
      if(!fall)this.eyes.put(head);
      for(let k=0;k<2;k++){
        const dir=k?-1:1;
        pose.position.set(.389*dir,-.159,-.11);
        pose.rotation.set(-.276+.62*appear,dir*(.214-.857*appear-.126*Math.sin(clock)),0);
        pose.updateMatrix();
        this.claws[k].put(local.multiplyMatrices(head,pose.matrix));
      }
    }
  }
}
