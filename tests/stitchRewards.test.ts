import { describe, expect, it, vi } from 'vitest';
import { Career, MEDALS } from '../src/core/Career';
import { freshWorks } from '../src/core/Economy';
import { newLife, projects } from '../src/core/FrostLife';
import { letters } from '../src/core/FrostPost';
import { fieldGuide } from '../src/core/FrontierGuide';
import { FIELD_IDS, freshFrontier } from '../src/core/FrontierLedger';
import { courierSteps, firstCamp, Hearth, hearthKey } from '../src/core/Hearth';
import { hollowKey } from '../src/core/HollowNight';
import { BEAST_IDS, concludeHunt, newHunter } from '../src/core/Hunts';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { stitches } from '../src/core/Stitches';
import { recordStitchArena, recordStitchHunt, recordStitchRequest, STITCH_FEAT_EVENT,
  stitchFeatsKey, validStitchFeats } from '../src/core/StitchFeats';
import { stitchProgress } from '../src/core/StitchRewards';
import { chapterIds, freshStory, reportIds, StorySave, storyKey, validStory } from '../src/core/StorySave';
import { DRILLS, TrainingProgress } from '../src/core/Training';
import { bankTrainingStitches } from '../src/core/TrainingHonors';
import { BACKUP_KEY, LOCKER_KEY, newProfile } from '../src/loot/Store';
import { Lists } from '../src/sim/Lists';
import { Conversations } from '../src/warcamp/Conversations';
import { tunes } from '../src/warcamp/OffDutyGames';
import { site } from '../src/warcamp/Places';

class Memory {
  records=new Map<string,string>();
  reject=false;
  get length(){return this.records.size;}
  key(i:number){return [...this.records.keys()][i]??null;}
  getItem(k:string){return this.records.get(k)??null;}
  setItem(k:string,v:string){if(!this.reject)this.records.set(k,v);}
  removeItem(k:string){this.records.delete(k);}
  put(k:string,v:unknown){this.setItem(k,JSON.stringify(v));}
}
function sample(){
  const store=new Memory(),career=new Career(store).data,h=newHunter();
  const progress=()=>stitchProgress(h,career,store);
  const wins=()=>Object.entries(progress()).filter(([,p])=>p.have===p.need).map(([id])=>id).sort();
  return {store,career,h,progress,wins};
}
function story(reports:string[],ring=true){
  const d=freshStory();
  d.choices={repair:'span',train:'printers',seal:'public',basin:'rail'};
  for(const id of [...chapterIds,...reports]){
    d.progress[id]={done:id!=='16'||ring,assisted:true,solved:true,battles:['08','D02'].includes(id)?2:1,losses:1};
  }
  expect(validStory(d)).toBe(true);
  return d;
}

