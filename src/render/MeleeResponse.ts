import { clamp } from '../core/math';
import type { Fighter } from '../sim/Melee';

// Closed form of an underdamped spring. Add a new contact to velocity so
// even two blows in quick succession start from the pose on screen.
class Spring {
  value=0;
  private velocity=0;
  constructor(private decay:number,private rate:number){}
  kick(amount:number){
    this.velocity=clamp(this.velocity+amount*this.rate*1.86,-55,55);
  }
  step(dt:number,reset:boolean){
    if(reset){this.value=this.velocity=0;return;}
    const a=this.value,b=(this.velocity+this.decay*a)/this.rate;
    const c=Math.cos(this.rate*dt),s=Math.sin(this.rate*dt),e=Math.exp(-this.decay*dt);
    this.value=e*(a*c+b*s);
    this.velocity=e*this.rate*(b*c-a*s)-this.decay*this.value;
  }
}

/** Independent joint responses. The bracing arm catches the impulse first,
 * the chest turns, then the pelvis absorbs it over a planted foot. */
export class MeleeResponse {
  readonly twist=new Spring(12,19);
  readonly bend=new Spring(13,21);
  readonly bank=new Spring(13,20);
  readonly hips=new Spring(12,13);
  readonly knees=new Spring(12,14);
  readonly wrist=new Spring(17,30);
  readonly neck=new Spring(12,16);
  private readonly joints=[this.twist,this.bend,this.bank,this.hips,this.knees,this.wrist,this.neck];
  private last?:Fighter['impact'];
  step(f:Fighter,dt:number,reset:boolean,reduced:boolean){
    const hit=f.impact;
    if(hit && hit!==this.last && !reset && hit.age<.14){
      const brace=hit.kind==='block'||hit.kind==='parry', deflect=hit.kind==='recoil';
      const low=hit.strike==='overhead', across=hit.strike==='slash';
      const strength=(.32+.68*hit.strength)*(reduced?.23:1);
      const body=strength*(brace?.42:deflect?.58:hit.kind==='break'?1.2:1);
      // Front-on cuts drag the near shoulder past centre. A direct
      // impact from the flank instead drives that side of the body away.
      const drag=across?hit.side*hit.forward*(deflect?-1:1):0;
      const lateral=clamp(hit.right-.72*drag,-1,1);
      this.twist.kick(body*(.46*drag-.31*hit.right));
      this.bank.kick(body*lateral*.29);
      this.bend.kick(body*(low&&!brace&&!deflect?-.31:.36)*hit.forward);
      this.neck.kick(body*(low?-.29:.29)*hit.forward);
      this.hips.kick(body*lateral*.066);
      this.knees.kick(body*(low?.54:.29));
      this.wrist.kick(strength*(deflect?1:brace?.78:.39));
    }
    this.last=hit;
    for(const j of this.joints)j.step(dt,reset);
  }
}
