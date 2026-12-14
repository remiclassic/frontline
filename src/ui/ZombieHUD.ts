import { angleDiff, clamp, yawTo } from '../core/math';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import { hollowMark } from './HollowMark';
import './zombieHUD.css';

const gold = '#ffcf76';
const ice = '#9aeaff';
const seconds = (time:number) => Math.max(0, Math.ceil(time)) + ' s';
const variants = { husk:'Husk', runner:'Runner', howler:'Howler', brute:'Brute' };
type Point = {x:number, z:number};
type Guide = { text:string; tone?:string; target?:Point };

/** One instruction at a time. Keep the exit visible even when surrounded. */
export function hollowGuide(m:Match,revivePrompt:string): Guide {
  const z=m.zombies!, p=m.player;
  if(m.over) return {text:m.endReason};
  if(p.state==='down') return {text:'Wait for a rescue',tone:'danger'};
  if(z.phase==='ready') return {text:'Survive '+z.waves+' waves and escape'};
  if(z.phase==='break') return {text:z.gifts.length?'Walk to a blessing':'Supplies restored · Squad regrouped'};
  if(z.phase==='escape') {
    const d=p.pos.distanceTo(z.exit);
    return d<z.radius ?
      {text:'Stay inside · '+Math.floor(z.progress*100)+'%',tone:'gold'} :
      {text:'Reach the gate · '+Math.round(d)+' m',tone:'gold',target:z.exit};
  }
  let nearest:Soldier|undefined, rank=Infinity, distance=Infinity;
  for(const s of m.teams[1-p.team]){
    if(!s.zombie||s.state!=='alive')continue;
    const d=Math.sqrt(p.dist2(s));
    // Prioritise the strike on your doorstep, then a scream, then specials.
    const priority=s.windup>0 && d<3 && (s.ai?.target===p || s.zombie==='brute') ? 0 : s.howling>0 ? 1 :
      s.zombie==='runner'&&d<10 ? 2 : s.zombie!=='husk'&&d<28 ? 3 :
      d<6 || z.left<=3 ? 4 : 5;
    if(priority===5 || priority>rank || priority===rank && d>=distance)continue;
    rank=priority; nearest=s; distance=d;
  }
  if(rank>1) {
    const ally=m.squad.find(s=>s.state==='down'&&!s.draggedBy&&(!s.reviver||s.reviver===p));
    if(ally)return {text:revivePrompt+' · '+Math.round(p.pos.distanceTo(ally.pos))+' m',target:ally.pos};
  }
  if(nearest?.zombie){
    const kind=nearest.zombie;
    const label=nearest.howling>0 ? 'Stop the howl' : variants[kind];
    const urgent=rank===0;
    return {text:label+' · '+(urgent?'Dodge!':Math.ceil(distance)+' m'),target:nearest.pos,
      tone:urgent?'danger':kind};
  }
  return {text:z.wave===1 ? '5 quick kills unleash a shockwave' : 'Stay close to your squad'};
}

function setText(el:HTMLElement, value:string) {
  if(el.textContent!==value)el.textContent=value;
}

export class ZombieHUD {
  private root=document.createElement('div');
  private wave=document.createElement('b');
  private count=document.createElement('strong');
  private instruction=document.createElement('div');
  private direction=document.createElement('span');
  private hint=document.createElement('span');
  private meter=document.createElement('div');
  private bonus=document.createElement('span');
  private streak=document.createElement('span');
  private frenzy=document.createElement('span');
  private mobile=document.createElement('div');

  constructor(m:Match) {
    this.root.id='hollowHud';
    const main=document.createElement('div'),status=document.createElement('div'),effects=document.createElement('div');
    main.className='hnPanel';
    main.innerHTML=hollowMark;
    status.className='hnStatus';
    status.append(this.wave,this.count);
    this.instruction.className='hnGuide';
    this.direction.className='hnArrow';
    this.instruction.append(this.direction,this.hint);
    this.meter.className='hnMeter';
    for(let i=0;i<m.zombies!.waves;i++)this.meter.append(document.createElement('i'));
    main.append(status,this.meter,this.instruction);
    effects.className='hnEffects';
    effects.append(this.bonus,this.streak,this.frenzy);
    this.root.append(main,effects);
    this.mobile.id='hollowCrew';
    for(const s of m.squad)if(!s.isPlayer)this.mobile.append(document.createElement('i'));
    document.getElementById('hud')!.append(this.root,this.mobile);
  }

