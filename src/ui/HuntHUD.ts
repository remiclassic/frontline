import type { Match } from '../sim/Match';
import { BEASTS } from '../core/Hunts';
import { angleDiff, yawTo } from '../core/math';
import { huntSeal } from './HuntsUI';

const warnings={
  charge:'Charge · Move aside',sweep:'Tusk sweep · Back away',
  pounce:'Leap · Leave the circle',frost:'Frost breath · Move aside',
  slam:'Slam · Leave the circle',quake:'Quake · Jump the wave',
};
const actions={
  roam:'Roaming',rest:'Sleeping',feed:'Feeding',pursue:'Pursuing',recover:'Recovering',
  stagger:'Staggered · Plate exposed',retreat:'Retreating · Follow the trail',
  fallen:'Approach to harvest',
};
export class HuntHUD {
  private root=document.createElement('div');
  private label=document.createElement('strong');
  private clock=document.createElement('span');
  private health=document.createElement('i');
  private status=document.createElement('div');
  private plates:HTMLElement[]=[];
  constructor(){
    this.root.id='huntHud';
    const head=document.createElement('div'),bar=document.createElement('div'),parts=document.createElement('div');
    bar.className='huntHealth';parts.className='huntArmor';
    head.innerHTML=huntSeal;
    head.append(this.label,this.clock);
    bar.append(this.health);
    for(let i=0;i<3;i++){
      const plate=document.createElement('span');
      this.plates.push(plate);
      parts.append(plate);
    }
    this.root.append(head,bar,parts,this.status);
    document.getElementById('hud')!.append(this.root);
  }
  dispose(){this.root.remove();}
  draw(m:Match,yaw:number){
    const h=m.hunt!,b=BEASTS[h.id];
    const dx=h.pos.x-m.player.pos.x,dz=h.pos.z-m.player.pos.z;
    const bearing=angleDiff(yaw,yawTo(dx,dz));
    const dir=Math.abs(bearing)<.35?'':Math.abs(bearing)>2.75?'↓ ':bearing>0?'← ':'→ ';
    const t=Math.max(0,Math.ceil(m.duration-m.time));
    this.label.textContent=b.name;
    this.clock.textContent=`Phase ${['','I','II','III'][h.phase]}  ·  ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;
    this.health.style.width=100*h.hp/h.maxHp+'%';
    this.plates.forEach((el,i)=>{
      const hp=h.armor[i];
      el.textContent=(hp?'':'✓ ')+b.parts[i];
      el.classList.toggle('broken',!hp);
      el.style.setProperty('--strength',100*hp+'%');
    });
    const warn=h.state==='windup'||h.state==='attack';
    const state=h.state==='windup'||h.state==='attack'?warnings[h.attack]:actions[h.state];
    this.status.className=warn?'warning':'';
    this.status.textContent=m.over?m.endReason:dir+Math.round(Math.hypot(dx,dz))+' m  ·  '+
      (h.canHarvest()?'Harvest materials':h.state==='fallen'?state:!h.engaged?'Track the beast · '+state:state);
  }
}

export function huntPin(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,fallen:boolean){
  ctx.save();
  ctx.translate(x,y);ctx.scale(size,size);
  ctx.strokeStyle='#ffe0a2';ctx.lineWidth=1.5;
  ctx.fillStyle=fallen?'#356445':'#922e24';
  ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(9,-4);ctx.lineTo(8,4);ctx.lineTo(0,10);
  ctx.lineTo(-8,4);ctx.lineTo(-9,-4);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffe5bd';
  for(const [dx,dy,r] of [[0,2,3],[-4,-1,1.25],[-1.5,-4,1.25],[1.5,-4,1.25],[4,-1,1.25]]){
    ctx.beginPath();ctx.arc(dx,dy,r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
