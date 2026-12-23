import type { Game } from '../Game';
import type { PlayerController } from '../player/PlayerController';
import { keyName } from '../core/Bindings';
import { ABILITY_KEYS, type InfantryBar } from '../player/InfantryBar';
import { autoTrigger } from '../player/AutoAbilities';
import { characterLabel } from '../render/creatures/Species';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import type { Match } from '../sim/Match';
import { emberCost, emberLimit } from '../sim/CrownPowers';
import { abilityIcon } from './AbilityIcons';
import { CastFlare, effectColor } from './CastFlare';
import './abilityBar.css';

const pad=['View + A','View + B','LT + ↑'];
type Skill=ReturnType<InfantryBar['slots']>[number];

function text(node:Element,value:string) {
  if (node.textContent!==value) node.textContent=value;
}

/** Keep touch targets mounted across countdown ticks. */
export class AbilityHUD {
  readonly root=document.createElement('div');
  private readonly title=document.createElement('div');
  private readonly stock=document.createElement('div');
  private readonly shield=document.createElement('div');
  private readonly row=document.createElement('div');
  private readonly mode=document.createElement('div');
  private readonly flare:CastFlare;
  private readonly flareRoot:HTMLElement;
  private readonly cells=ABILITY_KEYS.map(action=>{
    const el=document.createElement('div');
    el.dataset.ability=action;
    el.innerHTML='<kbd></kbd><span></span><i></i><strong></strong><b></b><em></em>';
    this.row.append(el);
    return el;
  });
  constructor(private hud:HTMLElement) {
    this.flare=new CastFlare(hud);
    this.flareRoot=hud.querySelector<HTMLElement>('#castFlare')!;
    this.root.id='abilityBar';
    this.root.hidden=true;
    this.root.setAttribute('role','group');
    this.title.className='ability-title';
    this.row.className='ability-row';
    this.mode.className='ability-mode';
    this.row.append(this.mode);
    this.stock.className='crown-stock';
    this.stock.hidden=true;
    this.stock.innerHTML='<b>Embers</b><span aria-hidden="true">'+
      '<i></i>'.repeat(emberLimit)+'</span><strong></strong>';
    this.stock.setAttribute('role','meter');
    this.stock.setAttribute('aria-valuemin','0');
    this.stock.setAttribute('aria-valuemax',String(emberLimit));
    this.stock.setAttribute('aria-label','Embers · '+emberCost+' per cast');
    this.shield.className='ability-shield';
    this.shield.hidden=true;
    this.root.append(this.title,this.stock,this.row,this.shield);
    hud.append(this.root);
  }

  /** Reuse the same cooldown cells. Touch keeps the cells in its input layer. */
  expedition(g:Game,pc?:PlayerController,root?:HTMLElement) {
    const target=pc && root ? root : this.hud;
    if (this.flareRoot.parentElement!==target) target.prepend(this.flareRoot);
    if (!g.touch && this.root.parentElement!==target) target.append(this.root);
    if (pc && root) this.update(g,pc.m,pc);
    else {
      this.root.hidden=true;
      this.flare.hide();
    }
  }

