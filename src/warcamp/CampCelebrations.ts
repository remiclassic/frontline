import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { signature, type SignatureId } from '../core/Celebrations';
import { CLASS_CHARACTER, type CharacterId } from '../sim/CreatureMovement';
import type { CampActor } from './CampActor';
import type { Walker } from './Walker';

interface Audience { onlookers():Iterable<CampActor>; }
type Feat='sprint'|'applause'|'repair'|'delivery';
// An athletic finish for a clean jump run, an encore for a dancer.
// Only the couriers and mechanics with these jobs get the last two.
const moves:Record<Feat,Partial<Record<CharacterId,SignatureId>>>={
  sprint:{
    fox:'fox-flourish',badger:'badger-drum',rabbit:'rabbit-thump',otter:'otter-swim',
    stag:'stag-prance',owl:'owl-wings',squirrel:'squirrel-spring',beaver:'beaver-roll',
  },
  applause:{
    fox:'fox-trot',badger:'badger-lift',rabbit:'rabbit-heart',otter:'otter-ripple',
    stag:'stag-antlers',owl:'owl-peek',squirrel:'squirrel-shuffle',beaver:'beaver-timber',
  },
  repair:{otter:'otter-shell',beaver:'beaver-stack'},
  delivery:{stag:'stag-call'},
};

/** One audience and one cooldown for both residents and visitors. Drop
 * missed moments immediately so they never replay out of context. */
export class CampCelebrations {
  private clock=0;
  private next=0;
  private readonly again=new Map<number,number>();
  private readonly point=new Vector3();
  private readonly hit={t:0,nx:0,ny:0,nz:0,mat:0};
  private watcher?:Walker;
  private pending?:{source:CampActor;move:SignatureId;preferred:string;at:number};
  private response?:{actor:CampActor;action:'cheer'|'clap'|SignatureId;focus:Vector3};
  private nextReply=0;
  private nextJoin=0;
  private readonly replied=new Map<number,number>();
  constructor(private game:Game,private audience:readonly Audience[]=[],private random=Math.random) {}

  tick(dt:number,watcher?:Walker) {
    this.clock+=dt;
    this.watcher=watcher;
    const reaction=this.response;
    if(reaction&&reaction.actor.emoteName!==reaction.action){
      if(reaction.actor.focus===reaction.focus)reaction.actor.focus=undefined;
      this.response=undefined;
    }
    const pending=this.pending;
    if(!pending)return;
    const {source,move,at,preferred}=pending;
    if(!watcher||source.emoteName!==move||this.clock>at+.35){
      this.pending=undefined;
      return;
    }
    if(this.clock<at)return;
    this.pending=undefined;
    this.respond(source,watcher,preferred);
  }

  /** Called at the start of a real performance. An audience member joining
   * in uses the rig directly and never produces another invitation. */
  notice(source:CampActor,preferred=''){
    const move=signature(source.emoteName);
    if(!move||!this.audience.length||this.clock<this.nextReply)return;
    this.pending={source,move:move.id,preferred,at:this.clock+.8+this.random()*.4};
  }

  watching(actor:CampActor){
    const r=this.response;
    return r?.actor===actor&&r.action===actor.emoteName?r.focus:undefined;
  }

  private visible(actor:CampActor,w:Walker){
    const {camera}=this.game.gr,eye=camera.position,{x,y,z}=actor.root.position;
    if(!actor.root.visible||(x-w.x)**2+(z-w.z)**2>16**2)return false;
    const p=this.point.set(x,y+1.2,z).project(camera);
    if(p.z<0||p.z>1||Math.abs(p.x)>.9||Math.abs(p.y)>.8)return false;
    const dx=x-eye.x,dy=y+1.2-eye.y,dz=z-eye.z,d=Math.hypot(dx,dy,dz);
    return d>=1&&!this.game.col.raycast(eye.x,eye.y,eye.z,dx/d,dy/d,dz/d,d-.25,this.hit);
  }

  private respond(source:CampActor,w:Walker,preferred:string){
    this.game.gr.camera.updateMatrixWorld();
    if(source!==w.actor&&(!this.visible(source,w)||w.performing))return;
    const origin=source.root.position;
    let best:CampActor|undefined,score=Infinity;
    for(const crowd of this.audience)for(const actor of crowd.onlookers()){
      const s=actor.soldier;
      if(actor===source||actor===w.actor||actor.emoteName!=='idle'||s.airborne||s.speed>.1||
        this.clock<(this.replied.get(s.id)??0)||actor.root.userData.species!==CLASS_CHARACTER[s.cls])continue;
      const {x,y,z}=actor.root.position,dx=x-origin.x,dy=y-origin.y,dz=z-origin.z;
      const d=Math.hypot(dx,dy,dz),cost=d-(actor.root.name===preferred?9:0);
      if(cost>=score||d<.8||d>8.5||Math.abs(dy)>1.7||!this.visible(actor,w))continue;
      if(this.game.col.raycast(origin.x,origin.y+1.2,origin.z,dx/d,dy/d,dz/d,d-.25,this.hit))continue;
      best=actor;score=cost;
    }
    if(!best)return;
    const {id,cls}=best.soldier,character=CLASS_CHARACTER[cls],roll=this.random();
    const join=roll<.2&&this.clock>=this.nextJoin&&this.clock>=(this.again.get(id)??0);
    const duet=moves.applause[character]===source.emoteName?moves.sprint[character]:moves.applause[character];
    const action=join&&duet?duet:roll<.6?'clap':'cheer';
    if(join&&duet){
      this.nextJoin=this.clock+90;
      this.next=this.clock+40;
      this.again.set(id,this.clock+120);
    }
    this.nextReply=this.clock+12;
    this.replied.set(id,this.clock+35);
    this.response={actor:best,action,focus:origin};
    best.focus=origin;
    best.emote(action);
  }

  play(actor:CampActor,feat:Feat):number {
    const w=this.watcher,s=actor.soldier;
    if(!w||this.clock<this.next||this.clock<(this.again.get(s.id)??0)||signature(w.actor.emoteName))return 0;
    if(!actor.root.visible||s.airborne||actor.emoteName!=='idle'&&!(feat==='applause'&&actor.emoteName==='dance'))return 0;
    const species=CLASS_CHARACTER[s.cls],move=signature(moves[feat][species]??'');
    if(!move||move.character!==species||actor.root.userData.species!==species)return 0;

    this.game.gr.camera.updateMatrixWorld();
    if(!this.visible(actor,w))return 0;

    this.next=this.clock+40;
    this.again.set(s.id,this.clock+120);
    actor.emote(move.id);
    // An encore already has the clapping player or visitor who requested it.
    if(feat!=='applause')this.notice(actor);
    return move.duration;
  }
}
