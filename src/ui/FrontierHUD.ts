import { cargoMass, GOODS } from '../core/FrontierGoods';
import { reliefTarget } from '../core/FrontierCommission';
import { angleDiff, yawTo } from '../core/math';
import type { Match } from '../sim/Match';
import type { Frontier, FrontierSite } from '../sim/Frontier';
import { EXITS, PHASES } from '../sim/FrontierRules';
import { manifest } from './FrontierPanel';
import { huntPin } from './HuntHUD';

const direction=(yaw:number,dx:number,dz:number)=>{
  const a=angleDiff(yaw,yawTo(dx,dz));
  return Math.abs(a)<.36?'↑':Math.abs(a)>2.55?'↓':a>0?'←':'→';
};
const warning:Record<string,string>={charge:'Dodge sideways',sweep:'Back away',pounce:'Leave the circle',frost:'Dodge sideways',slam:'Clear the impact',quake:'Jump the wave'};
function guide(f:Frontier){
  const s=f.m.player,free=f.capacity(s)-cargoMass(f.cargo(s));
  let next:FrontierSite|undefined,best=Infinity;
  for(const q of f.sites){
    if(!q.count||GOODS[q.good].kg>free)continue;
    const d=s.dist2(q)/(q.good==='heart'?64:f.priority(q,s.team)?9:1);
    if(d<best){next=q;best=d;}
  }
  return next;
}
function set(el:HTMLElement,value:string){if(el.textContent!==value)el.textContent=value;}

export class FrontierHUD {
  private root=document.createElement('div');
  private phase=document.createElement('div');
  private cargo=document.createElement('b');
  private route=document.createElement('div');
  private bar=document.createElement('i');
  private danger=document.createElement('span');
  private board=document.createElement('section');
  private discovery=document.createElement('div');
  private last='';
  constructor(){
    this.root.id='wfHud';
    this.danger.id='wfWarning';
    this.root.append(this.phase,this.cargo,this.route,this.discovery,this.bar);
    document.getElementById('hud')!.append(this.root,this.danger);
    this.board.id='wfBoard';
    document.querySelector('#mapOverlay .map-side h3')!.after(this.board);
  }
  dispose(){this.root.remove();this.danger.remove();this.board.remove();}
  draw(m:Match,yaw:number,map:boolean){
    const f=m.frontier!,p=m.player,v=p.vehicle,s=v??p,team=p.team;
    const exit=f.exitFor(team,s.pos),pad=f.atExit(team,s.pos);
    const hold=f.cargo(s),mass=cargoMass(hold),value=f.load(p),q=guide(f);
    const title=pad?.contested?'Rival on pad':PHASES[f.phase];
    set(this.phase,title+' · '+(f.order.mode==='hold'?'Keep '+Math.ceil(f.keeps[team])+'%':m.tickets[team]+' reserves'));
    set(this.cargo,(v?'Hold ':'Pack ')+mass+'/'+f.capacity(s)+' kg  ·  '+(v&&v.driver!==p?f.value(hold)+value:value)+' at risk');
    const target=value||f.evac||!q?exit:q;
    const pos=target.pos,meters=Math.round(pos.distanceTo(s.pos));
    const arrow=direction(yaw,pos.x-s.pos.x,pos.z-s.pos.z);
    const action='good' in target?GOODS[target.good].name:EXITS[target.kind];
    const pct=f.gather||f.progress(p)||(pad&&f.evac?f.boarding:0);
    const label=f.gather?'Gathering':f.progress(p)?'Securing cargo':null;
    const step=pad?.contested?'Clear the pad':label?label+' · '+Math.floor(pct*100)+'%':
      f.evac&&pad?(v&&(v.alt>=1.5||Math.abs(v.speed)>=2)?'Land and stop to board':'Lift in '+Math.ceil((1-f.boarding)*15)+' s'):
      pad&&value&&v?'Stop to unload':pad&&f.personal&&v?'Exit vehicle to call evac':arrow+' '+action+' · '+meters+' m';
    set(this.route,step);
    const trail=f.trail;
    this.discovery.hidden=!trail?.visible;
    if(trail?.visible){
      const t=trail.target,a=direction(yaw,t.x-s.pos.x,t.z-s.pos.z);
      const range=trail.progress>0?Math.floor(100*trail.progress)+'%':Math.round(trail.distance)+' m';
      set(this.discovery,'✧ '+a+' '+trail.label+' · '+range);
    }
    this.root.className=f.evac?'evac':'';
    this.bar.style.width=(pct*100)+'%';

    let message='',nearest=Infinity;
    for(const b of f.wild.beasts){
      const d=p.dist2(b);
      if(!b.hp||d>(b.heavy?80:18)**2)continue;
      const attack=(b.state==='windup'||b.state==='attack')&&(b.prey===p||d<(b.move.radius+4)**2);
      const cost=d+(attack?0:10000);
      if(cost>=nearest||!attack&&!b.heavy&&d>12**2)continue;
      const dir=direction(yaw,b.pos.x-p.pos.x,b.pos.z-p.pos.z);
      nearest=cost;
      message=dir+' '+b.name+' · '+(attack?warning[b.attack]??'Dodge':Math.ceil(b.hp/b.maxHp*100)+'%');
    }
    set(this.danger,message);
    this.danger.className=nearest<10000?'alert':'';
    if(map){
      const c=f.banks[team];
      const html=`<strong>Mission board</strong>
        ${f.order.commission?'<div>⚑ Relief · '+(f.personal>=reliefTarget?'Extract to finish':f.personal+'/'+reliefTarget+' personal value')+'</div>':''}
        ${f.contracts.map((q,i)=>`<div>${i?'◇':'◆'} ${q.title} · ${q.amount(c)>=q.target?'✓':q.amount(c)+'/'+q.target} · ${q.xp} XP</div>`).join('')}
        <p>◆ Caches &nbsp; ↑ Extraction<br>Return with cargo to earn mastery. Press Use after delivery to call the last ride.</p>
        ${trail&&!trail.complete?'<strong>✧ '+trail.t.name+'</strong><p>'+trail.label+' · '+m.gridRef(trail.target.x,trail.target.z)+'</p>':''}
        <strong>In transit</strong><div class="wfLoot">${manifest(f.cargo(p))}${v?manifest(f.cargo(v)):''}${value?'':'Empty'}</div>`;
      if(html!==this.last){this.board.innerHTML=this.last=html;}
    }
  }
  markers(m:Match,fx:(x:number,y:number,z:number,label:string,color:string,edge?:boolean)=>void){
    const f=m.frontier!,p=m.player,exit=f.exitFor(p.team,p.pos),q=guide(f);
    const full=!!f.load(p)||f.evac;
    if(f.trail?.visible&&!f.evac){
      const t=f.trail;
      fx(t.target.x,t.target.y+3.6,t.target.z,'✧ '+(t.distance<20?t.label:t.t.name),'#87efff',true);
    }
    const bearer=f.heartCarrier();
    if(bearer&&bearer!==p&&bearer!==p.vehicle&&!f.evac){
      const {x,y,z}=bearer.pos,ally=bearer.team===p.team;
      fx(x,y+3.7,z,ally?'◆ ESCORT HEART':'◆ INTERCEPT HEART',ally?'#9fffca':'#ff926a',!full);
    }
    if(!f.atExit(p.team,p.vehicle?.pos??p.pos)&&(full||p.dist2(exit)<65**2)){
      const {x,y,z}=exit.pos;
      fx(x,y+4.8,z,'↑ '+EXITS[exit.kind].toUpperCase(),'#9fffca',full);
    }
    if(q&&!f.evac&&(!full||p.dist2(q)<25**2)){
      const {x,y,z}=q.pos;
      if(p.dist2(q)>4**2)fx(x,y+2.8,z,'◆ '+GOODS[q.good].name.toUpperCase(),'#ffda87',!full);
    }
  }
}

