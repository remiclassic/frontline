import { progressStore } from './CaptainStorage';
import { MEDALS, type CareerData } from './Career';
import { FIELD_IDS } from './FrontierLedger';
import { GOODS } from './FrontierGoods';
import { fieldGuide, frontierResearch } from './FrontierGuide';
import { COMPANY, courierKey, courierSteps, hearthKey, validHearth } from './Hearth';
import { hollowKey, validHollow } from './HollowNight';
import { BEAST_IDS, BEASTS, research, type Hunter } from './Hunts';
import { readStitchFeats, requestIds, resettableIds } from './StitchFeats';
import { storyKey, storyStitches, validStory } from './StorySave';
import { TrainingProgress } from './Training';
import { trainingStitches } from './TrainingHonors';
import { BACKUP_KEY, decodeProfile, LOCKER_KEY } from '../loot/Store';
import { tunes } from '../warcamp/OffDutyGames';

type Milestone={have:number;need:number;detail?:string};
type Store=Pick<Storage,'getItem'|'setItem'>;

function count(have:number,need:number,detail?:string):Milestone {
  const n=Number.isSafeInteger(have)&&have>0?Math.min(have,need):0;
  return n<need&&detail?{have:n,need,detail}:{have:n,need};
}

/** Read evidence without writing a save, creating a locker or touching the
 * current practice session. Every record is independent of the others. */
export function stitchProgress(h:Hunter,career:CareerData,store?:Store):Record<string,Milestone>{
  function raw(key:string){
    try{return (store??progressStore()).getItem(key);}catch{return null;}
  }
  function saved<T>(key:string,valid:(v:unknown)=>v is T):T|undefined {
    try{
      const value=JSON.parse(raw(key)??'null');
      if(valid(value))return value;
    }catch{ /* A damaged mode cannot earn a new reward. */ }
  }
  const camp=saved(hearthKey,validHearth);
  const night=saved(hollowKey,validHollow);
  const locker=decodeProfile(raw(LOCKER_KEY))??decodeProfile(raw(BACKUP_KEY));
  const frost=locker?.frostfall,city=frost?.city,post=frost?.post?.delivered.length??0;
  const stage=camp?.courier?courierSteps.length:
    saved(courierKey,(v):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=courierSteps.length)??0;
  const feats=readStitchFeats(store),t=career.totals;
  const song=tunes.find(tune=>!feats.has(tune.id));
  const members=camp?.members??[],keepsakes=members.filter(s=>s.completed);
  const sameMember=keepsakes.some(s=>s.bond>=75);
  const bond=Math.max(0,...keepsakes.map(s=>s.bond));
  const pendingBeasts=BEAST_IDS.filter(id=>research(h.records[id])!==100);
  const study=pendingBeasts.map(id=>BEASTS[id].name+' '+research(h.records[id])+'%');
  const sweep=BEAST_IDS.filter(id=>!feats.has(id));
  const frontier=h.frontier;
  const missing=FIELD_IDS.filter(id=>!frontier||frontierResearch(frontier,id)!==100);
  const target=missing[0];
  const specimen=target&&fieldGuide[target].drops.find(k=>!frontier?.recovered[k]);
  const fieldHint=target?fieldGuide[target].name+' · '+(!frontier?.studies[target]?.kills?
    'Record a personal takedown':specimen?'Bank '+GOODS[specimen].name:'Record an encounter'):'';
  const escapeNames={story:'Story',normal:'Normal',nightmare:'Nightmare'};
  const escapes=night?.escapes??[];
  const remaining=(['story','normal','nightmare'] as const).filter(d=>!escapes.includes(d));
  const owns=(id:string)=>!!h.works?.owned.includes(id);
  const crest=!!(h.records.frostfang.broken&1),harvest=h.records.frostfang.wins>0;
  const hammer=owns('hammer'),braziers=feats.has('braziers');
  const cases=city?.cases??0,manifest=!!city?.manifest;
  const p:Record<string,Milestone>={
    ...trainingStitches(new TrainingProgress(store)),
    ...storyStitches(saved(storyKey,validStory)),
    '03':count(stage,courierSteps.length,courierSteps[stage]?.[1]),
    '10':count(t.revives,25),
    '11':count(BEAST_IDS.length-pendingBeasts.length,BEAST_IDS.length,study.join(' · ')),
    '12':count(escapes.length,3,'Escape on '+remaining.map(d=>escapeNames[d]).join(', ')),
    '13':count(camp?.catches??0,5,camp?.levels.workshop?'Fish at East Bridge':'Open Engineers’ Yard I'),
    '14':count(requestIds.filter(id=>feats.has(id)).length,3,song&&'Play '+song.name),
    '21':count(post,9),
    '22':count(Number(cases===6)+Number(manifest),2,
      'Missing class '+cases+'/6 · '+(manifest?'Manifest found':'Find the garage manifest')),
    '23':count(city?.yard.length??0,4),
    '24':count(night?.powers??0,2),
    '25':count(Number(feats.has('azure')),1),
    '31':count(t.supplies,2000),
    '32':count(t.captures,30),
    '33':count(t.events,10),
    '37':count(keepsakes.length,7,'Missions left · '+COMPANY.filter((_,i)=>!members[i]?.completed).map(c=>c.name).join(', ')),
    '38':count(FIELD_IDS.length-missing.length,FIELD_IDS.length,fieldHint),
    '39':count(BEAST_IDS.length-sweep.length,BEAST_IDS.length,'Hunts left · '+sweep.map(k=>BEASTS[k].name).join(', ')),
    'S01':count(Number(owns('rowancape')),1),
    'S02':count(Number(owns('sunbands')),1),
    'S04':count(post,3),
    'S05':count(Object.keys(MEDALS).filter(k=>career.medals[k]>0).length,8),
    'S07':count(Number(!!city?.rail)+Number(manifest),2,city?.rail?'Finish The night convoy':'Restore rail service'),
    'S08':count(locker?.receipts['legendary-wins']??0,6),
    'S09':count(Number(crest)+Number(harvest),2,crest?'Harvest Frostfang':'Break the Ice crest'),
    'S10':count(Number(hammer)+Number(braziers),2,hammer?'Light all three braziers and harvest Frostfang':'Craft the Repair hammer'),
    'S11':count(Number(keepsakes.length>0)+Number(sameMember),2,
      keepsakes.length?'Highest bond with a keepsake · '+bond+'/75':'Win a companion’s personal mission'),
  };
  for(const id of resettableIds){
    if(feats.has(id))p[id]={have:p[id].need,need:p[id].need};
  }
  return p;
}
