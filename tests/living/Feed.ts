import {patchRows,createDecoder} from '../../server/live/delta.mjs';
import {Field} from './Field';

// Ordered channel per peer. Pose rows share the live transport's delta codec.
// Full precision and velocities belong in trusted host checkpoints only.
type Row=unknown[];
type Frame={t:'state',serial:number,base:number,players?:Row[],changes?:Row[]};
export class Feed {
 private previous?:Row[];
 private serial=0;
 frame(f:Field,full=false):Frame|undefined{
   const rows:Row[]=[['weather',f.hour,f.rain,...f.disabled]];
   for(const [id,p] of f.players)rows.push(['seat/'+id,{...p}]);
   for(const b of f.objects){
     const moving=b.y>0||b.vx||b.vz;
     const prev=this.previous?.[rows.length];
     const old=prev?.[0]===b.id?prev:undefined;
     // Keep the launch origin stable until the correction at rest.
     rows.push([b.id,b.kind,moving&&old?old[2]:b.x,moving&&old?old[3]:b.z,b.owner,b.used,b.hidden,b.mode,!!b.fire,b.trust]);
   }
   const changes=full?null:patchRows(this.previous,rows,true);
   if(changes&&!changes.length)return;
   this.previous=rows;
   return {t:'state',base:this.serial,serial:++this.serial,...(changes?{changes}:{players:rows})};
 }
}
export const receiver=()=>{
 const decode=createDecoder();
 return (packet:Frame)=>decode(packet).players!;
};
