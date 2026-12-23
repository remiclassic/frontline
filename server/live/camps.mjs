// Discover idle public camps and explicitly listed parties. A disconnected seat
// counts against capacity until its reconnect reservation expires.
export function createCamps({rooms,capacity,partyCapacity=8,social,guilds,send,move,create}){
  const open=r=>r?.phase==='camp'&&!r.code&&!r.study&&!r.field&&!r.transferring;
  function discoverable(p,r){
    if(open(r))return true;
    const leader=r.online[0];
    return r.code&&leader&&r.phase==='camp'&&!r.study&&!r.field&&!r.transferring&&
      (r.visibility==='public'||r.visibility==='friends'&&social.friends(p,leader));
  }
  function list(p,includeParties=true){
    const result=[];
    for(const r of rooms){
      if(!(includeParties?discoverable(p,r):open(r))||r!==p.room&&!social.allowed(p,r))continue;
      const limit=r.code?partyCapacity:capacity;
      let friends=0,guild=0;
      for(const q of r.online){
        if(q===p)continue;
        if(social.friends(p,q))friends++;
        if(guilds?.together(p,q))guild++;
      }
      result.push({id:r.id,count:r.online.length,capacity:limit,current:p.room===r,friends,guild,
        ...(r.code?{visibility:r.visibility,host:r.online[0].captain.name}:{}),
        available:limit-r.players.size});
    }
    return result;
  }
  function enter(p,id){
    if(id!==undefined&&(!open(p.room)||!p.camps||typeof id!=='string'))return;
    const options=list(p,id!==undefined).filter(x=>x.available>0||x.current);
    const chosen=id===undefined?options.sort((a,b)=>b.friends-a.friends||b.guild-a.guild||
      Number(b.current)-Number(a.current)||b.count-a.count)[0]:options.find(x=>x.id===id);
    if(!chosen&&id!==undefined)return send(p,{t:'error',message:'Warcamp unavailable or full.'});
    move(p,chosen?[...rooms].find(r=>r.id===chosen.id):create());
  }
  let pending=false;
  function refresh(){
    if(pending)return;
    pending=true;
    queueMicrotask(()=>{
      pending=false;
      for(const r of rooms)if(open(r))for(const p of r.online)
        if(p.camps)send(p,{t:'camps',rooms:list(p)});
    });
  }
  return {enter,refresh,list};
}
