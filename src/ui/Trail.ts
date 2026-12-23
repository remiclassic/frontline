import type { Match } from '../sim/Match';

type Point = {x:number;z:number};
type Stop = Point & {name:string};

/** Offer only locations the player already knows. Never use an AI's private target. */
export function nextLandmark(m:Match, from:Point):Stop | undefined {
  const team=m.player.team;
  const candidates=m.objectives.filter(o=>m.known(o,team) && Math.hypot(o.def.x-from.x,o.def.z-from.z)>12);
  const targets=candidates.filter(o=>o.owner!==team && m.mode.canCapture(m,o,team));
  const choices=targets.length ? targets : candidates.filter(o=>o.owner===team);
  const distance=(o:typeof choices[number])=>Math.hypot(o.def.x-from.x,o.def.z-from.z);
  return choices.sort((a,b)=>distance(a)-distance(b))[0]?.def;
}

/** Personal route drawn on the maps. Planning never moves the player or issues squad orders. */
export class WalkingTrail {
  target?:Stop;
  path:number[]=[];
  distance=0;
  private team=-1;
  private nextCheck=0;
  private lastX=Infinity;
  private lastZ=Infinity;

  clear() {
    this.target=undefined;
    this.path=[];
    this.distance=0;
  }
  set(team:number, stop:Stop) {
    this.clear();
    this.team=team;
    this.target=stop;
    this.lastX=Infinity;
    this.nextCheck=0;
  }
  update(m:Match, from:Point, preview=false) {
    const stop=this.target;
    if (!stop) return;
    if (this.team!==m.player.team || Math.hypot(stop.x-from.x,stop.z-from.z)<8) {
      this.clear();
      return;
    }
    // Recheck gates and bridge closures even if the player stands still.
    const moved=Math.hypot(from.x-this.lastX,from.z-this.lastZ);
    const n=this.path.length;
    if(n>=4 && Math.hypot(this.path[n-2]-from.x,this.path[n-1]-from.z)<8) {
      this.clear();
      return;
    }
    if (m.time<this.nextCheck && moved<(preview ? .1 : 8)) return;
    this.lastX=from.x;
    this.lastZ=from.z;
    this.nextCheck=m.time+2;
    const route=m.nav.walkingRoute(from.x,from.z,stop.x,stop.z);
    this.path=route.length?[from.x,from.z,...route]:[];
    if (route.length && Math.hypot(route[route.length-2]-from.x,route[route.length-1]-from.z)<8) {
      this.clear();
      return;
    }
    this.distance=0;
    for(let i=2;i<this.path.length;i+=2)
      this.distance+=Math.hypot(this.path[i]-this.path[i-2],this.path[i+1]-this.path[i-1]);
  }
  label(){
    return this.path.length ? Math.round(this.distance)+' m · '+this.target?.name : 'No clear path';
  }
}

export function drawTrail(ctx:CanvasRenderingContext2D,path:number[],X:(x:number)=>number,Z:(z:number)=>number,u=1){
  if(path.length<4)return;
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(X(path[0]),Z(path[1]));
  for(let i=2;i<path.length;i+=2)ctx.lineTo(X(path[i]),Z(path[i+1]));
  ctx.lineWidth=6*u;
  ctx.strokeStyle='#251906dd';
  ctx.stroke();
  ctx.setLineDash([7*u,5*u]);
  ctx.lineWidth=3.3*u;
  ctx.strokeStyle='#ffda6d';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(X(path[path.length-2]),Z(path[path.length-1]),6*u,0,Math.PI*2);
  ctx.fillStyle='#36291d';
  ctx.fill();ctx.stroke();
  ctx.restore();
}
