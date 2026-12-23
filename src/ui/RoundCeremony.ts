import { dismissOverlay } from './ScreenExit';
import type { Game } from '../Game';
import { MODES, TEAMS } from '../config';
import { BEASTS } from '../core/Hunts';
import { roundHonors, type RoundHonor } from '../core/RoundHonors';
import type { ArenaStage } from '../render/ArenaStage';
import { HonorActors } from '../render/HonorActors';
import { HonorStage } from '../render/HonorStage';
import { CULTURE } from '../render/creatures/Culture';
import { characterLabel } from '../render/creatures/Species';
import type { Lists } from '../sim/Lists';
import type { Match } from '../sim/Match';
import { Soldier } from '../sim/Soldier';
import { OPERATIONS } from '../sim/FrontierRules';
import { MAP } from '../world/Layout';
import { MAPS } from '../world/maps';
import { warIcon } from './WarTableIcons';
import './roundCeremony.css';

const SECONDS=8;
type Ceremony = {
  match:Match|null;
  honors:RoundHonor[];
  context:string;
  photo:string;
  report?:HTMLElement;
};

function context(m:Match) {
  const won=m.winner===m.player.team;
  const result=m.winner<0?'Draw':won?'Victory':'Defeat';
  if(m.frostfall)return (won?'Extracted':'Expedition lost')+' · Frostfall';
  if(m.zombies)return (won?'Escaped':'Overrun')+' · Hollow Night';
  if(m.hunt)return (won?'Hunt complete':'Trail lost')+' · '+BEASTS[m.hunt.id].name;
  if(m.frontier)return (m.frontier.keeps.every(v=>!v)?'Mutual defeat':result)+' · '+OPERATIONS[m.frontier.order.mode].name;
  return result+' · '+(m.opts.scenario?.name??MODES[m.battle.mode].name)+' · '+MAP.name;
}

function fieldPhoto(m:Match) {
  const id=MAP.id;
  const photo=m.frostfall?'frost':m.hunt?.id==='frostfang'?'frostwatch':m.hunt?.id==='stonemaw'?'alpine':
    m.battle.mode==='skyfall'?'skyfall':Object.hasOwn(MAPS,id)?id:'valley';
  return './fields/'+photo+'.jpg';
}

/** One result, two views. Only the first showing advances automatically.
 * Reopening the lineup never touches settlement, career or the replay clock. */
export class RoundCeremony {
  stage?:HonorStage;
  private result?:Ceremony;
  private overlay?:HTMLElement;
  private replay?:HTMLButtonElement;
  private focus?:HTMLElement;
  private remaining=0;

  constructor(private g:Game){}

  battle(m:Match) {
    const g=this.g, honors=roundHonors(m,g.frost?.error?undefined:g.frost?.ledger.state.report);
    if(!honors.length){
      if(g.storyField)g.quit();
      return;
    }
    this.start({match:m,honors,context:context(m),photo:fieldPhoto(m),
      report:g.storyField?undefined:document.getElementById('results')!});
  }

  arena(m:Lists,stage:ArenaStage,report:HTMLElement) {
    // A match can go the distance and be decided by health at the bell.
    const onPoints=!m.fighters.some(f=>f.kos);
    const honors=m.fighters.filter(f=>onPoints?f.team===m.winner&&f.hp>0:f.kos>0).sort((a,b)=>b.kos-a.kos||
      Number(b.team===m.winner)-Number(a.team===m.winner)||b.hp-a.hp||a.id-b.id)
      .slice(0,3).map((f,i)=>{
        const hero=characterLabel(stage.fighterRig(f.id).character);
        const soldier=new Soldier(f.id,f===m.player?'You':hero.name,f.team,hero.cls);
        soldier.isPlayer=f===m.player;
        const stat=onPoints?Math.ceil(f.hp)+' HP at the bell':f.kos+(f.kos===1?' knockout':' knockouts');
        return {soldier,title:i?f.stats.name+' Ace':'Arena Star',stat};
      });
    if(honors.length)this.start({match:null,honors,context:(m.winner?'Crimson':'Azure')+' wins · Sword Arena · '+m.score.join(' – '),
      photo:'./fields/oakheart.jpg',report});
  }

  private start(result:Ceremony) {
    this.result=result;
    if(result.report){
      const b=this.replay=document.createElement('button');
      b.className='vip-replay btn';
      b.innerHTML=warIcon('trophy')+' View VIPs';
      b.onclick=()=>this.show(true);
      this.attachReplay();
    }
    this.show(false);
  }

