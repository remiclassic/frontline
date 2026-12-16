import { angleDiff, clamp, yawTo } from '../core/math';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import { hollowMark } from './HollowMark';
import { type HollowNight, nightTrials } from '../core/HollowNight';
import type { NightTarget } from '../sim/ZombieSurvival';
import { sovereignDanger, type SovereignFight } from '../sim/SovereignFight';
import { graveMark, nightReward, trialMark } from './NightRewards';
import './zombieHUD.css';

const gold = '#ffcf76';
const ice = '#9aeaff';
const relics={
  lantern:{name:'Last lantern',color:'#9fffe2',height:2.45},
  thief:{name:'Bell Thief',color:'#ffad87',height:2.65},
  bell:{name:'Dawn bell',color:gold,height:4.35},
};
const seconds = (time:number) => Math.max(0, Math.ceil(time)) + ' s';
const variants = { husk:'Husk', runner:'Runner', howler:'Howler', brute:'Brute',skitter:'Skitter',blight:'Blight',colossus:'Goliath' };
type Point = {x:number, z:number};
type Guide = { text:string; tone?:string; target?:Point };

const spells={cinder:'Cinderfall',crown:'Hollow Crown',summon:'Grave Call'};
function bossGuide(b:SovereignFight,p:Soldier):Guide {
  const {actor,cast}=b, target=actor.pos;
  if(cast?.kind==='summon')return {text:'Deal '+Math.ceil(cast.breakHP)+' to interrupt',tone:'howler',target};
  if(cast?.kind==='cinder')return sovereignDanger(cast,p.pos)?
    {text:'Dodge out of the fire!',tone:'danger'}:{text:'Clear of the flames',tone:'safe',target};
  if(cast?.kind==='crown'){
    if(!sovereignDanger(cast,p.pos))return {text:'Safe · Hold here',tone:'safe',target};
    const center=cast.sites[0], dx=p.pos.x-center.x,dz=p.pos.z-center.z;
    const d=Math.hypot(dx,dz);
    // Point toward the nearer safe edge of the annulus, even facing away.
    if(d-cast.inner<cast.radius-d)return {text:'Run to the center!',tone:'danger',target:center};
    return {text:'Run past the rim!',tone:'danger',target:{x:p.pos.x+dx,z:p.pos.z+dz}};
  }
  if(b.exposed>0)return {text:'Strike now · +50% damage',tone:'safe',target};
  if(actor.windup>0&&p.dist2(actor)<4**2)return {text:'Dodge the swipe!',tone:'danger',target};
  const action=b.engaged?'Defeat him to open the gate':'Land a hit on the Sovereign';
  return {text:action+' · '+Math.round(p.pos.distanceTo(target))+' m',tone:'gold',target};
}

