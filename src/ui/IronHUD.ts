import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { COLOSSUS_COMMANDS, PART_NAMES, PARTS, type ColossusCommand } from '../sim/Colossus';
import type { Match } from '../sim/Match';
import { ironTarget } from '../sim/Modes';
import { ironSeal, sectorOrders } from './IronBrief';
import { ReachAlerts } from './ReachAlerts';
import { ReachTurretHUD } from './ReachTurretHUD';

const symbols:Record<ColossusCommand,string>={
  advance:'M3 17 12 8l9 9M3 10l9-8 9 8M12 8v14',
  hold:'M7 21V6a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0l-2 8-4 4H9L2 13q-1-5 5 1',
  pickup:'M2 16h4l4 4h9l4-7-7 3h-6M12 13V2M7 7l5-5 5 5',
  evac:'M2 12 12 2l10 10-10 10zM12 8v8M8 12h8',
  crossing:'M1 18h22M4 22V6m16 16V6M1 8q11 14 22 0M9 14v4m6-4v4',
  lift:'M2 20h20M4 15l8-8 8 8M4 10l8-8 8 8',
  clear:'m4 20 13-13m-9-1 5-4 9 9-4 5zM3 17l4 4',
  breach:'M2 21V5h5v4h3m5 0h2V5h5v16h-7l2-5-4-2-2-4 2-8M2 21h7l2-5-4-2',
  cover:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM12 7v10',
  ramp:'M2 18h20V5zM8 15v3m6-7v7',
  repair:'M15 3a6 6 0 0 0-7 8l-6 7 4 4 7-7a6 6 0 0 0 8-7l-5 4-4-4z',
  regroup:'M2 8V2h6m8 0h6v6m0 8v6h-6m-8 0H2v-6M2 2l6 6m14-6-6 6M2 22l6-6m14 6-6-6',
  follow:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-6 9v-2q6-9 12 0v2zM15 10h8l-4-4m4 4-4 4',
  sabotage:'M14 2 4 14h7l-1 8 10-13h-7z',
};

const label:Record<ColossusCommand,string>={
  advance:'Advance', hold:'Hold', pickup:'Pickup', evac:'Rescue', crossing:'Bridge', lift:'Lift', clear:'Clear',
  breach:'Breach', cover:'Cover', ramp:'Ramp', repair:'Repair', regroup:'Regroup', follow:'Follow', sabotage:'Disrupt'
};
const ring:ColossusCommand[]=['advance','pickup','lift','crossing','clear','breach','ramp','evac','repair','cover','regroup','follow','hold','sabotage'];
const TAU=Math.PI*2;
const text=(element:Element,value:string)=>{if(element.textContent!==value)element.textContent=value;};

