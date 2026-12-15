import { families, familyIds } from '../core/Arsenal';
import { FIELD_IDS } from '../core/FrontierLedger';
import { MECH_FRAMES } from '../core/Mechs';
import { BEAST_PATTERNS, beastPatterns } from './BeastPatterns';
import { garageCost, platforms, recoverModule, refit, vehicles } from './Fleet';
export { platforms } from './Fleet';
import { POWERS } from '../sim/Powers';
import { FACTIONS } from '../sim/Factions';
import { canRoll, compatible, generateItem, MAX_UPGRADE, MODS, NAMED, scoreOf, SETS, SPECS, SPEC_CAP, statCap } from './Catalog';
import { ARMOR_SLOTS, MECH_SLOTS, SLOTS, VEHICLE_SLOTS, type Action, type Cost, type Item, type Loadout, type Offer, type Profile, type RollOptions, type Slot } from './Types';

export const BAG_CAP=72, STASH_CAP=144, PENDING_CAP=72, MAX_MODS=4;
export function platformSlots(id:string):readonly Slot[]{
  if(Object.hasOwn(vehicles,id))return VEHICLE_SLOTS;
  if(Object.hasOwn(MECH_FRAMES,id))return MECH_SLOTS;
  return [];
}
export function platformBuild(p:Profile,id:string):Profile{
  if(!Object.hasOwn(p.fleet,id))return p;
  const equipped={...p.equipped};
  for(const key of platformSlots(id))delete equipped[key];
  return {...p,equipped:{...equipped,...p.fleet[id]}};
}
export const prices={upgrade:55, optimize:40, calibrate:75, reset:65, weapon:60, armor:45, mod:38, skill:55, machinery:95};
export const targets:Record<string,string>={
  any:'Regional finds', ...families,
  ...Object.fromEntries(Object.entries(SETS).map(([id,s])=>['set-'+id,s.name])),
  mod:'Attachments',skill:'Ability modules',vehicle:'Vehicle parts',mech:'Mech parts',tech:'Research',scrap:'Salvage'
};
export function levelOf(xp:number){
  const at=(n:number)=>100*n+5*n*(n-1);
  let n=0;
  while(n<49&&xp>=at(n+1))n++;
  const mastery=n<49?0:Math.floor((xp-at(49))/1000);
  const progress=n<49?(xp-at(n))/(at(n+1)-at(n)):((xp-at(49))%1000)/1000;
  return {level:n+1,mastery,progress,points:Math.min(25,1+Math.floor(n/2)+mastery)};
}
export function seedFor(value:string){
  let hash=2166136261;
  for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);
  return hash>>>0;
}
export const currentWeek=(now=Date.now())=>Math.floor((now+3*86400000)/604800000);
export const emptyWeek=(week=currentWeek())=>({week,missions:0,support:0,bosses:0});
export function roll(p:Profile,source:string,token:string,opts:Partial<RollOptions>={}){
  return generateItem({seed:seedFor(p.owner+'-'+token),id:p.owner+'-'+p.next,source,level:levelOf(p.xp).level,...opts});
}
export function credit(p:Profile,cost:Cost,sign=1){
  for(const [key,n] of Object.entries(cost)){
    if(key==='credits')p.credits+=sign*n;
    else p.materials[key as keyof Profile['materials']]+=sign*n;
  }
}
export function affordable(p:Profile,cost:Cost){
  return Object.entries(cost).every(([k,n])=>n<=(k==='credits'?p.credits:p.materials[k as keyof Profile['materials']]));
}
export const salvage=(i:Item):Cost=>({scrap:1+Math.floor(i.rarity/2),...(i.rarity>=2?{tech:1}:{}),...(i.rarity>=5?{alloy:1}:{})});
export const space=(p:Profile,stash=false)=>(stash?STASH_CAP:BAG_CAP)-p.items.filter(i=>!!i.stash===stash).length;
export function acquire(p:Profile,item:Item,overflow=false){
  if(space(p)<=0){
    if(!overflow)throw Error('Pack full. Store something first.');
    if(space(p,true)<=0){
      p.next++;
      if(p.pending.length<PENDING_CAP){
        p.pending.push(item);
        return 'pending';
      }
      // Bound unclaimed rewards without touching owned gear. Keep the
      // first of every signature, then higher rarity and higher score.
      const seen=new Set<string>();
      const priority=(i:Item)=>{
        if(i.named&&!seen.has(i.named)){seen.add(i.named);return Infinity;}
        return i.rarity*100000+i.score;
      };
      let lowest=-1,weight=Infinity;
      for(const [j,waiting] of p.pending.entries()){
        const rank=priority(waiting);
        if(rank<weight){lowest=j;weight=rank;}
      }
      const recycled=lowest>=0&&priority(item)>weight?p.pending.splice(lowest,1,item)[0]:item;
      credit(p,{...salvage(recycled),credits:recycled.value});
      p.history.unshift('Overflow full · Recycled '+recycled.name+' for materials and '+recycled.value+' credits');
      return recycled===item?'recycled':'pending';
    }
    item.stash=true;
  }
  p.items.push({...item,fresh:true});
  p.next++;
  const key=item.named??item.kind+'-'+item.baseId;
  if(!p.collection.includes(key)){
    p.collection.push(key);
    if(item.named&&Object.keys(NAMED).every(id=>p.collection.includes(id))){
      p.materials.alloy+=3;
      p.history.unshift('Signature collection complete · +3 star alloy');
    }
  }
  if(item.kind==='skill'&&!p.blueprints.includes(item.baseId))p.blueprints.push(item.baseId);
  recoverModule(p,item);
  return item.stash?'stash':'pack';
}
export function recipes(p:Profile):Offer[]{
  const list:Offer[]=[];
  const add=(id:string,opts:Partial<RollOptions>,cost:Cost,locked?:string,source='Workshop')=>{
    const item=roll(p,source,'forge-'+p.next+'-'+id,{rarity:2,...opts});
    list.push({id,item,name:item.name,description:item.description,cost,locked});
  };
  list.push({id:'ammo',name:'Supply pouch',supply:'ammo',cost:{credits:15,scrap:2},description:'Restore ammunition in a PvE battle.'},
    {id:'medical',name:'Field dressing',supply:'medical',cost:{credits:20,scrap:1},description:'Recover health in a PvE battle.'},
    {id:'repair',name:'Repair kit',supply:'repair',cost:{credits:25,scrap:3},description:'Restore your ride in a PvE battle.'});
  for(const family of familyIds){
    if(family!=='hunt')add('weapon-'+family,{kind:'weapon',family},{credits:prices.weapon,scrap:6,tech:1});
  }
  const armor=ARMOR_SLOTS;
  for(const slot of armor)add(slot,{kind:'armor',slot},{credits:prices.armor,scrap:5});
  for(const baseId of Object.keys(MODS))add('mod-'+baseId,{kind:'mod',baseId},{credits:prices.mod,scrap:3,tech:1});
  for(const baseId of Object.keys(POWERS))add('skill-'+baseId,{kind:'skill',baseId},{credits:prices.skill,scrap:3,tech:2},
    p.blueprints.includes(baseId)?undefined:'Recover this skill module first');
  for(const slot of [...VEHICLE_SLOTS,...MECH_SLOTS])add(slot,{kind:slot.startsWith('mech')?'mech':'vehicle',slot},{credits:prices.machinery,scrap:7,tech:2});
  for(const [id,set] of Object.entries(SETS)){
    const slot=armor[seedFor(p.owner+id+p.next)%armor.length];
    add('set-'+id,{kind:'armor',slot,set:id,rarity:3},{credits:100,tech:2,hide:2},
      p.blueprints.includes(id)?undefined:'Recover a '+set.name+' pattern on missions');
  }
  // The Blackwake vault also supplies a fixed fourth slot for the set.
  if(p.blueprints.includes('bellkeeper'))add('hunter-gloves',{kind:'armor',slot:'gloves',set:'hunter',rarity:3},
    {credits:110,tech:2,hide:2},p.blueprints.includes('hunter')?undefined:'Recover the Beast Hunter pattern','Blackwake · Workshop');
  for(const [index,id] of FIELD_IDS.entries()){
    const {name}=BEAST_PATTERNS[id];
    const baseId=['beastbreaker','cragbell','bloodbloom','nightglider','rosehart','thornback','frostfang','stormwing','galefeather','skylark','stonemaw','emberdrake'][index];
    add('hunt-'+id,{kind:'weapon',baseId,rarity:3},{credits:90,hide:2,tech:1},
      p.hunts[id]?undefined:'Hunt '+name+' first',name+' · Workshop');
  }
  for(const [id,sig] of Object.entries(NAMED)){
    if(id==='worldbreaker')continue;
    const exotic=sig.rarity>=5;
    let lock:string|undefined;
    if(!p.blueprints.includes(id)){
      lock=sig.tidewater||id==='blackwake'?sig.source:
        id==='ironfang'?'Defeat a boss for the pattern':'Recover this pattern from bosses';
    }else if(sig.tidewater&&(p.rep.tidewater??0)<sig.tidewater){
      lock='Earn '+sig.tidewater+' Tidewater reputation';
    }
    add(id,{named:id,rarity:sig.rarity},{credits:exotic?240:130,core:exotic?2:1,hide:3,...(exotic?{alloy:2}:{})},lock);
  }
  list.push(...beastPatterns(p));
  return list;
}
export function vendor(p:Profile):Offer[]{
  const week=currentWeek();
  return Object.entries(FACTIONS).flatMap(([id,f],idx)=>{
    const rank=p.rep[id]??0;
    const kinds=['armor','skill','weapon','vehicle','mod','mech'] as const;
    return [0,1].map(tier=>{
      const token='contract-'+week+'-'+id+'-'+tier,kind=kinds[(week+idx+tier*2)%kinds.length];
      const item=roll(p,f.name,token,{rarity:tier?3:1,kind});
      const credits=Math.max(item.value+20, Math.ceil((tier?230:60)*(1-Math.min(.25,rank/200))));
      return {id:token,name:item.name,description:f.short+' · '+rank+' reputation · '+item.description,item,
        cost:{credits},locked:tier&&rank<5?'Earn 5 reputation with '+f.name:undefined};
    });
  });
}
export function costOf(p:Profile,a:Action):Cost{
  if(a.type==='refit')return garageCost(p,a.id,a.part);
  if(a.type==='buy'||a.type==='craft')return (a.type==='buy'?vendor:recipes)(p).find(o=>o.id===a.id)?.cost??{};
  if(a.type==='reset')return {credits:prices.reset};
  if(a.type==='calibrate')return {credits:prices.calibrate,tech:2};
  if(a.type==='optimize')return {credits:prices.optimize,scrap:3,tech:1};
  if(a.type==='upgrade'){
    const n=1+(p.items.find(i=>i.id===a.id)?.upgrade??0);
    return {credits:prices.upgrade*n,scrap:3*n,...(n>2?{tech:2}:{}),...(n===5?{alloy:1}:{})};
  }
  return {};
}
const get=(p:Profile,id:string)=>{
  const i=p.items.find(i=>i.id===id);
  if(!i)throw Error('Item unavailable. Refresh the locker.');
  return i;
};
export const equippedSlot=(p:Profile,i:Item)=>SLOTS.find(s=>p.equipped[s]===i.id);
const hostOf=(l:Loadout,id:string)=>Object.keys(l.mods).find(key=>l.mods[key].includes(id));
const assigned=(l:Loadout,id:string)=>Object.values(l.equipped).includes(id)||!!l.mods[id]?.length||!!hostOf(l,id);
const inUse=(p:Profile,id:string)=>assigned(p,id)||Object.values(p.loadouts).some(l=>assigned(l,id))||
  Object.values(p.fleet).some(slots=>Object.values(slots).includes(id));
