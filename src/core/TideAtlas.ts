import type { FrontierMode, FrontierOrder } from '../sim/FrontierRules';
import { commit, readProfile } from '../loot/Store';
import { settleReward } from '../loot/Rewards';
import { acquire, roll } from '../loot/Economy';
import type { Profile } from '../loot/Types';
import type { Order } from './BlackwakeSave';

export type Task='search'|'recover'|'drive'|'hunt'|'lift'|'race'|'hold'|'escape'|'duel'|'cache'|'beacon'|'boss';
type Step={task:Task,goal:string,found:string};
export type Trail={id:string,maps:string[],name:string,theme:string,mode:FrontierMode,steps:Step[]};
const s=(task:Task,goal:string,found:string):Step=>({task,goal,found});
/** The first map is the deployment point on the kingdom atlas. Parallel
 * frontiers reveal the same story and share its completion receipts. */
export const trails:Trail[]=[
  {id:'ivory',maps:['oakheart','kingsfall'],name:'The Ivory Standard',theme:'Rival armies',mode:'siege',steps:[
    s('beacon','Raise the old siege colours','A broken tusk is stitched into the gold. The rival captains are here for the same relic.'),
    s('duel','Defeat the standard bearer','The pennant falls. Keep the field until the expedition can reach you.'),
    s('hold','Defend the shattered crown','Oakheart flies the ivory standard for the first time in a century.')]},
  {id:'rime',maps:['frost','frostbite'],name:'Under a Blue Sun',theme:'Expedition survival',mode:'lost',steps:[
    s('search','Trace the frost line','Two boot tracks turn back. A third heads straight into the whiteout.'),
    s('recover','Gather cargo at a gold marker','The canvas is warm. Someone has been keeping the signal fire alive.'),
    s('race','Reach the ice lens before it cracks','A second sun blazes inside the lens. You carry its last spark home.')]},
  {id:'cage',maps:['frostwatch','briarwood'],name:'The Wolf Transfer',theme:'Prison break',mode:'hold',steps:[
    s('search','Find the prison wagon','A scout in a wolf mask has carved a route through the pass into the door.'),
    s('lift','Break the prison seal','The lock gives. The scout takes the ridge. Draw the pursuit to a friendly depot.'),
    s('escape','Escape to a green pad','The scout made it. His map marks three cells the jailers never opened.')]},
  {id:'antler',maps:['valley','ironwood','hollowlands'],name:'The Walking Orchard',theme:'Roaming monster hunt',mode:'titan',steps:[
    s('search','Follow the uprooted trees','The grove has been moving in its sleep. Something larger is following it.'),
    s('hunt','Defeat two roaming creatures','The small ones scatter. A giant answers from the ridge.'),
    s('boss','Bring down a roaming giant','The roots stop crawling. Sap spills out in threads of gold.')]},
  {id:'echo',maps:['iron','blackhammer'],name:'A Thousand Volts',theme:'Lost technology',mode:'salvage',steps:[
    s('search','Find the buried dynamo','The dial climbs when you start an engine.'),
    s('drive','Power the coil with a vehicle','All the clocks in the foundry start ticking backwards.'),
    s('hold','Guard the live relay','The relay projects a map of cities beneath the district. One still has power.')]},
  {id:'flight',maps:['alpine','greywatch','twinfang'],name:'Skybreak Run',theme:'Vehicle expedition',mode:'resource',steps:[
    s('drive','Cross the starting gate in a vehicle','A flare cuts the clouds. The old sky race is on.'),
    s('race','Race a vehicle to the far beacon','The wind tears the flag from its post. Follow the wreckage.'),
    s('cache','Open the pilot’s strongbox','Inside lies the first brass wing ever awarded on this mountain.')]},
  {id:'salt',maps:['coast','shattered'],name:'The Empty Lighthouse',theme:'Supernatural salvage',mode:'leviathan',steps:[
    s('beacon','Wake the drowned light','A bell tolls from the seabed. The glass fills with salt.'),
    s('hunt','Defeat two creatures in the swarm','The bell falls silent. Something bright washes up on shore.'),
    s('cache','Recover the lamp of the deep','The lamp burns under water. Inside its lens is a tiny, moving sea.')]},
  {id:'sun',maps:['dust','ashwick','emberfall'],name:'The Sun Beneath',theme:'Archaeology',mode:'relic',steps:[
    s('search','Brush off the sundial','Below the ash a carving depicts a ship sailing through a desert of glass.'),
    s('beacon','Align the second mirror','The mirrors catch a city at high noon. Here the afternoon is already fading.'),
    s('cache','Recover the city seal','Six antlers surround an empty throne. The seventh is stamped on your compass.')]},
  {id:'veil',maps:['sunstone','dreadmarsh','mourning','jungle'],name:'A Knife for Vesper',theme:'Commander bounty',mode:'siege',steps:[
    s('search','Find the black banner','Marshal Vesper has a price on her head. Her escort has changed uniforms.'),
    s('duel','Defeat Marshal Vesper','The rival commander falls. The marsh still whispers her orders.'),
    s('escape','Return to a green pad alive','You turn in the seal. At dusk a voice on the old frequency calls you by name.')]}
];
export const trailFor=(map:string)=>trails.find(t=>t.maps.includes(map));
export const fieldOrder=(trail:Trail,difficulty:'story'|'normal'|'veteran'='normal'):FrontierOrder=>({
  map:trail.maps[0],mode:trail.mode,team:0,minutes:20,teamSize:difficulty==='veteran'?20:12,
  difficulty:difficulty==='story'?1:difficulty==='veteran'?5:2
});
const receipt=(t:Trail,n:number)=>'tide-'+t.id+'-'+n;
type Ledger=Pick<Profile,'receipts'>;
export function trailStep(t:Trail,p:Ledger=readProfile()){
  const index=t.steps.findIndex((_,n)=>!p.receipts[receipt(t,n)]);
  return index<0?t.steps.length:index;
}
export const explored=(p:Ledger)=>trails.filter(t=>trailStep(t,p)===t.steps.length).length;
export function resolveTrail(p:Profile,t:Trail,n:number){
  if(trailStep(t,p)!==n||!t.steps[n])throw Error('This discovery was already recorded.');
  const final=n+1===t.steps.length;
  const award=settleReward(p,{id:receipt(t,n),source:final?'campaign':n?'event':'cache',
    map:t.maps[0],risk:final?3:1,faction:'tidewater',complete:final,won:final});
  if(final&&explored(p)===trails.length&&!p.receipts['tide-cartographer']){
    const gift=roll(p,'Nine regions · The first cartographer','tide-cartographer',{kind:'armor',set:'hunter',rarity:6});
    const dest=acquire(p,gift,true);
    if(dest==='recycled')throw Error('Make space to collect the atlas reward.');
    p.receipts['tide-cartographer']=1;
    const line='Atlas complete · Mythic '+gift.name+' · '+dest;
    p.history.unshift(line);
    return line;
  }
  return award.message+' · '+award.xp+' XP'+(final?' · Tidewater +3':'');
}
export const recordTrail=(t:Trail,n:number)=>commit(p=>resolveTrail(p,t,n));
const leads:Record<string,string>={
  ivory:'Two armies are digging up the same patch of earth under the old keep. Both deny it.',
  rime:'The westbound caravan froze in place. At noon the shadows point in two directions.',
  cage:'The prison wagon missed its rendezvous. A scout from the pass was aboard.',
  antler:'The same orchard has appeared on three hillsides in a week. The trees still bear fruit.',
  echo:'A salvage crew heard a generator start under the foundry. Its fuel lines were cut a century ago.',
  flight:'A starting flare goes up on the old sky course every time a storm rolls in. Bring a vehicle.',
  salt:'The lighthouse has been empty since the sea took the stairs. Something still winds the lens.',
  sun:'The wind stripped away a thousand years of sand last night. A dial the size of a house caught the dawn.',
  veil:'Marshal Vesper rides with a false escort. Look for her black banner among the ruins.'
};
export const trailRumour=(t:Trail,ending?:Order)=>t.id!=='salt'||!ending?leads[t.id]:
  ending==='hold'?'A relief ship reports a bell beneath the lighthouse.':'The last patient from Blackwake drew a lighthouse on his discharge papers.';

