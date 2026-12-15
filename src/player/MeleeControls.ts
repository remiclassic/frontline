import type { Input } from '../core/Input';
import { angleDiff, clamp, damp, dampAngle, yawTo } from '../core/math';
import type { SettingsData } from '../core/Settings';
import type { Fighter, MeleeInput } from '../sim/Melee';

type Controls = Pick<Input,'down'|'hit'|'mouseDX'|'mouseDY'|'windowed'|'btnPressed'|'buttons'|'wheel'|'dodgeDir'>;

/** The camera supplies intent. The combat simulation owns the fighter's actual
 * turn speed during a committed attack, even while locked on. */
export class MeleeControls {
  yaw=0;
  pitch=.18;
  focus=false;
  target?:Fighter;
  x=0;
  y=0;
  private sweep=0;
  reset(yaw:number) {
    this.x=this.y=this.sweep=0;
    this.yaw=yaw;
    this.pitch=.18;
    this.target=undefined;
  }

  sample(dt:number, player:Fighter, fighters:Fighter[], input:Controls, options:Pick<SettingsData,'sens'|'invertY'>):MeleeInput {
    const axis=(a:string,b:string)=>Number(input.down(a))-Number(input.down(b));
    const sens=options.sens*.0021;
    const turn=input.mouseDX*sens+(input.windowed?0:axis('ArrowRight','ArrowLeft')*2.65*dt);
    const tilt=input.mouseDY*sens+(input.windowed?0:axis('ArrowDown','ArrowUp')*1.6*dt);
    this.pitch=clamp(this.pitch+tilt*(options.invertY?-1:1),-.26,.76);
    this.sweep=this.sweep*Math.exp(-dt*12)+turn;

    if(input.hit('KeyF')||input.btnPressed[1])this.focus=!this.focus;
    if(!this.focus){
      this.target=undefined;
      this.yaw-=turn;
    }else{
      this.pitch=damp(this.pitch,.165,11,dt);
      // Keep a selected opponent while they circle. Prefer a new target in
      // front, but don't strand the player staring at an empty end of the ring.
      const range=(f:Fighter)=>Math.hypot(f.x-player.x,f.z-player.z);
      const bearing=(f:Fighter)=>yawTo(f.x-player.x,f.z-player.z);
      if(!this.target?.hp||range(this.target)>6||input.hit('KeyH')){
        const last=input.hit('KeyH')?this.target:null;
        let best=Infinity;
        this.target=undefined;
        for(const f of fighters){
          if(f.team===player.team||f.hp<=0)continue;
          const cost=range(f)+Math.abs(angleDiff(this.yaw,bearing(f)))*2.1+(last===f?100:0);
          if(cost<best){this.target=f;best=cost;}
        }
      }
      if(this.target)this.yaw=dampAngle(this.yaw,bearing(this.target),13,dt);
    }

    const dodge=input.hit('Space')||input.hit('Backslash');
    const direction=dodge?input.dodgeDir:undefined;
    const attack=input.wheel<0||input.hit('KeyE')?'thrust':input.wheel>0||input.hit('KeyR')?'overhead':
      input.btnPressed[0]||input.hit('KeyJ')?'slash':undefined;
    const guard=input.buttons[2]||input.btnPressed[2]||input.down('KeyK');
    // A timed parry keeps the very next slash as a riposte, even if the
    // guard trigger is still down. Touch can request a bash in one tap.
    const bash=player.shield!=='none'&&(player.phase==='guard'||player.phase==='idle')&&
      (input.hit('ArenaBash')||guard&&attack==='slash'&&!player.riposte);
    // A deliberate flick chooses the lead side. Still clicks use the combo's natural alternation.
    const side=input.down('ShiftLeft')?-1:Math.abs(this.sweep)>.08?(this.sweep>0?-1:1):undefined;
    if(attack)this.sweep=0;
    return {
      yaw:this.yaw,right:direction?.x??clamp(axis('KeyD','KeyA')+this.x,-1,1),
      forward:direction?.y??clamp(axis('KeyW','KeyS')+this.y,-1,1),
      attack:bash?undefined:attack,side,guard:guard||bash,bash,
      feint:input.hit('KeyQ')||input.hit('KeyG'),dodge,
    };
  }
}
