import * as THREE from 'three/webgpu';
import { keyName } from '../core/Bindings';
import type { Game } from '../Game';
import type { MeleeControls } from '../player/MeleeControls';
import type { ArenaStage } from '../render/ArenaStage';
import { MELEE_WEAPONS, SHIELD_BASH, SHIELDS, type Fighter, type MeleeEvent, type MeleeWeapon, type Shield } from '../sim/Melee';
import type { Lists } from '../sim/Lists';
import { warIcon } from '../ui/WarTableIcons';

export const arms=Object.keys(MELEE_WEAPONS) as MeleeWeapon[];
export const shields:Shield[]=['none','buckler','kite'];
const shieldNames={none:'None',buckler:SHIELDS.buckler.name,kite:'Kite'};
const shieldStyles={
  none:'Fast footwork · Alternate cuts for speed',
  buckler:'Longer parry window · Narrow guard',
  kite:'Wider, stronger guard · Slower footwork',
};
const loadout=(f:Fighter)=>f.stats.name+(f.shield==='none'?'':' + '+shieldNames[f.shield]);
const teamNames=['Azure','Crimson'];
const styles:Record<MeleeWeapon,string>={
  longsword:'Long reach · Mix strikes for faster combos',
  sabre:shieldStyles.none,
  axe:'Two-handed sweep · Chains into overheads',
  maul:'Heavy impact · Quicker follow-up on hit',
};

