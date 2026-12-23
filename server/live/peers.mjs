// Practice outcomes can advance private checkpoints only. There is no
// connection from this signaling service to official rewards or inventory.
import {randomBytes,createHmac,timingSafeEqual} from 'node:crypto';
import {appearance} from './communityProtocol.mjs';
import {createVoice} from './voice.mjs';
import choices from './generated/choices.json' with {type:'json'};
import campaigns from './generated/campaigns.json' with {type:'json'};
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {freshBell,bellLobby,bellAction,afterField,bellMission} from './generated/bell.mjs';
import {versusModes} from './rules.mjs';

export function practiceLimit(map,activity='duel'){
  if(typeof map!=='string'||typeof activity!=='string'||activity.length>64)return 0;
  if(activity==='story')return map==='ninth-bell'?8:0;
  if(activity==='blackwake')return map==='blackwake'?2:0;
  const modes=Object.hasOwn(choices,map)?choices[map]:{};
  if(activity==='duel'||activity==='wild')return modes.tdm?
    (activity==='duel'&&['dust','valley'].includes(map)?16:8):0;
  const [kind,id,i,...tail]=activity.split(':');
  if(tail.length||!id)return 0;
  if(kind==='campaign'&&i===undefined){
    const route=campaigns.find(c=>c.id===id);
    return route?.missions[0].map===map&&route.missions.length>1?Math.min(...route.missions.map(m=>m.limit)):0;
  }
  if(kind==='front'||kind==='versus'){
    if(i!==undefined||!Object.hasOwn(modes,id)||kind==='versus'&&!versusModes.includes(id))return 0;
    return modes[id];
  }
  if(!/^(0|[1-9]\d?)$/.test(i))return 0;
  if(kind==='route'){
    const step=campaigns.find(c=>c.id===id)?.missions[Number(i)];
    return step?.map===map?step.limit:0;
  }
  if(kind==='bell'&&/^(0[1-9]|1[0-6]|D(0[1-9]|1[0-2]))$/.test(id)&&
     (i==='0'||i==='1'&&['08','D02'].includes(id))){
    try{return bellMission({id,field:Number(i),book:{}}).map===map?8:0}catch{return 0}
  }
  return 0;
}

const code=()=>randomBytes(5).toString('hex').toUpperCase();
const classes=['leader','rifleman','medic','engineer','support','marksman','scout','crewman'];
function profile(p){
  const captain=appearance(p.captain),cls=p.setup?.cls,kit=p.setup?.kit;
  return {id:randomBytes(16).toString('hex'),name:captain.name,captain,
    setup:{cls:classes.includes(cls)?cls:'rifleman',kit:typeof kit==='string'&&/^[a-z]{1,24}$/.test(kit)?kit:'default'}};
}
const length=(s,n)=>typeof s==='string'&&s.length<=n;
function candidate(line,relay){
  if(!length(line,1024)||!/^[ -~]+$/.test(line))return false;
  const parts=line.split(' ');
  if(!/^candidate:[A-Za-z0-9+/_-]+$/.test(parts[0])||parts[1]!=='1'||!['udp','tcp'].includes(parts[2]?.toLowerCase())||
    !/^\d+$/.test(parts[3])||!/^[a-zA-Z0-9.:-]+$/.test(parts[4])||!/^\d+$/.test(parts[5])||Number(parts[5])>65535||
    parts[6]!=='typ'||!['host','srflx','prflx','relay'].includes(parts[7]))return false;
  if(!relay)return true;
  if(parts[7]!=='relay')return false;
  for(let i=8;i<parts.length;i+=2){
    if(parts[i]==='typ'||parts[i]==='raddr'&&!['0.0.0.0','::'].includes(parts[i+1])||parts[i]==='rport'&&parts[i+1]!=='0')return false;
  }
  return true;
}
export function peerSignal(m,host,relayOnly){
  if(!!m.description===!!m.candidate)return;
  if(m.description){
    const {type,sdp}=m.description;
    if(type!==(host?'offer':'answer')||!length(sdp,6400)||!sdp.startsWith('v=0')||/[^\r\n -~]/.test(sdp))return;
    const lines=sdp.split(/\r?\n/),media=lines.filter(line=>line.startsWith('m='));
    if(media.length!==1||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0])||
      !lines.some(line=>/^a=fingerprint:sha-256 ([A-F0-9]{2}:){31}[A-F0-9]{2}$/i.test(line)))return;
    for(const line of lines){
      if(line.includes('\r')||/^a=candidate:/i.test(line)&&!candidate(line.slice(2),relayOnly))return;
      if(relayOnly&&(/^[co]=/.test(line)&&!/(?: IP4 (0\.0\.0\.0|127\.0\.0\.1)| IP6 ::)$/.test(line)||
        line.toLowerCase().includes('candidate:')&&!line.startsWith('a=candidate:')))return;
    }
    return {description:{type,sdp}};
  }
  const {candidate:line,sdpMid,sdpMLineIndex,usernameFragment}=m.candidate;
  if(!candidate(line,relayOnly)||sdpMid!=null&&(!length(sdpMid,32)||!/^[\w.-]+$/.test(sdpMid))||
    sdpMLineIndex!=null&&sdpMLineIndex!==0||sdpMid==null&&sdpMLineIndex==null||
    usernameFragment!=null&&(!length(usernameFragment,256)||!/^[a-zA-Z0-9+/]+$/.test(usernameFragment)))return;
  return {candidate:{candidate:line,sdpMid,sdpMLineIndex,usernameFragment}};
}

