import {catalog,type Kind,type Trait} from './Traits';

type Fuel={x:number,z:number,fire:number,used:boolean,neighbours:number[]};
/** One small, designated patch. No queries over scenery or the global terrain. */
export class FirePatch {
 readonly objects:Fuel[]=[];
 private ticks=0;
 private elapsed=0;
 burning=0;
 rain=false;
 constructor(private notify:(x:number,z:number)=>void,private budget=12){}
 register(kind:Kind,x:number,z:number){
   if(!(catalog[kind] as Trait[]).includes('flammable')||this.objects.length>=64)return;
   const neighbours:number[]=[];
   this.objects.forEach((q,i)=>{
     if(Math.hypot(x-q.x,z-q.z)<=1.45){neighbours.push(i);q.neighbours.push(this.objects.length);}
   });
   this.objects.push({x,z,fire:0,used:false,neighbours});
 }
 light(){
   if(this.rain||this.burning||!this.objects.length)return false;
   for(const q of this.objects)q.used=false;
   this.ignite(this.objects[0]);return true;
 }
 private ignite(q:Fuel){
   if(q.used||q.fire||this.burning>=this.budget)return;
   q.fire=this.ticks+90;this.burning++;this.notify(q.x,q.z);
 }
 advance(dt:number){
   if(!this.burning)return;
   if(this.rain){
     for(const q of this.objects)q.fire=0;
     this.burning=0;this.elapsed=0;return;
   }
   this.elapsed+=Math.min(dt,.25);
   while(this.elapsed>=.05){
     this.elapsed-=.05;this.ticks++;
     for(const q of this.objects)if(q.fire){
       if(this.ticks>=q.fire){q.used=true;q.fire=0;this.burning--;}
       else if(q.fire-this.ticks===66)for(const i of q.neighbours)this.ignite(this.objects[i]);
     }
   }
 }
}
