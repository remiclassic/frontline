// Browser-safe RPC adapter. No reward, price, offline import or rollback command.
export const slots=['head','chest','gloves','boots'];
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function reconcile(s){
  const invalid=()=>{throw Error('Official inventory is inconsistent. Refresh before continuing.');};
  if(!s||![s.revision,s.xp,s.scrap,s.materials?.hide,s.materials?.horn,s.materials?.crystal].every(count)
    ||!Array.isArray(s.items)||!s.equipped||Array.isArray(s.equipped)||typeof s.equipped!=='object')invalid();
  const ids=new Map();
  for(const item of s.items){
    if(!item||!uuid.test(item.id)||ids.has(item.id)||!slots.includes(item.slot)
       ||item.kind!=='armor'||typeof item.origin!=='string')invalid();
    ids.set(item.id,item.slot);
  }
  for(const [slot,id] of Object.entries(s.equipped))if(ids.get(id)!==slot)invalid();
  return s;
}

export function officialLocker(captain,rpc,active){
  if(!/^[a-f0-9]{32}$/.test(captain))throw Error('Invalid Captain');
  async function call(name,body={}){
    const params={p_captain:captain,...body};
    for(let attempt=0;attempt<2;attempt++){
      if(!await active())throw Error('Captain changed. Rejoin the Warcamp.');
      let result;
      try{result=await rpc(name,params);}catch{}
      if(!await active())throw Error('Captain changed. Rejoin the Warcamp.');
      if(result&&!result.error)return result.data;
      if(result?.error?.message==='Stale locker')throw Error('Your locker changed on another device. Refresh to continue.');
      if(result?.error?.message==='Locker cooling down')throw Error('Too many changes. Try again in a minute.');
      if(result?.error?.code)break;
      // A dropped response may have committed. Retry with the same UUID.
    }
    throw Error('Official locker unavailable. Refresh to check the latest save.');
  }
  return {
    async load(){return reconcile(await call('official_load'));},
    async history(before=null){return call('official_history',{p_before:before});},
    async change(state,action,value){
      reconcile(state);
      const owned=state.items.find(i=>i.id===value);
      if(action==='craft'?(!slots.includes(value)||state.scrap<6):
        (!['equip','unequip','salvage'].includes(action)||!owned||
        (action==='unequip')!==(state.equipped[owned.slot]===value)))throw Error('Invalid locker action.');
      const result=reconcile(await call('official_change',{p_action:action,p_value:value,
        p_request:crypto.randomUUID(),p_expected:state.revision}));
      if(result.revision<=state.revision)throw Error('Refresh to verify your locker.');
      return result;
    }
  };
}
