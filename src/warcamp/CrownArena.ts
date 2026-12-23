import { dismissOverlay } from '../ui/ScreenExit';
import type { Game } from '../Game';
import { MeleeControls } from '../player/MeleeControls';
import { smoothstep } from '../core/math';
import { recordStitchArena } from '../core/StitchFeats';
import {ArenaCombatRig} from '../render/ArenaCombat';
import { ArenaStage } from '../render/ArenaStage';
import { Lists } from '../sim/Lists';
import { ARENA_COMBOS, type MeleeWeapon, type MeleeEvent, type Shield } from '../sim/Melee';
import { ArenaHUD, arenaMenu, arms, instructions, results, shields } from './ArenaUI';
import './arena.css';

type Mode='rack'|'help'|'play'|'pause'|'result';

const voice={longsword:1,sabre:1.26,axe:.82,maul:.68};

/** A camp visit owns the match, its scene and its controls. Entering or
 * leaving the lists never equips a weapon in a battlefield kit. */
export class CrownArena {
  readonly stage:ArenaStage;
  private mode:Mode='rack';
  private root=document.createElement('div');
  private selected:MeleeWeapon='longsword';
  private shield:Shield='buckler';
  private match=new Lists(this.selected);
  private controls=new MeleeControls();
  private hud?:ArenaHUD;
  private parries=0;
  private hold=0;
  private opening=0;
  private warning=-1;
  private inputLife=new AbortController();
  private seatDelay=0;
  private demo?:{button:HTMLElement; next:number; time:number};
  private lastEscape=-Infinity;

  constructor(private game:Game,private leave:()=>void){
    this.stage=new ArenaStage(game,this.match.fighters);
    this.stage.first=!game.settings.data.thirdPerson;
    this.root.id='crown-arena';
    this.root.setAttribute('role','dialog');
    this.root.setAttribute('aria-label','Sword Arena');
    this.root.tabIndex=-1;
    document.body.append(this.root);
    this.root.addEventListener('click',e=>{
      const action=(e.target as HTMLElement).closest<HTMLElement>('[data-arena]')?.dataset.arena;
      if(!action)return;
      this.game.audio.uiClick();
      this.act(action);
    });
    window.addEventListener('blur',()=>this.pause(),{signal:this.inputLife.signal});
    if(game.touch)this.touch();
    this.rack();
  }
  private get seated(){return !this.match.player||(!this.match.practice&&!this.match.player.hp&&this.seatDelay<=0);}
  get resultCue(){return this.match.player&&this.match.winner===1?'loss':'win';}
  private menu(mode:Mode,html:string,focus:string){
    if(this.demo)this.toggleDemo();
    this.mode=mode;
    this.hud=undefined;
    const inp=this.game.input;
    inp.exploring=false;
    inp.unlock();
    inp.endFrame();
    inp.buttons.fill(false);
    this.controls.x=this.controls.y=0;
    this.root.innerHTML=html;
    this.root.querySelector<HTMLElement>(`[data-arena="${focus}"]`)?.focus({preventScroll:true});
  }
  private rack(pick?:MeleeWeapon,shield?:Shield){
    this.game.honors.dispose();
    this.demo=undefined;
    this.selected=pick??this.selected;
    this.shield=shield??this.shield;
    this.match=new Lists(this.selected,undefined,this.shield);
    this.match.player!.reset(0,0,0);
    this.menu('rack',arenaMenu(this.selected,this.shield),shield?'shield:'+shield:pick?'pick:'+pick:'fight');
    ArenaCombatRig.rack(this,!!(pick||shield));
  }
  private start(watch:boolean,practice=false,rifle=false){
    this.game.honors.dispose();
    this.demo=undefined;
    this.match=new Lists(watch?null:this.selected,undefined,this.shield,practice,rifle);
    if(this.game.settings.data.reducedMotion){
      for(const fighter of this.match.fighters)fighter.protector=undefined;
    }
    ArenaCombatRig.prepare(this);
    this.controls.reset(0);
    this.controls.focus=practice||!!this.game.touch||this.game.input.padActive;
    this.stage.gallery=false;
    this.hold=this.opening=this.parries=this.seatDelay=0;
    this.warning=-1;
    this.play();
  }
  private play(){
    this.mode='play';
    const input=this.game.input;
    input.endFrame();
    this.hud=new ArenaHUD(this.root,this.game,this.match);
    this.root.focus({preventScroll:true});
    input.exploring=true;
    if(this.match.player)input.lock();
  }
  private pause(){
    if(this.mode==='play')this.menu('pause',instructions(this.game,true,!this.match.player,this.match.practice,this.match.rifleDrill),'resume');
  }
  captureLost(){
    if(this.match.player&&this.mode==='play'){
      this.lastEscape=performance.now();
      this.pause();
    }
  }
  private act(action:string){
    const [id,k]=action.split(':');
    switch(id){
      case 'camp':this.leave();return;
      case 'rack':this.rack();return;
      case 'pick':if(arms.includes(k as MeleeWeapon))this.rack(k as MeleeWeapon);return;
      case 'shield':if(shields.includes(k as Shield))this.rack('sabre',k as Shield);return;
      case 'demo':this.toggleDemo();return;
      case 'rifle':this.start(false,true,true);return;
      case 'practice':this.start(false,true);return;
      case 'fight':case 'watch':this.start(id==='watch');return;
      case 'help':this.menu('help',instructions(this.game,false),'rack');return;
      case 'pause':this.pause();return;
      case 'resume':this.play();return;
      case 'prev':case 'next':this.stage.changeSeat(id==='prev'?-1:1);break;
      case 'zoom':this.stage.gallery=!this.stage.gallery;break;
      case 'view':this.stage.first=!this.stage.first;break;
    }
    this.root.focus({preventScroll:true});
  }

