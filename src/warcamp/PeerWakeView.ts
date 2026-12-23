import type {Game} from '../Game';
import {DEFAULT_LOOK} from '../core/Career';
import {BlackwakePlay} from '../render/BlackwakePlay';
import type {PeerWake} from './PeerWake';

export class PeerWakeView {
  private hud=document.createElement('div');
  private play=new BlackwakePlay('medic',DEFAULT_LOOK,false);
  private events=new AbortController();
  private keys=new Set<string>();
  private yaw=0;
  private pitch=-.1;
  private next=0;
  private left=false;
  private status=document.createElement('output');
  constructor(private g:Game,public wake:PeerWake,private send:(c:number[])=>void,leave:()=>void){
    const {signal}=this.events;
    g.input.unlock();
    this.hud.style.cssText='position:fixed;inset:0;z-index:9999;pointer-events:auto;touch-action:none;text-align:center;color:white;font:600 15px system-ui;text-shadow:0 1px 3px black';
    this.hud.innerHTML='<div style="position:absolute;top:48%;width:100%">+</div>';
    this.status.style.cssText='display:block;background:#0b111dc9;padding:10px;white-space:pre-line';
    this.hud.append(this.status);
    document.body.append(this.hud);
    const exit=()=>{if(!this.left){this.left=true;leave();}};
    const bar=document.createElement('div');
    bar.style.cssText='position:absolute;bottom:4%;width:100%;display:flex;justify-content:center;flex-wrap:wrap;gap:5px';
    this.hud.append(bar);
    for(const [label,k] of [['←','KeyA'],['↑','KeyW'],['↓','KeyS'],['→','KeyD'],['Fire · Space','Space'],['Use · E','KeyE'],['Skill · Q','KeyQ'],['Dodge · R','KeyR'],['Return to Warcamp','Escape']]){
      const button=document.createElement('button');button.textContent=label;
      button.style.cssText='padding:12px;color:white;background:#102031d9;border:1px solid #c4a66a;border-radius:6px;touch-action:none;user-select:none';
      bar.append(button);
      if(k==='Escape'){button.onclick=exit;continue;}
      button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);this.keys.add(k);};
      button.onlostpointercapture=()=>this.keys.delete(k);
    }
    const change=(e:KeyboardEvent)=>{
      if(e.code==='F9')return;
      e.stopImmediatePropagation();
      if(e.code==='Escape'&&e.type==='keydown')exit();
      if(e.type==='keydown')this.keys.add(e.code);else this.keys.delete(e.code);
    };
    window.addEventListener('keydown',change,{capture:true,signal});
    window.addEventListener('keyup',change,{capture:true,signal});
    window.addEventListener('blur',()=>this.keys.clear(),{signal});
    this.hud.onpointermove=e=>{
      if(e.buttons!==1||e.target instanceof HTMLButtonElement)return;
      this.yaw-=e.movementX*.006;
      this.pitch=Math.max(-1.3,Math.min(1.3,this.pitch-e.movementY*.006));
    };
  }
  frame(dt:number){
    const r=this.wake.run,companion=this.wake.companion;
    const k=(s:string)=>Number(this.keys.has(s));
    this.yaw+=dt*2.2*(k('ArrowLeft')-k('ArrowRight'));
    const right=k('KeyD')-k('KeyA'),forward=k('KeyW')-k('KeyS'),c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    if(performance.now()>=this.next){
      this.next=performance.now()+40;
      const bits=k('Space')+2*k('KeyE')+4*k('KeyQ')+8*k('KeyR')+16*k('ShiftLeft');
      this.send([c*right-s*forward,-s*right-c*forward,this.yaw,this.pitch,bits,0,0,0]);
    }
    const following=companion&&(r.captive||!r.ally.hp);
    const role=companion?'Companion':'Captain';
    const help=following?r.allyStatus:companion?'Fire targets nearby enemies. Use near Captain to heal and resupply.':r.prompt||r.hint;
    this.status.textContent='Blackwake · '+role+' · Captain '+Math.ceil(r.hero.hp)+' HP · Companion '+Math.ceil(r.ally.hp)+' HP · Drag to look\n'+
      (r.finished?'Expedition complete':r.dead?'Restarting checkpoint…':r.objective+' · '+(r.message||help));
    this.play.render(this.g.gr,r,dt,{yaw:this.yaw,pitch:this.pitch,third:false,right:true,ads:false,fov:80},companion&&!following);
  }
  dispose(){this.events.abort();this.hud.remove();this.play.dispose();}
}
