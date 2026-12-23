import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { GameRenderer } from './Renderer';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { clamp, smoothstep } from '../core/math';
import { BankRun, bluff, lens, workers, type Worker } from '../sim/BankRun';
import { bearing } from '../sim/QuayRun';
import { Soldier } from '../sim/Soldier';
import { CampRig, type Emote } from '../warcamp/CampActor';
import { dressIona } from './QuayStage';
import { dressCrew } from './BankStage';
import { BankWorld } from './BankWorld';

type Actor={rig:CampRig;body:Soldier};
type View='menu'|'play'|'award'|'talk';
const half=Math.PI/2;

/** Shared set for both roles. Dialogue takes place at the actual berths.
 * Keep all riders in deck space, including the person currently at the helm. */
export class BankPlay {
  readonly world=new BankWorld();
  readonly camera=new T.PerspectiveCamera(57,1,.07,800);
  private readonly actors:Actor[]=[];
  private readonly paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private readonly hero:Actor;
  private readonly iona:Actor;
  private readonly hands:Actor[];
  private readonly crew:Record<Worker,Actor>;
  private readonly undress:(()=>void)[]=[];
  private time=0;
  private readonly at=new T.Vector3();
  private readonly projected=new T.Vector3();
  private readonly pool=new T.PointLight(0xffc079,17,7,1.66);
  private readonly rim=new T.PointLight(0x7ae3ff,16,8,1.6);

  constructor(cls:ClassId,look:Look,private reduced:boolean){
    this.hero=this.actor(cls,look);
    this.iona=this.actor('marksman');
    this.crew={baker:this.actor('medic'),porter:this.actor('support')};
    this.hands=[this.actor('crewman'),this.actor('engineer')];
    this.hands[0].rig.costume('Mechanic');this.hands[1].rig.costume('Smith');
    this.undress.push(dressIona(this.iona.rig),dressCrew(this.crew.baker.rig,'baker'),dressCrew(this.crew.porter.rig,'porter'));
    for(const a of this.actors)a.rig.root.traverse(c=>{if(c instanceof T.Mesh)c.material=this.paint});
    this.world.scene.add(this.pool,this.rim);
  }
  private actor(cls:ClassId,look:Look|null=null){
    const body=new Soldier(410+this.actors.length,'Crew',0,cls);
    body.state='alive';
    const actor={body,rig:new CampRig(body,look,!!look,true)};
    this.actors.push(actor);
    return actor;
  }
  private place(actor:Actor,deck:T.Object3D,x:number,y:number,z:number,yaw:number,dt:number,pose:Emote,move=0){
    const {rig,body:b}=actor;
    if(rig.root.parent!==deck)deck.add(rig.root);
    rig.root.visible=true;
    const ground=()=>y;
    b.gait.begin(b);
    b.pos.set(x,y,z);b.yaw=yaw;
    b.gait.finish(b,dt);
    b.speed=b.gait.speed;
    rig.root.position.copy(b.pos);
    rig.root.rotation.y=yaw;
    rig.update(b,{dt,t:this.time,move,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground},true);
    rig.relax(b,this.time,dt,move,pose,this.reduced,false,ground);
  }
  marker(run:BankRun){
    const target=run.target;
    if(!target||run.call||run.nearby)return;
    const y=run.phase==='climb'?bluff(58-target.z).y+2.8:run.phase==='signal'?11.05:run.phase==='meet'?3.63:1.5;
    const p=this.projected.set(target.x,y,target.z).project(this.camera);
    return {x:(p.x+1)*50,y:(1-p.y)*50,behind:p.z>1};
  }

