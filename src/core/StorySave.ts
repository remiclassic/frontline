import { progressStore } from './CaptainStorage';
import { DIFFICULTY_IDS, type Difficulty } from '../config';
import { storyChapters, type StoryChoices } from './StoryChapters';
import { bankStitchMilestones, notifyStitchFeat } from './StitchFeats';

export const storyKey = 'frontline.story.v1';
export const reportUnlocks = [4,8,12,14];
export const numberOf = (n:number)=>String(n).padStart(2,'0');
export const chapterIds = Array.from({length:16},(_,i)=>numberOf(i+1));
export const reportIds = Array.from({length:12},(_,i)=>'D'+numberOf(i+1));
const ids = [...chapterIds,...reportIds];
export type Checkpoint = { solved:boolean; assisted:boolean; battles:number; done:boolean; losses:number; introduced?:boolean };
export type StoryData = {
  version:1; run:string; revision:number; difficulty:Difficulty; choices:StoryChoices;
  selected:string; progress:Record<string,Checkpoint>;
};
export function freshStory():StoryData {
  return {version:1,run:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),
    revision:0,difficulty:'normal',choices:{},selected:'01',progress:{}};
}
export const blankStep=():Checkpoint=>({solved:false,assisted:false,battles:0,done:false,losses:0});
export const finished=(d:StoryData)=>chapterIds.filter(id=>d.progress[id]?.done).length;
/** Read one live run at a time. No practice copy or earlier run contributes
 * missing reports to a later one. The last chapter includes the bell action. */
export function storyStitches(d?:StoryData){
  const chapters=d?finished(d):0;
  const detours=reportIds.filter(id=>d?.progress[id]?.done);
  const early=reportIds.slice(0,6).filter(id=>detours.includes(id)).length;
  return {
    '09':{have:Math.min(chapters,4),need:4},
    '35':{have:chapters,need:16},
    '36':{have:chapters+detours.length,need:28,detail:chapters+'/16 chapters · '+detours.length+'/12 detours'},
    'S06':{have:Math.min(1,detours.length),need:1},
    'S12':{have:Math.min(chapters,8)+early,need:14,detail:Math.min(chapters,8)+'/8 chapters · '+early+'/6 early detours'},
  };
}
export const current=(d:StoryData)=>chapterIds[finished(d)]??'16';
export function isOpen(d:StoryData,id:string) {
  const index=reportIds.indexOf(id);
  return index>=0 ? finished(d)>=reportUnlocks[Math.floor(index/3)] : chapterIds.includes(id)&&Number(id)<=finished(d)+1;
}
export function progressLabel(d:StoryData) {
  const n=finished(d);
  return n===16?'Complete · 16/16 chapters':!Object.keys(d.progress).length?'Start · 0/16 chapters':
    'Continue '+(d.selected.startsWith('D')?'detour ':'ch. ')+d.selected+' · '+n+'/16';
}
const count=(v:number,limit=1e8)=>Number.isSafeInteger(v)&&v>=0&&v<=limit;
export function validStory(value:unknown):value is StoryData {
  const d=value as StoryData;
  if(!d||d.version!==1||!count(d.revision)||typeof d.run!=='string'||!/^[a-z0-9-]{1,40}$/.test(d.run)||
    !DIFFICULTY_IDS.includes(d.difficulty)||!d.progress||typeof d.progress!=='object'||Array.isArray(d.progress)||
    !d.choices||typeof d.choices!=='object'||Array.isArray(d.choices)||!ids.includes(d.selected))return false;
  const options:Record<string,string[]>={repair:['mast','span'],train:['millwrights','printers'],seal:['public','council'],basin:['orchard','rail']};
  if(!Object.entries(d.choices).every(([key,v])=>Object.hasOwn(options,key)&&options[key].includes(v)))return false;
  for(const [id,p] of Object.entries(d.progress)){
    const phases=id==='08'||id==='D02'?2:1;
    if(!ids.includes(id)||!p||typeof p.solved!=='boolean'||typeof p.assisted!=='boolean'||typeof p.done!=='boolean'||
      (p.introduced!==undefined&&typeof p.introduced!=='boolean')||
      !count(p.battles,phases)||!count(p.losses)||(p.assisted&&!p.solved))return false;
    const first=storyChapters.find(c=>c.id===id)!.puzzleFirst;
    if(first?!p.solved&&p.battles>0:p.solved&&p.battles<phases)return false;
    const ready=p.battles===phases&&p.solved;
    if(p.done&&!ready||!p.done&&ready&&!['04','08','12','16'].includes(id))return false;
  }
  if(!chapterIds.slice(0,finished(d)).every(id=>d.progress[id]?.done))return false;
  if(!isOpen(d,d.selected)||Object.keys(d.progress).some(id=>!isOpen(d,id)))return false;
  return (['repair','train','seal','basin'] as const).every((key,i)=>{
    const p=d.progress[numberOf((i+1)*4)];
    return !!d.choices[key]===!!(i===3?p?.solved:p?.done);
  });
}

type Store=Pick<Storage,'getItem'|'setItem'>;
/** Story mutations are small, atomic snapshots. Keep unsaved progress in this session on quota errors. */
export class StorySave {
  data=freshStory();
  warning='';
  private original:string|null=null;
  private dirty=false;
  private damaged=false;
  constructor(private store?:Store){this.refresh()}
  private storage(){return this.store??progressStore()}
  refresh(){
    if(this.dirty)return;
    try {
      const raw=this.storage().getItem(storyKey);
      this.original=raw;
      const parsed=raw===null?freshStory():JSON.parse(raw);
      if(!validStory(parsed))throw Error();
      this.data=parsed;this.warning='';this.damaged=false;
    } catch {
      this.damaged=this.original!==null;
      this.warning=this.damaged?'Unreadable story save. Restore a backup or start a new story.':'Storage unavailable. Progress lasts for this visit.';
    }
  }
  write(next:StoryData,replace=false){
    if(this.damaged&&!replace)return false;
    if(!validStory(next))throw Error('Invalid story checkpoint');
    try{
      const storage=this.storage();
      if(storage.getItem(storyKey)!==this.original){
        this.dirty=false;this.refresh();
        this.warning='Story changed in another tab. Loaded the latest checkpoint.';
        return false;
      }
      const prior=this.damaged||this.original===null?undefined:JSON.parse(this.original) as StoryData;
      const before=storyStitches(prior);
      if(replace&&!bankStitchMilestones(before,storage)){
        this.warning='Could not keep your armour rewards. Check storage before starting a new story.';
        return false;
      }
      if(this.damaged&&this.original!==null)storage.setItem('frontline.recovery.story.'+Date.now(),JSON.stringify({raw:this.original}));
      const raw=JSON.stringify(next);
      storage.setItem(storyKey,raw);
      if(storage.getItem(storyKey)!==raw)throw Error();
      this.original=raw;
      this.dirty=false;this.damaged=false;this.warning='';
      const after=storyStitches(next);
      if((Object.keys(after) as (keyof typeof after)[]).some(id=>
        after[id].have===after[id].need&&before[id].have<before[id].need))notifyStitchFeat(storage);
    } catch {
      this.dirty=true;
      this.warning='Unable to save on this device. Progress lasts for this visit.';
    }
    this.data=next;
    return true;
  }
  update(change:(d:StoryData)=>void){
    const next=structuredClone(this.data);
    change(next);next.revision++;
    return this.write(next);
  }
  get blocked(){return this.damaged}
}
