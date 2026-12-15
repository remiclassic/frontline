import type { Game } from '../Game';
import type { Match } from '../sim/Match';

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

  update(g:Game,m:Match) {
    const t=m.colossus!.assault!.turrets,r=t.raid,a=g.audio;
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
