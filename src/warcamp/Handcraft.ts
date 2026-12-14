/** A short, interruptible job. This only tracks the work at the bench.
 * Inventory is checked again and charged once, at the last step. */
export type Trade = 'smith'|'tailor';
const patterns = [
  [0,4,2,5,1,3], [3,0,4,1,5,2], [0,1,2,5,4,3], [2,4,0,3,1,5],
];
export const benchName={smith:'Blacksmith',tailor:'Tailor',wardrobe:'Squad wardrobe'};

export class Handcraft {
  readonly pattern:number[];
  readonly count:number;
  readonly relaxed:boolean;
  private time=0;
  private good=0;
  private snag=false;
  step=0;
  note='';

  constructor(readonly station:Trade,readonly recipe:string,reducedMotion:boolean){
    const seed=Array.from(recipe).reduce((sum,c)=>sum+c.charCodeAt(0),0);
    this.pattern=patterns[seed%patterns.length];
    this.count=station==='smith'?4:this.pattern.length;
    this.relaxed=reducedMotion;
  }

  get done(){return this.step===this.count;}
  get bonus(){return this.done&&this.good===this.count?5:0;}
  get marks(){return this.good;}
  get zone(){return [1,2,0,1][this.step];}
  get target(){return (this.zone+.5)/3;}
  get needle(){return 1-Math.abs(1-this.time%2);}
  get next(){return this.pattern[this.step];}
  tick(dt:number){
    if(!this.done&&!this.relaxed&&this.station==='smith')this.time+=dt*(.79+.06*this.step);
  }

  /** Missing the hot band still shapes the metal. A tangled stitch can be
   * redone, even on the final eyelet. Neither case wastes materials. */
  work(index?:number){
    if(this.done)return false;
    let precise:boolean;
    if(this.station==='smith'){
      precise=this.relaxed?index===this.zone:Math.abs(this.needle-this.target)<=.125;
      const position=this.relaxed?(index??0):this.needle;
      this.note=precise?'True strike!':position<(this.relaxed?this.zone:this.target)?'Left of the gold':'Right of the gold';
    }else{
      if(index!==this.next){
        this.snag=true;
        this.note='Thread caught · Find '+(this.step+1);
        return false;
      }
      precise=!this.snag;
      this.note=precise?'Clean stitch!':'Thread untangled';
      this.snag=false;
    }
    if(precise)this.good++;
    this.step++;
    return precise;
  }
}
