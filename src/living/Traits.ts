export type Trait='flammable'|'breakable'|'throwable'|'movable'|'harvestable'|'conductive'|'floating'|'repairable'|'diggable'|'climbable'|'noisy'|'edible'|'vegetation'|'hanging'|'agent'|'wild';
export const catalog={
  rock:['throwable','movable','noisy'],pot:['throwable','breakable','noisy'],
  crate:['flammable','breakable','floating','noisy'],barrel:['flammable','breakable','floating','noisy'],
  boulder:['movable','noisy'],tree:['harvestable','flammable','climbable','noisy'],
  hive:['hanging','noisy'],hare:['agent','wild'],sentry:['agent'],soil:['diggable'],
  bell:['hanging','noisy','conductive'],lantern:['hanging','noisy'],grass:['vegetation','flammable'],
  herb:['harvestable','vegetation','edible'],machine:['repairable','conductive'],scrap:['conductive'],
  kettle:['conductive'],mill:['movable'],plate:[],berry:['edible','harvestable'],log:['floating','flammable','movable']
} satisfies Record<string,Trait[]>;
export type Kind=keyof typeof catalog;

export const livingRelease=import.meta.env.VITE_LIVING_WORLD==='1';
export const frontierRelease=livingRelease&&import.meta.env.VITE_LIVING_FRONTIER==='1';
export const socialFrontier=frontierRelease&&import.meta.env.VITE_SOCIAL_FRONTIER==='1';
export const frontierVisit=()=>frontierRelease&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('living');
export const livingEnabled=()=>livingRelease||(import.meta.env.DEV&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('living'));
export function accountSeat(){
 if(!import.meta.env.DEV||typeof location==='undefined'||location.origin!=='http://127.0.0.1:35183')return;
 const q=new URLSearchParams(location.search),seat=q.get('accountQA');
 if(!q.has('living')||!q.has('region')||!q.has('gateQA')||q.has('verticalQA')||q.has('browserHostQA'))return;
 return seat==='0'?0:seat==='1'?1:undefined;
}
// An explicit solo visit skips automatic social connection. Manual joining remains available.
export const soloVisit=()=>accountSeat()!==undefined||(livingRelease&&new URLSearchParams(location.search).has('living'));
