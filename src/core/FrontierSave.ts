import { GOODS_IDS, cargoValue, type Cargo } from './FrontierGoods';
import { FIELD_IDS, freshFrontier, validRun, type FrontierRun, type Upgrades } from './FrontierLedger';
import { loadHunter, saveHunter, type Hunter } from './Hunts';

export function newRunId() {
  return globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
}

/** Positive capacity bonuses, multiplicative time and incoming creature damage.
 * Read once when creating an expedition. Ordinary battle stats remain untouched. */
export function frontierBonus(h=loadHunter()):Upgrades {
  const u=h.frontier?.upgrades;
  return u ? {pack:4*u.pack,vehicle:25*u.vehicle,harvest:1-.1*u.harvest,resist:1-.06*u.resist}
    : {pack:0,vehicle:0,harvest:1,resist:1};
}

function deposit(totals:Cargo,bank:Cargo,stock:Cargo,recovered?:Cargo) {
  for(const id of GOODS_IDS){
    const amount=bank[id]??0,delta=amount-(totals[id]??0);
    if(delta<=0)continue;
    totals[id]=amount;
    stock[id]=(stock[id]??0)+delta;
    if(recovered)recovered[id]=(recovered[id]??0)+delta;
  }
}

/** Commit both sides and bestiary in one hunter save. A retry, out-of-order
 * checkpoint or reopened results panel can only credit new deposits. */
export function settleFrontier(run:FrontierRun,store?:Pick<Storage,'getItem'|'setItem'>) {
  if(!validRun(run))return false;
  const prior=loadHunter(store);
  const f=prior.frontier?structuredClone(prior.frontier):freshFrontier();
  const {id,team,map}=run;
  const previous=f.receipts[id];
  if(previous===true)return true;
  if(previous&&(previous.team!==team||previous.map!==map))return false;
  const banks=previous?.banks??[{},{}];
  deposit(banks[team],run.banks[team],f.stock,f.recovered);
  deposit(banks[1-team],run.banks[1-team],f.rival);
  const seen=new Set(previous?.seen);
  const kills={...previous?.kills};
  for(const key of FIELD_IDS){
    const count=run.kills?.[key]??0;
    if(!count&&!run.seen?.includes(key))continue;
    const study=f.studies[key]??={encounters:0,kills:0,regions:[]};
    if(!seen.has(key)){
      study.encounters++;
      if(!study.regions.includes(map))study.regions.push(map);
      seen.add(key);
    }
    const delta=count-(kills[key]??0);
    if(delta>0){
      kills[key]=count;
      study.kills+=delta;
      f.trophy??=key;
    }
  }
  const credited=previous?.xp??0;
  const xp=cargoValue(banks[team])?Math.max(credited,run.xp):0;
  f.receipts[id]=run.final?true:{id,team,map,banks,xp,seen:[...seen],kills};
  return saveHunter({...prior,frontier:f,xp:prior.xp+(xp-credited)},prior,store);
}
