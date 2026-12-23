import {BIG_VALLEY} from '../world/BigValley';
import {MAPS} from '../world/maps';
import {maritime,pearlSound} from './Journey';
import {flagshipBattle} from '../core/Battlefields';
import {EMBER_PASS,SHATTERPEAKS} from '../world/MountainMaps';
import {OPERATIONS} from '../core/Operations';
import {storyChapters,storyPhases,type StoryChoices} from '../core/StoryChapters';
// Only standalone scenario battles share the operation runtime. Do not mutate solo story flags.
export const quests=['01','02','04','06','09','11','13','D07','D08','D12'];
function fieldQuest(id:string,index:number,choices:StoryChoices={}){
  const c=storyChapters.find(q=>q.id===id)!;
  const phase=storyPhases(id,choices,'normal')[0],scenario=phase.scenario!;
  prepare(scenario);
  return {title:c.title,brief:c.intro+' '+phase.objective,scenario,win:index+1<quests.length?index+1:-1,loss:index};
}
function prepare(scenario:NonNullable<ReturnType<typeof storyPhases>[number]['scenario']>){
  const squads=scenario.squads[scenario.playerTeam];
  const ready=squads.filter(q=>q.wave===undefined).reduce((n,q)=>n+q.roles.length,0);
  if(ready&&ready<8)squads.push({...squads.find(q=>q.wave===undefined)!,name:'Reserve',roles:Array(8-ready).fill('rifleman')});
  scenario.teamSize=Math.max(8,scenario.teamSize);
}
const story={id:'bell-fields',name:'The Ninth Bell · Story battles',missions:quests.map((id,i)=>fieldQuest(id,i))};
const CAMPAIGNS=[...OPERATIONS.filter(c=>c.campaign||['riverline','coldfront','lantern'].includes(c.id)),story];
import {scenarioBattle} from './Scenario';
import type {Match} from './Match';

export type Chapter={id:string;index:number;reserves:number;supplies:number;choices?:StoryChoices;story?:string;field?:number};
export function narrative(chapter?:Chapter){
  if(chapter?.story)return storyPhases(chapter.story,chapter.choices??{},'normal')[chapter.field??0];
}
export function storyMap(chapter?:Chapter){
  // Both the authoritative field and client must carve out the carrier berth
  // before generating terrain. Stock Coast buries the ferry under dry land.
  if(chapter&&maritime(chapterScenario(chapter)))return pearlSound(MAPS.coast);
  switch(chapter?.story){
    case '05':return BIG_VALLEY;
    case 'D04':return EMBER_PASS;
    case 'D05':return SHATTERPEAKS;
  }
}
export function storyOptions(chapter?:Chapter){
  const p=narrative(chapter);
  return p?{hunt:p.hunt?.id,frontier:p.frontier,liveStory:true}:{};
}
export const campaignRoutes=CAMPAIGNS.map(c=>({
  id:c.id,name:c.name,side:c.missions[0].scenario.playerTeam,missions:c.missions.map(({title,brief,win,loss,scenario:s})=>({
    title,brief,win,loss,side:s.playerTeam,map:s.map,mode:s.mode,
    limit:Math.min(8,s.squads[s.playerTeam].filter(q=>q.wave===undefined).reduce((n,q)=>n+q.roles.length,0)||s.teamSize)
  }))
}));

export const guidedReach='sanctuary-assault';
campaignRoutes.push({id:guidedReach,name:'Titan’s Reach · Sanctuary Assault',side:0,missions:[{
  title:'Open the spillway',brief:'Escort the Colossus through seven sectors. Use E at a sky turret, Space to launch a Kite and right click to fire the rescue cable.',
  map:'titans-reach',mode:'breakthrough',side:0,limit:8,win:-1,loss:0
}]});
export function chapterScenario(chapter?:Chapter){
  if(!chapter)return;
  if(chapter.id===guidedReach&&chapter.index===0)return;
  if(chapter.story){
    const sc=narrative(chapter)?.scenario;
    if(sc)prepare(sc);
    return sc;
  }
  const source=chapter.id===story.id&&chapter.choices&&quests[chapter.index]?
    fieldQuest(quests[chapter.index],chapter.index,chapter.choices).scenario:CAMPAIGNS.find(c=>c.id===chapter.id)?.missions[chapter.index]?.scenario;
  if(!source)throw Error('Unknown campaign mission');
  const sc=structuredClone(source);
  sc.tickets[sc.playerTeam]+=chapter.reserves;
  sc.supplies[sc.playerTeam]+=chapter.supplies;
  return sc;
}
export function chapterBattle(chapter:Chapter,seed:number){
  if(chapter.id===guidedReach&&chapter.index===0)return {...flagshipBattle(true),seed};
  const p=narrative(chapter);
  if(p)return {...p.battle,seed:p.frontier?p.battle.seed:seed,teamSize:Math.max(8,p.battle.teamSize)};
  return {...scenarioBattle(chapterScenario(chapter)!),seed};
}
// The field protocol puts the connected side first. Apply the same order on both peers.
export function campaignSeats(m:Match){
  if(m.opts.playerTeam===1)m.soldiers.sort((a,b)=>b.team-a.team);
}

