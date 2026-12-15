import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import type { AudioManager } from './Audio';
import type { ReachFlight } from '../sim/ReachFlight';

/** Read simulation events once per rendered frame. Pausing freezes the reel
 * and long frames coalesce repeated impacts instead of replaying a backlog. */
export class ReachRaidSounds {
  private seated=false;
  private hot=false;
  private shot=0;
  private hit=0;
  private kill=0;
  private cable=0;
  private reelAt=0;
  private reeling=false;
  private wave=0;
  private launch=0;
  private impact=0;
  private flyAt=0;
  private passed=new WeakSet<object>();
  private phase='parked';
  private boosting=false;
  private airTrip=0;
  private motor?:ReturnType<AudioManager['flightLayer']>;
  private air?:ReturnType<AudioManager['flightLayer']>;

  stopFlight(){
    if(!this.motor && !this.air)return;
    for(const layer of [this.motor,this.air]){
      if(!layer)continue;
      const {source,level}=layer,now=source.context.currentTime;
      level.gain.setTargetAtTime(0,now,.021);
      source.stop(now+.12);
    }
    this.motor=this.air=undefined;
  }

  private pilot(g:Game,f:ReachFlight) {
    const a=g.audio;
    if(this.phase!==f.phase){
      if(f.phase==='launch'){
        a.play('gear','sfx',.5,.83);
        a.play('whiz','sfx',.52,.17);
        g.access.caption('skyLaunch','Kite lifting off');
      }else if(f.phase==='return'){
        a.play('gear','sfx',.35,.65);
        g.access.caption('skyLand','Returning to turret');
      }else if(f.phase==='parked' && this.phase==='return'){
        a.play('chassis','sfx',.47,.68);
        a.play('hatch','sfx',.38,1.15);
      }
      this.phase=f.phase;
    }
    if(f.boosting && !this.boosting)a.play('whiz','sfx',.39,.3);
    this.boosting=f.boosting;
    if(!f.active || document.hidden || !a.ctx)return this.stopFlight();
    // Two persistent loops. The motor responds to lift and throttle, while
    // wind tracks actual speed through the valley, including a cable turn.
    this.motor??=a.flightLayer('rotor');
    this.air??=a.flightLayer('air');
    const now=a.ctx.currentTime,speed=Math.min(1,f.speed/78);
    const load=Math.min(1,speed*.65+Math.abs(f.velocity.y)*.01+(f.boosting?.27:0));
    this.motor?.source.playbackRate.setTargetAtTime(1.23+.68*load,now,.11);
    this.motor?.level.gain.setTargetAtTime(.115+.09*load,now,.08);
    this.air?.source.playbackRate.setTargetAtTime(.64+.63*speed,now,.16);
    this.air?.level.gain.setTargetAtTime(.024+.21*speed*speed,now,.09);
  }

  update(g:Game,m:Match) {
    const t=m.colossus!.assault!.turrets,r=t.raid,a=g.audio;
    this.pilot(g,t.flight);
    if(t.lastAirTrip>this.airTrip){
      this.airTrip=t.lastAirTrip;
      a.play('bronze','ui',.34,1.16);
      a.play('bronze','ui',.29,1.74,undefined,undefined,undefined,18,320,.16);
      g.access.caption('skyTrip','Cable tight · Rival falling');
    }
    if(this.seated!==t.seated) {
      this.seated=t.seated;
      a.play('hatch','sfx',.46,t.seated?.78:1.18);
      if(t.seated)a.play('token','ui',.22,1.3);
    }
    if(t.lastShot>this.shot) {
      this.shot=t.lastShot;
      a.play('gun2','sfx',.4,1.24);
      a.play('clack','sfx',.31,.74,undefined,undefined,undefined,18,320,.043);
    }
    if(t.lastHit>this.hit) {
      this.hit=t.lastHit;
      a.play('token','ui',.26,1.44);
    }
    if(t.lastKill>this.kill) {
      this.kill=t.lastKill;
      // The crash itself comes from the world explosion event.
      a.play('bronze','ui',.27,1.58);
      g.access.caption('raiderDown','Aircraft down');
    }
    if(this.hot!==t.overheated) {
      this.hot=t.overheated;
      if(this.hot) {
        a.play('whiz','sfx',.47,.2);
        g.access.caption('skyHeat','Turret cooling');
      } else if(t.seated)a.play('bolt','sfx',.38,1.2);
    }
    if(t.lastCable>this.cable) {
      this.cable=t.lastCable;
      a.play('barrel','sfx',.58,1.26);
      a.play('whiz','sfx',.49,.52);
      g.access.caption('skyCable','Cable winding');
      this.reelAt=m.time+.1;
    }
    if(t.reeling && m.time>=this.reelAt) {
      a.play('bolt','sfx',.32,.82+t.progress*.6);
      this.reelAt=m.time+.14;
    } else if(!t.reeling && this.reeling) {
      a.play('clack','sfx',.47,.63);
      a.play('thud','sfx',.4,.7);
    }
    this.reeling=!!t.reeling;

    if(r.wave>this.wave && r.incoming) {
      this.wave=r.wave;
      const p=r.craft.find(f=>!f.falling)?.pos;
      a.play('bronze','sfx',.38,.82);
      a.play('bronze','sfx',.31,.61,undefined,undefined,undefined,18,320,.31);
      g.access.caption('airRaid','Aircraft inbound',p?.x,p?.z);
    }
    if(r.impactAt>this.impact) {
      this.impact=r.impactAt;
      g.access.caption('skyImpact','Colossus hit',r.impact.x,r.impact.z);
    }
    const eye=g.gr.camera.position;
    for(const f of r.craft) {
      if(f.falling)continue;
      const p=f.pos,v=f.velocity;
      if(f.firedAt>this.launch) {
        this.launch=f.firedAt;
        a.play('whiz','sfx',.7,.29,p.x,p.y,p.z,100,330);
        g.access.caption('skyBolt','Bolt incoming',p.x,p.z);
      }
      if(this.passed.has(f) || m.time<this.flyAt)continue;
      // A single pair of moving air sounds straddles the closest approach.
      const until=((eye.x-p.x)*v.x+(eye.y-p.y)*v.y+(eye.z-p.z)*v.z)/Math.max(1,v.lengthSq());
      if(until<0 || until>.6 || p.distanceToSquared(eye)>100**2)continue;
      this.passed.add(f);
      this.flyAt=m.time+.7;
      const rate=f.kind==='roc'?.15:.23;
      a.play('whiz','sfx',.62,rate,p.x,p.y,p.z,76,200);
      a.play('whiz','sfx',.44,rate*.7,p.x+v.x*.8,p.y+v.y*.8,p.z+v.z*.8,70,200,.42);
    }
  }
}
