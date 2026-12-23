import type {RelicId} from '../core/CampDiscoveries';

/** Each contact takes two pulls. The first seats the magnet, the second lifts the load. */
export const riverOrder:RelicId[]=['casing','anchor','fang','kettle'];
export function nextContact(owned:readonly RelicId[],practice:number){
  return riverOrder.find(id=>!owned.includes(id))??riverOrder[practice%riverOrder.length];
}
export class Winch {
  phase:'ready'|'cast'|'lock'|'haul'|'lifting'|'landed'|'lost'='ready';
  age=0;
  marker=0;
  center=0;
  width=0;
  score=0;
  private level=0;
  private assist=false;
  get pulling(){return this.phase==='lock'||this.phase==='haul';}
  get aligned(){return this.pulling&&Math.abs(this.marker-this.center)<=this.width/2;}
  get ready(){return this.phase==='ready'||this.phase==='landed'||(this.phase==='lost'&&this.age>=1.15);}
  private enter(phase:Winch['phase']){
    this.phase=phase;
    this.age=0;
  }
  cast(id:RelicId,assist:boolean){
    if(!this.ready)return;
    this.level=riverOrder.indexOf(id);
    this.assist=assist;
    this.marker=this.score=0;
    this.width=.36-.035*this.level;
    this.center=[.52,.7,.42,.61][this.level];
    this.enter('cast');
  }
  tick(dt:number){
    this.age+=Math.max(0,dt);
    if(this.phase==='cast'&&this.age>=1.08)this.enter('lock');
    else if(this.phase==='lifting'&&this.age>=1.12)this.enter('landed');
    if(!this.pulling)return;
    const pass=this.age/(2.5-this.level*.16);
    // In reduced motion the clutch holds the needle on contact.
    if(this.assist){
      this.marker=this.age<1?0:this.center;
    }else if(pass>=4)this.enter('lost');
    else this.marker=1-Math.abs(1-pass%2);
  }
  pull(){
    if(!this.pulling)return;
    if(!this.aligned){this.enter('lost');return;}
    this.score+=Math.round(50-50*Math.abs(this.marker-this.center)/this.width);
    if(this.phase==='lock'){
      this.center=[.64,.4,.69,.48][this.level];
      this.marker=0;
      this.enter('haul');
    }else this.enter('lifting');
  }
  reset(){this.enter('ready');this.marker=this.score=0;}
}
