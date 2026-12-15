import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { signature, type SignatureId } from '../core/Celebrations';
import { CLASS_CHARACTER, type CharacterId } from '../sim/CreatureMovement';
import type { CampActor } from './CampActor';
import type { Walker } from './Walker';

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
  constructor(private game:Game) {}

  tick(dt:number,watcher?:Walker) {
    this.clock+=dt;
    this.watcher=watcher;
  }

  play(actor:CampActor,feat:Feat):number {
    const w=this.watcher,s=actor.soldier;
    if(!w||this.clock<this.next||this.clock<(this.again.get(s.id)??0)||signature(w.actor.emoteName))return 0;
    if(!actor.root.visible||s.airborne||actor.emoteName!=='idle'&&!(feat==='applause'&&actor.emoteName==='dance'))return 0;
    const species=CLASS_CHARACTER[s.cls],move=signature(moves[feat][species]??'');
    if(!move||move.character!==species||actor.root.userData.species!==species)return 0;

    const {camera}=this.game.gr,eye=camera.position,{x,y,z}=actor.root.position;
    if((x-w.x)**2+(z-w.z)**2>16**2)return 0;
    camera.updateMatrixWorld();
    const p=this.point.set(x,y+1.2,z).project(camera);
    if(p.z<0||p.z>1||Math.abs(p.x)>.9||Math.abs(p.y)>.8)return 0;
    const dx=x-eye.x,dy=y+1.2-eye.y,dz=z-eye.z,d=Math.hypot(dx,dy,dz);
    if(d<1||this.game.col.raycast(eye.x,eye.y,eye.z,dx/d,dy/d,dz/d,d-.25,this.hit))return 0;

    this.next=this.clock+40;
    this.again.set(s.id,this.clock+120);
    actor.emote(move.id);
    return move.duration;
  }
}
