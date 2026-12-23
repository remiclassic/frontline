import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { GameRenderer } from './Renderer';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { clamp, lerp, smoothstep } from '../core/math';
import { QUAY_PAR } from '../core/Quay';
import { Soldier } from '../sim/Soldier';
import { boardingSeconds, pilotAt, QuayRun } from '../sim/QuayRun';
import { CampRig, type Emote } from '../warcamp/CampActor';
import { dressIona } from './QuayStage';
import { QuayWorld } from './QuayWorld';

const half=Math.PI/2;
type Actor={body:Soldier,rig:CampRig};
const ramp=(x:number)=>1+clamp((x-40)*.5,0,7);

/** An isolated set on the game's current renderer. All deck positions are local to
 * the floating hull, so clothing and feet continue moving with the waves. */
export class QuayPlay {
  readonly world=new QuayWorld();
  readonly camera=new T.PerspectiveCamera(56,1,.07,800);
  private time=0;
  private actors:Actor[]=[];
  private paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private undress?:()=>void;
  private hero:Actor;
  private iona:Actor;
  private riders:Actor[];
  private pilot:Actor;
  private prevWalk=0;
  private focus=new T.Vector3();
  private projected=new T.Vector3();

  constructor(cls:ClassId,look:Look,private reduced:boolean) {
    this.hero=this.actor(cls,look);
    this.iona=this.actor('marksman');
    this.riders=[this.actor('medic',null,'Quartermaster'),this.actor('engineer',null,'Smith')];
    this.pilot=this.actor('crewman',null,'Mechanic');
  }
  private actor(cls:ClassId,look:Look|null=null,role?:string){
    const body=new Soldier(300+this.actors.length,'Crew',0,cls);
    body.state='alive';
    const rig=new CampRig(body,look,!!look,true);
    if(role)rig.costume(role);
    if(this.actors.length===1)this.undress=dressIona(rig);
    rig.root.traverse(c=>{if(c instanceof T.Mesh)c.material=this.paint});
    const actor={body,rig};
    this.actors.push(actor);
    return actor;
  }
  private place(a:Actor,deck:T.Object3D,x:number,y:number,z:number,yaw:number,dt:number,pose:Emote,move=0){
    const {body:b,rig}=a;
    if(rig.root.parent!==deck)deck.add(rig.root);
    const ground=deck===this.world.scene?ramp:()=>y;
    b.gait.begin(b);
    b.pos.set(x,y,z);b.yaw=yaw;
    b.gait.finish(b,dt);
    b.speed=b.gait.speed;
    rig.root.position.copy(b.pos);
    rig.root.rotation.y=yaw;
    rig.update(b,{dt,t:this.time,move,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground},true);
    rig.relax(b,this.time,dt,move,pose,this.reduced,false,ground);
  }
  /** A projected marker accompanies the physical pennants even in portrait. */
  marker(run:QuayRun){
    const target=run.target;
    if(!target)return;
    const y=run.phase==='walk'?10.7:run.phase==='race'?3.5:2.1;
    const p=this.projected.set(target.x,y,target.z).project(this.camera);
    return {x:(p.x+1)*50,y:(1-p.y)*50,behind:p.z>1};
  }

