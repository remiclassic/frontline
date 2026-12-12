import type { Match } from '../sim/Match';
import { MAP_HALF } from '../world/Layout';

export const replayKey='frontline.replay.seconds';
export function replaySeconds(){
  try{const n=Number(localStorage.getItem(replayKey));if([30,90,180].includes(n))return n;}catch{/* session default */}
  return 90;
}
type Frame={event?:string;time:number;points:Int16Array;tickets:number[]};
export class Highlights {
  frames:Frame[]=[];
  private limit=replaySeconds()*2;
  private owners:number[]=[];
  private cursor=0;
  private last=-1;
  private playing=true;
  private next=0;
  clear(){this.limit=replaySeconds()*2;this.owners=[];this.frames=[];this.next=0;this.cursor=0;this.last=-1;this.playing=false;}
  record(m:Match){
    if(m.time<this.next)return;
    this.next=m.time+0.5;
    const points:number[]=[];
    const add=(x:number,z:number,team:number,type:number)=>{
      if(points.length<256*4)points.push(Math.round(x),Math.round(z),team<0?2:team===m.player.team?0:1,type);
    };
    for(const o of m.objectives)add(o.def.x,o.def.z,o.owner,2);
    for(const v of m.vehicles)if(v.alive)add(v.pos.x,v.pos.z,v.team,m.player.vehicle===v?4:1);
    for(const s of m.soldiers)if(s.state==='alive'&&!s.vehicle)add(s.pos.x,s.pos.z,s.team,s.isPlayer?3:0);
    const changes:string[]=[];
    for(const [i,o] of m.objectives.entries()){
      if(this.owners[i]!==undefined&&this.owners[i]!==o.owner){
        changes.push(String.fromCharCode(65+i)+' · '+(o.owner<0?'Neutral':o.owner===m.player.team?'Allies':'Rivals'));
      }
      this.owners[i]=o.owner;
    }
    if(this.frames.length>=this.limit)this.frames.shift();
    this.frames.push({event:changes.join(', ')||undefined,time:m.time,points:Int16Array.from(points),tickets:[m.player.team,1-m.player.team].map(t=>Math.ceil(m.tickets[t]))});
  }
  open(box:HTMLElement){
    this.cursor=0;this.last=-1;this.playing=true;
    box.innerHTML+=`<canvas width="600" height="600" style="display:block;width:min(100%,51vh);margin:auto"></canvas>
      <div class="realmRow"><button class="btn">Pause</button><select aria-label="Replay speed"><option>1</option><option>2</option><option>4</option></select>×
      <input aria-label="Seek" type="range" min="0" max="${this.frames.length-1}" value="0"><output></output></div>
      <div class="replayEvents"></div>
      <small>Map samples only · Blue allies · Red rivals · White player · Squares are vehicles · Rings are objectives</small>`;
    const events=box.querySelector<HTMLElement>('.replayEvents')!;
    const seek=box.querySelector('input')!;
    for(const [i,f] of this.frames.entries()){
      if(!f.event)continue;
      const button=document.createElement('button');
      button.className='chip';
      button.textContent=Math.floor(f.time/60)+':'+String(Math.floor(f.time%60)).padStart(2,'0')+' · '+f.event;
      button.onclick=()=>{seek.value=String(i);seek.dispatchEvent(new Event('input'));};
      events.append(button);
    }
    const pause=box.querySelector<HTMLButtonElement>('.realmRow button')!;
    pause.onclick=()=>{
      if(this.cursor>=this.frames.length-1)this.cursor=0;
      this.playing=!this.playing;pause.textContent=this.playing?'Pause':'Play';
    };
    box.querySelector('input')!.oninput=e=>{this.cursor=+(e.target as HTMLInputElement).value;this.playing=false;pause.textContent=this.cursor===this.frames.length-1?'Replay':'Play';};
  }
  draw(box:HTMLElement,base:HTMLCanvasElement,dt:number){
    if(!this.frames.length||(!this.playing&&this.cursor===this.last))return;
    if(this.playing){
      // Use recorded game timestamps, including slow frames and interruptions.
      let elapsed=dt*Number(box.querySelector('select')!.value);
      while(this.cursor<this.frames.length-1&&elapsed>0){
        const i=Math.floor(this.cursor), span=Math.max(0.001,this.frames[i+1].time-this.frames[i].time);
        const left=(i+1-this.cursor)*span;
        if(elapsed<left){this.cursor+=elapsed/span;break;}
        this.cursor=i+1;elapsed-=left;
      }
    }
    if(this.cursor>=this.frames.length-1){
      this.cursor=this.frames.length-1;this.playing=false;
      box.querySelector('.realmRow button')!.textContent='Replay';
    }
    const index=Math.floor(this.cursor);
    if(index===this.last)return;
    this.last=index;
    const f=this.frames[index],ctx=box.querySelector('canvas')!.getContext('2d')!,p=f.points;
    box.querySelector('input')!.value=String(index);
    box.querySelector('output')!.textContent=Math.floor(f.time/60)+':'+String(Math.floor(f.time%60)).padStart(2,'0')+' · '+f.tickets.map(n=>Number.isFinite(n)?n:'∞').join(' – ');
    ctx.drawImage(base,0,0,600,600);
    ctx.fillStyle='#12151170';ctx.fillRect(0,0,600,600);
    for(let i=0;i<p.length;i+=4){
      const x=300+300*p[i]/MAP_HALF,y=300+300*p[i+1]/MAP_HALF,t=p[i+3];
      ctx.fillStyle=ctx.strokeStyle=t>=3?'white':['#67caff','#ff6859','#f3d798'][p[i+2]];
      if(t===1||t===4)ctx.fillRect(x-6,y-6,12,12);
      else{
        ctx.beginPath();ctx.arc(x,y,t===2?16:t===3?8:4,0,2*Math.PI);
        if(t===2){ctx.lineWidth=4;ctx.stroke();}else ctx.fill();
      }
    }
  }
}