  key(code:string){
    const pad=this.game.input.padActive;
    if(code==='Escape'||pad&&code==='KeyC'){
      if(this.mode==='play')this.pause();
      else if(this.mode==='pause'){
        if(performance.now()-this.lastEscape>140)this.play();
      }else if(this.mode==='rack')this.leave();
      else this.rack();
      return;
    }
    if(this.mode!=='play'){
      if(!pad)return; // Tab and Enter retain their native button behaviour.
      const list=Array.from(this.root.querySelectorAll('button'));
      const i=list.findIndex(b=>b===document.activeElement);
      if(code==='Space'||code==='KeyE')list[i]?.click();
      else if(['KeyW','KeyA','KeyS','KeyD'].includes(code))list[(i+list.length+(['KeyW','KeyA'].includes(code)?-1:1))%list.length]?.focus();
      return;
    }
    if(this.seated){
      if(code==='F2')this.hud?.toggle();
      if(['ArrowLeft','KeyA','KeyG'].includes(code))this.act('prev');
      if(['ArrowRight','KeyD','KeyF'].includes(code))this.act('next');
      if(['KeyV','KeyE','Space'].includes(code))this.act('zoom');
    }else if(code==='KeyV')this.act('view');
  }

  /** Use native pointer capture for each thumb independently. The simulation
   * sees the same attack edges, look deltas and held guard on all devices. */
  private touch(){
    const input=this.game.input;
    const move=(e:PointerEvent,el:HTMLElement)=>{
      const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      const d=Math.max(r.width*.4,Math.hypot(x,y));
      this.controls.x=x/d;
      this.controls.y=-y/d;
      el.firstElementChild!.setAttribute('style',`transform:translate(${x/d*r.width*.3}px,${y/d*r.width*.3}px)`);
    };
    this.root.addEventListener('pointerdown',e=>{
      if(this.mode!=='play'||this.seated||e.pointerType==='mouse')return;
      const target=e.target as HTMLElement;
      if(target.closest('[data-arena]'))return;
      const el=target.closest<HTMLElement>('[data-pad],.ar-stick')??this.root;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const key=el.dataset.pad;
      if(el.classList.contains('ar-stick'))move(e,el);
      else if(key==='guard'||key==='slash')input.setButton(key==='guard'?2:0,true);
      else if(key)input.pressed.add(key);
    });
    this.root.addEventListener('pointermove',e=>{
      const el=e.target as HTMLElement;
      if(!el.hasPointerCapture(e.pointerId)||e.pointerType==='mouse'||this.mode!=='play')return;
      if(el.classList.contains('ar-stick'))move(e,el);
      else{
        const k=this.game.settings.data.touchSens*1.7;
        input.addLook(e.movementX*k,e.movementY*k);
      }
    });
    this.root.addEventListener('lostpointercapture',e=>{
      const el=e.target as HTMLElement;
      if(el.classList.contains('ar-stick')){
        el.firstElementChild?.removeAttribute('style');
        this.controls.x=this.controls.y=0;
      }
      if(el.dataset.pad==='guard')input.setButton(2,false);
      if(el.dataset.pad==='slash')input.setButton(0,false);
    });
  }

