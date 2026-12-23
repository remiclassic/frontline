/** One bounded record per expedition. Expedition XP lives alongside the
 * earned equipment so a failed locker write can't issue a free rank. */
export type ExpeditionTrack={
  xp:number;
  training:Record<string,number>;
  clears:{story:number;normal:number;veteran:number};
  vaults:number;
  divers:number;
  trials:number;
};
export const expeditions={
  blackwake:{
    thresholds:[0,90,210,360,560,840],
    prestige:350,
    paths:{
      warden:{name:'Warden',steps:['+6 shield','+10 health','+1 reserve magazine']},
      harrier:{name:'Harrier',steps:['+8% precision damage','+18% melee damage','+6% power']},
      chorus:{name:'Chorus',steps:['+16% companion healing','+12% Pulse strength','−7% Pulse cooldown']},
    },
  },
};
type ExpeditionId=keyof typeof expeditions;
export type ExpeditionTable=Partial<Record<ExpeditionId,ExpeditionTrack>>;
export const newTrack=():ExpeditionTrack=>({
  xp:0,training:{},clears:{story:0,normal:0,veteran:0},divers:0,vaults:0,trials:0,
});

export function expeditionRank(id:ExpeditionId,t:ExpeditionTrack){
  const {thresholds,prestige}=expeditions[id];
  const rank=thresholds.filter(x=>t.xp>=x).length;
  const spent=Object.values(t.training).reduce((n,x)=>n+x,0);
  const medals=Math.max(0,Math.floor((t.xp-thresholds.at(-1)!)/prestige));
  const at=thresholds[rank-1]+medals*prestige;
  return {rank,medals,spent,available:rank-spent,at,next:thresholds[rank]??at+prestige};
}

const entry=(x:unknown)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
export function validExpeditions(x:ExpeditionTable){
  return entry(x)&&Object.entries(x).every(([key,t])=>{
    if(!Object.hasOwn(expeditions,key)||!entry(t)||!entry(t.clears)||!entry(t.training)||
      Object.keys(t).length!==6||Object.keys(t.clears).length!==3||
      ![t.xp,t.clears.story,t.clears.normal,t.clears.veteran,t.vaults,t.divers,t.trials].every(count))return false;
    const id=key as ExpeditionId,paths=expeditions[id].paths;
    return Object.entries(t.training).every(([k,n])=>Object.hasOwn(paths,k)&&count(n)&&n>0&&
      n<=paths[k as keyof typeof paths].steps.length)&&expeditionRank(id,t).available>=0;
  });
}