export function frontierPins(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Y:(z:number)=>number,u=1,mini=false){
  const f=m.frontier!;
  ctx.save();
  ctx.lineWidth=u*1.4;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='bold '+(10*u)+'px Segoe UI';
  for(const q of f.sites){
    if(!q.count)continue;
    const x=X(q.pos.x),y=Y(q.pos.z),high=GOODS[q.good].value>=150;
    const r=u*(high?7:mini?3.5:4.6);
    ctx.strokeStyle='#372615';ctx.fillStyle=high?'#fff5b3':q.kind==='nest'?'#ff995c':'#ffca64';
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();ctx.stroke();
    if(!mini&&high){ctx.strokeStyle='#18170b';ctx.lineWidth=3*u;ctx.strokeText(GOODS[q.good].name,x,y-14*u);ctx.fillText(GOODS[q.good].name,x,y-14*u);ctx.lineWidth=u*1.4;}
  }
  if(f.trail&&!f.trail.complete&&(!mini||f.trail.visible)){
    const {x,z}=f.trail.target;
    ctx.strokeStyle='#72fffa';ctx.lineWidth=u*2.2;
    ctx.beginPath();ctx.arc(X(x),Y(z),(mini?6:11)*u,0,Math.PI*2);ctx.stroke();
  }
  for(const b of f.wild.beasts)if(b.hp&&(b.heavy||m.player.dist2(b)<45**2)){
    const x=X(b.pos.x),y=Y(b.pos.z);
    if(b.heavy)huntPin(ctx,x,y,u*(mini?.72:1),false);
    else {ctx.fillStyle='#e65139';ctx.beginPath();ctx.arc(x,y,2.25*u,0,6.284);ctx.fill();}
  }
  const bearer=f.heartCarrier();
  if(bearer){
    const {x,z}=bearer.pos;
    ctx.font='bold '+(15*u)+'px Segoe UI';
    ctx.strokeStyle='#26160d';ctx.lineWidth=u*3;
    ctx.fillStyle=bearer.team===m.player.team?'#96ffd2':'#ff8069';
    ctx.strokeText('♥',X(x),Y(z)-10*u);ctx.fillText('♥',X(x),Y(z)-10*u);
    ctx.font='bold '+(10*u)+'px Segoe UI';ctx.lineWidth=u*1.4;
  }
  for(const e of f.exits){
    if(!e.active||e.team!==m.player.team)continue;
    const x=X(e.pos.x),y=Y(e.pos.z);
    ctx.fillStyle='#0b332b';ctx.strokeStyle=e.contested?'#ff8354':'#8bffbd';
    ctx.beginPath();ctx.arc(x,y,(mini?7:10)*u,0,6.284);ctx.fill();ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.fillText('↑',x,y);
    if(!mini){
      ctx.lineWidth=3*u;ctx.strokeStyle='#0b251c';ctx.strokeText(EXITS[e.kind],x,y+17*u);
      ctx.fillText(EXITS[e.kind],x,y+17*u);ctx.lineWidth=u*1.4;
    }
  }
  ctx.restore();
}