  update(g:Game, m:Match, expedition?:PlayerController) {
    const p=m.player, pc=expedition ?? g.pc!, input=g.input, ui=g.ui;
    const hidden=(!expedition && g.state!=='playing') || m.over || p.state!=='alive' || !!p.vehicle || p.swimming ||
      !!m.drop?.active || !!m.colossus?.platforms.locked(p) || pc.build.open || !!pc.ladder ||
      pc.lookFrozen || pc.watchingDrop || p.knockdownT>0 ||
      (!expedition && (ui.mapOpen || ui.scoreOpen || ui.modalOpen)) || ui.radialOpen;
    if (this.root.hidden!==hidden) this.root.hidden=hidden;
    if (hidden) return this.flare.hide();
    const crown=m.zombies?.crown;
    const shield=Math.ceil(m.loot?.shield??0);
    if(this.shield.hidden!==!shield)this.shield.hidden=!shield;
    if(shield)text(this.shield,'Shield '+shield);
    if(this.stock.hidden===!!crown){
      this.stock.hidden=!crown;
      this.root.classList.toggle('crowned',!!crown);
    }
    if(crown)this.embers(crown.embers);
    const hero=characterLabel(CLASS_CHARACTER[p.cls]);
    const title=hero.name+' · '+hero.role;
    if (this.title.textContent!==title) {
      this.title.textContent=title;
      this.root.setAttribute('aria-label',title+' abilities');
    }
    const slots=pc.abilities.slots(m);
    const auto=!crown && g.settings.data.touchAutoAbilities;
    text(this.mode,auto?'Auto':input.touchMode?'Tap':'Manual');
    this.root.classList.toggle('automatic',auto);
    if (!input.touchMode) {
      const shortcut=crown?'':input.padActive?'View + RB':keyName(g.settings.data.binds.F8 || 'F8');
      if (this.mode.dataset.key!==shortcut) this.mode.dataset.key=shortcut;
    }
    if (pc.scoped) this.flare.hide();
    else this.flare.update(m,slots,!pc.thirdPerson,g.settings.data.reducedMotion);
    for (let i=0;i<slots.length;i++) {
      const action=ABILITY_KEYS[i];
      const key=input.touchMode?'':input.padActive?pad[i]:keyName(g.settings.data.binds[action]||action);
      this.draw(this.cells[i],slots[i],key,input.down(action),input.touchMode,auto);
    }
  }

  private embers(n:number){
    const count=String(Math.floor(n));
    if(this.stock.getAttribute('aria-valuenow')!==count){
      this.stock.setAttribute('aria-valuenow',count);
      text(this.stock.children[2],count+' / '+emberLimit+' · '+emberCost+' per cast');
      this.stock.classList.toggle('charged',n>=emberCost);
    }
    const cells=this.stock.children[1].children;
    for(let i=0;i<cells.length;i++){
      const gem=cells[i] as HTMLElement;
      const fill=Math.floor(100*Math.max(0,Math.min(1,n-i)))+'%';
      if(gem.style.getPropertyValue('--fill')!==fill)gem.style.setProperty('--fill',fill);
    }
  }

  private draw(el:HTMLElement,s:Skill,key:string,pressed:boolean,touch:boolean,auto:boolean) {
    const [cap,badge,icon,clock,label,meter]=el.children;
    if (el.dataset.icon!==s.id) {
      el.dataset.icon=s.id;
      el.style.setProperty('--aura',effectColor(s.id));
      icon.innerHTML=abilityIcon(s.id);
      el.setAttribute('role',touch?'button':'img');
    }
    const active=s.activeFor>0, time=active?s.activeFor:s.readyIn, duration=active?s.duration:s.cooldown;
    const remaining=time>0?(time<1?Math.max(.1,Math.ceil(time*10)/10):Math.ceil(time))+'s':'';
    const note='shield' in s && s.shield>0 ? String(Math.ceil(s.shield)) : '';
    const charges='maxCharges' in s && s.maxCharges>1 ? s.charges+'/'+s.maxCharges : '';
    const status=remaining?(active?'Active ':'Ready in ')+remaining:s.blocked || 'Ready';
    const trigger=auto ? autoTrigger(s.id) : '';
    const info=(key?key+' · ':'')+s.name+' · '+status+(note?' · '+note+' shield':'')+
      (charges?' · '+charges+' charges':'')+' · '+s.description+
      (trigger?' · Auto · '+trigger:'');
    if (el.title!==info) {
      el.title=info;
      el.setAttribute('aria-label',info);
    }
    const disabled=!!s.blocked || s.readyIn>0;
    if (el.ariaDisabled!==String(disabled)) el.ariaDisabled=String(disabled);
    const classes='ability '+(el.dataset.ability==='Slash'?'signature':'power')+
      (active?' live':disabled?' spent':'')+(pressed?' pressed':'')+(time>0?' timed':'');
    if (el.className!==classes) el.className=classes;
    text(cap,key);
    text(badge,note||charges);
    badge.classList.toggle('charges',!!charges&&!note);
    text(clock,remaining);
    text(label,s.name);
    const width=duration && time>0?Math.round(100*(active?time/duration:1-time/duration)):0;
    const style=(meter as HTMLElement).style;
    const progress=Math.max(0,Math.min(100,width))+'%';
    if (style.width!==progress) style.width=progress;
  }
}