export function createPeers({sessions,send,social,turn,connection=()=>{},now=Date.now,noStun=false,rtc,
  storyPath=process.env.PEER_STORY_PATH,sameGuild=()=>false,region='local'}){
  const rooms=new Map(),seated=new Map(),limits=new WeakMap();
  const failures=new Map(),secret=randomBytes(32);
  const digest=(r,password)=>createHmac('sha256',secret).update(r.id).update(password).digest();
  const eligible=(p,r)=>r.host.p&&camp(r.host.p)&&r.host.ws===r.host.p.ws&&
    r.list.every(s=>!s.p||camp(s.p)&&s.ws===s.p.ws&&s.owner!==p.owner&&permitted(p,s.p));
  const access=(p,r)=>r.privacy==='friends'?social.friends(p,r.host.p):
    r.privacy==='guild'?sameGuild(p,r.host.p):true;
  const open=r=>!r.sealed&&(r.playing?r.late&&r.list.some(s=>s.vacant):r.list.length<r.limit);
  const discover=(p,r)=>p.peerDirectory&&r.privacy!=='private'&&open(r)&&eligible(p,r)&&access(p,r);
  function directory(p){
    const listings=[];
    for(const r of rooms.values()){
      if(!discover(p,r))continue;
      const present=r.list.filter(s=>s.p);
      listings.push({id:r.discovery,name:r.name,host:r.host.public.name,
        activity:r.journey&&!r.playing?'campaign:'+r.journey.id:r.activity,map:r.map,
        players:present.length,limit:r.limit,privacy:r.privacy,
        friend:present.some(s=>social.friends(p,s.p)),guild:present.some(s=>sameGuild(p,s.p)),relayOnly:r.relayOnly,
        locked:!!r.password,playing:r.playing,region,goal:r.goal,minutes:r.minutes,late:r.late});
    }
    post(p,'list',{listings});
  }
  const camp=p=>p?.peerClient&&p.ws?.readyState===1&&sessions.get(p.owner)===p&&
    p.room?.phase==='camp'&&!p.room.study&&!p.room.transferring&&p.room.players.has(p)&&!social.silenced?.(p);
  const post=(p,event,data)=>send(p,{t:'peer',event,...data});
  const reject=(p,message='Browser room unavailable.')=>post(p,'error',{message});
  const permitted=(p,q)=>social.communicate(p,q)&&social.communicate(q,p);
  // Separate ticket namespace and room. There is no trusted private-match
  // pose or team assignment, so only the explicit all-party radio routes.
  const voiceSeats=new Map();
  const voice=createVoice({sessions:voiceSeats,rtc,social:{
    friends:(p,q)=>social.friends(p,q),
    communicate:(p,q)=>camp(p.original)&&camp(q.original)&&permitted(p.original,q.original)
  },send:(p,ticket)=>post(p.original,'voice',{ticket})});
  // Only practice state lives here. Never pass a peer result to the official journal.
  const practiceSlot=p=>createHash('sha256').update(JSON.stringify([p.owner,p.source])).digest('hex');
  function wakeCheckpoint(raw){
    if(typeof raw!=='string'||raw.length>384||!/^[a-zA-Z0-9{},":]+$/.test(raw))return false;
    try{
      const v=JSON.parse(raw);
      return [0,1,2,3].includes(v.room)&&[0,1,2,3].includes(v.clues)&&typeof v.secret==='boolean'&&typeof v.shortcut==='boolean';
    }catch{return false}
  }
  function practiceWrite(r,value,suffix=''){
    if(!storyPath||!r.host.p)return false;
    let saved=false;
    const body=JSON.stringify(value);
    for(const seat of r.list){
      if(!seat.p||seat.p.ws!==seat.ws)continue;
      const slot=practiceSlot(seat.p);
      // A guest, including a promoted host, continues on a separate branch.
      // An untrusted peer cannot replace that Captain's personal practice run.
      const shared=r.shared||seat!==r.host||slot!==r.slot;
      try{
        mkdirSync(storyPath,{recursive:true,mode:0o700});
        const file=join(storyPath,slot+suffix+(shared?'.party':''));
        writeFileSync(file+'.tmp',body,{mode:0o600});
        renameSync(file+'.tmp',file);
        if(seat===r.host)saved=true;
      }catch{/* A full disk must not end the session. */}
    }
    return saved;
  }
  function readStory(p,shared){
    if(!storyPath)return freshBell();
    const file=join(storyPath,practiceSlot(p)+(shared?'.party':''));
    return existsSync(file)?JSON.parse(readFileSync(file,'utf8')):freshBell();
  }
  function study(r,run){
    r.story=bellLobby(run);r.story.rev=code();
    r.saved=practiceWrite(r,run);
  }
  function roster(r){
    const chapter=r.story&&{...r.story,history:undefined};

    if(r.playing){
      r.radio??={id:r.id,code:r.code,phase:'camp',players:new Set()};
      for(const s of r.list)if(s.p&&!s.radio){
        s.radio={id:s.public.id,owner:s.owner,ws:s.ws,original:s.p,room:r.radio,team:0};
        r.radio.players.add(s.radio);voiceSeats.set(s.owner,s.radio);
      }
    }
    const players=r.list.map(s=>({...s.public,connected:!!s.p,...s.reserve&&{reserve:true}}));
    for(const s of r.list)if(s.p)post(s.p,'roster',{room:r.id,code:r.code,me:s.public.id,activity:r.activity,journey:r.journey,wakeStart:r.wakeStart,partySave:r.shared||r.slot!==practiceSlot(s.p),study:chapter,saved:r.saved,
      host:r.host.public.id,epoch:r.epoch,map:r.map,limit:r.limit,relayOnly:r.relayOnly,playing:r.playing,players,
      privacy:r.privacy,locked:!!r.password,late:r.late,goal:r.goal,minutes:r.minutes,name:r.name,sealed:r.sealed});
  }
  function detach(s,message){
    const p=s.p;
    if(!p)return;
    seated.delete(p);
    if(s.radio){
      s.radio.ws=null;s.radio.room.players.delete(s.radio);voiceSeats.delete(s.owner);s.radio=null;
    }
    if(message&&p.ws===s.ws&&s.ws.readyState===1)post(p,'left',{message});
    s.p=null;s.ws=null;s.ice=null;s.pending=null;s.reported=undefined;
  }
  function close(r,message){
    rooms.delete(r.code);
    for(const s of r.list)detach(s,message);
  }
  function budget(){
    try{return rtc?.usage.refresh()??{}}
    catch{return {off:true}}
  }
  function emergency(r,state){
    if(!state.off&&!state.stopTURN)return false;
    // A client cannot opt out of revocation by suppressing its connected
    // report. A potentially usable lease or in-flight grant also qualifies.
    if(r.list.some(s=>s.p&&(s.reported===true||s.ice||s.pending))){
      const message='Relay disabled. Practice room closed.';
      for(const s of r.list)if(s.p)post(s.p,'revoke',{room:r.id,epoch:r.epoch,message});
      close(r,message);
    }
    return true;
  }
  function leave(p,message){
    const s=seated.get(p);
    if(!s)return;
    const r=s.r;
    if(r.story)delete r.story.votes[s.public.id];
    detach(s,message);
    if(!r.playing)r.list=r.list.filter(q=>q!==s);
    if(s===r.host){
      const host=r.list.filter(q=>q.p&&camp(q.p)&&q.p.ws===q.ws).sort((a,b)=>a.priority-b.priority)[0];
      if(!host)return close(r,'The host left.');
      r.host=host;r.epoch++;r.name=host.public.name+'’s game';
      // Never broaden an original host's social audience during succession.
      if(r.privacy==='friends'||r.privacy==='guild')r.sealed=true;
      for(const q of r.list)q.pending=null;
    }
    roster(r);
  }
  function reconcile(){
    for(const [owner,lock] of failures)if(lock.until<=now())failures.delete(owner);
    if(rooms.size){
      const state=budget();
      for(const r of rooms.values())emergency(r,state);
    }
    for(const [p,s] of seated){
      if(!camp(p)||p.ws!==s.ws){leave(p,'Browser session ended.');continue}
      if(!s.r.sealed&&s!==s.r.host&&s.r.host.p&&!access(p,s.r)){
        close(s.r,'Browser room closed for privacy.');continue;
      }
      for(const other of s.r.list){
        if(other.p&&other!==s&&!permitted(p,other.p)){
          close(s.r,'Browser room closed for privacy.');break;
        }
      }
    }
  }
  const timer=setInterval(reconcile,1000);timer.unref();
  async function ice(s,m){
    const {r,p,ws}=s,epoch=r.epoch;
    const heavy=m.heavy===true||r.relayOnly;
    const response=servers=>post(p,'ice',{servers,heavy,relayOnly:r.relayOnly,room:r.id,epoch});
    if(!heavy)return response(noStun?[]:[{urls:'stun:stun.cloudflare.com:3478'}]);
    const gate=budget();
    if(emergency(r,gate)||gate.turn===false||gate.level>=800&&r.limit>=4){
      if(s.p)reject(p,'Relay disabled.');
      return;
    }
    if(m.heavy===true&&m.to!=null){
      const dst=r.list.find(q=>q.public.id===m.to);
      if(!dst?.p||dst===s||s!==r.host&&dst!==r.host||!camp(dst.p)||!permitted(p,dst.p))return;
      s.retries??=new WeakMap();
      if(!(s.retries.get(dst)>now())){
        s.retries.set(dst,now()+5000);
        post(dst.p,'retry',{room:r.id,epoch:r.epoch,from:s.public.id});
      }
    }
    if(s.ice?.refresh>now())return response(s.ice.servers);
    if(s.pending)return;
    const pending=s.pending=Symbol();
    let servers;
    try{servers=await turn(p,{heavy:r.list.length>=4,relayOnly:r.relayOnly,session:r.id})}
    catch{servers=null}
    if(s.pending!==pending)return;
    const after=budget();
    if(emergency(r,after))return;
    s.pending=null;
    if(!camp(p)||p.ws!==ws||seated.get(p)!==s||epoch!==r.epoch)return;
    if(after.turn===false||after.level>=800&&r.limit>=4||!Array.isArray(servers)||!servers.length)return reject(p,'Relay unavailable. No relay connection was created.');
    s.ice={servers,refresh:now()+245000};
    response(servers);
  }
  async function command(p,m){
    if(!camp(p))return;
    const t=now(),action=m.action,s=seated.get(p),r=s?.r;
    if(action==='leave'){leave(p,'Returned to Warcamp.');return}
    const rate=limits.get(p)??{at:t,tokens:60,failed:0};
    rate.tokens=Math.min(60,rate.tokens+(t-rate.at)*.02);rate.at=t;
    rate.tokens-=action==='signal'?1:4;limits.set(p,rate);
    if(rate.tokens<0)return;
    if(action==='list'){
      if(!p.peerDirectory||s||rate.listAfter>t)return;
      rate.listAfter=t+750;directory(p);return;
    }
    if(action==='host'||action==='join'){
      const lock=failures.get(p.owner);
      if(s)return reject(p);
      if(action==='join'&&lock?.until>t&&lock.count>=5)return reject(p,'Too many attempts. Wait ten minutes before joining again.');
      let room,seat;
      if(action==='host'){
        const privacy=m.privacy??'private',password=m.password??'',late=m.late===true;
        const advanced=privacy!=='private'||!!password||late||m.goal!=null||m.minutes!=null;
        if(!['private','public','friends','guild'].includes(privacy)||advanced&&!p.peerDirectory||
          !length(password,64)||password&&password.length<4||
          privacy!=='private'&&!m.relayOnly&&m.allowDirect!==true||
          m.goal!=null&&![10,20,40].includes(m.goal)||m.minutes!=null&&![3,5,10].includes(m.minutes)||
          (m.goal!=null||m.minutes!=null)&&!['duel','wild'].includes(m.activity??'duel'))return reject(p);
        if(!Number.isInteger(m.limit)||m.limit<2||m.limit>practiceLimit(m.map,m.activity)||
          m.limit>8&&(privacy==='public'||![12,16].includes(m.limit)||m.experimental!==true)||
          typeof m.relayOnly!=='boolean'||rooms.size>=32)return reject(p);
        let invite=code();while(rooms.has(invite))invite=code();
        room={id:code(),code:invite,map:m.map,activity:m.activity??'duel',limit:m.limit,relayOnly:m.relayOnly,epoch:1,playing:false,list:[]};
        Object.assign(room,{privacy,late,advanced,discovery:randomBytes(16).toString('hex'),
          goal:m.goal,minutes:m.minutes});
        room.shared=m.partySave===true;
        if(room.shared){
          const suffix=room.activity==='story'?'':room.activity==='blackwake'?'-blackwake':
            room.activity.startsWith('campaign:')?'-'+room.activity.slice(9):null;
          if(suffix===null||m.fresh||!storyPath)return reject(p,'Party recovery unavailable.');
          const branch=join(storyPath,practiceSlot(p)+suffix+'.party');
          try{
            if(!existsSync(branch)||!JSON.parse(readFileSync(branch,'utf8')))return reject(p,'No party checkpoint yet for this adventure.');
          }catch{return reject(p,'Party recovery unavailable.');}
        }
        if(room.activity==='blackwake'){
          room.slot=practiceSlot(p);
          const file=storyPath&&join(storyPath,room.slot+'-blackwake'+(room.shared?'.party':''));
          let checkpoint=m.fresh?null:m.wakeStart;
          try{
            if(!m.fresh&&file&&existsSync(file))checkpoint=JSON.parse(readFileSync(file,'utf8'));
          }catch{return reject(p,'Could not load Blackwake. Try again before starting over.');}
          if(checkpoint!=null&&!wakeCheckpoint(checkpoint))return reject(p);
          room.wakeStart=checkpoint??undefined;
        }
        if(room.activity==='story'){
          if(late)return reject(p,'Campaigns use a fixed party during each battle.');
          try{
            room.slot=practiceSlot(p);
            room.story=bellLobby(m.fresh===true?freshBell():readStory(p,room.shared));room.story.rev=code();
            room.saved=!!storyPath;
          }catch{return reject(p,'Could not load the practice checkpoint.');}
        }
        if(password)room.password=digest(room,password);
        if(room.activity.startsWith('campaign:')){
          const id=room.activity.slice(9);
          room.activity='route:'+id+':0';
          room.journey={id,index:0,round:1,reserves:0,supplies:0};
          room.slot=practiceSlot(p);
          if(storyPath&&!m.fresh){
            try{
              const file=join(storyPath,room.slot+'-'+id+(room.shared?'.party':''));
              const saved=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null;
              const spec=campaigns.find(c=>c.id===id)?.missions[saved?.index];
              if(spec&&saved?.id===id){
                room.journey=saved;room.map=spec.map;room.activity='route:'+id+':'+saved.index;room.saved=true;
              }
            }catch{return reject(p,'Practice checkpoint unavailable.');}
          }
        }
      }else{
        room=typeof m.listing==='string'?[...rooms.values()].find(r=>r.discovery===m.listing&&discover(p,r)):
          typeof m.code==='string'&&m.code.length===10?rooms.get(m.code.toUpperCase()):undefined;
        seat=room?.list.find(q=>q.owner===p.owner&&q.source===p.source&&!q.p);
        if(!room||room.advanced&&!p.peerDirectory||!eligible(p,room)||
          !seat&&(!open(room)||!access(p,room)||room.list.some(q=>q.owner===p.owner)||
            room.password&&(!length(m.password,64)||!timingSafeEqual(room.password,digest(room,m.password))))){
          const count=(lock?.until>t?lock.count:0)+1;
          failures.set(p.owner,{count,until:t+600000});
          return reject(p);
        }
        if(!room.relayOnly&&(m.relayOnly===true||room.privacy!=='private'&&m.allowDirect!==true))
          return reject(p,'Direct room. Review IP sharing or choose a relay-only room.');
      }
      if(!seat){
        let publicData;
        try{publicData=profile(p)}catch{return reject(p,'Captain unavailable.')}
        if(room.playing){
          seat=room.list.filter(q=>q.vacant).sort((a,b)=>a.priority-b.priority)[0];
          if(!seat)return reject(p);
          Object.assign(seat,{owner:p.owner,source:p.source,vacant:false,public:{...publicData,id:seat.public.id,setup:seat.public.setup}});
        }else{
          seat={owner:p.owner,source:p.source,r:room,public:publicData,priority:room.list.length};room.list.push(seat);
        }
      }
      seat.p=p;seat.ws=p.ws;seat.pending=null;seated.set(p,seat);
      if(!room.host){room.host=seat;room.name=seat.public.name+'’s game';rooms.set(room.code,room)}
      if(action==='join')failures.delete(p.owner);
      roster(room);return;
    }
    if(!s||p.ws!==s.ws||m.epoch!==r.epoch||m.room!==r.id)return;
    if(action==='wakeSave'){
      // Keep the original replay seed stable for reconnecting seats.
      if(!r.playing||r.activity!=='blackwake'||r.host!==s)return;
      if(m.value!==null&&!wakeCheckpoint(m.value))return;
      if(!practiceWrite(r,m.value,'-blackwake'))reject(p,'Blackwake saved locally only.');
      return;
    }
    if(action==='voice'&&s.radio){voice.ticket(s.radio);return}
    if(action==='ice')return ice(s,m);
    if(r.story){
      if(action==='start')return reject(p);
      if(action==='study'){
        if(r.playing||m.rev!==r.story.rev||typeof m.a!=='string'||m.a.length>32)return;
        if(m.a==='end'&&r.host===s)return close(r,'Practice ended.');
        const party=[r.host,...r.list.filter(q=>q!==r.host&&q.p)].map(q=>q.public.id);
        if(party.length<2)return reject(p,'Invite another Captain to continue.');
        if(m.a==='deploy'){
          if(s!==r.host||r.story.stage!=='battle')return reject(p);
          r.playing=true;r.epoch++;r.advanceAfter=t+5000;
          for(const q of r.list)q.pending=null;
        }else{
          const next=bellAction(r.story,m.a,s.public.id,party);
          if(next)study(r,next);
          else if(!['vote','bell'].includes(r.story.stage))r.story.rev=code();
        }
        roster(r);return;
      }
      if(action==='advance'){
        if(s!==r.host||!r.playing||r.story.stage!=='battle'||t<r.advanceAfter||typeof m.win!=='boolean')return reject(p);
        study(r,afterField(r.story.run,m.win,m.deployed===true));
        r.list=r.list.filter(q=>q.p);
        for(const q of r.list){
          if(q.radio){q.radio.ws=null;voiceSeats.delete(q.owner);q.radio=null;}
          q.pending=null;
        }
        r.radio=undefined;r.epoch++;r.playing=false;
        roster(r);return;
      }
    }
    // Branching campaigns have their own unranked practice checkpoints.
    if(action==='advance'){
      const j=r.journey;
      if(s!==r.host||!r.playing||!j||typeof m.win!=='boolean'||!Number.isInteger(m.reserves)||
        m.reserves<0||m.reserves>100||t<(r.advanceAfter??0))return reject(p);
      const route=campaigns.find(c=>c.id===j.id);
      const step=route.missions[j.index],index=m.win?step.win:step.loss,next=route.missions[index];
      if(!next){practiceWrite(r,null,'-'+j.id);return close(r,'Practice campaign complete.');}
      r.advanceAfter=t+5000;
      r.journey={id:j.id,index,round:j.round+1,reserves:m.reserves,supplies:m.win?Math.min(300,j.supplies+100):0};
      r.saved=practiceWrite(r,r.journey,'-'+j.id);
      r.map=next.map;r.activity='route:'+j.id+':'+index;r.epoch++;
      for(const seat of r.list)seat.pending=null;
      roster(r);return;
    }
    if(action==='connected'&&typeof m.relay==='boolean'&&s.reported!==m.relay){
      if(r.relayOnly&&!m.relay)return reject(p,'Relay required.');
      s.reported=m.relay;
      if(m.relay&&emergency(r,budget()))return;
      connection(p,m.relay);return;
    }
    if(action==='start'||action==='end'){
      if(s!==r.host)return reject(p,'Only the host can change the round.');
      if(action==='end'){if(r.journey)practiceWrite(r,null,'-'+r.journey.id);return close(r,'Practice complete.');}
      if(r.playing||r.list.length<2)return reject(p,'Wait for another Captain.');
      reconcile();
      if(seated.get(p)!==s||r.host!==s||r.list.length<2)return;
      if(r.late){
        // Replay packets carry one bit and one control entry per seat. Lock
        // the simulation identities at kickoff, then fill reserved slots only.
        while(r.list.length<r.limit){
          const captain={name:'Open seat',species:'fox',coat:'natural',silk:'pine'};
          r.list.push({r,vacant:true,reserve:true,priority:r.list.length,public:profile({captain})});
        }
        if(['duel','wild'].includes(r.activity)||r.activity.startsWith('versus:'))
          r.list=[...r.list.filter((_,i)=>!(i%2)),...r.list.filter((_,i)=>i%2)];
      }
      r.playing=true;roster(r);return;
    }
    if(action!=='signal')return;
    const dst=r.list.find(q=>q.public.id===m.to);
    if(!dst?.p||s===dst||s!==r.host&&dst!==r.host||!camp(dst.p)||dst.p.ws!==dst.ws||!permitted(p,dst.p))return;
    if(r.relayOnly&&!s.ice)return;
    const packet=peerSignal(m,s===r.host,r.relayOnly);
    if(packet)post(dst.p,'signal',{room:r.id,epoch:r.epoch,from:s.public.id,...packet});
  }
  return {chatRoom:p=>seated.get(p)?.r,command,leave,reconcile,stats:voice.stats,upgrade:voice.upgrade,dispose(){
    clearInterval(timer);for(const r of rooms.values())close(r,'Browser service closed.');voice.dispose();
  }};
}