  private toggleDemo(){
    const button=this.root.querySelector<HTMLElement>('[data-arena=demo]')!;
    if(this.demo){
      this.demo=undefined;
      button.setAttribute('aria-pressed','false');
      button.removeAttribute('aria-label');
      button.querySelector('span')!.textContent='Preview combo';
      this.match.player!.reset(0,0,0);
    }else{
      this.demo={button,next:0,time:0};
      button.setAttribute('aria-pressed','true');
      button.setAttribute('aria-label','Stop preview');
    }
  }

  /** Run the same move queue as the match, with the root pinned to the
   * display mark. No opponents, hits, camera impulses or match clock. */
  private showCombo(dt:number){
    const demo=this.demo!,f=this.match.player!,moves=ARENA_COMBOS[f.weapon];
    const events:MeleeEvent[]=[];
    demo.time+=dt;
    while(demo.time>=1/120){
      demo.time-=1/120;
      // A shielded preview starts with the actual guard and bash, then
      // uses the normal queue to link the two remaining cuts.
      const guard=demo.next===0&&f.shield!=='none';
      const bash=guard&&f.phase==='guard'&&f.progress>=1;
      const queue=!guard&&(demo.next===0||f.phase==='release'&&f.progress>=.5&&f.combo===demo.next);
      const attack=queue&&demo.next<moves.length?moves[demo.next++]:undefined;
      if(bash)demo.next++;
      f.advance(1/120,{attack,guard,bash},events);
      f.x=f.z=0;
      if(f.phase==='idle'){this.toggleDemo();return;}
    }
    for(const e of events)this.effect(e);
    if(f.combo||f.phase==='guard'){
      const el=demo.button.querySelector('span')!;
      const move=f.bashing?'Bash':f.strike[0].toUpperCase()+f.strike.slice(1);
      const label=f.combo?f.combo+' / 3  ·  '+move:'Raise shield';
      if(el.textContent!==label)el.textContent=label;
    }
  }

  private effect(e:MeleeEvent){
    const p=this.match.player, a=this.game.audio;
    const personal=!!p&&(e.source===p.id||e.target===p.id);
    const actor=this.match.fighters[e.source], pitch=actor.bashing?.75:voice[actor.weapon];
    if(actor.rifle&&e.kind!=='ko')a.shot(0,actor.x,1.4,actor.z,false);
    this.stage.contact(e,personal);
    const sound=(name:string,gain:number,pitch:number)=>a.play(name,'sfx',gain*(personal?1:.72),pitch,e.x,1.2,e.z,personal?12:6,45);
    if(personal){
      this.hud?.event(e,p);
      if(e.kind==='parry'&&e.target===p.id)this.parries++;
      if(e.kind==='evade'&&e.target===p.id){
        this.opening=.39;
        // Pitch the second note above the dodge sound so the player can
        // recognize the opportunity with their eyes still on the rival.
        a.play('bronze','sfx',.31,1.28);
        a.play('bronze','sfx',.27,1.91,undefined,undefined,undefined,18,320,.068);
      }
      if((e.kind==='hit'||e.kind==='parry')&&!this.game.settings.data.reducedMotion)
        this.hold=e.kind==='parry'?.056:Math.min(.063,.044/pitch);
      if(e.kind==='ko'&&e.target===p.id)this.seatDelay=p.execution?0:1.1;
    }
    switch(e.kind){
      case 'swing':
        sound('sweep',actor.bashing?.47:.7,pitch*(actor.strike==='thrust'?1.18:1)+.031*(actor.combo-1));
        if(actor.counter)sound('steel',.34,1.49);
        break;
      case 'evade':sound('cloth',.42,.78);break;
      case 'parry':sound('steel',.9,1.24);break;
      case 'block':{
        const shield=this.match.fighters[e.target].shield;
        sound(shield==='kite'?'wood':'steel',.64,shield==='buckler'?1.18:.89*pitch);
        sound('clack',.37,.7);
        break;
      }
      case 'break':sound('steel',.68,.58);sound('wood',.7,.85);break;
      case 'hit':ArenaCombatRig.sound(actor,sound);sound('thud',.92,.47+.54*pitch);sound('clack',.52,.78*pitch);break;
      case 'feint':case 'dodge':sound('cloth',.48,e.kind==='feint'?1.26:.83);break;
      case 'ko':sound('bronze',.43,.8);break;
    }
  }