export class IronHUD {
  private alerts?:ReachAlerts;
  private turrets?:ReachTurretHUD;
  private status=document.createElement('div');
  private overlay=document.createElement('div');
  private control=document.createElement('button');
  private commands:ColossusCommand[];
  private buttons:HTMLButtonElement[];
  private tick=0;
  private selected=-1;
  private x=0;
  private y=0;
  private touchOpen=false;
  get open(){return !this.overlay.hidden;}
  constructor(private game:Game,private m:Match){
    const sim=m.colossus!;
    const team=m.player.team;
    this.commands=ring.filter(k=>k==='sabotage'?!!sim.unit(1-team):!!sim.unit(team));
    this.status.id='ironStatus';
    if(sim.assault)this.status.className='assault';
    this.status.innerHTML=`<div>${ironSeal}<span><small></small><strong></strong></span><b></b></div>
      <div class="ironParts">${PARTS.map(k=>`<i title="${PART_NAMES[k]}"></i>`).join('')}</div>
      <p></p><small></small><div class="ironProgress"><i></i></div>`;
    document.getElementById('hud')!.append(this.status);
    if(sim.assault){
      this.alerts=new ReachAlerts(game,m);
      this.turrets=new ReachTurretHUD(game,m);
    }
    this.overlay.id='ironWheel';
    this.overlay.hidden=true;
    this.overlay.innerHTML=`<div class="ironDial" role="group" aria-label="Colossus commands">
      <div class="ironCenter">${ironSeal}<strong></strong><span></span><small></small></div>
      ${this.commands.map((k,i)=>{
        const a=i*TAU/this.commands.length;
        return `<button data-iron="${k}" style="left:${50+40*Math.sin(a)}%;top:${50-40*Math.cos(a)}%">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${symbols[k]}"/></svg>${label[k]}</button>`;
      }).join('')}
      <i class="ironCursor"></i></div>`;
    this.buttons=Array.from(this.overlay.querySelectorAll('button'));
    this.control.id='ironTouch';
    this.control.textContent=sim.unit(team)?'Colossus':'Disrupt';
    this.control.hidden=true;
    this.control.onclick=()=>{this.touchOpen=true;this.show();};
    this.overlay.onclick=e=>{
      if(!this.touchOpen)return;
      const button=(e.target as HTMLElement).closest('button');
      this.selected=button?this.buttons.indexOf(button):-1;
      this.close(true);
    };
    document.body.append(this.control,this.overlay);
    this.refresh();
  }
  private refresh(){
    const m=this.m,p=m.player,sim=m.colossus!,u=sim.unit(p.team)??sim.units[0];
    const foe=u.team!==p.team;
    const parts=this.status.querySelector('.ironParts')!;
    let damaged='';
    for(const [i,k] of PARTS.entries()){
      const hp=u.hp[k];
      (parts.children[i] as HTMLElement).style.background=hp<20?'var(--enemy)':hp<60?'var(--amber)':foe?'#d48c78':'#95dbc8';
      if(hp<60)damaged+=(damaged?', ':'')+PART_NAMES[k]+' '+Math.round(hp)+'%';
    }
    const target=m.objectives[ironTarget(m,p.team)];
    const boarding=u.trip && u.trip.requested===p && !sim.riding(p) && (u.trip.phase==='board'||u.trip.phase==='lower');
    const assault=sim.assault,c=assault?.chains;
    const state=assault?.complete?'Wheel fitted':c?.phase==='lost'?'Wheel lost':
      c?.phase==='slipping'?'Wheel slipping':c?.phase==='snared'?'Chain attached':
      boarding?'Stay by the hand':u.state+(u.progress>0?' '+Math.floor(u.progress*100)+'%':'');
    const dist=Math.round(p.pos.distanceTo(u.pos));
    const key=keyName(this.game.settings.data.binds.Comma||'Comma');
    const hint=this.game.input.touchMode?'':(key===','?'Hold Comma':'Hold '+key)+' for orders';
    const thing=sim.riding(p)?'Aboard':dist+' m';
    const onDeck=sim.platforms.riders.get(p)?.surface==='deck';
    text(this.status.querySelector('small')!, (foe?'Enemy Colossus':'Iron Colossus')+' · '+thing);
    text(this.status.querySelector('strong')!,state);
    text(this.status.querySelector('b')!,'ϟ '+Math.ceil(u.power));
    const chained=c && (c.phase==='snared'||c.phase==='slipping'||c.phase==='warning');
    let detail=target?sim.ready(p.team,target.idx)?'Secure '+target.def.name:sectorOrders[target.idx]:'Advance complete';
    if(u.trip?.phase==='board' && !sim.riding(p))detail='Board the lowered palm';
    if(onDeck)detail='Forward towers · Ward pulse';
    if(damaged)detail=damaged;
    if(foe)detail='Disrupt power within 34 m';
    if(assault){
      if(!u.active)detail='Hold A to wake the Colossus';
      if(onDeck && (!damaged||chained)){
        const ready=sim.wardReadyIn(u);
        const ward=ready<=0?'Ward ready':Number.isFinite(ready)?'Ward in '+Math.ceil(ready)+'s':'Ward offline';
        detail=ward+(chained&&c.stage==='C'?' · Shared pulse':' · Forward towers');
      }else if(chained)detail=sim.riding(p)?'Break the glowing lock':'Levers release the chains';
      if(assault.holding&&!chained)detail=assault.complete?'Valley safe':'Defend the spillway';
    }
    text(this.status.querySelector('p')!,detail);
    text(this.status.querySelector(':scope > small')!,sim.assault&&!u.active?'':hint);
    (this.status.querySelector('.ironProgress i') as HTMLElement).style.width=(100*u.progress)+'%';
    if(!this.open)return;
    for(const [i,button] of this.buttons.entries()){
      const cmd=this.commands[i];
      button.classList.toggle('locked',!sim.available(p,cmd));
      button.classList.toggle('selected',i===this.selected);
    }
    const cmd=this.commands[this.selected];
    const name=COLOSSUS_COMMANDS.find(c=>c.id===cmd)?.label;
    const warning=PARTS.filter(k=>u.hp[k]<99).sort((a,b)=>u.hp[a]-u.hp[b])[0];
    text(this.overlay.querySelector('strong')!,name??(foe?'Enemy Colossus':'Iron Colossus'));
    text(this.overlay.querySelector('.ironCenter span')!,cmd?sim.reason(p,cmd)||'Release to confirm':
      this.touchOpen?'Tap an order or the center to cancel':'Move to an order and release');
    text(this.overlay.querySelector('small')!,warning?PART_NAMES[warning]+' · '+Math.round(u.hp[warning])+'%':state);
  }
  private show(){
    this.x=this.y=0;
    this.selected=-1;
    this.overlay.hidden=false;
    this.refresh();
  }
  close(apply=false){
    if(apply && this.selected>=0)this.m.colossus!.command(this.m.player,this.commands[this.selected]);
    this.touchOpen=false;
    this.overlay.hidden=true;
    this.selected=-1;
  }
  /** Same hold, steer and release convention as the infantry order wheel. */
  input(){
    const g=this.game, inp=g.input,p=this.m.player;
    const assault=this.m.colossus?.assault;
    const active=inp.active && g.state==='playing' && !g.ui.mapOpen && !g.ui.scoreOpen &&
      !p.vehicle && p.state!=='dead' && !g.pc?.build.open && !g.ui.radialOpen &&
      !assault?.complete && !assault?.turrets.seated && assault?.chains.phase!=='lost';
    this.control.hidden=!active || !inp.touchMode;
    if(!active){if(this.open)this.close();return false;}
    if(inp.down('Comma') && !this.open)this.show();
    if(!this.open)return false;
    if(this.touchOpen)return true;
    this.x+=inp.mouseDX;this.y+=inp.mouseDY;
    const r=Math.hypot(this.x,this.y);
    if(r>116){this.x*=116/r;this.y*=116/r;}
    const cursor=this.overlay.querySelector('.ironCursor') as HTMLElement;
    cursor.style.transform='translate('+this.x+'px,'+this.y+'px)';
    const n=this.commands.length;
    const index=r<20?-1:Math.round((Math.atan2(this.x,-this.y)/TAU+1)*n)%n;
    if(index!==this.selected){this.selected=index;this.refresh();}
    if(!inp.down('Comma'))this.close(true);
    return true;
  }
  report(text:string){
    const crew=this.alerts && /^(Nell|Rivet) · (.+)$/.exec(text);
    return crew && this.alerts?.audio.speak(this.game,crew[2],crew[1]==='Nell');
  }
  update(dt:number){
    this.turrets?.update(dt,this.open);
    if(this.game.state!=='playing'){
      this.alerts?.audio.silence();
      if(this.open)this.close();
      this.control.hidden=true;
      return;
    }
    this.tick-=dt;
    this.alerts?.update(this.open);
    if(this.tick<=0){this.refresh();this.tick=.12;}
  }
  dispose(){
    this.turrets?.dispose();
    this.alerts?.dispose();
    this.overlay.remove();this.control.remove();this.status.remove();
  }
}

export function ironPins(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Y:(z:number)=>number,u:number,mini=false){
  ctx.save();
  const sim=m.colossus!;
  const scale=mini?1:Math.max(.78,u);
  ctx.lineWidth=1.8*scale;
  for(const unit of sim.units){
    const x=X(unit.pos.x),y=Y(unit.pos.z);
    const own=unit.team===m.player.team;
    ctx.strokeStyle=own?'#ffce7a':'#fe8068';
    if(own && !mini){
      ctx.setLineDash([5*scale,4*scale]);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X(unit.destination.x),Y(unit.destination.z));ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle='#151d23';
    ctx.beginPath();ctx.moveTo(0,9);ctx.lineTo(-8,2);ctx.lineTo(-8,-8);ctx.lineTo(0,-5);ctx.lineTo(8,-8);ctx.lineTo(8,2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-5,-2);ctx.lineTo(-2,0);ctx.moveTo(5,-2);ctx.lineTo(2,0);ctx.stroke();
    if(!mini){
      const title=unit.state+'  ·  '+(m.objectives[unit.target]?.def.id??'');
      ctx.font='bold 11px Bahnschrift, sans-serif';
      const w=ctx.measureText(title).width;
      ctx.fillRect(-w/2-5,-37,w+10,17);
      ctx.fillStyle=ctx.strokeStyle;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,0,-28);
    }
    ctx.restore();
  }
  ctx.restore();
}