  draw(m:Match,yaw:number,revivePrompt:string) {
    const z=m.zombies!,p=m.player,guide=hollowGuide(m,revivePrompt);
    const exit=z.phase==='escape';
    const phase=exit?'Dawn Gate':z.phase==='break'?'Wave '+z.wave+' clear':
      'Wave '+Math.max(1,z.wave)+' / '+z.waves;
    setText(this.wave,phase);
    setText(this.count,z.phase==='wave'?z.left+' left':(z.phase==='break'?'Next in ':z.phase==='ready'?'Starts in ':'')+seconds(z.timer));
    this.root.classList.toggle('escaping',exit);
    this.count.classList.toggle('urgent',exit&&z.timer<=10);
    for(let i=0;i<this.meter.children.length;i++){
      const tick=this.meter.children[i] as HTMLElement;
      const fill=exit ? clamp(z.progress*z.waves-i,0,1) : i<z.cleared ? 1 : 0;
      tick.style.setProperty('--fill',100*fill+'%');
      tick.classList.toggle('current',z.phase==='wave'&&i===z.wave-1);
    }
    setText(this.hint,guide.text);
    this.instruction.dataset.tone=guide.tone??'';
    const q=guide.target;
    this.direction.hidden=!q;
    if(q)this.direction.style.transform='rotate('+(-angleDiff(yaw,yawTo(q.x-p.pos.x,q.z-p.pos.z)))+'rad)';
    setText(this.bonus,z.flare?'Flare +40%':z.shield>0?'Ward '+Math.ceil(z.shield):'');
    this.bonus.classList.toggle('ward',z.shield>0);
    setText(this.streak,z.streak>1?z.streak+' streak':'');
    setText(this.frenzy,z.frenzy>0?'Frenzy '+seconds(z.frenzy):'');
    let i=0;
    for(const s of m.squad)if(!s.isPlayer){
      const bar=this.mobile.children[i++] as HTMLElement;
      bar.style.setProperty('--fill',clamp(s.hp,0,100)+'%');
      bar.className=s.state;
      setText(bar,s.state==='down'?'✚':s.state==='dead'?'×':'');
    }
  }

  markers(m:Match,fx:(x:number,y:number,z:number,label:string,color:string,edge:boolean)=>void) {
    const z=m.zombies!;
    if(z.phase==='break')for(const {kind,pos} of z.gifts){
      const ward=kind==='ward';
      fx(pos.x,pos.y+2.1,pos.z,ward?'Ward · 50 shield':'Flare · +40% damage',ward?ice:gold,true);
    }
    if(z.phase==='escape'){
      const {x,y,z:depth}=z.exit;
      if(m.player.pos.distanceTo(z.exit)>=z.radius)
        fx(x,y+4.2,depth,'↑ DAWN GATE',gold,true);
    }
  }

  dispose() { this.root.remove(); this.mobile.remove(); }
}

/** The gate stays on the minimap rim when the player has wandered away. */
export function dawnGatePin(ctx:CanvasRenderingContext2D,x:number,y:number,u=1,mini=false) {
  ctx.save();
  ctx.translate(x,y);ctx.scale(u,u);
  ctx.strokeStyle=gold;ctx.fillStyle='#352115';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.arc(0,0,mini?7:10,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(-3,4);ctx.lineTo(-3,-1);ctx.arc(0,-1,3,Math.PI,0);ctx.lineTo(3,4);ctx.stroke();
  if(!mini){
    ctx.textAlign='center';ctx.font='700 11px Segoe UI';
    ctx.lineWidth=3;ctx.strokeStyle='#251607';ctx.fillStyle=gold;
    ctx.strokeText('Dawn Gate',0,21);ctx.fillText('Dawn Gate',0,21);
  }
  ctx.restore();
}

export function zombieBoard(m:Match,esc:(text:string)=>string) {
  const z=m.zombies!;
  return `<div class="panel sb hnBoard">
    <h4><span>Survivors</span><span>${z.kills} zombies slain</span></h4>
    <table>
      <tr><th>Squad</th><th>Condition</th><th>Kills</th><th>Revives</th></tr>
      ${m.squad.map(s=>`<tr class="${s.isPlayer?'me':''}">
        <td>${s.isPlayer?'You':esc(s.name)}</td>
        <td>${s.state==='alive'?Math.ceil(s.hp)+' HP':s.state==='down'?'Down':'Lost'}</td>
        <td>${s.kills}</td><td>${s.revives}</td></tr>`).join('')}
    </table>
  </div>`;
}

export function zombieReport(m:Match,camp:boolean,elapsed:string,esc:(text:string)=>string) {
  const z=m.zombies!, win=m.winner===m.player.team;
  const stat=(value:string|number,name:string)=>`<div><b>${value}</b><span>${name}</span></div>`;
  return `<div class="hnRecap">
    <div class="hnCrest">${hollowMark}</div>
    <div class="hnKicker">Hollow Night · ${esc(z.difficulty)}</div>
    <h1>${win?'Escaped':'Overrun'}</h1>
    <p>${esc(m.endReason)}</p>
    <div class="hnStats">
      ${stat(z.cleared+' / '+z.waves,'Waves cleared')}${stat(elapsed,'Time survived')}
      ${stat(m.player.kills,'Your kills')}${stat(z.best,'Best streak')}
    </div>
    ${zombieBoard(m,esc)}
  </div>
  <div class="acts">
    <button class="btn" data-act="menu">${camp?'Warcamp':'Main menu'}</button>
    <button class="btn primary" data-act="again">${win?'Play again':'Retry'}</button>
  </div>`;
}