describe('Forty Stitches · evidence from existing saves',()=>{
  it('covers exactly the 35 milestone designs, with no grants or writes on a fresh profile',()=>{
    const {store,progress,wins}=sample();
    const ids=stitches.filter(s=>!['Craft','Laurels'].includes(s.route)&&s.id!=='40').map(s=>s.id);
    expect(Object.keys(progress()).sort()).toEqual(ids.sort());
    expect(ids).toHaveLength(35);
    expect(wins()).toEqual([]);
    expect(store.length).toBe(0);
  });

  it('uses Career totals, distinct earned medals, free lessons and either Courier receipt',()=>{
    const {store,h,career,wins,progress}=sample();
    store.put('frontline.warcamp.post.v1',2);
    expect(progress()['03']).toMatchObject({have:2,need:4,detail:'Deliver the brass hub'});
    store.put('frontline.warcamp.post.v1',4);
    expect(wins()).toEqual(['03']);
    store.removeItem('frontline.warcamp.post.v1');
    const camp=firstCamp();
    camp.courier=true;
    camp.catches=5;
    store.put(hearthKey,camp);
    h.works=freshWorks();
    h.works.owned.push('sunbands','rowancape');
    career.totals={revives:25,captures:30,events:10,supplies:2000};
    career.medals={lifesaver:20,invalid:1};
    expect(wins()).toEqual(['03','10','13','31','32','33','S01','S02']);
    for(const k of Object.keys(MEDALS).slice(0,8))career.medals[k]=1;
    expect(wins()).toContain('S05');
  });

  it('requires the same companion for Kindred and keepsake, and seven distinct missions for the set',()=>{
    const {store,wins}=sample(),camp=firstCamp();
    camp.members[0].completed=true;
    camp.members[1].bond=75;
    store.put(hearthKey,camp);
    expect(wins()).toEqual([]);
    camp.members[0].bond=75;
    store.put(hearthKey,camp);
    expect(wins()).toEqual(['S11']);
    for(const s of camp.members)s.completed=true;
    store.put(hearthKey,camp);
    expect(wins()).toEqual(['37','S11']);
  });

  it('uses only a validated Frostfall locker or its backup, including the lifetime Legendary receipt',()=>{
    const {store,wins}=sample(),p=newProfile();
    p.frostfall={version:1,runs:1,revision:1,records:[],rep:0,post:{delivered:Object.keys(letters).slice(0,3)},
      city:{...newLife(),cases:6,rail:true}};
    p.receipts['legendary-wins']=5;
    store.put(LOCKER_KEY,p);
    expect(wins()).toEqual(['S04']);
    p.receipts['legendary-wins']=6;
    p.frostfall.post!.delivered=Object.keys(letters);
    Object.assign(p.frostfall.city!,{manifest:true,yard:projects.map(x=>x.id)});
    store.put(BACKUP_KEY,p);
    expect(wins()).toEqual(['S04']);
    store.setItem(LOCKER_KEY,'{');
    expect(wins()).toEqual(['21','22','23','S04','S07','S08']);
  });

  it('counts saved trial powers before escape, and all three different Dawn Gate escapes',()=>{
    const {store,wins}=sample();
    store.put(hollowKey,{powers:2,escapes:[],equipped:false});
    expect(wins()).toEqual(['24']);
    store.put(hollowKey,{powers:3,escapes:['nightmare','normal','nightmare'],equipped:false});
    expect(wins()).toEqual([]);
    store.put(hollowKey,{powers:3,escapes:['story','nightmare','normal'],equipped:false});
    expect(wins()).toEqual(['12','24']);
  });

  it('requires twelve complete bestiary entries, personal takedowns and lifetime banked specimens',()=>{
    const {h,progress,wins}=sample();
    const f=h.frontier=freshFrontier();
    for(const id of FIELD_IDS){
      f.studies[id]={encounters:1,kills:1,regions:['hollowlands']};
      for(const drop of fieldGuide[id].drops)f.recovered[drop]=1;
    }
    f.studies.thornback!.kills=0;
    delete f.recovered.relic;
    expect(progress()['38'].have).toBe(10);
    f.recovered.relic=1;
    expect(progress()['38'].detail).toContain('Thornback');
    f.studies.thornback!.kills=1;
    expect(f.stock).toEqual({});
    expect(wins()).toEqual(['38']);
  });

  it('banks only complete same-run story evidence before reset and waits for the final bell',()=>{
    const {store,wins}=sample();
    store.put(storyKey,story(reportIds.slice(0,5),false));
    expect(wins()).toEqual(['09','S06']);
    expect(new StorySave(store).write(freshStory(),true)).toBe(true);
    store.put(storyKey,story(reportIds.slice(5)));
    expect(wins()).toEqual(['09','35','S06']);
    store.put(storyKey,story(reportIds));
    const save=new StorySave(store);
    store.reject=true;
    expect(save.write(freshStory(),true)).toBe(false);
    expect(save.warning).toContain('armour');
    store.reject=false;
    expect(save.write(freshStory(),true)).toBe(true);
    expect(wins()).toEqual(['09','35','36','S06','S12']);
  });

  it('honours retained training gold without inventing a timed run and keeps rewards after reset',()=>{
    const {store,wins}=sample();
    store.put('frontline.training.v1',{done:DRILLS.filter(d=>d.id!=='parkour').map(d=>d.id)});
    expect(wins()).toEqual(['04','34','S03']);
    const drills=new TrainingProgress(store);
    drills.recordParkour([1,2,4,3,5]);
    expect(wins()).not.toContain('30');
    drills.recordParkour([1,2,3,4,5]);
    expect(bankTrainingStitches(store)).toBe(true);
    drills.reset();
    expect(new TrainingProgress(store).done.size).toBe(0);
    expect(wins()).toEqual(['04','30','34','S03']);
  });
});

