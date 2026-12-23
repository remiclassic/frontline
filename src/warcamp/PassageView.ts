import * as T from 'three/webgpu';
import {GeoAcc,UNIT,release} from '../world/Geo';
import type {Passage} from '../core/MooncapPassage';

const gold=0xffbf47,teal=0x0bcca9,red=0xed4535,cream=0xffebbb,wood=0x864632,dark=0x282235;
function ring(a:GeoAcc,x:number,z:number,r:number,c:number){
  for(let i=0;i<32;i++){
    const t=i*Math.PI/16;
    a.box(x+Math.sin(t)*r,.065,z+Math.cos(t)*r,.184*r,.04,.08,c,0,t);
  }
}
function model(boat:boolean,enemy:boolean){
  const a=new GeoAcc(),c=enemy?red:teal;
  if(boat){
    for(let i=-5;i<=5;i++){
      const w=1.35-.026*i*i;
      a.box(0,.25,i*.24,w,.54,.245,wood);
      a.box(0,.56,i*.24,w+.1,.12,.245,gold);
      a.box(0,.63,i*.24,w-.1,.04,.245,dark);
    }
    a.prim(UNIT.cyl,0,1.38,0,.095,2.1,.095,wood);
    for(let i=-4;i<=4;i++)a.box(i*.16,1.68,-.24+.015*i*i,.17,1.12-.07*Math.abs(i),.085,i%3?c:cream,.23);
    a.box(.34,2.35,0,.68,.33,.07,c);
    a.box(0,.77,-.93,.33,.31,.32,cream);
    for(const s of [-1,1])a.box(s*.62,.04,1.4,.08,.04,1.3,0x98e8e5,0,s*.45);
  }else{
    a.prim(UNIT.cyl16,0,.02,0,1.24,.04,1.24,c);
    for(const s of [-1,1]){
      a.box(s*.19,.26,0,.28,.48,.4,dark);
      a.box(s*.41,.76,-.16,.21,.29,.65,c);
      a.prim(UNIT.cone,s*.32,1.64,0,.34,.5,.31,wood);
      a.box(s*.2,1.37,-.38,.092,.11,.04,dark);
    }
    a.prim(UNIT.cyl,0,.75,0,.73,.76,.66,c);
    a.prim(UNIT.ico1,0,1.38,0,.95,.84,.9,enemy?0xb87747:cream);
    a.prim(UNIT.ico1,0,1.27,-.42,.41,.22,.26,cream);
    a.box(0,1.56,0,.91,.14,.89,c);
    a.box(0,.96,-.65,.15,.16,.87,dark).box(0,.96,-.84,1,.105,.11,gold);
  }
  return a;
}
export class PassageView{
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(48,1,.1,90);
  private paint=new T.MeshLambertMaterial({vertexColors:true});
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private player:T.Mesh;
  private guards:T.Mesh[]=[];
  private bars:T.Mesh[]=[];
  private impact:T.Mesh;
  private targets:T.Mesh[]=[];
  private bolts:T.Mesh[]=[];
  private mesh(a:GeoAcc,bright=false){
    const m=new T.Mesh(a.build(),bright?this.light:this.paint);
    this.scene.add(m);
    return m;
  }
  constructor(readonly sim:Passage){
    const sea=sim.sea,a=new GeoAcc(),l=new GeoAcc();
    this.scene.background=new T.Color(sea?0x254966:0x171424);
    this.scene.add(new T.HemisphereLight(0xfff6e5,0xc1b5e4,1.75));
    const sun=new T.DirectionalLight(0xffdfab,2.2);
    sun.position.set(4,11,6);this.scene.add(sun);
    if(sea){
      const tint=sim.fog?0x29667a:0x085476;
      a.box(0,-.24,-15,64,.42,95,tint);
      for(let i=0;i<600;i++){
        const x=15*Math.sin(i*771.53),z=13-i*.106;
        a.box(x,0,z,.24+.54*(i%4),.015,.055,i%3?0x29859a:0x4ca3ad,0,.09*Math.sin(i));
      }
      for(const s of [-1,1])for(let i=0;i<39;i++){
        const x=s*(11+.6*Math.sin(i)),z=13-i*1.57;
        a.prim(UNIT.ico1,x,.05,z,4.7,2+i%3,4.3,0x474460,0,i);
        a.prim(UNIT.ico1,x,1+i%3*.47,z,3.7,1.2,3.6,0x467660,0,i);
        if(i%4===0)a.prim(UNIT.cone,x,2.65,z,1.4,2.9,1.4,0x184854);
      }
      for(const p of sim.obstacles){
        ring(l,p.x,p.z,1.58,0x9adde1);
        a.prim(UNIT.ico1,p.x,.32,p.z,2.8,2.4,2.65,0x544961);
        a.prim(UNIT.ico,p.x+.38,1,p.z,1.45,1.5,1.3,0x7d8294);
      }
      for(const p of sim.gates){
        const g=new GeoAcc();
        ring(g,p.x,p.z,1.9,gold);
        for(const s of [-1,1]){
          const x=p.x+s*2;
          a.prim(UNIT.cyl,x,.61,p.z,.35,1.27,.35,wood);
          g.prim(UNIT.ico1,x,1.46,p.z,.59,.65,.59,gold);
          g.box(p.x+s*.39,.12,p.z,.99,.05,.19,cream,0,-s*.62);
        }
        this.targets.push(this.mesh(g,true));
      }
      for(let i=0;i<25;i++)a.box(i*.67-8,.35,-39,.64,.66,3.2,wood);
      for(const x of [-6,0,6]){
        a.prim(UNIT.cyl,x,2,-40,1.6,4,1.6,cream);
        a.prim(UNIT.cone,x,4.4,-40,2.3,1.75,2.3,red);
      }
    }else{
      const east=sim.site==='east';
      for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++)
        a.box(i,-.11,j,.985,.21,.985,(i+j)%2?0x52485a:0x594c5c);
      for(const s of [-1,1]){
        a.box(s*9,.8,0,1,1.6,19,wood).box(0,.66,s*9,19,1.32,1,wood);
        for(let i=-8;i<=8;i+=4){
          a.box(s*9,1,i,1.2,2,1.2,dark);
          l.prim(UNIT.cyl,s*9,2.2,i,.58,.7,.58,0xffaf4e);
          a.box(i,.02,s*8.25,3.95,.025,.12,gold);
        }
        for(let j=-7;j<=7;j+=2)a.prim(UNIT.cyl,s*9.8,.8,j,1.8,1.6,1.8,wood);
      }
      a.box(0,.002,0,3.6,.015,16.3,east?0x14606a:0x812e46);
      for(const p of sim.obstacles){
        a.prim(UNIT.cyl,p.x,.67,p.z,2.22,1.34,2.22,wood);
        for(const h of [.17,1.21])a.prim(UNIT.cyl,p.x,h,p.z,2.32,.15,2.32,gold);
        for(const s of [-1,1])a.box(p.x,1.37,p.z,1.96,.08,.15,cream,0,s*.785);
      }
    }
    this.mesh(a);this.mesh(l,true);
    this.player=this.mesh(model(sea,false));
    const hit=new GeoAcc();
    ring(hit,0,0,sea?1.6:.85,0xff9838);
    this.impact=this.mesh(hit,true);
    this.guards=sim.guards.map(()=>{
      const g=this.mesh(model(sea,true));
      if(sea){
        const circle=new GeoAcc();ring(circle,0,0,sim.escort?1.35:2.25,red);
        g.add(new T.Mesh(circle.build(),this.light));
      }
      else this.bars.push(this.mesh(new GeoAcc().box(0,0,0,1.25,.08,.13,0xff6655),true));
      return g;
    });
    this.sync(16/9);
  }
  sync(aspect:number){
    const s=this.sim,p=s.player;
    this.player.position.set(p.x,0,p.z);
    this.player.rotation.y=s.angle;
    this.impact.position.copy(this.player.position);
    this.impact.visible=s.hurt>0;
    this.guards.forEach((m,i)=>{
      const g=s.guards[i];
      if(!s.sea){
        const bar=this.bars[i];
        bar.visible=g.hp>0;
        bar.position.set(g.x,2.1,g.z-.36);
        bar.scale.x=g.hp/3;
      }
      m.visible=g.hp>0;m.position.set(g.x,0,g.z);m.rotation.y=g.angle;
    });
    this.targets.forEach((m,i)=>m.visible=i===s.gate);
    while(this.bolts.length<s.shots.length){
      const a=new GeoAcc();
      a.prim(UNIT.ico1,0,0,0,.42,.42,.42,cream);
      this.bolts.push(this.mesh(a,true));
    }
    this.bolts.forEach((m,i)=>{
      const b=s.shots[i];m.visible=!!b;
      if(b){
        m.position.set(b.x,1,b.z);
        m.scale.setScalar(b.friendly?.83:1.22);
        m.material=b.friendly?this.light:this.danger;
      }
    });
    const cam=this.camera,k=Math.max(1,1.04/aspect),z=s.sea?p.z-4:0;
    cam.aspect=aspect;
    cam.position.set(0,24*k,z+12*k);
    cam.lookAt(0,0,z);cam.updateProjectionMatrix();
  }
  private danger=new T.MeshBasicMaterial({color:0xff3722});
  dispose(){
    release(this.scene);
    this.scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    this.paint.dispose();this.light.dispose();this.danger.dispose();this.scene.clear();
  }
}
