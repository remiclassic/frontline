import { CarriedGear } from '../warcamp/CarriedGear';
import { equippedFinds } from '../core/CampDiscoveries';
import { Box3, Group } from 'three/webgpu';
import type { AudioManager } from '../audio/Audio';
import { TEAMS } from '../config';
import { COSMETICS, type Career, type Look } from '../core/Career';
import { signature, signaturesFor, type Signature } from '../core/Celebrations';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import type { Match } from '../sim/Match';
import { Soldier } from '../sim/Soldier';
import { CampRig } from '../warcamp/CampActor';
import { SOCIAL_EMOTES } from '../warcamp/Emotes';
import { release } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import { tournamentKit } from './MeleeArt';
import type { EntityViews } from './Views';

const floor=()=>0;
type Performer={gear?:CarriedGear; rig:CampRig; body:Soldier; move:Signature|typeof SOCIAL_EMOTES[number]};

function pose({gear,rig,body,move}:Performer,t:number,dt:number,age:number,reduced:boolean) {
  if(rig.aura)rig.aura.reduced=reduced;
  rig.update(body,{t,dt,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,poise:0,ground:floor},true);
  rig.relax(body,t,dt,0,move.id,reduced,false,floor,age);
  gear?.update(dt,reduced);
}

/** Independent, foot-anchored portraits. Neither the match nor the replay
 * rig needs to change when a fallen or mounted soldier takes a bow. */
export class HonorActors {
  readonly actors:Group[]=[];
  readonly moves:string[]=[];
  private readonly cast:Performer[]=[];
  private elapsed=0;
  private still=false;

  constructor(m:Match|null,soldiers:readonly Soldier[],views:EntityViews|null,look:Look,career?:Pick<Career,'celebrationFor'>,
      private readonly audio?:Pick<AudioManager,'celebration'>) {
    const player=m?.player??soldiers.find(s=>s.isPlayer);
    const poses=COSMETICS.celebration.items;
    const selected=player&&career?career.celebrationFor(player.captain?.species??CLASS_CHARACTER[player.cls]):look.celebration;
    // Reserve the player's choice first even when they stand on a side step.
    const used=new Set<string>();
    if(player&&soldiers.includes(player))used.add(selected);
    for(const s of soldiers){
      const body=new Soldier(s.id,s.name,s.team,s.cls),frame=s.captain?.species??CLASS_CHARACTER[s.cls];
      body.captain=s.captain;
      const options=signaturesFor(frame);
      const equipped=s===player?signature(selected)??SOCIAL_EMOTES.find(action=>action.id===selected):undefined;
      const move=equipped??options.find(option=>!used.has(option.id))??options[0];
      used.add(move.id);
      this.moves.push(poses.find(p=>p.id===move.id)?.name??move.label);

      body.state='alive';
      const outfit=views?.actor(s)?.look??(m&&s===player?look:null);
      const model=m?undefined:{frame,species:frame,kit:tournamentKit(frame,s.team===0?0:1)};
      const rig=new CampRig(body,outfit,false,true,model,TEAMS[s.team].faction,!!m);
      rig.friendly=1;
      rig.quiet=true;
      const finds=views?.actor(s)?.finds??(s===player?equippedFinds():s.captain?.finds);
      const gear=finds?.length?new CarriedGear(rig):undefined;
      gear?.set(finds);
      const performer={rig,body,move,gear};
      this.cast.push(performer);

      // Measure standing height once, including the ears, headgear and
      // antlers. The moving paws and trailing cape never change the scale.
      pose(performer,0,.05,0,false);
      rig.root.updateMatrixWorld(true);
      const height=new Box3().setFromObject(rig.joints.head).max.y;
      const f=FIGURE[frame];
      const highPaw=f.thigh+f.shin+.47*f.torso+f.arm+f.fore+.12;
      rig.root.scale.setScalar(Math.min(2/height,2.22/highPaw));
      rig.root.rotation.y=Math.PI;
      const actor=new Group();
      actor.name=s.name;
      actor.add(rig.root);
      this.actors.push(actor);
    }
  }

  update(dt:number,reduced:boolean) {
    if(reduced){
      // Settle the spring and wrist solvers on a legible key pose once.
      if(!this.still)for(const actor of this.cast){
        actor.rig.force.lids=0;
        for(let i=0;i<6;i++)pose(actor,1,.08,1,true);
      }
      this.still=true;
      return;
    }
    const step=Math.min(.08,dt);
    this.elapsed+=step;
    for(const [i,actor] of this.cast.entries()){
      if(this.still)actor.rig.force.lids=undefined;
      const duration=actor.move.duration;
      const age=Math.max(0,this.elapsed-.16*i)%(duration+.65+.13*i);
      pose(actor,this.elapsed,step,Math.min(age,duration),false);
      // The lineup loops indefinitely when reopened. Give only the lead's
      // first performance a sound, centred independently of the field camera.
      if(i===0&&step>0&&this.elapsed<=duration)
        this.audio?.celebration(actor.move.id,age,step,undefined,.8,actor.body.id);
    }
    this.still=false;
  }

  dispose() {
    for(const {rig,gear} of this.cast){gear?.dispose();rig.dispose();}
    for(const actor of this.actors){
      actor.removeFromParent();
      release(actor);
    }
    this.cast.length=this.actors.length=this.moves.length=0;
  }
}
