import type { Game } from '../Game';
import type { Match } from '../sim/Match';

/** Use the existing spatial mixer, voice budget and sampled machinery. All
 * repeats follow the simulation clock so a pause never advances the warning. */
export class ReachSounds {
  private winding=0;
  private caught=0;
  private stage='';
  private phase='';
  private nextRattle=0;
  private lastBell=0;
  private tooth=0;
  private opened=false;
  private speaking?:SpeechSynthesisUtterance;

  /** Use installed voices only, as in The Ninth Bell. With no local voice
   * the normal radio mixer and written reports still carry the scene. */
  speak(g:Game,line:string,high=false){
    const {master,radio}=g.settings.data;
    if(!master || !radio || g.state!=='playing' || document.hidden ||
       typeof speechSynthesis==='undefined' || typeof SpeechSynthesisUtterance==='undefined')return false;
    try {
      const voices=speechSynthesis.getVoices().filter(v=>v.localService && v.lang.startsWith('en'));
      if(!voices.length || speechSynthesis.speaking || speechSynthesis.pending)return false;
      const u=new SpeechSynthesisUtterance(line);
      u.voice=voices[high && voices.length>1?1:0];
      u.volume=master*radio;
      u.pitch=high?1.05:.92;
      u.onend=u.onerror=()=>{if(this.speaking===u)this.speaking=undefined;};
      this.speaking=u;
      speechSynthesis.speak(u);
      return true;
    } catch {
      this.speaking=undefined;
      return false;
    }
  }

  silence(){
    if(!this.speaking)return;
    this.speaking=undefined;
    speechSynthesis.cancel();
  }

  update(g:Game,m:Match) {
    const assault=m.colossus!.assault!, c=assault.chains, audio=g.audio;
    if(c.stage!==this.stage) {
      this.stage=c.stage;
      this.winding=this.caught=0;
    }
    const rattle=m.time>=this.nextRattle;
    for(let i=0;i<2;i++) {
      const side=c.sides[i], bit=1<<i;
      const {x,y,z}=side.lock;
      if(side.winding && !(this.winding&bit)) {
        const p=side.anchor;
        audio.play('hinge','sfx',.66,.68,p.x,p.y,p.z,84,280);
        audio.play('barrel','sfx',.74,.61,p.x,p.y,p.z,84,280,.1);
        g.access.caption('winch','Winch winding',p.x,p.z);
      }
      if(side.active && !(this.caught&bit)) {
        // A sharp clank toward the lock, then the weight of the arm.
        audio.play('clack','sfx',.94,.62,x,y,z,64,250);
        audio.play('bronze','sfx',.76,.72,x,y,z,65,250,.04);
        audio.play('thud','sfx',.91,.48,x,y,z,84,250,.1);
        g.access.caption('chain'+i,'Chain pulled tight',x,z);
        this.nextRattle=m.time+2.5;
      } else if(side.active && rattle) {
        audio.play('bolt','sfx',.47,.58+i*.12,x,y,z,60,215);
        audio.play('clack','sfx',.38,.7,x,y,z,60,215,.18);
        this.nextRattle=m.time+2.5;
      } else if(!side.active && (this.caught&bit) && c.phase!=='lost' &&
                !(i===0?c.shieldLost:c.liftLost)) {
        audio.play('barrel','sfx',.7,1.3,x,y,z,64,250);
        audio.play('bronze','sfx',.55,1.5,x,y,z,62,250,.08);
        g.access.caption('freed'+i,'Chain snaps',x,z);
      }
      this.winding=side.winding?this.winding|bit:this.winding&~bit;
      this.caught=side.active?this.caught|bit:this.caught&~bit;
    }
    if(c.phase==='slipping') {
      const seconds=Math.ceil(c.remaining);
      if(this.phase!=='slipping'){
        audio.play('hinge','sfx',.6,.46);
        g.access.caption('wheel','Wheel sliding');
      }
      if(seconds!==this.lastBell && seconds>0 && (seconds<=5 || seconds%5===0)) {
        audio.play('bronze','sfx',.28,seconds<=5?.75:.5);
        this.lastBell=seconds;
      }
    } else if(c.phase==='lost' && this.phase!=='lost') {
      audio.play('thud','sfx',.81,.37);
      audio.play('whiz','sfx',.49,.22);
    }
    this.phase=c.phase;
    if(!assault.holding) return;
    const tooth=Math.floor(assault.holdProgress*12);
    if(tooth>this.tooth) {
      audio.play('clack','sfx',.52,.5);
      this.tooth=tooth;
    }
    if(assault.complete && !this.opened) {
      this.opened=true;
      audio.play('thud','sfx',.75,.4);
      audio.play('hinge','sfx',.42,.38);
      audio.play('whiz','sfx',.44,.14,undefined,undefined,undefined,18,320,.31);
      audio.play('bronze','sfx',.46,1,undefined,undefined,undefined,18,320,.44);
      g.access.caption('spillway','Spillway opens');
    }
  }
}
