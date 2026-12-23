import { StorySave, blankStep, current, isOpen, finished, type StoryData } from './StorySave';
import { storyChapters, storyPhases, type StoryChoices } from './StoryChapters';
import type { Match } from '../sim/Match';

export const commitments = {
  '04': {key:'repair', question:'Where should the only repair crew go?', options:[
    ['mast','Relay mast','Clear visibility in the marsh and a recon group at Twinfang.'],
    ['span','Alder Bridge','Send extra supplies and logistics crews towards the canyon.']]},
  '08': {key:'train', question:'Both crews made it to the junction. Who gets the express connection to the foundry?', options:[
    ['millwrights','Millwrights','Bring extra reserves to the foundry and the pass.'],
    ['printers','Printers','Prepare the first bend of the mould and mark the drain through Broken City.']]},
  '12': {key:'seal', question:'Who gets Rowan’s signed order?', options:[
    ['public','Public record','Cover the addresses. Let both armies read the order.'],
    ['council','Graft council','Trust Nell with the original. Her couriers will guide you.']]}
} as const;
export function commitment(id:string){return commitments[id as keyof typeof commitments]}
export function chapter(id:string){return storyChapters.find(c=>c.id===id)!}
export function stage(d:StoryData,id:string){
  const p=d.progress[id]??blankStep();
  const c=chapter(id);
  if(p.done)return 'done';
  if(!p.solved&&c.puzzleFirst)return 'puzzle';
  if(p.battles<storyPhases(id,d.choices,d.difficulty).length)return 'battle';
  if(!p.solved)return 'puzzle';
  if(commitment(id))return 'choice';
  return id==='16'?'bell':'done';
}
export function ending(c:StoryChoices){
  return [
    c.basin==='rail'?'Water covers the rail yards. The apple trees are still standing. You carry the first winter basket onto Rivet and Timber’s ferry.':'The orchard terraces lie underwater. A train brings food for winter. You plant Bramble’s cutting in the station garden.',
    c.repair==='mast'?'Nell’s voice carries all the way to camp on the restored relay.':'The first cart over the bridge carries a bench for the supper.',
    c.train==='printers'?'The printers hang a new map above the door.':'The millwrights hang a new bell above the door.',
    c.seal==='public'?'Rowan reads his confession to the Assembly. Senn signs the correction.':'Rowan and Senn answer to the families. Nell keeps their testimony safe.',
    '“Stars are for the ones who walked,” Clover says. “And the ones we carried?” asks Nell. You hang Fen’s leaf. “They get a place at the table.”'
  ];
}

/** The menu and the match share this cursor. Practice is a separate, disposable snapshot. */
export class StoryRun {
  private practice?:StoryData;
  private attempt?:{id:string;index:number;revision:number;run:string};
  result='';
  constructor(readonly save=new StorySave()){}
  get live(){return this.save.data}
  get data(){return this.practice??this.live}
  get replay(){return !!this.practice}
  get playing(){return !!this.attempt}
  get id(){return this.data.selected}
  get progress(){return this.data.progress[this.id]??blankStep()}
  get stage(){return stage(this.data,this.id)}
  get phase(){return storyPhases(this.id,this.data.choices,this.data.difficulty)[this.progress.battles]}
  private change(mutate:(d:StoryData)=>void){
    if(!this.practice)return this.save.update(mutate);
    mutate(this.practice);this.practice.revision++;return true;
  }
  cancel(){this.attempt=undefined}
  exitPractice(){this.practice=undefined;this.result=''}
  start(id:string){
    if(this.playing||!isOpen(this.live,id))return false;
    this.exitPractice();
    if(this.live.progress[id]?.done){
      this.practice=structuredClone(this.live);
      this.practice.selected=id;
      this.practice.progress[id]=blankStep();
      return true;
    }
    return this.change(d=>{d.selected=id;d.progress[id]??=blankStep()});
  }
  introduced(id:string){
    if(this.id!==id||!this.data.progress[id]||this.playing)return false;
    return this.change(d=>d.progress[id].introduced=true);
  }
  beginBattle(){
    if(this.playing||this.stage!=='battle')return;
    const {run,revision}=this.data;
    this.attempt={id:this.id,index:this.progress.battles,run,revision};
    return this.phase;
  }
  settle(m:Pick<Match,'playerSummary'|'winner'|'frontier'|'endReason'>){
    const a=this.attempt;
    this.attempt=undefined;
    if(!a||a.id!==this.id||a.revision!==this.data.revision||a.run!==this.data.run||a.index!==this.progress.battles)return;
    const p=m.playerSummary();
    const escape=m.frontier;
    const victory=escape?escape.extracted&&escape.personal>0:m.winner===p.team;
    const ok=p.spawnCount>0&&(victory||a.id==='03'||a.id==='10');
    const accepted=this.change(d=>{
      const step=d.progress[a.id]??=blankStep();
      if(ok)step.battles++;else step.losses++;
      this.credit(d);
    });
    if(!accepted){this.result='The saved checkpoint changed. Reopen the chapter to continue.';return}
    this.result=ok?(victory?'Field objective complete.':a.id==='03'?'The chapel fell. A patrol brings the bell book through the trenches.':'The press crew escaped with the pattern.') :
      p.spawnCount===0?'Deploy with your company to earn this checkpoint.':
      escape?'Bank cargo personally, then escape on a friendly pad. Your checkpoint is safe.':
      'The company has regrouped. Retry this battle or adjust the difficulty.';
  }
  solve(assisted:boolean,basin?:StoryChoices['basin']){
    if(this.stage!=='puzzle'||(this.id==='16'&&!basin))return false;
    this.result='';
    return this.change(d=>{
      const p=d.progress[d.selected]??=blankStep();
      p.solved=true;p.assisted=assisted;
      if(d.selected==='16')d.choices.basin=basin;
      this.credit(d);
    });
  }
  choose(value:string){
    const decision=commitment(this.id);
    if(this.stage!=='choice'||!decision?.options.some(o=>o[0]===value))return false;
    return this.change(d=>{
      Object.assign(d.choices,{[decision.key]:value});
      this.credit(d,true);
    });
  }
  ring(){
    if(this.stage!=='bell')return false;
    return this.change(d=>this.credit(d,true));
  }
  private credit(d:StoryData,commit=false){
    const id=d.selected,p=d.progress[id];
    if(p.solved&&p.battles===storyPhases(id,d.choices,d.difficulty).length&&(commit||(!commitment(id)&&id!=='16'))){
      p.done=true;
      if(!this.replay)d.selected=finished(d)===16?'16':current(d);
    }
  }
}