  render(gr:GameRenderer,run:QuayRun,dt:number,view:'menu'|'play'|'choice'|'award') {
    const w=this.world,cam=this.camera,phase=run.phase;
    const intro=view==='menu',award=view==='award', tableau=intro||award;
    dt=Math.min(dt,.08);this.time+=dt;
    const aspect=sceneFrame.aspect, narrow=aspect<1.1;
    const {boat}=run;
    const t=run.travel,arrival=phase==='arrival',rescue=run.route==='beacon'&&arrival;
    const board=phase==='boarding',crossing=board?t:t-2.25;
    const transfer=board||rescue&&crossing>=0&&crossing<=boardingSeconds;
    const onFoot=phase==='walk'||phase==='light'||rescue;
    const other=pilotAt(phase==='race'?run.time:QUAY_PAR+8);
    w.player.position.set(board?run.ferryX:boat.x,0,board?-71.28:boat.z);
    w.player.rotation.y=board?-half:boat.yaw;
    w.rival.position.set(other.x,0,other.z);w.rival.rotation.y=other.yaw;
    if(run.route){
      w.rival.position.set(run.ferryX,0,-80);
      w.rival.rotation.y=-half;
    }
    w.ferry.position.set(view==='choice'?-9:run.ferryX,0,-75);w.ferry.rotation.y=-half;
    w.rescue.visible=rescue;
    const pickup=smoothstep(0,2.25,t),home=smoothstep(boardingSeconds,boardingSeconds+3.25,crossing);
    w.rescue.position.set(lerp(lerp(-39,run.ferryX,pickup),22,home),0,lerp(lerp(-63,-71.28,pickup),-62,home));
    w.rescue.rotation.y=-half+(1-pickup)*.23-.28*smoothstep(0,.22,home);
    w.update(this.reduced?0:dt,this.reduced?0:this.time,{
      phase:view==='play'?phase:'choice',gate:run.gate,dusk:view==='choice'||!!run.route,
      target:view==='play'&&phase!=='race'&&phase!=='walk'?run.target:undefined,
      speed:run.speed,rivalSpeed:phase==='race'&&run.time>0&&run.time<28?6:0,
      beam:run.beam,lit:run.lit,
    });
    const h=run.walker;
    const step=Math.max(.001,dt);
    if(onFoot){
      const moving=Math.abs(this.prevWalk-run.walk)>.0001;
      this.place(this.hero,w.scene,h.x,h.y,h.z,phase==='walk'&&this.prevWalk>run.walk?half:-half,step,
        phase==='walk'?'idle':'tinker',Number(moving));
      this.prevWalk=run.walk;
    }else this.place(this.hero,w.playerDeck,0,.58,.42,tableau?.1:board?2:0,step,award?'cheer':intro?'listen':board?'signal':'carry');
    this.place(this.iona,w.rivalDeck,0,.58,.42,0,step,run.route?'signal':'carry');
    if(rescue)this.place(this.pilot,w.rescueDeck,0,.58,.42,transfer?2:0,step,transfer?'signal':'carry');
    this.riders.forEach((a,i)=>{
      const loaded=phase==='return'||arrival&&(!rescue||crossing>boardingSeconds);
      const deck=rescue?w.rescueDeck:w.playerDeck;
      const berth=i?-.55:.55;
      if(transfer){
        // The boats lie parallel. Move each passenger over the gunwale,
        // then lower their feet to the smaller, independently rolling deck.
        const u=smoothstep(.08,1.83,crossing-i*.98);
        const x=lerp(-4.45,berth,u),rise=smoothstep(-3.4,-2,x),land=smoothstep(-1.71,berth,x);
        this.place(a,deck,x,1.04+.36*rise-.82*land,lerp(i?2.22:1.05,1.59,u),
          lerp(-half,i?.32:-.32,land),step,'idle',Number(u>0&&u<1));
      }else if(loaded)this.place(a,deck,berth,.58,1.59,i?.32:-.32,step,arrival?'wave':'listen');
      else this.place(a,w.ferryDeck,-.73,1.04,i?2.22:1.05,-half,step,'wave');
    });
    cam.fov=narrow?66:54;
    const at=this.focus;
    if(tableau){
      // Keep the Captain in the clear to the right of the page.
      const swing=this.reduced?0:Math.sin(this.time*.22)*.21;
      cam.fov=38;
      cam.position.set(boat.x+1.52+swing,2.05,boat.z-(narrow?3.5:3.1));
      at.set(boat.x+(narrow?0:Math.min(1.6,aspect*.57)),narrow?.96:1.64,boat.z+.45);
    }else if(view==='choice'){
      cam.position.set(-2,6,-54);at.set(-15,1,-73);
    }else if(transfer){
      const pan=this.reduced?.5:crossing/boardingSeconds;
      cam.fov=narrow?58:39;
      cam.position.set(run.ferryX-4.5+1.7*pan,2.6,-66.85);
      at.set(run.ferryX-1.2,1.63,-72.4+pan*.7);
    }else if(rescue){
      const x=w.rescue.position.x,z=w.rescue.position.z;
      cam.position.set(x-2,4.1,z+9);at.set(x,1.1,z);
    }else if(arrival){
      cam.position.set(20,3,-49);at.set(25,1.25,-56);
    }else if(phase==='walk'){
      cam.position.set(h.x-5.2,h.y+2.5,h.z+2.1);
      at.set(h.x+2,h.y+1.8,h.z-.5);
    }else if(phase==='light'){
      // Sight along the rotating beam from its ocean-facing lip.
      const s=Math.sin(run.beam),c=Math.cos(run.beam);
      cam.position.set(57-2*s,10.7,-56-2*c);
      cam.fov=narrow?64:44;
      at.set(57-60*s,2,-56-60*c);
    }else{
      const a=boat.yaw,follow=narrow?10.5:9.1;
      cam.fov=narrow?67:56;
      cam.position.set(boat.x+follow*Math.sin(a),narrow?6.25:5.45,boat.z+follow*Math.cos(a));
      at.set(boat.x-5.4*Math.sin(a),1.65,boat.z-5.4*Math.cos(a));
    }
    cam.aspect=aspect;cam.lookAt(at);cam.updateProjectionMatrix();
    gr.renderer.info.reset();
    gr.renderGameplayScene(w.scene,cam);
  }
  dispose(){
    this.undress?.();
    for(const {rig} of this.actors){rig.root.removeFromParent();rig.dispose()}
    this.paint.dispose();
    this.world.dispose();
  }
}
