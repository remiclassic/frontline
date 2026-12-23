import * as T from 'three/webgpu';
import { TAU } from '../core/math';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { tankRadius, type NightZone } from '../sim/NightField';
import { GeoAcc, UNIT } from '../world/Geo';

// Baked moonlight keeps the red enamel, brass collar and cream flame
// medallion legible against dark walls at every graphics preset.
function canister(){
  const a=new GeoAcc(),steel=0x322d39,cherry=0xe12e27,gold=0xffb65d;
  a.prim(UNIT.cyl16,0,.55,0,.74,.82,.74,cherry)
   .prim(UNIT.dome,0,.95,0,.74,.44,.74,0xe1412c)
   .prim(UNIT.cyl16,0,.1,0,.66,.19,.66,steel)
   .prim(UNIT.cyl16,0,1.18,0,.28,.1,.28,steel)
   .prim(UNIT.cyl16,0,1.25,0,.2,.06,.2,gold);
  for(const side of [-1,1])a.box(.21*side,1.2,0,.055,.27,.21,0xab2623);
  a.box(0,1.33,0,.48,.066,.21,0xf96337);
  for(const y of [.17,.91]){
    a.prim(UNIT.cyl16,0,y,0,.785,.075,.785,steel);
    a.prim(UNIT.cyl16,0,y+.009,0,.793,.036,.793,gold);
  }
  for(let i=0;i<4;i++){
    const yaw=i*TAU/4;
    const tile=(x:number,y:number,z:number,w:number,h:number,r:number,c:number)=>
      a.box(Math.sin(yaw)*z+x*Math.cos(yaw),y,Math.cos(yaw)*z-x*Math.sin(yaw),w,h,.014,c,0,yaw,r);
    tile(0,.55,.38,.355,.355,.785,steel);
    tile(0,.55,.39,.312,.312,.785,0xffe5a1);
    tile(0,.52,.402,.155,.155,.785,0xa32119);
    tile(.015,.59,.404,.092,.143,.36,0xa32119);
    tile(.01,.495,.415,.066,.071,.785,0xffe67f);
  }
  for(let i=0;i<a.col.length;i+=3){
    const light=.48+.58*Math.max(0,.5*a.nor[i]+.7*a.nor[i+1]+.5*a.nor[i+2]);
    for(let k=i;k<i+3;k++)a.col[k]*=light;
  }
  return a.build();
}

function circle(inner:number,outer:number){
  const g=new T.RingGeometry(inner,outer,72).rotateX(-Math.PI/2);
  return new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    side:T.DoubleSide,toneMapped:false,fog:false}));
}

/** A small pool of terrain-following warning decals reused across waves.
 * Each inner ring closes at the exact time of contact. */