  tick(dt:number){
    const {game:g,match:m,controls:c}=this,p=m.player;
    const preview=this.mode==='rack'||this.mode==='help';
    const active=this.mode==='play';
    // The opening is measured in wall time. Inputs remain live throughout
    // and the action returns to full speed as soon as the counter begins.
    const ease=active&&p?.evadeWindow?smoothstep(0,.24,this.opening):0;
    const step=dt*(active&&this.hold>0?.26:1-.73*ease);
    if(active){
      this.seatDelay=Math.max(0,this.seatDelay-dt);
      this.opening=Math.max(0,this.opening-dt);
      const prior=c.target;
      const finishing=!!p?.execution;
      const action=p?.hp&&!finishing?c.sample(dt,p,m.fighters,g.input,g.settings.data):{};
      if(c.target&&prior!==c.target&&m.phase==='fight')g.audio.play('token','ui',.18,1.36);
      const phase=m.phase;
      this.hold=Math.max(0,this.hold-dt);
      for(const e of m.step(step,action))this.effect(e);
      if(p&&finishing&&!p.execution){
        c.yaw=p.yaw;
        c.target=undefined;
      }
      // A small intake of breath before release. Leave nearby non-target
      // swings on their own spatial audio so the focused cue stays clear.
      const foe=c.target;
      const threat=p?.hp&&foe?.hp&&foe.phase==='windup'&&foe.remaining<=.165&&
        Math.hypot(foe.x-p.x,foe.z-p.z)<foe.reach+.8?foe.id:-1;
      if(threat!==this.warning&&threat!==-1)g.audio.play('cloth','sfx',.36,1.72);
      this.warning=threat;
      if(phase!==m.phase){
        if(m.phase==='ready'){c.reset(0);this.seatDelay=this.hold=this.opening=0;}
        if(m.phase==='over'){
          if(!recordStitchArena(m))g.ui.note('Arena result not saved. Check storage and retry.');
          this.menu('result',results(m,this.parries),p?'fight':'watch');
          g.honors.arena(m,this.stage,this.root);
        }
        if(m.phase!=='ready')g.audio.play('bronze','sfx',.62,m.phase==='fight'?1.32:.68);
      }
    }else if(this.mode==='result')m.step(dt);
    else if(this.mode==='rack'&&this.demo)this.showCombo(dt);
    this.stage.draw(this.mode==='pause'?0:step,m,c,preview,!preview&&this.seated);
    this.hud?.update(dt,m,this.stage,c,this.seated);
    g.audio.setIndoor(0);
    g.audio.update(dt,undefined,false,this.mode==='result'?this.resultCue:
      active?(m.phase==='fight'?'active':'tension'):'atlas');
  }
  dispose(){
    this.game.honors.dispose();
    this.inputLife.abort();
    this.mode='rack';
    this.game.input.exploring=false;
    this.game.input.unlock();
    this.game.input.buttons.fill(false);
    this.game.input.endFrame();
    this.stage.dispose();
    dismissOverlay(this.root);
  }
}
