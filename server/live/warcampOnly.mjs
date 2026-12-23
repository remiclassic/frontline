import {newHunt,actHunt,stepHunt} from './generated/thorn.mjs';
import {compactRows,patchRows} from './delta.mjs';
import {isIP} from 'node:net';

export function warcampConfig(env){
  if(env.WARCAMP_ONLY!=='1')return;
  if(['FLEET_BUILD','FLEET_CERT','FLEET_KEY','FLEET_BROKER'].some(k=>env[k]))throw Error('Warcamp cannot run as a fleet process');
  const within=(n,min,max,fallback)=>Number.isInteger(+n)&&+n>=min&&+n<=max?+n:fallback;
  return {hz:within(env.WARCAMP_HZ,10,15,12),limit:within(env.CAMP_LIMIT,1,100,32),
    proxy:env.TRUST_WARCAMP_PROXY==='1'&&env.BIND_HOST==='127.0.0.1'};
}
export function clientAddress(req,config){
  const forwarded=req.headers['x-real-ip'];
  if(config?.proxy&&req.socket.remoteAddress==='127.0.0.1'&&typeof forwarded==='string'&&isIP(forwarded))return forwarded;
  return req.socket.remoteAddress;
}
// Ephemeral social mount. The room owns the saddle, never a client save.
const stables=new WeakMap(),hunts=new WeakMap();
function huntFor(room,now){
  let h=hunts.get(room);
  if(!h||now>=h.reset){
    h={state:newHunt(),last:now,reset:Infinity,rev:(h?.rev??0)+1};
    hunts.set(room,h);
  }
  return h;
}
function huntFrame(room,now){
  const h=huntFor(room,now),s=h.state;
  const team=room.online.filter(p=>p.campPose?.room===room&&now-p.campPose.time<5000);
  for(const id of Object.keys(s.seats))if(!room.online.some(p=>p.id===id))delete s.seats[id];
  if(s.stage===2&&team.some(p=>Math.hypot(p.x+126,p.z-79)<20)){
    stepHunt(s,team,(now-h.last)/1000);
    h.rev++;
  }
  h.last=now;
  return h;
}
function stableFor(room,now){
  let s=stables.get(room);
  if(!s){
    s={phase:'broken',x:1.6,z:42,yaw:0,revision:0};
    stables.set(room,s);
  }
  if(s.phase==='ridden'){
    const rider=room.online.find(q=>q.id===s.owner);
    if(!rider||rider.campPose?.room!==room||now-rider.campPose.time>5000||now>=s.expires){
      Object.assign(s,{phase:'ready',owner:undefined,x:1.6,z:42,yaw:0,revision:s.revision+1});
    }else Object.assign(s,{x:rider.x,z:rider.z,yaw:rider.yaw});
  }
  return s;
}
function trailInput(p,m,now){
  const room=p.room;
  if(room.phase!=='camp'||room.transferring||!room.players.has(p)||!p.ws)return;
  const s=stableFor(room,now);
  if(m.campId!==room.id)return;
  if(m.hunt){
    const h=huntFor(room,now);
    if(s.owner===p.id||m.stage!==h.state.stage||!actHunt(h.state,p,m.hunt,m.yaw))return;
    h.rev++;
    if(h.state.stage===4)h.reset=now+30000;
    return;
  }
  if(m.revision!==s.revision)return;
  if(m.trail==='park'&&s.owner===p.id&&s.phase==='ridden'){
    Object.assign(s,{phase:'ready',owner:undefined,x:1.6,z:42,yaw:0});
  }else{
    if(Math.hypot(p.x-s.x,p.z-s.z)>2.3||Math.abs(p.y-4)>1)return;
    if(m.trail==='repair'&&s.phase==='broken')s.phase='ready';
    else if(m.trail==='ride'&&s.phase==='ready')Object.assign(s,{phase:'ridden',owner:p.id,expires:now+180000});
    else return;
  }
  s.revision++;
}
export function pose(p,m,now=performance.now()){
  if(![m.x,m.y,m.z,m.yaw].every(Number.isFinite)||Math.abs(m.x)>145||Math.abs(m.z)>145||m.y>80||m.y< -30)return;
  const previous=p.campPose;
  if(previous?.room===p.room&&now-previous.time<5000){
    const distance=Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z);
    const available=Math.min(80,previous.credit+(now-previous.time)*.024);
    if(available<distance)return;
    p.campPose={room:p.room,time:now,credit:available-distance};
  }else p.campPose={room:p.room,time:now,credit:8};
  p.room.input(p,m);
  if(m.trail||m.hunt)trailInput(p,m,now);
}
export function relay(p,m,social,send,now=Date.now()){
  const room=p.room;
  if(room.phase!=='camp'||!room.players.has(p)||!p.ws||room.transferring)return;
  let msg;
  if(m.t==='rally'){
    if(!room.code||room.online[0]!==p||typeof m.code!=='string'||!/^[A-F0-9]{10}$/.test(m.code)||p.nextRally>now)return;
    p.nextRally=now+5000;
    msg={t:'rally',code:m.code};
  }else if(m.t==='chat'){
    if(!p.chat||p.nextChat>now||typeof m.text!=='string'||/[\p{C}\p{Zl}\p{Zp}]/u.test(m.text))return;
    const text=m.text.normalize('NFC').trim().replace(/\s+/g,' ');
    if(!text||[...text].length>160)return;
    p.nextChat=now+1500;
    msg={t:'chat',id:p.id,name:p.captain.name,text};
  }else return;
  for(const q of room.online){
    if((m.t==='rally'?p===q:!q.chat)||!social.communicate(p,q))continue;
    send(q,msg);
  }
}

// Pose rows remain in roster order. A small retention bias prevents two
// nearly equidistant neighbours swapping places on every frame.
const delivered=new WeakMap();
export function campFrame(room,now=performance.now()){
  const state=room.state(),rows=state.players;
  const stable=room.phase==='camp'&&!room.transferring?stableFor(room,now):undefined;
  const hunt=stable&&huntFrame(room,now);
  for(const p of room.online){
    const ws=p.ws;
    if(ws.readyState!==1||ws.bufferedAmount>=32768)continue;
    const prior=delivered.get(ws),old=prior?.room===room?prior:null;
    let players=rows;
    if(rows.length>9&&!room.code){
      const near=[];
      for(const row of rows){
        const d=(row[1]-p.x)**2+(row[2]-p.z)**2;
        const distance=d*(old?.ids.has(row[0]) ? .8 : 1);
        if(distance<=45**2)near.push({id:row[0],distance:row[0]===p.id?-1:distance});
      }
      near.sort((a,b)=>a.distance-b.distance);
      const ids=new Set(near.slice(0,9).map(q=>q.id));
      players=rows.filter(q=>ids.has(q[0]));
    }
    const serial=(prior?.serial??0)+1;
    const changes=old&&patchRows(old.players,players);
    if(old?.hunt===hunt?.rev&&old?.revision===stable?.revision&&changes?.length===0&&now-old.time<1000)continue;
    const frame={...state,serial,players};
    if(hunt)frame.expedition=hunt.state;
    if(stable)frame.stable={...stable,campId:room.id};
    if(p.delta&&changes&&serial%60!==0){
      delete frame.players;frame.base=old.serial;
      if(p.campMotion)Object.assign(frame,compactRows(old.players,changes));
      else frame.changes=changes;
    }
    ws.send(JSON.stringify(frame));
    delivered.set(ws,{room,hunt:hunt?.rev,revision:stable?.revision,players,serial,time:now,ids:new Set(players.map(q=>q[0]))});
  }
}