export const isProtected=(p:Profile,i:Item)=>!!(i.locked||i.favorite||inUse(p,i.id));
export const fits=(item:Item,slot:Slot)=>item.slot===slot||
  (['skill','tech'].some(prefix=>item.slot.startsWith(prefix)&&slot.startsWith(prefix)));
export function checkBuild(p:Profile,l:Loadout){
  const level=levelOf(p.xp), abilities=new Set<string>(), installed=new Set<string>();
  let points=0,exotics=0;
  for(const [key,n] of Object.entries(l.specs)){
    if(!Object.hasOwn(SPECS,key)||!Number.isInteger(n)||n<1||n>SPEC_CAP)throw Error('Invalid specialization.');
    points+=n;
  }
  if(points>level.points)throw Error('No specialization points left.');
  const equip=(i:Item)=>{
    if(i.stash||i.junk||i.level>level.level||installed.has(i.id))throw Error('Item is unavailable for this build.');
    installed.add(i.id);
    if(i.rarity>=5&&++exotics>1)throw Error('Only one Exotic or Mythic per build.');
  };
  for(const [slot,id] of Object.entries(l.equipped)){
    const i=get(p,id);
    if(!SLOTS.includes(slot as Slot)||!fits(i,slot as Slot))throw Error('Incompatible equipment slot.');
    equip(i);
    if(i.kind==='skill'){
      if(abilities.has(i.baseId))throw Error('Choose two different skills.');
      abilities.add(i.baseId);
    }
  }
  for(const [id,ids] of Object.entries(l.mods)){
    const host=get(p,id), sockets=new Set<string>();
    if(host.kind!=='weapon'||host.stash||host.junk||!Array.isArray(ids)||!ids.length||ids.length>MAX_MODS)throw Error('Choose a weapon with an open socket.');
    for(const modId of ids){
      const i=get(p,modId);
      if(i.kind!=='mod'||!compatible(host,i))throw Error('Incompatible attachment.');
      const socket=MODS[i.baseId as keyof typeof MODS].socket;
      if(sockets.has(socket))throw Error('Remove the existing attachment in this socket first.');
      sockets.add(socket);
      equip(i);
    }
  }
  if(l===p)for(const [id,slots] of Object.entries(p.fleet)){
    const allowed=platformSlots(id);
    if(!slots||!Object.keys(slots).length||!Object.keys(slots).every(k=>allowed.includes(k as Slot)))
      throw Error('Unknown vehicle fitting.');
    checkBuild(p,platformBuild(p,id));
  }
}
export function applyAction(p:Profile,a:Action):string{
  const spend=(cost:Cost)=>{
    if(!affordable(p,cost))throw Error('Insufficient funds or materials.');
    credit(p,cost,-1);
  };
  const destroy=(i:Item,how:'sell'|'salvage'|'extract')=>{
    if(isProtected(p,i))throw Error('Protected by a lock, favourite, attachment or loadout.');
    if(how==='sell')p.credits+=i.value;
    if(how==='salvage')credit(p,salvage(i));
    p.items.splice(p.items.indexOf(i),1);
  };
  switch(a.type){
    case 'refit':return refit(p,a.id,a.part,spend);
    case 'assign':{
      const keys=platformSlots(a.id);
      const entries=keys.filter(k=>p.equipped[k]).map(k=>[k,p.equipped[k]]);
      if(!entries.length)throw Error('Equip parts for this platform first.');
      p.fleet[a.id]=Object.fromEntries(entries);
      checkBuild(p,p);
      return 'Fitted '+platforms[a.id];
    }
    case 'unassign':
      if(!Object.hasOwn(p.fleet,a.id))throw Error('No saved fitting.');
      delete p.fleet[a.id];
      return 'Default fitting restored';
    case 'claim':{
      if(!p.pending.length||!space(p))throw Error('Free a pack slot before claiming.');
      const i=p.pending.shift()!;
      acquire(p,i);
      return 'Claimed '+i.name;
    }
    case 'target':
      if(!Object.hasOwn(targets,a.id))throw Error('Unknown target.');
      p.target=a.id;
      return 'Tracking '+targets[a.id];
    case 'display':
      if(a.id&&!p.hunts[a.id])throw Error('Hunt this beast first.');
      p.display=a.id;
      return a.id?'Lodge trophy mounted':'Lodge selection restored';
    case 'autoCollect':p.autoCollect=!p.autoCollect;return 'Auto collection '+(p.autoCollect?'on':'off');
    case 'use':
      if(!p.supplies[a.supply])throw Error('Out of supplies.');
      p.supplies[a.supply]--;
      return 'Supply used';
    case 'spec':
      if(!Object.hasOwn(SPECS,a.id)||(p.specs[a.id]??0)>=SPEC_CAP)throw Error('Specialization unavailable.');
      p.specs[a.id]=(p.specs[a.id]??0)+1;
      checkBuild(p,p);
      return 'Specialization advanced';
    case 'reset':
      if(!Object.keys(p.specs).length)throw Error('No points assigned.');
      spend(costOf(p,a));p.specs={};return 'Points refunded';
    case 'save':case 'load':case 'delete':{
      const name=a.name.trim();
      if(!validName(name))throw Error('Use 1–24 letters, numbers, spaces or hyphens.');
      if(a.type==='save'){
        if(Object.keys(p.loadouts).length>=6&&!p.loadouts[name])throw Error('All six loadouts are in use.');
        p.loadouts[name]=structuredClone({equipped:p.equipped,mods:p.mods,specs:p.specs});
        return 'Loadout saved';
      }
      if(!Object.hasOwn(p.loadouts,name))throw Error('Unknown loadout.');
      if(a.type==='delete'){delete p.loadouts[name];return 'Loadout removed';}
      const l=structuredClone(p.loadouts[name]);
      p.equipped=l.equipped;p.mods=l.mods;p.specs=l.specs;checkBuild(p,p);
      return 'Loadout restored';
    }
    case 'craft':case 'buy':{
      const o=(a.type==='craft'?recipes:vendor)(p).find(o=>o.id===a.id);
      if(!o||o.locked)throw Error(o?.locked??'Offer has expired.');
      if(o.supply&&p.supplies[o.supply]>=20)throw Error('Supply stack full.');
      if(o.item&&!space(p))throw Error('Pack full.');
      spend(o.cost);
      if(o.item)acquire(p,o.item);
      if(o.supply)p.supplies[o.supply]++;
      if(a.type==='craft')p.xp+=o.item?10:3;
      return (a.type==='craft'?'Crafted ':'Purchased ')+o.name;
    }
    case 'bulkSell':case 'bulkSalvage':{
      const list=p.items.filter(i=>!i.stash&&i.junk&&!isProtected(p,i));
      if(!list.length)throw Error('Mark unwanted items as junk first.');
      for(const i of list)destroy(i,a.type==='bulkSell'?'sell':'salvage');
      return (a.type==='bulkSell'?'Sold ':'Dismantled ')+list.length+' items';
    }
    case 'unequip':
      if(!p.equipped[a.slot])throw Error('Empty slot.');
      delete p.equipped[a.slot];return 'Unequipped';
    default:{
      const i=get(p,a.id);
      switch(a.type){
        case 'favorite':i.favorite=!i.favorite;i.junk=false;return i.favorite?'Favourite added':'Favourite removed';
        case 'lock':i.locked=!i.locked;i.junk=false;return i.locked?'Locked':'Unlocked';
        case 'seen':i.fresh=false;return 'Inspected';
        case 'junk':
          if(isProtected(p,i))throw Error('Protected item.');
          i.junk=!i.junk;return i.junk?'Marked as junk':'Kept';
        case 'stash':
          if(inUse(p,i.id))throw Error('Remove from saved builds, garage and sockets first.');
          if(!space(p,!i.stash))throw Error('Destination full.');
          i.stash=!i.stash;return i.stash?'Moved to stash':'Moved to pack';
        case 'equip':{
          if(i.slot==='mod')throw Error('Install on a weapon first.');
          const slot=a.slot??i.slot;
          const old=equippedSlot(p,i);
          if(old)delete p.equipped[old];
          p.equipped[slot]=i.id;checkBuild(p,p);i.fresh=false;
          return 'Equipped '+i.name;
        }
        case 'install':
          (p.mods[a.weapon]??=[]).push(i.id);checkBuild(p,p);i.fresh=false;return 'Installed '+i.name;
        case 'remove':{
          const host=hostOf(p,i.id);
          if(!host)throw Error('Already detached.');
          p.mods[host]=p.mods[host].filter(id=>id!==i.id);
          if(!p.mods[host].length)delete p.mods[host];
          return 'Attachment removed';
        }
        case 'sell':case 'salvage':destroy(i,a.type);return a.type==='sell'?'Sold for '+i.value+' credits':'Materials recovered';
        case 'upgrade':
          if(i.upgrade>=MAX_UPGRADE)throw Error('Maximum upgrade reached.');
          spend(costOf(p,a));i.upgrade++;i.score=scoreOf(i);return 'Upgraded to +'+i.upgrade;
        case 'extract':case 'optimize':case 'calibrate':{
          const affix=i.affixes[a.index];
          if(!Number.isInteger(a.index)||!affix||affix.value<=0)throw Error('Select a positive attribute.');
          if(a.type==='extract'){
            if((p.library[affix.stat]??0)>=affix.value)throw Error('Library already holds this roll or better.');
            destroy(i,'extract');p.library[affix.stat]=affix.value;
            return 'Roll added to library';
          }
          if(a.type==='optimize'){
            const cap=statCap(i,affix.stat);
            if(affix.value>=cap)throw Error('Attribute already at maximum.');
            spend(costOf(p,a));affix.value=Math.min(cap,affix.value+1);
          }else{
            if(i.calibrated!==undefined&&i.calibrated!==a.index)throw Error('Only the recalibrated attribute can change again.');
            const value=p.library[a.stat];
            if(!value||!canRoll(i,a.stat)||i.affixes.some((f,j)=>j!==a.index&&f.stat===a.stat))throw Error('Missing or incompatible roll.');
            const next=Math.min(statCap(i,a.stat),value);
            if(a.stat===affix.stat&&next<=affix.value)throw Error('Already equal or better.');
            spend(costOf(p,a));i.affixes[a.index]={stat:a.stat,value:next};i.calibrated=a.index;
          }
          i.score=scoreOf(i);return 'Attribute updated';
        }
      }
    }
  }
}
export const validName=(key:string)=>typeof key==='string'&&/^[\p{L}\p{N} _-]{1,24}$/u.test(key)&&!!key.trim()&&!(key in Object.prototype);
