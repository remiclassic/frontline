/** A visible camp can lose compositor callbacks while timers and sockets
 * continue. Advance normal input and simulation during such a gap, leaving
 * all actual scene submissions on Three's normal frame loop. */
export class VisibleFrameClock {
 private timer?:number;
 private last=0;
 constructor(private enabled:()=>boolean,private update:(now:number,render:boolean)=>void){}
 private arm(delay:number){
   this.timer=window.setTimeout(()=>{
     this.timer=undefined;
     if(!this.enabled())return;
     this.last=performance.now();
     this.update(this.last,false);
     this.arm(30);
   },delay);
 }
 present(){
   this.stop();
   const now=performance.now();
   this.last=Math.max(now,this.last);
   this.update(this.last,true);
   if(this.enabled())this.arm(44);
 }
 stop(){
   if(this.timer!==undefined)window.clearTimeout(this.timer);
   this.timer=undefined;
 }
}
