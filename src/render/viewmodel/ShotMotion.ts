import type { Family } from '../../core/Arsenal';

// Time to muzzle lift peak (seconds), rear travel multiplier, pitch and lateral response.
const response:Record<Family,[number,number,number,number]>={
  pistol:[.029,.88,2.15,.52], smg:[.018,.78,.76,.42],
  carbine:[.022,.94,.95,.35], assault:[.026,1,1,.32],
  battle:[.032,1.12,1.14,.34], marksman:[.031,1.06,1.05,.26],
  sniper:[.042,1.28,1.12,.21], light:[.027,1,.8,.33],
  heavy:[.035,1.18,.75,.29], shotgun:[.038,1.32,1.4,.4],
  launcher:[.048,1.35,.95,.22], hunt:[.034,1,1,.3],
  melee:[.03,0,0,0],
};

export class ShotMotion {
  private sequence=0;
  private side=0;
  private strength=1;
  back=0; lift=0; drift=0; roll=0;

  fire(){
    // Local variation keeps cosmetic motion independent of simulation randomness.
    this.sequence=(this.sequence+.61803398875)%1;
    this.side=Math.sin(this.sequence*2*Math.PI);
    this.strength=1+.09*Math.cos(this.sequence*4*Math.PI);
  }

  sample(family:Family,age:number,kick:number,gain:number,weight:number,amount:number){
    const [peak,travel,pitch,lateral]=response[family];
    const t=age/(peak*Math.sqrt(weight));
    const impulse=kick*gain*this.strength;
    // The stock moves first. The muzzle follows, then dips as the hands recover.
    const rise=t*Math.exp(1-t);
    const settle=t>2 ? (t-2)*Math.exp(3-t) : 0;
    const catchUp=.0075*gain*settle*amount;
    this.back=(impulse*travel-catchUp)/(weight+.25);
    this.lift=pitch*(impulse*(.26+amount*(.28+1.08*rise))-catchUp);
    this.drift=this.side*lateral*amount*(impulse*(.45+.8*rise)-catchUp);
    this.roll=-.32*amount*(impulse-catchUp)-.85*this.drift;
  }
}