/** One instruction at a time. Keep the exit visible even when surrounded. */
export function hollowGuide(m:Match,revivePrompt:string): Guide {
  const z=m.zombies!, p=m.player;
  if(m.over) return {text:m.endReason};
  if(p.state==='down') return {text:'Wait for a rescue',tone:'danger'};
  if(z.phase==='ready') return {text:z.difficulty==='nightmare'?'Five waves · Final boss · Dawn Gate':'Clear five waves · Escape at dawn'};
  if(z.phase==='break') return {text:(z.gifts.length?'Walk to a blessing':'Squad regrouped')+(z.forts?' · '+z.forts.planks+' planks':'')};
  if(z.phase==='escape') {
    const d=p.pos.distanceTo(z.exit);
    return d<z.radius ?
      {text:'Stay inside · '+Math.floor(z.progress*100)+'%',tone:'gold'} :
      {text:'Reach the gate · '+Math.round(d)+' m',tone:'gold',target:z.exit};
  }
  if(z.phase==='boss')return z.boss?bossGuide(z.boss,p):{text:'The Grave Sovereign rises',tone:'gold'};
  const zone=z.field?.danger(p);
  if(zone)return {text:zone.kind==='slam'?'Dodge the slam!':'Leave the acid!',tone:'danger'};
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
    if(z.target){
      const {pos,kind,radius,progress}=z.target;
      const d=p.pos.distanceTo(pos);
      if(kind==='thief')return {text:'Bell Thief · '+Math.ceil(100*(1-progress))+'% HP',target:pos,tone:'runner'};
      if(kind==='bell' && d<=radius){
        if(m.reachableSupply(p,pos.x,pos.y,pos.z,radius)===Infinity)
          return {text:'Move closer to the bell',target:pos,tone:'gold'};
        return {text:'Ring the bell · '+Math.floor(100*progress)+'%',tone:'gold'};
      }
      return {text:(kind==='lantern'?'Light lantern':'Reach bell')+' · '+Math.ceil(d)+' m',target:pos,tone:'gold'};
    }
  }
  if(nearest?.zombie){
    const kind=nearest.zombie;
    const label=nearest.howling>0 && kind==='howler' ? 'Stop the howl' : variants[kind];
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
  private panel=document.createElement('div');
  private wave=document.createElement('b');
  private count=document.createElement('strong');
  private instruction=document.createElement('div');
  private direction=document.createElement('span');
  private hint=document.createElement('span');
  private meter=document.createElement('div');
  private vitality=document.createElement('div');
  private rage=document.createElement('span');
  private spell=document.createElement('span');
  private clock=document.createElement('span');
  private objective=document.createElement('div');
  private powers=document.createElement('div');
  private life=document.createElement('span');
  private lifeUntil=0;
  private bonus=document.createElement('span');
  private streak=document.createElement('span');
  private frenzy=document.createElement('span');
  private mobile=document.createElement('div');

  constructor(m:Match) {
    this.root.id='hollowHud';
    const main=this.panel,status=document.createElement('div'),effects=document.createElement('div');
    main.className='hnPanel';
    main.innerHTML=hollowMark+graveMark;
    status.className='hnStatus';
    this.rage.className='hnRage';
    this.rage.textContent='Enraged';
    status.append(this.wave,this.rage,this.count);
    this.instruction.className='hnGuide';
    this.direction.className='hnArrow';
    this.spell.className='hnSpell';
    this.clock.className='hnClock';
    this.instruction.append(this.spell,this.direction,this.hint,this.clock);
    this.meter.className='hnMeter';
    for(let i=0;i<m.zombies!.waves;i++)this.meter.append(document.createElement('i'));
    this.vitality.className='hnVital';
    this.vitality.setAttribute('role','meter');
    this.vitality.setAttribute('aria-label','Grave Sovereign health');
    this.vitality.setAttribute('aria-valuemin','0');
    this.objective.className='hnCharge';
    this.powers.className='hnPowers';
    this.powers.innerHTML=nightTrials.map(t=>`<span aria-label="${t.power}" title="${t.power} · ${t.effect}">${trialMark(t.kind)}</span>`).join('');
    main.append(status,this.meter,this.vitality,this.instruction,this.objective);
    effects.className='hnEffects';
    effects.append(this.powers,this.life,this.bonus,this.streak,this.frenzy);
    m.ev.on('nightSiphon',hp=>{
      setText(this.life,'+'+Math.ceil(hp)+' HP');
      this.lifeUntil=m.time+1.25;
    });
    this.root.append(main,effects);
    this.mobile.id='hollowCrew';
    for(const s of m.squad)if(!s.isPlayer)this.mobile.append(document.createElement('i'));
    document.getElementById('hud')!.append(this.root,this.mobile);
  }

  private bossBar(b?:SovereignFight){
    if(!b&&!this.panel.classList.contains('hnBoss'))return;
    this.root.classList.toggle('finale',!!b);
    this.panel.classList.toggle('hnBoss',!!b);
    this.rage.hidden=!b?.enraged;
    const cast=b?.cast, exposed=b?.exposed??0;
    const state=cast?.kind??(exposed>0?'exposed':'');
    if(this.panel.dataset.cast!==state)this.panel.dataset.cast=state;
    setText(this.spell,cast?spells[cast.kind]:exposed>0?'Exposed':'');
    const time=cast?.remaining??exposed;
    setText(this.clock,time>0?(Math.ceil(time*10)/10).toFixed(1)+' s':'');
    if(!b)return;
    const hp=Math.max(0,Math.ceil(b.actor.hp)), max=b.maxHp;
    setText(this.wave,'Grave Sovereign');
    setText(this.count,Math.ceil(100*hp/max)+'%');
    if(this.vitality.getAttribute('aria-valuenow')!==String(hp)){
      this.vitality.setAttribute('aria-valuemax',String(max));
      this.vitality.setAttribute('aria-valuenow',String(hp));
      this.vitality.style.setProperty('--fill',100*clamp(hp/max,0,1)+'%');
    }
    if(time>0)this.panel.style.setProperty('--time',100*clamp(time/(cast?.duration??3),0,1)+'%');
  }

  draw(m:Match,yaw:number,revivePrompt:string) {
    const z=m.zombies!,p=m.player,guide=hollowGuide(m,revivePrompt);
    const exit=z.phase==='escape', boss=z.phase==='boss'?z.boss:undefined;
    this.bossBar(boss);
    if(!boss){
      const phase=exit?'Dawn Gate':z.phase==='boss'?'Final boss':z.phase==='break'?'Wave '+z.wave+' clear':
        'Wave '+Math.max(1,z.wave)+' / '+z.waves;
      setText(this.wave,phase);
      setText(this.count,z.phase==='boss'?'Nightmare':z.phase==='wave'?(z.left?z.left+' left':'Trial open'):
        (z.phase==='break'?'Next in ':z.phase==='ready'?'Starts in ':'')+seconds(z.timer));
    }
    this.root.classList.toggle('escaping',exit);
    this.count.classList.toggle('urgent',exit&&z.timer<=10);
    for(let i=0;i<this.meter.children.length;i++){
      const tick=this.meter.children[i] as HTMLElement;
      const fill=exit ? clamp(z.progress*z.waves-i,0,1) : i<z.cleared ? 1 : 0;
      tick.style.setProperty('--fill',100*fill+'%');
      tick.classList.toggle('current',z.phase==='wave'&&i===z.wave-1);
    }
    setText(this.hint,guide.text);
    const t=z.target;
    this.objective.hidden=!t || t.kind==='lantern';
    if(t && !this.objective.hidden){
      this.objective.classList.toggle('boss',t.kind==='thief');
      this.objective.style.setProperty('--fill',100*(t.kind==='thief'?1-t.progress:t.progress)+'%');
    }
    this.powers.hidden=!z.powers;
    for(let i=0;i<this.powers.children.length;i++){
      const icon=this.powers.children[i] as HTMLElement;
      icon.hidden=i>=z.powers;
      icon.classList.toggle('spent',i===2&&z.heartSpent);
    }
    if(m.time>=this.lifeUntil)setText(this.life,'');
    this.instruction.dataset.tone=guide.tone??'';
    const q=guide.target;
    this.direction.hidden=!q;
    if(q)this.direction.style.transform='rotate('+(-angleDiff(yaw,yawTo(q.x-p.pos.x,q.z-p.pos.z)))+'rad)';
    setText(this.bonus,z.flare?'Flare +40%':z.shield>0?'Ward '+Math.ceil(z.shield):'');
    this.bonus.classList.toggle('ward',z.shield>0);
    setText(this.streak,z.streak>1?z.streak+' streak':'');
    const surge=z.phase==='wave'?z.director.surge:undefined;
    setText(this.frenzy,z.frenzy>0?'Frenzy '+seconds(z.frenzy):surge?.name??'');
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
    const atDoor=z.forts.action(m.player,m.player.yaw);
    const spot=!atDoor&&!z.field.carried&&z.forts.marker();
    if(spot)fx(spot.x,spot.y,spot.z,spot.label,'#8fffd2',z.phase==='ready'||z.phase==='break');
    if(!atDoor && !z.field.carried && (z.phase==='ready'||z.phase==='break')){
      let best,dist=14**2;
      for(const tank of z.field.tanks)if(tank.state==='idle'){
        const d=m.player.pos.distanceToSquared(tank.pos);
        if(d<dist){best=tank.pos;dist=d;}
      }
      if(best && dist>6)fx(best.x,best.y+1.65,best.z,'Propane','#ffbc7a',false);
    }
    // At melee range the edge-clamped marker would cover the crown. The HUD
    // arrow still tracks the Sovereign when he slips behind the player.
    if(z.phase==='boss'&&z.boss&&m.player.dist2(z.boss.actor)>6**2){
      const {actor,exposed}=z.boss;
      fx(actor.pos.x,actor.pos.y+3.85,actor.pos.z,exposed>0?'Exposed':'Sovereign',exposed>0?'#9fffe2':'#ffb673',true);
    }
    if(z.target){
      const {kind,pos,progress,radius}=z.target,r=relics[kind];
      if(kind==='thief'||m.player.pos.distanceTo(pos)>radius){
        const text=kind==='thief'?r.name+' · '+Math.ceil(100*(1-progress))+'%':r.name;
        fx(pos.x,pos.y+r.height,pos.z,text,r.color,true);
      }
    }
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

export function nightTrialPin(ctx:CanvasRenderingContext2D,t:NightTarget,x:number,y:number,u=1,mini=false) {
  const {name,color}=relics[t.kind];
  ctx.save();
  ctx.translate(x,y);ctx.scale(u,u);
  ctx.strokeStyle=color;ctx.fillStyle='#0b2024';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(7,0);ctx.lineTo(0,8);ctx.lineTo(-7,0);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.fillStyle=color;ctx.fillRect(-2,-2,4,4);
  if(!mini){
    ctx.textAlign='center';ctx.font='700 12px Segoe UI';
    ctx.lineWidth=3;ctx.strokeStyle='#0b2024';ctx.strokeText(name,0,22);ctx.fillText(name,0,22);
  }
  ctx.restore();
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

export function zombieBoard(m:Match,esc:(text:string)=>string,showTrials=true) {
  const z=m.zombies!;
  return `<div class="panel sb hnBoard">
    ${!showTrials?'':`<div class="hnRoster">${nightTrials.map((t,i)=>`<div class="${i<z.powers?'active':''}">
      ${trialMark(t.kind)}<div><b>${i<z.completed?'✓ ':''}${t.goal}</b>
        <small>${t.power} · ${i>=z.powers?'Wave '+t.wave:i===2&&z.heartSpent?'Spent':t.effect}</small></div>
      </div>`).join('')}</div>`}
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

export function zombieReport(m:Match,camp:boolean,elapsed:string,esc:(text:string)=>string,h?:HollowNight) {
  const z=m.zombies!, win=m.winner===m.player.team;
  const verdict=z.bossDefeated?
    (win?'You defeated the Grave Sovereign. His crown is yours.':'The Grave Sovereign fell. '+esc(m.endReason)):
    z.phase==='boss'&&z.boss?'The Grave Sovereign still reigns · '+Math.ceil(100*z.boss.actor.hp/z.boss.maxHp)+'% HP':
    win?'The bell calls the living home. Your eyes still glow.':esc(m.endReason);
  const stat=(value:string|number,name:string)=>`<div><b>${value}</b><span>${name}</span></div>`;
  return `<div class="hnRecap"><section class="hnOutcome">
    <div class="hnCrest">${hollowMark}</div>
    <div class="hnKicker">Hollow Night · ${esc(z.difficulty)}</div>
    <h1>${win?'Escaped':'Overrun'}</h1>
    <p>${verdict}</p>
    ${h?nightReward(h,'results',z.skinEarned,z.difficulty==='nightmare',z.legendaryEarned):''}
    ${z.powers?`<div class="hnLearned">${h?.saved?'Powers kept':'Powers this visit'} · ${nightTrials.slice(0,z.powers).map(t=>t.power).join(' · ')}</div>`:''}
    </section><section class="hnPerformance"><div class="hnStats">
      ${stat(z.cleared+' / '+z.waves,'Waves cleared')}${stat(elapsed,'Time survived')}
      ${stat(m.player.kills,'Your kills')}${stat(z.best,'Best streak')}
    </div>
    ${zombieBoard(m,esc,false)}</section>
  </div>
  <div class="acts">
    <button class="btn" data-act="menu">${camp?'Warcamp':'Main menu'}</button>
    <button class="btn primary" data-act="again">${win?'Play again':'Retry'}</button>
  </div>`;
}
