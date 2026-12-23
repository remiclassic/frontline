/** A single audible onset, with strength measured at the listening character. */
export interface SoundCue {
  id:number;
  x:number;
  y:number;
  z:number;
  strength:number;
}

interface Source extends SoundCue {
  start:number;
  range:number;
}

// Hold an onset across several render updates, including throttled poses.
// The ear animation owns the longer listen and release.
const windowSeconds=.26, capacity=24;

export class SoundCues {
  private readonly sources:Source[]=[];
  private serial=0;
  private cursor=0;

  constructor(private readonly clock:()=>number) {}

  clear(){
    this.sources.length=this.cursor=0;
  }

  emit(x:number,y:number,z:number,strength=1,range=28,delay=0){
    if(!(strength>0 && range>0))return;
    const source=this.sources[this.cursor]??={id:0,x:0,y:0,z:0,strength:0,range:0,start:0};
    source.id=++this.serial;
    source.x=x; source.y=y; source.z=z;
    source.strength=Math.min(1,strength);
    source.range=range;
    source.start=this.clock()+delay;
    this.cursor=(this.cursor+1)%capacity;
  }

  /** Use feet as the origin. The horizontal dead zone excludes the
   * listener's own contacts, even when the source is above the boots. */
  loudest(x:number,y:number,z:number):SoundCue|undefined{
    const now=this.clock();
    let best:Source|undefined, strength=.05;
    for(const source of this.sources){
      const age=now-source.start;
      if(age<0||age>=windowSeconds)continue;
      const dx=source.x-x, dz=source.z-z, horizontal=dx*dx+dz*dz;
      // A runner can move beyond the initial dead zone while their own
      // last step is still in the queue. Don't turn back towards it.
      const selfRadius=Math.max(1.2,age*11);
      if(horizontal<=selfRadius*selfRadius)continue;
      const dy=source.y-y-1.3, distance2=horizontal+dy*dy;
      if(distance2>=source.range*source.range)continue;
      const heard=source.strength*(1-Math.sqrt(distance2)/source.range)*(1-age/windowSeconds);
      if(heard>strength || (best && heard===strength && source.id>best.id)){
        best=source;
        strength=heard;
      }
    }
    if(best)return {id:best.id,x:best.x,y:best.y,z:best.z,strength};
  }
}
