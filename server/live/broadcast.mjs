import {patchRows,compactRows,compactShots,arenaPose} from './delta.mjs';
const history=new WeakMap(),delivered=new WeakMap();
import {gzipSync} from 'node:zlib';
import {opposing,squadFrame} from './rules.mjs';

// Encode one immutable packet per visibility group. Slow sockets skip stale snapshots.
export function broadcast(room){
  const state=room.state(),frames=new Map(),compressed=new Map();
  const teams=opposing(state);
  const squads=teams||state.world?.deployments?new Map(state.players.map(q=>[q[0],q[teams?4:16]])):null;
  const prior=history.get(room);
  const compact=!!room.op?.large&&state.phase==='play'&&state.mode==='duel';
  if(compact)state.players=state.players.map(arenaPose);
  const current={serial:(prior?.serial??0)+1,groups:new Map(),shots:compact?state.fx?.shots:undefined};
  const views=new Map(),patches=new Map();
  const sendDelta=state.phase==='play'&&(compact||current.serial%30!==0);
  history.set(room,current);
  let sent=0,bytes=0;
  for(const p of room.online){
    if(p.ws.readyState!==1||p.ws.bufferedAmount>=32768)continue;
    const squad=squads?.get(p.id);
    if(teams&&squad===undefined)continue;
    if(!views.has(squad))views.set(squad,squadFrame(state,squad));
    const view=views.get(squad);
    // Compute deltas from already filtered snapshots. A spectator/team change,
    // reconnect or skipped packet must establish a new private baseline.
    const group=teams?'team'+squad:'shared';
    if(!current.groups.has(group)){
      current.groups.set(group,view.players);

    }
    const variant=group+(p.nested?'2':'1');
    const last=delivered.get(p.ws);
    // Ordered WebSockets need a full refresh after a gap or team change,
    // not a simultaneous keyframe burst to 100 healthy connections.
    const motion=compact&&p.motion&&p.nested;
    const eligible=sendDelta&&p.delta&&last?.frame===prior&&last?.group===group&&(motion||current.serial%30!==0);
    if(eligible&&!patches.has(variant))patches.set(variant,patchRows(prior.groups.get(group),view.players,p.nested));
    const changes=eligible&&patches.get(variant),diff=!!changes;
    const key=String(squad)+(diff?motion?'m':p.nested?'n':'d':'f');
    if(!frames.has(key)){
      const wire={...view,serial:current.serial};
      if(diff){
        delete wire.players;wire.base=prior.serial;
        if(motion){
          Object.assign(wire,compactRows(prior.groups.get(group),changes));
          const keep=wire.fx?.shots&&compactShots(prior.shots,wire.fx.shots);
          if(keep){wire.keep=keep;wire.fx={...wire.fx,shots:wire.fx.shots.slice(keep)};}
        }else wire.changes=changes;
      }
      frames.set(key,Buffer.from(JSON.stringify(wire)));
    }
    let packet=frames.get(key);
    const binary=!!p.gzip&&packet.length>=(motion?400:1024);
    if(binary){
      if(!compressed.has(key))compressed.set(key,gzipSync(packet,{level:packet.length>4096?4:1}));
      packet=compressed.get(key);
    }
    try{p.ws.send(packet,{binary});}
    catch(error){
      // Only a failed transport should be evicted. Keep errors from test
      // decoders or non-socket adapters visible to their callers.
      if(typeof p.ws.terminate!=='function')throw error;
      delivered.delete(p.ws);
      p.ws.terminate();
      continue;
    }
    delivered.set(p.ws,{frame:current,group});
    sent++;bytes+=packet.length;
  }
  return {sent,bytes};
}