class GroundTell extends T.Group {
  private rim=circle(.969,1);
  private centre=circle(.001,.969);
  private timer=circle(.965,1);
  private bubbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({toneMapped:false,fog:false}),24);
  private dummy=new T.Object3D();
  private current?:NightZone;
  constructor(){
    super();
    this.add(this.rim,this.centre,this.timer,this.bubbles);
    this.bubbles.frustumCulled=false;
  }
  draw(game:Game,a:NightZone,t:number){
    const acid=a.kind==='blight',ready=a.remaining>0,progress=1-a.remaining/a.duration;
    if(this.current!==a){
      this.current=a;
      this.position.copy(a.pos);
      this.position.y+=.09;
      const tint=acid?0xbaff36:0xff7730;
      this.centre.material.color.setHex(acid?0x77cd0e:0xe75119);
      this.rim.material.color.setHex(tint);
      this.timer.material.color.setHex(acid?0xeaffac:0xffddab);
      this.bubbles.material.color.setHex(tint);
      for(const ring of [this.rim,this.centre,this.timer]){
        const v=ring.geometry.getAttribute('position');
        for(let j=0;j<v.count;j++){
          const h=game.terrain.heightAt(a.pos.x+v.getX(j)*a.radius,a.pos.z+v.getZ(j)*a.radius);
          v.setY(j,Math.max(-.65,Math.min(.65,h-a.pos.y)));
        }
        v.needsUpdate=true;
        ring.scale.set(a.radius,1,a.radius);
      }
    }
    this.centre.material.opacity=ready?.12+.12*progress:acid?.44*Math.min(1,a.life):a.life;
    const r=a.radius*(ready?1-.93*progress:acid?.84:1.4-a.life);
    this.timer.scale.set(r,1,r);
    this.timer.material.opacity=ready?.93:acid?.24:.75;
    const reduced=game.settings.data.reducedMotion;
    this.bubbles.visible=!reduced;
    if(reduced)return;
    for(let i=0;i<24;i++){
      const u=(t*.81+i*.618)%1,angle=i*2.4;
      const d=acid&&!ready?a.radius*(.2+(i%5)*.155):a.radius*.94;
      const h=ready?.05+.11*progress:acid?.025+.095*Math.sin(u*Math.PI):.65*Math.sin(Math.PI*a.life/.42);
      const v=this.dummy;
      v.position.set(Math.cos(angle)*d,h+(acid&&!ready?u*.27:0),Math.sin(angle)*d);
      v.scale.set(.073,h,.073);
      if(acid && ready && i<8){
        const p=Math.max(0,progress*1.45-.45-i*.026),from=a.origin.pos;
        v.position.set((from.x-a.pos.x)*(1-p),(from.y+1.74-a.pos.y)*(1-p)+Math.sin(p*Math.PI)*2,
          (from.z-a.pos.z)*(1-p));
        v.scale.setScalar(.21-i*.019);
      }
      v.updateMatrix();
      this.bubbles.setMatrixAt(i,v.matrix);
    }
    this.bubbles.instanceMatrix.needsUpdate=true;
  }
  dispose(){this.bubbles.dispose();}
}

export class NightFieldView {
  readonly root=new T.Group();
  private cans:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[];
  private blasts:ReturnType<typeof circle>[]=[];
  private zones:GroundTell[]=[];
  constructor(private g:Game,private m:Match){
    const geo=canister();
    for(const tank of m.zombies!.field.tanks){
      const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
      mesh.position.copy(tank.pos);
      mesh.name='Propane';
      this.root.add(mesh);
      this.cans.push(mesh);
      const blast=circle(.985,1);
      blast.visible=false;
      blast.material.color.setHex(0xffb341);
      blast.scale.setScalar(tankRadius);
      this.blasts.push(blast);
      this.root.add(blast);
    }
  }
  update(){
    const {g,m}=this,field=m.zombies!.field;
    for(let i=0;i<this.cans.length;i++){
      const can=this.cans[i],t=field.tanks[i],blast=this.blasts[i];
      blast.visible=t.state==='lit';
      if(t.state==='carried'){
        const p=m.player;
        can.visible=!!g.pc?.thirdPerson && !p.prone && p.state==='alive';
        const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
        can.scale.setScalar(.76);
        can.rotation.y=p.yaw;
        can.position.set(p.pos.x-.37*cs+.32*sn,p.pos.y+(p.crouch?.24:.46),p.pos.z+.37*sn+.32*cs);
        continue;
      }
      can.visible=t.state==='idle'||t.state==='lit';
      if(!can.visible)continue;
      can.scale.setScalar(1);
      can.position.copy(t.pos);
      if(t.state==='lit'){
        const k=1-t.fuse/.68;
        can.material.color.setRGB(1+5*k,1+22*k,1+12*k);
        blast.position.copy(t.pos).y+=.12;
      }
    }
    for(let i=0;i<field.zones.length;i++){
      if(!this.zones[i]){
        const v=new GroundTell();
        this.root.add(v);
        this.zones.push(v);
      }
      const view=this.zones[i];
      view.visible=true;
      view.draw(g,field.zones[i],m.time);
    }
    for(let i=field.zones.length;i<this.zones.length;i++)this.zones[i].visible=false;
  }
  dispose(){for(const view of this.zones)view.dispose();}
}
