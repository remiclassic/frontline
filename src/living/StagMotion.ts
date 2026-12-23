/** Incremental throttle keeps the same sticks, keys and sprint bindings as the walker. */
export class StagPace {
 stamina=1;
 speed=2.7;
 tired=false;
 gait='Rest';
 private moving=0;
 step(seconds:number,actual:number,sprint:boolean,hub:boolean){
  const dt=Math.max(0,Math.min(.1,seconds));
  this.moving=actual>.28?Math.min(1,this.moving+dt):0;
  const run=sprint&&this.moving>.4&&!hub&&!this.tired;
  this.stamina=Math.min(1,Math.max(0,this.stamina+dt*(run?-.124:actual<.28?.21:.083)));
  if(!this.stamina)this.tired=true;
  else if(this.stamina>.35)this.tired=false;
  const target=run?12.6:hub||this.moving<.82?2.7:7.15;
  this.speed+=(target-this.speed)*(1-Math.exp(-(run?3:5)*dt));
  this.gait=actual<.28?'Rest':actual<4?'Walk':actual<8?'Trot':'Sprint';
 }
}