  /** Some report books are repainted after equipping a reward or retrying a save. */
  attachReplay() {
    const report=this.result?.report;
    if(!this.replay||!report)return;
    const row=report.querySelector('.replayActions, .ar-actions, footer, .hnRecap');
    row?.append(this.replay);
  }

  private show(repeat:boolean) {
    if(this.stage||!this.result)return;
    const {match,honors,context,photo,report}=this.result;
    const g=this.g, cast=new HonorActors(match,honors.map(h=>h.soldier),g.views,g.career.data.look,g.career,g.audio);
    const root=this.overlay=document.createElement('section');
    root.id='vip-stage';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-labelledby','vip-title');
    root.style.setProperty('--count',String(honors.length));
    root.innerHTML=`<header><p></p><h1 id="vip-title">${warIcon('laurel')}Round VIP${honors.length>1?'s':''}${warIcon('laurel')}</h1></header>
      <div class="vip-window"></div><div class="vip-lineup"></div>
      <button class="vip-continue" type="button">${report?'Match report':'Continue story'} ${warIcon('right')}</button>`;
    root.querySelector('p')!.textContent=context;
    const colors=honors.map(({soldier:s,title,stat},i)=>{
      const team=match?CULTURE[TEAMS[s.team].faction]:null;
      const side=team?team.name.replace(/^The /,''):s.team?'Crimson':'Azure';
      const label=document.createElement('div');
      label.className='vip-winner'+(i?'':' vip-lead');
      label.style.order=String(honors.length===3&&i<2?1-i:i);
      label.style.setProperty('--delay',i*.14+'s');
      label.style.setProperty('--side',match?(s.team===match.player.team?'var(--friend)':'var(--enemy)'):s.team?'#ff9889':'#78bcff');
      label.innerHTML='<strong></strong><b></b><span></span><small><i></i> · <em></em></small>';
      label.querySelector('strong')!.textContent=title;
      label.querySelector('b')!.textContent=s.isPlayer&&s.name!=='You'?s.name+' (You)':s.name;
      label.querySelector('span')!.textContent=stat;
      label.querySelector('i')!.textContent=side;
      label.querySelector('em')!.textContent=cast.moves[i];
      root.querySelector('.vip-lineup')!.append(label);
      return team?.primary??(s.team?0x922533:0x254781);
    });
    const active=document.activeElement;
    this.focus=report?.contains(active)&&active instanceof HTMLElement?active:undefined;
    report?.classList.add('hidden');
    document.body.append(root);
    const next=root.querySelector<HTMLButtonElement>('.vip-continue')!;
    next.onclick=()=>this.finish();
    next.focus({preventScroll:true});
    this.remaining=repeat?0:SECONDS;
    root.classList.toggle('vip-auto',!repeat);
    this.stage=new HonorStage(cast,root.querySelector('.vip-window')!,photo,colors);
    this.stage.update(0,g.settings.data.reducedMotion);
    if(!document.hidden)g.audio.play('bronze','ui',.21,1.18);
  }

  key(code:string) {
    if(code==='Escape'||this.g.input.padActive&&['Space','KeyE','KeyC'].includes(code))this.finish();
  }

  tick(dt:number) {
    if(!this.stage||document.hidden)return;
    if(this.remaining>0){
      this.remaining-=dt;
      if(this.remaining<=0){this.finish();return;}
      if(!this.g.settings.data.reducedMotion)this.overlay!.style.setProperty('--time',String(this.remaining/SECONDS));
    }
    this.stage.update(dt,this.g.settings.data.reducedMotion);
  }

  private finish() {
    this.hide();
    const report=this.result?.report;
    if(!report){this.g.quit();return;}
    const target=this.focus?.isConnected?this.focus:report.querySelector<HTMLButtonElement>('.acts .primary')??report.querySelector('button');
    target?.focus({preventScroll:true});
  }

  private hide() {
    if (this.overlay) dismissOverlay(this.overlay);
    this.overlay=undefined;
    this.stage?.dispose();
    this.stage=undefined;
    this.result?.report?.classList.remove('hidden');
  }

  dispose() {
    this.hide();
    this.replay?.remove();
    this.replay=this.focus=this.result=undefined;
  }
}
