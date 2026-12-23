// Advance the shared world and bots at a fixed rate. The local camera and
// controls consume browser deltas once per render, even at 144+ Hz.
export class BattleClock {
  static readonly step=1/60;
  private remainder=0;
  /** Progress between the last two fixed poses for this render frame. */
  get alpha(){return this.remainder/BattleClock.step;}
  reset(){this.remainder=0;}
  advance(dt:number,tick:(step:number)=>void){
    if(!(dt>0))return;
    // The game caps elapsed simulation time after tab suspension. Mirror
    // that bound here so a late frame never queues unbounded catch-up.
    this.remainder+=Math.min(.05,dt);
    const h=BattleClock.step;
    while(this.remainder+1e-9>=h){
      this.remainder=Math.max(0,this.remainder-h);
      tick(h);
    }
  }
}
