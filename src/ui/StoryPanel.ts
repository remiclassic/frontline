import type { Game } from '../Game';
import { DIFFICULTY_IDS, DIFFICULTY, MODES } from '../config';
import { chapter, commitment, ending, stage } from '../core/StoryRun';
import { storyPhases } from '../core/StoryChapters';
import { chapterIds, current, finished, freshStory, isOpen, progressLabel, reportIds, reportUnlocks, blankStep } from '../core/StorySave';
import { MAPS } from '../world/maps';
import { mountStoryPuzzle } from './StoryPuzzle';
import { BellFilm } from './BellFilm';
import { afterStep, availableScenes, sceneNames, type Moment } from '../core/BellScript';
import './story.css';

const acts=['A voice off the map','Forty-three doors','The marshal’s hand','The price of dry ground'];
const button=(action:string,label:string,main=false)=>`<button class="nb-button${main?' nb-primary':''}" data-nb="${action}">${label}</button>`;
const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export class StoryPanel {
  selected='01';
  private box!:HTMLElement;
  private tab:'chapters'|'reports'|'journal'='chapters';
  private returning=false;
  private board=false;
  private reset=false;
  private previous='';
  private beforeBattle=0;
  film?:BellFilm;
  stopFilm(){
    this.film?.dispose();
    this.film=undefined;
  }
  private scene(id:string,beat:Moment,start=false){
    const run=this.run;
    const label=start?(run.stage==='battle'?'Deploy →':'Investigate →'):'Return →';
    this.film=new BellFilm(this.g,this.box,chapter(id),beat,label,complete=>{
      this.stopFilm();
      if(complete&&start&&id===this.selected&&run.introduced(id)){
        if(this.begin())return;
      }
      this.draw();
    });
  }
  private begin(){
    if(this.run.stage==='puzzle')this.board=true;
    if(this.run.stage!=='battle')return false;
    this.beforeBattle=this.run.progress.battles;
    this.returning=true;this.previous=this.selected;this.run.result='';
    this.g.startStoryBattle();return true;
  }
  private transition(){
    const p=this.run.data.progress[this.selected];
    if(!p){this.draw();return}
    this.updateLabels();
    this.scene(this.selected,afterStep(this.selected,p));
  }
  private get run(){return this.g.story}
  constructor(private g:Game){}
  get label(){return progressLabel(this.run.live)}
  updateLabels(){
    document.querySelectorAll<HTMLElement>('[data-story-label]').forEach(el=>el.textContent=this.label);
  }
  open(box:HTMLElement){
    this.box=box;
    const run=this.run;
    if(!this.returning){
      run.exitPractice();run.save.refresh();
      this.selected=run.live.selected;
      this.tab=this.selected.startsWith('D')?'reports':'chapters';
      this.previous='';
    }
    const cleared=this.returning&&(run.data.progress[this.selected]?.battles??0)>this.beforeBattle;
    this.returning=false;
    this.reset=false;this.board=false;
    if(!isOpen(run.live,this.selected))this.selected=current(run.live);
    if(cleared){this.transition();return}
    this.draw();
  }
  private draw(){
    const {run,selected:id,box}=this;
    const d=run.data,base=run.live,c=chapter(id),report=id.startsWith('D');
    const count=finished(base),detours=reportIds.filter(key=>base.progress[key]?.done).length;
    const p=d.progress[id]??blankStep();
    const step=stage(d,id);
    const photos=new URL(`./fields/${c.map}.jpg`,document.baseURI).href;
    const header=`<div class="nb-top"><div><small>STORY MODE</small><strong>The Ninth Bell</strong></div>
      <div class="nb-progress"><span>${count} / 16 chapters &nbsp; · &nbsp; ${detours} / 12 detours</span>
      <progress max="16" value="${count}" aria-label="Completed chapters"></progress></div>
      <button class="nb-button nb-close" data-act="close" aria-label="Close story">×</button></div>`;
    const info=`<div class="nb-kicker">${run.replay?'Practice · ':''}${report?'Detour':'Chapter'} ${id} &nbsp; / &nbsp; ${MAPS[c.map].name}</div>`;
    const alert=run.save.warning?`<div class="nb-alert" role="status">${run.save.warning}</div>`:'';
    let html=header+alert;
    if(this.reset){
      html+=`<div class="nb-content"><h2>Begin again?</h2><p>This replaces the current Ninth Bell story, all of its decisions and detours. Your company and other campaigns will stay as they are.</p>
        <div class="nb-actions">${button('cancel','Keep story',true)}${button('confirm','Start new story')}</div></div>`;
    }else if(this.board){
      html+=`<div class="nb-content">${info}<div id="nb-puzzle"></div>${button('back','← Chapter briefing')}</div>`;
    }else{
      const phases=storyPhases(id,d.choices,d.difficulty),phase=phases[p.battles];
      const badge=phase?.hunt?'Beast Hunt':phase?.frontier?'Wild Frontiers':phase?MODES[phase.battle.mode].name:'';
      const begun=!!d.progress[id];
      const fresh=!p.introduced&&!p.battles&&!p.solved&&!p.losses;
      const summary=fresh&&id==='01'?'Your first Bell Day as captain. Eight towns wait for the morning roll. Clover has saved you a place beside the marshal.':
        fresh&&id==='08'?'At Switchback Station, the bell keeper is setting places for supper. You finally get to meet the voice on the line.':c.intro;
      const subtitle=step==='done'?'Chapter complete':step==='choice'?'A decision for the company':step==='bell'?'Homecoming':
        step==='puzzle'?'Investigation':badge+(phases.length>1?' · '+(p.battles+1)+' / '+phases.length:'');
      html+=`<div class="nb-banner" style="--nb-image:url('${photos}')"><div>${info}<h2>${c.title}</h2>
        <p>${step==='done'?c.outro:summary}</p></div></div><div class="nb-content">`;
      if(run.result&&this.previous===id)html+=`<div class="nb-result" role="status">${run.result}</div>`;
      html+=`<div class="nb-kicker">${subtitle}${p.solved?' &nbsp; · &nbsp; Puzzle solved':''}${p.battles?' &nbsp; · &nbsp; '+p.battles+' field stage'+(p.battles===1?'':'s')+' cleared':''}</div>`;
      if(step==='done'){
        if(id==='16')html+=ending(d.choices).map(line=>'<p>'+line+'</p>').join('')+'<p><em>Nine bells answer. Forty-three households are home.</em></p>';
        const next=current(base);
        html+='<div class="nb-actions">'+(count<16?button('next','Continue · '+chapter(next).title+' →',true):button('reports','Explore detours',true))+
          button('replay','Replay chapter')+'</div>';
      }else if(step==='choice'){
        const q=commitment(id)!;
        html+=`<p>${q.question} Your choice stays with this story.</p><div class="nb-options">${q.options.map(([v,t,hint])=>button('choose:'+v,`<b>${t}</b><span>${hint}</span>`)).join('')}</div>`;
      }else if(step==='bell'){
        html+='<p>Hang Fen’s carved leaf with the other forty-two. Nell hands you the rope. The table is waiting.</p>'+button('bell','Ring the ninth bell',true);
      }else{
        const text=step==='puzzle'?c.objective:phase.objective;
        const action=fresh?(id==='01'?'Start story':report?'Start detour':'Start chapter'):step==='puzzle'?'Solve puzzle':p.losses?'Retry battle':begun?'Continue battle':'Deploy';
        html+=`<p>${escapeText(text)}</p><div class="nb-actions">${run.save.blocked?'':button('begin',action+' →',true)}
          <div class="nb-difficulty" role="group" aria-label="Difficulty">${DIFFICULTY_IDS.map(k=>`<button class="nb-button" data-nb="difficulty:${k}" aria-pressed="${d.difficulty===k}">${DIFFICULTY[k].name}</button>`).join('')}</div></div>`;
      }
      html+='<div class="nb-reels">'+button('intro','▶ Watch introduction')+
        availableScenes(id,p).filter(k=>id!=='01'||k!=='open').map(k=>button('film:'+k,'▶ '+sceneNames[k])).join('')+'</div>';
      html+=`<div class="nb-save">${run.replay?'Practice · Story progress unchanged':run.save.warning?'Check save status above.':'Autosaves on this device after each puzzle, field stage and choice. An unfinished battle restarts.'}</div>
        </div><div class="nb-content nb-library">
        <div class="nb-tabs">${(['chapters','reports','journal'] as const).map((t,i)=>`<button class="nb-button" aria-pressed="${t===this.tab}" data-nb="${t}">${['Chapters','Detours','Journal'][i]}</button>`).join('')}</div>`;
      if(this.tab==='journal'){
        const lines=Object.entries(base.choices).map(([key,value])=>{
          const row=['04','08','12'].map(commitment).find(q=>q?.key===key);
          const picked=row?.options.find(v=>v[0]===value);
          return picked?`<p><b>${picked[1]}</b> · ${picked[2]}</p>`:`<p>Flooded the ${value==='rail'?'rail yards':'orchard terraces'}.</p>`;
        });
        html+=lines.join('')||'<p>Your first decision comes at Ironwood Relay in chapter 04.</p>';
        html+=[...chapterIds,...reportIds].filter(k=>base.progress[k]?.done).map(k=>`<p><b>${k} · ${chapter(k).title}</b><br>${chapter(k).outro}</p>`).join('');
      }else{
        const isReport=this.tab==='reports';
        const keys=isReport?reportIds:chapterIds;
        const group=isReport?3:4;
        html+=acts.map((name,i)=>`<div class="nb-act">${isReport?'After chapter '+reportUnlocks[i]:'Act '+(i+1)+' · '+name}</div><div class="nb-index">`+
          keys.slice(i*group,i*group+group).map(k=>{
            const item=chapter(k),done=base.progress[k]?.done,open=isOpen(base,k);
            return `<button class="nb-entry" data-nb="select:${k}" ${open?'':'disabled'} aria-pressed="${k===id}">
              <span>${k} &nbsp; ${done?'✓ Complete':!open?'Locked':base.progress[k]?'Continue':'Available'}</span><b>${item.title}</b></button>`;
          }).join('')+'</div>').join('');
      }
      html+='<div class="nb-actions nb-end">'+button('reset','New story')+button('leave','Return to menu')+'</div></div>';
    }
    box.innerHTML='<div class="nb-book">'+html+'</div>';
    box.scrollTop=0;
    const page=box.querySelector<HTMLElement>('.nb-book')!;
    page.addEventListener('click',e=>{
      const target=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-nb]');
      if(target&&!target.disabled&&page.isConnected){
        this.g.audio.uiClick();
        this.action(target.dataset.nb!);
      }
    });
    this.updateLabels();
    if(this.board){
      const host=page.querySelector<HTMLElement>('#nb-puzzle')!;
      host.dataset.runId=d.run+(run.replay?'-practice':'');
      host.dataset.crew=d.choices.train??'';
      mountStoryPuzzle(host,id,(help,basin)=>{
        if(!host.isConnected||run.id!==id||!this.g.ui.modalOpen)return;
        this.board=false;
        if(run.solve(help,basin))this.transition();else this.draw();
      });
    }
  }
  private action(value:string){
    const [cmd,v]=value.split(':');
    const run=this.run;
    let keepScroll=false;
    switch(cmd){
      case 'leave':this.g.ui.closeModal();return;
      case 'intro':this.scene('01','open');return;
      case 'film':{
        const available=availableScenes(this.selected,run.data.progress[this.selected]??blankStep());
        const scene=available.find(k=>k===v);
        if(scene)this.scene(this.selected,scene);
        return;
      }
      case 'begin':
        if((run.id!==this.selected||!run.data.progress[this.selected])&&!run.start(this.selected))break;
        if(!run.progress.introduced&&!run.progress.battles&&!run.progress.solved&&!run.progress.losses){
          this.scene(this.selected,'open',true);return;
        }
        if(this.begin())return;
        break;
      case 'choose':if(run.choose(v)){this.transition();return}break;
      case 'bell':if(run.ring()){this.transition();return}break;
      case 'back':this.board=false;break;
      case 'next':case 'select':{
        const target=cmd==='next'?current(run.live):v;
        if(!isOpen(run.live,target))return;
        run.exitPractice();
        this.selected=target;
        this.tab=target.startsWith('D')?'reports':'chapters';
        if(!run.live.progress[target]?.done)run.start(target);
        break;
      }
      case 'replay':run.start(this.selected);break;
      case 'difficulty':{
        const level=DIFFICULTY_IDS.find(k=>k===v);
        if(!level)return;
        if(run.replay)run.data.difficulty=level;
        else run.save.update(d=>d.difficulty=level);
        break;
      }
      case 'chapters':case 'reports':case 'journal':this.tab=cmd;keepScroll=true;break;
      case 'reset':this.reset=true;break;
      case 'cancel':this.reset=false;break;
      case 'confirm':
        run.exitPractice();run.save.write(freshStory(),true);
        this.selected=run.live.selected;this.tab='chapters';this.reset=false;
        break;
    }
    const top=this.box.scrollTop;
    this.draw();
    if(keepScroll)this.box.scrollTop=top;
  }
}