// Small enamel silhouettes keep the loadout recognizable without relying on colour.
function enamel(k:MeleeWeapon){
  const silhouettes={
    longsword:'M27 45V4L32 -6L37 4V45L49 42L51 48H13L15 42Z',
    sabre:'M30 45Q14 12 36 -6Q22 16 38 44L48 42Q55 66 33 67L34 63Q47 64 45 49H21V45Z',
    axe:'M27 12L12 6L16 22L28 20V29H36L49 38Q63 23 57 2Q47 10 37 9V4H27Z',
    maul:'M6 7H21V10L31 5L43 10V7H58V31H43V28L31 32L21 28V31H6Z',
  };
  const long=k==='axe'||k==='maul';
  return `<svg viewBox="0 0 68 68" aria-hidden="true">
    <g transform="translate(2 2) rotate(42 32 32)" stroke-linejoin="round">
      <path fill="#7f4931" stroke="#ffca69" stroke-width="2" d="M29 20H35V66H29Z"/>
      <path fill="#d3e3ee" stroke="#0d1526" stroke-width="2" d="${silhouettes[k]}"/>
      <path fill="#687995" d="${long?(k==='maul'?'M9 18H55V28H46V24H18V28H9Z':'M31 14H55L47 32L31 23Z'):(k==='sabre'?'M32 5Q23 20 36 43H32Q21 19 32 5':'M32 2L35 9V43H32Z')}"/>
      <path stroke="#ffc55d" stroke-width="3" d="M26 65H38M28 60L36 58M28 54L36 52${long?'M27 31H37':'M19 47H45'}"/>
    </g></svg>`;
}
function shieldIcon(s:Shield){
  const icon=s==='none'
    ? '<g stroke="#a0aec1" fill="none" stroke-width="2"><circle cx="16" cy="16" r="11"/><path d="M8 24L24 8"/></g>'
    : s==='buckler'
      ? '<circle cx="16" cy="16" r="13" fill="#475784" stroke="#f1bb64" stroke-width="2"/><circle cx="16" cy="16" r="9" fill="#263866" stroke="#a4c2db"/><path d="M16 5V27M5 16H27" stroke="#f1bb64" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="#b9d4e3" stroke="#ffcf77"/><path d="M16 11a5 5 0 0 1 0 10Z" fill="#607399"/>'
      : '<path d="M16 2L28 6Q28 21 16 30Q4 21 4 6Z" fill="#204289" stroke="#f4be61" stroke-width="2"/><path d="M16 4L26 7Q26 20 16 27Z" fill="#5073b2"/><path d="M16 6L21 13L16 22L11 13Z" fill="#ffe598"/><path d="M16 6L21 13L16 22Z" fill="#bf7830"/>';
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${icon}</svg>`;
}
const button=(id:string,label:string,cls='')=>`<button type="button" class="${cls}" data-arena="${id}">${label}</button>`;
const back=button('camp','‹  Warcamp','ar-back');
const hint=(key:string,label:string)=>`<span><kbd>${key}</kbd> ${label}</span>`;
export function arenaMenu(weapon:MeleeWeapon,shield:Shield='buckler'){
  const w=MELEE_WEAPONS[weapon];
  return `<div class="ar-menu">
    ${back}
    <div class="ar-rack">
      <div class="ar-ribbon">Golden Crown &nbsp; ◆ &nbsp; 5 v 5</div>
      <h1>Sword Arena</h1>
      <p>Join four companions against the Crimson team or watch a match from the stands. First to two rounds wins.</p>
      <div class="ar-rule">Choose your weapon</div>
      <div class="ar-weapons">${arms.map(k=>`<button type="button" data-arena="pick:${k}" aria-pressed="${k===weapon}">${enamel(k)}<b>${MELEE_WEAPONS[k].name}</b></button>`).join('')}</div>
      <div class="ar-shields" role="group" aria-label="Choose a shield for the sabre">
        <span>Sabre shield</span>${shields.map(s=>`<button type="button" data-arena="shield:${s}" aria-pressed="${weapon==='sabre'&&shield===s}" aria-label="${s==='none'?'Sabre without shield':'Sabre with '+SHIELDS[s].name}">${shieldIcon(s)}${shieldNames[s]}</button>`).join('')}
      </div>
      ${button('demo',warIcon('play')+'<span>Preview combo</span>','ar-demo')}
      <div class="ar-desc" aria-live="polite">${weapon==='sabre'?shieldStyles[shield]:styles[weapon]}</div>
      <div class="ar-stats">${[['Damage',w.damage],['Reach',w.reach.toFixed(2)],['Windup',w.windup+' s'],['Stamina cost',w.cost]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>
      <div class="ar-actions">${button('fight',warIcon('play')+'Fight for Azure','ar-primary')}${button('watch',warIcon('company')+'Sit & watch')}</div>
      ${button('help','Controls & match rules','ar-guide')}
    </div>
  </div>`;
}

function keys(g:Game){
  const name=(code:string)=>keyName(g.settings.data.binds[code]||code);
  return g.input.padActive?
    {move:'Left stick',turn:'Right stick',slash:'RT',thrust:'Y',over:'X',guard:'LT',dodge:'A',feint:'LB',focus:'RB',target:'R3',view:'L3 + R3',pause:'Start',side:'L3'}:
    {move:['KeyW','KeyA','KeyS','KeyD'].map(name).join(''),turn:'Mouse / arrows',slash:'LMB',thrust:name('KeyE'),over:name('KeyR'),guard:'RMB',dodge:name('Space'),feint:name('KeyQ'),focus:name('KeyF'),target:name('KeyH'),view:name('KeyV'),pause:'Esc',side:name('ShiftLeft')};
}
export function instructions(g:Game,paused:boolean,spectator=false){
  const k=keys(g);
  const short=(id:string,label:string)=>button(id,label,id==='resume'?'ar-primary':'');
  return `<div class="ar-veil"><section class="ar-dialog">
    <div class="ar-ribbon">5 v 5 &nbsp; ◆ &nbsp; Sword Arena</div>
    <h2>${paused?'Match paused':'How to play'}</h2>
    ${spectator?`<p>${g.touch?'Tap the arrows to change seats. Tap Zoom for a closer view.':'Use the arrows or LB and RB to change seats. Press Space or A for a closer view. Press F2 to hide or restore the HUD.'} Your seat follows the action automatically.</p>`:
    g.touch?'<p>Move with the stick and drag to look. Tap Focus to track an opponent. Hold Guard to block. Tap View for first person.</p>':
    `<div class="ar-keys">${[
      hint(k.move,'Move'),hint(k.turn,'Look'),hint(k.slash,'Slash'),hint(k.guard,'Guard'),
      hint(k.thrust,'Thrust'),hint(k.over,'Overhead'),hint(k.dodge,'Dodge'),hint(k.feint,'Feint'),
      hint(k.focus,'Focus'),hint(k.target,'Next target'),hint(k.view,'View'),hint(k.pause,'Pause')].join('')}</div>
    <p>${g.input.padActive?'':`Scroll up to thrust or down for an overhead. `}Flick to choose a slash direction or hold ${k.side} for a left cut.</p>`}
    ${spectator?'':`<p><b>Shield bash</b> &nbsp; Equip the sabre with a buckler for easier parries or a kite for a wider guard. ${g.touch?'Tap Bash':`Hold ${k.guard} and press ${k.slash}`} to shove a nearby rival (${SHIELD_BASH.cost} stamina).</p>
    <p><b>Timing</b> &nbsp; Guard just before contact to parry. Your next strike is a fast, free riposte. Feint during windup. Queue up to three strikes as attacks land or recover. Lower your guard to refill stamina.</p>`}
    <p><b>Scoring</b> &nbsp; Knock out all five rivals. At the bell, the team with more survivors wins the round. Remaining health breaks ties. The first team to win two rounds takes the match.</p>
    <div class="ar-actions">${paused?short('resume','Resume')+short('rack','End match')+short('camp','Warcamp'):short('rack','Back to arena')}</div>
  </section></div>`;
}

export function results(m:Lists,parries:number){
  const p=m.player;
  return `<div class="ar-veil"><section class="ar-dialog ar-final">
    <div class="ar-ribbon">Final score &nbsp; ◆ &nbsp; ${teamNames[m.winner!]} wins</div>
    <h2>${p?m.winner===0?'Victory':'Defeat':'Match complete'}</h2>
    <div class="ar-score">Azure <strong>${m.score.join(' &nbsp;–&nbsp; ')}</strong> Crimson</div>
    <p>${p?`${loadout(p)} &nbsp; · &nbsp; ${p.kos} KO &nbsp; · &nbsp; ${parries} ${parries===1?'parry':'parries'}`:'You watched from the grandstand.'}</p>
    <div class="ar-actions">${button(p?'fight':'watch',p?'Rematch':'Watch again','ar-primary')}${button('rack','Choose weapon')}${button('camp','Warcamp')}</div>
  </section></div>`;
}

function text(el:HTMLElement,next:string){
  if(el.textContent!==next)el.textContent=next;
}
const point=new THREE.Vector3();
const clock=(s:number)=>Math.floor(s/60)+':'+(s%60).toString().padStart(2,'0');
const seatNames=['Centre','South','North'];
const team=(id:0|1)=>`<div class="ar-team ar-team${id}"><span>${teamNames[id]}<i>${'<u></u>'.repeat(5)}</i></span><strong>0</strong></div>`;
const touchButtons=(shielded:boolean)=>`<div class="ar-stick"><i></i></div>
  <div class="ar-pads">${[['KeyF','Focus'],['KeyQ','Feint'],['KeyR','Overhead'],['KeyE','Thrust'],['Space','Dodge'],
    ...(shielded?[['ArenaBash','Bash']]:[]),['guard','Guard'],['slash','Slash']].map(([id,title])=>`<button data-pad="${id}">${title}</button>`).join('')}</div>`;

export class ArenaHUD {
  private nodes:Record<string,HTMLElement>={};
  private markers:HTMLElement[];
  private red=0;
  private last='';
  private hold=0;
  private hintMode='';

  constructor(root:HTMLElement, private game:Game,m:Lists){
    const arrows=!!m.player&&!game.touch;
    root.innerHTML=`<div class="ar-field">
      <div class="ar-vignette"></div>
      <div class="ar-sides">${team(0)}<div class="ar-timer"><span></span><b></b></div>${team(1)}</div>
      <div class="ar-markers">${m.fighters.map(f=>`<div class="ar-marker ar-team${f.team}"><i></i><small></small></div>`).join('')}</div>
      <div class="ar-banner"></div>
      <div class="ar-fighter">
        <div class="ar-aim"></div><div class="ar-impact" role="status"></div>
        <div class="ar-vitals"><div><b>${m.player?loadout(m.player):''}</b><span class="ar-state"></span></div>
          <div class="ar-meter">Health<i><u></u></i><span></span></div>
          <div class="ar-meter">Stamina<i><u></u></i><span></span></div>
        </div><div class="ar-shortcuts"></div>${game.touch&&m.player?touchButtons(m.player.shield!=='none'):''}
      </div>
      <div class="ar-seated"><strong>${m.player?'Knocked out':'Grandstand'}</strong>${button('prev',arrows?game.input.padActive?'LB':'←':'‹')}<span></span>${button('next',arrows?game.input.padActive?'RB':'→':'›')}${button('zoom','Zoom')}${m.player?'':button('rack','Stand up')}</div>
      <div class="ar-tools">${game.touch&&m.player?button('view','View'):''}${button('pause',game.touch?'Pause':keys(game).pause+' · Pause')}</div>
    </div>`;
    for(const sel of ['field','vignette','sides','timer','banner','fighter','state','impact','seated','shortcuts'])
      this.nodes[sel]=root.querySelector('.ar-'+sel)!;
    this.markers=Array.from(root.querySelectorAll('.ar-marker'));
    root.querySelector('[data-arena=prev]')!.setAttribute('aria-label','Previous seat');
    root.querySelector('[data-arena=next]')!.setAttribute('aria-label','Next seat');
  }

  toggle(){this.nodes.field.hidden=!this.nodes.field.hidden;}

  event(e:MeleeEvent,p:Fighter){
    const defending=e.target===p.id;
    if(defending&&e.damage)this.red=.78;
    if(e.kind==='hit')this.last=defending?`−${e.damage} health`:`${p.bashing?'Shield bash':'Hit'}  ·  ${e.damage}`;
    else if(e.kind==='ko')this.last=defending?'Knocked out':'Knockout';
    else if(e.kind==='parry')this.last=defending?'Parry  ·  Riposte!':'Parried';
    else if(e.kind==='break')this.last=defending?'Guard broken':'Guard break';
    else if(e.kind==='block')this.last=defending?'Block':'Blocked';
    else return;
    this.hold=.68;
  }
  private mark(f:Fighter,stage:ArenaStage,selected:boolean,at:Pick<Fighter,'x'|'z'>){
    const el=this.markers[f.id];
    point.set(at.x,2.24,at.z).project(stage.camera);
    const x=Math.round((point.x+1)*innerWidth*.5),y=Math.round((1-point.y)*innerHeight*.5);
    // A close opponent can fill the entire frame. Keep the clock readable
    // and retain their health just below it while the focus is held.
    const top=Math.max(innerHeight*.105,innerHeight<520?52:76);
    el.hidden=!f.hp||Math.abs(point.x)>1||Math.abs(point.z)>1||y>innerHeight||(!selected&&y<top);
    if(el.hidden)return;
    el.style.transform=`translate(${x}px,${Math.max(top,y)}px) translate(-50%,-50%)`;
    el.classList.toggle('target',selected);
    (el.firstElementChild as HTMLElement).style.width=f.hp+'%';
    text(el.lastElementChild as HTMLElement,selected&&y>top+22?loadout(f):'');
  }
  update(dt:number,m:Lists,stage:ArenaStage,controls:MeleeControls,seated:boolean){
    const n=this.nodes,p=m.player,seconds=Math.ceil(m.time);
    this.red=Math.max(0,this.red-dt*2.7);
    this.hold-=dt;
    n.vignette.style.opacity=String(this.red);
    n.fighter.hidden=seated;
    n.seated.hidden=!seated;
    const view=n.field.querySelector<HTMLElement>('[data-arena=view]');
    if(view)view.hidden=seated;
    if(!seated)n.field.hidden=false;
    text(n.timer.firstElementChild as HTMLElement,'Round '+m.round);
    text(n.timer.lastElementChild as HTMLElement,m.phase==='fight'?clock(seconds):'–');
    for(const id of [0,1] as const){
      const el=n.sides.children[id*2];
      text(el.lastElementChild as HTMLElement,String(m.score[id]));
      const count=m.alive(id);
      for(let i=0;i<5;i++)el.firstElementChild!.lastElementChild!.children[i].classList.toggle('out',i>=count);
    }
    for(const f of m.fighters){
      if(f===p)this.markers[f.id].hidden=true;
      else this.mark(f,stage,controls.target===f&&!seated,m.poses[f.id]);
    }
    text(n.banner,m.phase==='ready'?'Ready  ·  '+seconds:m.phase==='break'?
      (m.winner===null?'Draw':teamNames[m.winner]+' wins the round')+'  ·  '+seconds:'');
    if(seated){
      text(n.seated.querySelector('span')!,seatNames[stage.seatIndex]+' seat');
      const shortcut=p&&!this.game.touch?(this.game.input.padActive?'A · ':'Space · '):'';
      text(n.seated.querySelector('[data-arena=zoom]')!,shortcut+(stage.gallery?'Wide':'Zoom'));
    }else if(p){
      text(n.impact,this.hold>0?this.last:'');
      const move=p.bashing?'Bash':p.phase==='windup'||p.phase==='release'?p.strike:p.phase==='recover'&&p.combo<3?'Chain':p.phase;
      text(n.state,p.riposte?'Riposte':p.phase==='idle'?(controls.focus?'Focused':'Free look'):move+(p.combo>1?' ×'+p.combo:''));
      const meters=n.fighter.querySelectorAll<HTMLElement>('.ar-meter');
      for(const [i,value] of [p.hp,p.stamina].entries()){
        meters[i].querySelector('u')!.style.width=value+'%';
        text(meters[i].lastElementChild as HTMLElement,String(Math.ceil(value)));
      }
      const next=this.game.input.padActive?'pad':'keys';
      if(this.hintMode!==next&&!this.game.touch){
        this.hintMode=next;
        const k=keys(this.game);
        const bash=p.shield==='none'?'':hint(k.guard+' + '+k.slash,'Bash');
        n.shortcuts.innerHTML=hint(k.slash,'Slash')+hint(k.guard,'Guard')+bash+hint(k.thrust,'Thrust')+hint(k.over,'Overhead')+
          hint(k.feint,'Feint')+hint(k.dodge,'Dodge')+hint(k.focus,'Focus')+hint(k.view,'View');
      }
    }
  }
}
