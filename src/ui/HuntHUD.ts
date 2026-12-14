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
  private objectives=document.createElement('div');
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
    this.root.append(head,bar,parts,this.objectives,this.status);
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
    const v=h.valley;
    if(v&&!m.over&&h.hp){
      const leaders=v.leaders.filter(a=>a.hp).length,caves=v.caves.filter(a=>a.hp).length;
      this.objectives.style.textAlign='center';
      const packs=leaders?`Hunt ${leaders} leader${leaders===1?'':'s'}`:'Leaders down';
      const dens=caves?`Shoot ${caves} cave mouth${caves===1?'':'s'}`:'Caves sealed';
      this.objectives.textContent=leaders||caves?packs+' · '+dens:'Herd thinned';
      if(!h.engaged){
        this.status.textContent='Big Valley · Tracks near '+m.gridRef(h.pos.x,h.pos.z);
        return;
      }
      if(h.state==='stagger'){
        this.status.className='';
        this.status.textContent=(v.trapped?'Bogged down':'Stunned')+' · Attack now!';
        return;
      }
      this.status.className=h.state==='windup'||h.state==='attack'?'warning':'';
      this.status.textContent=dir+(h.state==='windup'||h.state==='attack'?'Charge · Dodge beside a boulder!':'Deflecting · Lure him into rock or mud');
      return;
    }
    this.objectives.textContent='';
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

export function valleyPins(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Y:(z:number)=>number,size:number,k:number){
  const v=m.hunt!.valley!;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip();
  for(const q of v.bogs){
    ctx.fillStyle='#44552cce';ctx.strokeStyle='#bfbb73';
    ctx.beginPath();ctx.arc(X(q.x),Y(q.z),13*k,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  ctx.fillStyle='#eee0bd';
  for(const q of v.rocks)ctx.fillRect(X(q.x)-1.5,Y(q.z)-1.5,3,3);
  for(const a of [...v.caves,...v.leaders]){
    if(!a.hp)continue;
    const x=X(a.pos.x),y=Y(a.pos.z);
    ctx.fillStyle=a.cave?'#392519':'#ac3021';ctx.strokeStyle='#ffe2a6';ctx.lineWidth=1.5;
    ctx.beginPath();
    if(a.cave){ctx.arc(x,y,6,Math.PI,Math.PI*2);ctx.lineTo(x+6,y+3);ctx.lineTo(x-6,y+3);}
    else {ctx.moveTo(x-7,y-5);ctx.lineTo(x-3,y-1);ctx.lineTo(x,y-7);ctx.lineTo(x+3,y-1);ctx.lineTo(x+7,y-5);ctx.lineTo(x+5,y+4);ctx.lineTo(x-5,y+4);}
    ctx.closePath();ctx.fill();ctx.stroke();
  }
  ctx.restore();
}