  render(gr:GameRenderer,run:BankRun,dt:number,view:View,worker?:Worker){
    dt=Math.min(.08,dt);this.time+=dt;
    const step=Math.max(.001,dt),w=this.world,c=this.camera,at=this.at;
    const phase=run.phase,boat=run.boat,h=run.walker;
    const tableau=view==='menu'||view==='award',talk=view==='talk';
    const dock=tableau||talk||phase==='meet'||phase==='done';
    const aspect=sceneFrame.aspect,narrow=aspect<1.1;
    const signal=phase==='signal'&&run.opened<2&&(run.signalling||run.opened===1&&boat.z<17);
    for(const a of this.actors)a.rig.root.visible=false;
    w.player.position.set(dock?26:boat.x,0,dock?-56:boat.z);
    w.player.rotation.y=dock?-half:boat.yaw;
    if(!dock){
      const helm=run.pilot?this.hero:this.iona;
      this.place(helm,w.playerDeck,0,.58,.4,0,step,phase==='landing'?'wave':'carry');
      this.place(this.crew.baker,w.playerDeck,-.53,.58,1.61,.19,step,'listen');
      this.place(this.crew.porter,w.playerDeck,.53,.58,1.61,-.24,step,'listen');
      const keeper=run.pilot?this.iona:this.hero;
      if(phase==='climb'){
        this.place(keeper,w.scene,h.x,h.y,h.z,run.turn,step,run.hold?'tinker':'idle',run.walking);
        this.hands.forEach((a,i)=>{
          const k=bluff(Math.max(-4,run.walk-1.52-i*.43),i?-.86:.86);
          this.place(a,w.scene,k.x,k.y,k.z,0,step,'carry',run.walking);
        });
      }else{
        this.place(keeper,w.scene,14.24,16.6,2,half,step,run.signalling?'tinker':'signal');
        this.hands.forEach((a,i)=>this.place(a,w.scene,15.64,16.6,i?-.12:4.1,half,step,'listen'));
      }
    }else if(tableau){
      const yaw=view==='award'?-1.09:1.34;
      this.place(this.hero,w.scene,35,1,-56,yaw,step,'listen');
    }else{
      const facing=talk&&worker?bearing(h,workers[worker]):run.turn;
      this.place(this.hero,w.scene,h.x,1,h.z,facing,step,talk?'listen':'idle',talk?0:run.walking);
      for(const key of ['baker','porter'] as const){
        const p=workers[key];
        this.place(this.crew[key],w.scene,p.x,1,p.z,bearing(p,h),step,talk&&worker===key?'signal':run.first===key?'listen':'wave');
      }
    }
    c.fov=narrow?66:54;
    this.pool.intensity=18;this.rim.intensity=16;
    if(tableau){
      const pan=this.reduced?0:.19*Math.sin(this.time*.32);
      c.fov=37;
      c.position.set(narrow?30.82:31.41,2.25,-55.45+pan);
      at.set(35.06,narrow?1.39:2.02,-56-(narrow?0:Math.min(aspect*.586,1.85)));
      this.pool.position.set(33.5,3.55,-54.73);
      this.rim.position.set(36.14,3.09,-57.81);
    }else if(talk&&worker){
      const p=workers[worker],x=(p.x+h.x)/2,z=(p.z+h.z)/2;
      const side=worker==='baker'?1:-1;
      c.fov=narrow?51:40;
      c.position.set(x-.46,2.36,z+side*(narrow?5.28:3.81));
      at.set(x,2.03,z);
      this.pool.position.set(x-.26,3.26,z+side*2.3);this.rim.position.set(x,3.62,z-side*1.35);
    }else if(dock){
      c.position.set(h.x-4.6,3.45,-56+(h.z+56)*.55);
      at.set(h.x+2.8,2.1,-56+(h.z+56)*.38);
      this.pool.position.set(36.27,4.25,-55.46);this.rim.position.set(39.68,3.35,-57.11);
    }else if(phase==='climb'){
      const back=bluff(run.walk-5.86,run.lane*.43),front=bluff(run.walk+3.8);
      c.position.set(back.x,h.y+2.89,back.z+.83);
      at.set(front.x,h.y+1.83,front.z);
      this.pool.position.set(h.x-1,h.y+2,h.z-.78);this.rim.position.set(h.x+1.44,h.y+2.92,h.z+2.28);
    }else if(signal){
      const angle=run.beam+run.error*(narrow?.61:.34);
      c.position.set(lens.x+10.26*Math.sin(angle),27.15,lens.z+10.26*Math.cos(angle));
      at.set(lens.x-20*Math.sin(angle),8.94,lens.z-20*Math.cos(angle));
      c.fov=narrow?68:48;
      this.pool.position.set(lens.x+2,18.5,lens.z+.83);this.rim.position.set(lens.x-2,20,lens.z-1.44);
    }else{
      const b=boat,side=run.opened===2&&b.z<=-45;
      if(phase==='landing'){
        const pan=this.reduced?.5:smoothstep(0,3.6,run.landing);
        c.fov=narrow?61:40;
        c.position.set(20.5+5*pan,2.37,-49.46);
        at.set(25.18,1.63,-56);
      }else if(side&&!run.pilot){
        // The last lock has cleared. Follow Iona and her two passengers
        // at deck level while the signal crew watches from the bluff.
        const pan=this.reduced?.5:smoothstep(-29,25,b.x);
        c.fov=narrow?67:46;
        c.position.set(b.x+3.28-pan*6.81,2.93+pan*.57,b.z+(narrow?10.54:7.9));
        at.set(b.x+.47,1.56,b.z);
      }else if(side){
        c.position.set(b.x-8.8,5.04,b.z+2.01);
        at.set(b.x+5.76,1.42,b.z-1.05);
      }else{
        const bank=clamp(-b.yaw*2.02,-1.56,1.56);
        c.position.set(b.x-bank,5.55,b.z+9.72);
        at.set(b.x+bank,1.31,b.z-5.96);
      }
      this.pool.position.set(b.x-1.53,3.99,b.z-1.05);
      this.rim.position.set(b.x+1.97,3.45,b.z+1.61);
    }
    c.aspect=aspect;c.lookAt(at);c.updateProjectionMatrix();
    w.light(run,c,this.reduced?0:dt,this.reduced?0:this.time,view==='play');
    gr.renderer.info.reset();
    gr.renderGameplayScene(w.scene,c);
  }
  dispose(){
    this.undress.forEach(f=>f());
    for(const {rig} of this.actors){rig.root.removeFromParent();rig.dispose()}
    this.paint.dispose();this.world.dispose();
  }
}