describe('Forty Stitches · new challenges',()=>{
  it('separates the lifetime plate survey from same-hunt sweeps and the three-brazier rumour',()=>{
    const {h,store,wins,progress}=sample();
    for(const id of BEAST_IDS){
      Object.assign(h,concludeHunt(h,id,false,100,[0,1,0]).next);
      Object.assign(h,concludeHunt(h,id,true,40,[1,0,1]).next);
    }
    expect(wins()).toEqual(['11','S09']);
    const mountain={sites:3,foes:0,openings:0,allyHits:0};
    const good={won:true,saved:true,id:'frostfang' as const,breaks:3,mountain};
    recordStitchHunt({...good,saved:false},store);
    recordStitchHunt({...good,won:false},store);
    recordStitchHunt({...good,mountain:{...mountain,sites:2}},store);
    expect(store.getItem(stitchFeatsKey)).toBeNull();
    recordStitchHunt({...good,breaks:2},store);
    expect(progress()['S10'].have).toBe(1);
    h.works=freshWorks();
    h.works.owned.push('hammer');
    expect(wins()).toEqual(['11','S09','S10']);
    recordStitchHunt(good,store);
    recordStitchHunt(good,store);
    recordStitchHunt({...good,id:'stonemaw'},store);
    const valley={caves:4,leaders:0,boars:0,stuns:0,allyHits:0};
    recordStitchHunt({...good,id:'thornback',valley},store);
    expect(progress()['39'].have).toBe(2);
    recordStitchHunt({...good,id:'thornback',valley:{...valley,caves:5}},store);
    expect(wins()).toEqual(['11','39','S09','S10']);
  });

  it('excludes spectators, practice, incomplete matches and narrow wins',()=>{
    const {store,wins}=sample();
    const m=new Lists('sabre');
    m.score[0]=2;
    m.winner=0;
    recordStitchArena(m,store);
    m.phase='over';
    recordStitchArena({...m,player:null},store);
    recordStitchArena({...m,practice:true},store);
    recordStitchArena({...m,score:[2,1]},store);
    recordStitchArena({...m,winner:1,score:[0,2]},store);
    expect(wins()).toEqual([]);
    recordStitchArena(m,store);
    expect(wins()).toEqual(['25']);
  });

  it('saves distinct requests once, fires after verified writes and validates backups',()=>{
    const {store,progress,wins}=sample(),restored=new Memory();
    const window=new EventTarget(),listener=vi.fn();
    window.addEventListener(STITCH_FEAT_EVENT,listener);
    vi.stubGlobal('window',window);
    vi.stubGlobal('localStorage',store);
    try{
      store.reject=true;
      expect(recordStitchRequest('sausage',store)).toBe(false);
      expect(listener).not.toHaveBeenCalled();
      store.reject=false;
      for(const song of tunes){
        expect(recordStitchRequest(song.id,store)).toBe(true);
        expect(recordStitchRequest(song.id,store)).toBe(true);
      }
      expect(listener).toHaveBeenCalledTimes(3);
      expect(progress()['14'].have).toBe(3);
      expect(wins()).toEqual(['14']);
      expect(importSaves(exportSaves(store),restored).ok).toBe(true);
      const raw=restored.getItem(stitchFeatsKey)!;
      expect(validStitchFeats(JSON.parse(raw))).toBe(true);
      for(const flags of [['40'],['unknown'],['frostfang'],['waltz','waltz']]){
        store.put(stitchFeatsKey,{version:1,flags});
        expect(recordStitchRequest('sausage',store)).toBe(false);
        expect(importSaves(exportSaves(store),restored).ok).toBe(false);
        expect(restored.getItem(stitchFeatsKey)).toBe(raw);
      }
    } finally {vi.unstubAllGlobals();}
  });

  it('retries a transient interruption once and merges a second tab’s earlier result',()=>{
    const {store,progress}=sample();
    const write=vi.spyOn(store,'setItem').mockImplementationOnce(()=>{throw Error('Interrupted');});
    expect(recordStitchRequest('sausage',store)).toBe(true);
    expect(write).toHaveBeenCalledTimes(2);
    const original=store.getItem(stitchFeatsKey);
    store.put(stitchFeatsKey,{version:1,flags:['sausage','chandelier']});
    vi.spyOn(store,'getItem').mockReturnValueOnce(original);
    expect(recordStitchRequest('waltz',store)).toBe(true);
    expect(progress()['14'].have).toBe(3);
  });

  it('does not carry a failed challenge into a later activity',()=>{
    const {store,progress}=sample();
    store.reject=true;
    expect(recordStitchRequest('chandelier',store)).toBe(false);
    store.reject=false;
    expect(recordStitchRequest('sausage',store)).toBe(true);
    expect(progress()['14'].have).toBe(1);
  });

  it('signals verified local Courier, fishing, training and live story milestones only',()=>{
    const {store}=sample(),browser=new EventTarget(),listener=vi.fn();
    browser.addEventListener(STITCH_FEAT_EVENT,listener);
    vi.stubGlobal('window',browser);
    vi.stubGlobal('localStorage',store);
    try{
      const errands=new Conversations();
      for(const [place] of courierSteps){
        errands.begin({place,name:site(place).host,line:'',role:'',question:'',reply:''});
        errands.respond('post');
      }
      expect(listener).toHaveBeenCalledTimes(1);
      const hearth=new Hearth(store);
      hearth.build('workshop');
      for(let i=0;i<6;i++)hearth.catchFish();
      expect(listener).toHaveBeenCalledTimes(2);
      const training=new TrainingProgress(store);
      training.complete('movement');
      training.complete('movement');
      training.recordParkour([1,2,3,4,6]);
      training.recordParkour([1,2,3,4,5]);
      for(const d of DRILLS.filter(d=>d.group==='Medical'))training.complete(d.id);
      expect(listener).toHaveBeenCalledTimes(5);
      const save=new StorySave(store),ending=story(reportIds);
      save.write(ending);
      save.write(ending);
      expect(listener).toHaveBeenCalledTimes(6);
      new StorySave(new Memory()).write(ending);
      store.reject=true;
      store.removeItem(storyKey);
      new StorySave(store).write(ending);
      store.removeItem(hearthKey);
      const failed=new Hearth(store);
      failed.build('workshop');
      for(let i=0;i<5;i++)failed.catchFish();
      expect(listener).toHaveBeenCalledTimes(6);
    } finally {vi.unstubAllGlobals();}
  });
});
