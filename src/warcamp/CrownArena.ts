import type { Game } from '../Game';
import { MeleeControls } from '../player/MeleeControls';
import { ArenaStage } from '../render/ArenaStage';
import { Lists } from '../sim/Lists';
import type { MeleeWeapon, MeleeEvent } from '../sim/Melee';
import { ArenaHUD, arenaMenu, arms, instructions, results } from './ArenaUI';
import './arena.css';

type Mode='rack'|'help'|'play'|'pause'|'result';

/** A camp visit owns the match, its scene and its controls. Entering or
 * leaving the lists never equips a weapon in a battlefield kit. */
export class CrownArena {
  readonly stage:ArenaStage;
  private mode:Mode='rack';
  private root=document.createElement('div');
  private selected:MeleeWeapon='longsword';
  private match=new Lists(this.selected);
  private controls=new MeleeControls();
  private hud?:ArenaHUD;
  private parries=0;
  private hold=0;
  private inputLife=new AbortController();
  private seatDelay=0;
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
  private get seated(){return !this.match.player||!this.match.player.hp&&this.seatDelay<=0;}
  private menu(mode:Mode,html:string,focus:string){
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
  private rack(pick?:MeleeWeapon){
    this.selected=pick??this.selected;
    this.match=new Lists(this.selected);
    this.match.player!.reset(0,0,0);
    this.menu('rack',arenaMenu(this.selected),pick?'pick:'+pick:'fight');
  }
  private start(watch:boolean){
    this.match=new Lists(watch?null:this.selected);
    this.controls.reset(0);
    this.controls.focus=!!this.game.touch||this.game.input.padActive;
    this.stage.gallery=false;
    this.hold=this.parries=this.seatDelay=0;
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
    if(this.mode==='play')this.menu('pause',instructions(this.game,true,!this.match.player),'resume');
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

  private effect(e:MeleeEvent){
    const p=this.match.player, a=this.game.audio;
    const personal=!!p&&(e.source===p.id||e.target===p.id);
    const heavy=['maul','axe'].includes(this.match.fighters[e.source].weapon);
    this.stage.contact(e,personal);
    const sound=(name:string,gain:number,pitch:number)=>a.play(name,'sfx',gain*(personal?1:.72),pitch,e.x,1.2,e.z,personal?12:6,45);
    if(personal){
      this.hud?.event(e,p);
      if(e.kind==='parry'&&e.target===p.id)this.parries++;
      if((e.kind==='hit'||e.kind==='parry')&&!this.game.settings.data.reducedMotion)this.hold=.048;
      if(e.kind==='ko'&&e.target===p.id)this.seatDelay=1.1;
    }
    switch(e.kind){
      case 'swing':sound('sweep',.7,heavy?.85:1.16);break;
      case 'parry':sound('steel',.9,1.24);break;
      case 'block':sound('steel',.64,heavy?.7:.9);sound('clack',.37,.7);break;
      case 'break':sound('steel',.68,.58);sound('wood',.7,.85);break;
      case 'hit':sound('thud',.92,heavy?.68:.95);sound('clack',.52,heavy?.61:1.05);break;
      case 'feint':case 'dodge':sound('cloth',.48,e.kind==='feint'?1.26:.83);break;
      case 'ko':sound('bronze',.43,.8);break;
    }
  }

  tick(dt:number){
    const {game:g,match:m,controls:c}=this,p=m.player;
    const preview=this.mode==='rack'||this.mode==='help';
    const active=this.mode==='play';
    const step=active&&this.hold>0?.26*dt:dt;
    if(active){
      this.seatDelay=Math.max(0,this.seatDelay-dt);
      const action=p?.hp?c.sample(dt,p,m.fighters,g.input,g.settings.data):{};
      const phase=m.phase;
      this.hold=Math.max(0,this.hold-dt);
      for(const e of m.step(step,action))this.effect(e);
      if(phase!==m.phase){
        if(m.phase==='ready'){c.reset(0);this.seatDelay=0;}
        if(m.phase==='over')this.menu('result',results(m,this.parries),p?'fight':'watch');
        if(m.phase!=='ready')g.audio.play('bronze','sfx',.62,m.phase==='fight'?1.32:.68);
      }
    }else if(this.mode==='result')m.step(dt);
    this.stage.draw(this.mode==='pause'?0:step,m,c,preview,!preview&&this.seated);
    this.hud?.update(dt,m,this.stage,c,this.seated);
    g.audio.setIndoor(0);
    g.audio.update(dt,undefined,false,this.mode==='result'?(p&&m.winner===1?'loss':'win'):
      active?(m.phase==='fight'?'active':'tension'):'atlas');
  }
  dispose(){
    this.inputLife.abort();
    this.mode='rack';
    this.game.input.exploring=false;
    this.game.input.unlock();
    this.game.input.buttons.fill(false);
    this.game.input.endFrame();
    this.stage.dispose();
    this.root.remove();
  }
}
