// Local single-writer prototype. Only the trusted game gateway supplies owners.
// A guild's UUID is permanent. Tags, seat IDs and display names never authorize.
import {randomUUID} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {resolve} from 'node:path';

const permissions=['invite','review','remove','announce','events','party','chat','edit','server'];
const emblems=['Bell','Antler','Lantern','Shield','Oak','Star'];
const banners=['Pine','Cobalt','Ember','Gold','Plum'];
const limit=64,day=86400000;
const check=(ok,message='Action unavailable.')=>{if(!ok)throw new Error(message)};
function clean(value,max,min=1){
  check(typeof value==='string'&&!/[\p{Cc}\p{Cf}]/u.test(value),'Use plain text.');
  const s=value.normalize('NFKC').trim().replace(/\s+/gu,' ');
  check(s.length>=min&&s.length<=max,'Check the text length.');
  return s;
}
function profile(m){
  const name=clean(m.name,30,3),tag=clean(m.tag,5,2).toUpperCase();
  check(/^[\p{L}\p{N}][\p{L}\p{N} '&-]*$/u.test(name)&&/^[A-Z0-9]{2,5}$/.test(tag),'Choose a name and a 2–5 character tag using A–Z or 0–9.');
  check(emblems.includes(m.emblem)&&banners.includes(m.banner));
  return {name,tag,emblem:m.emblem,banner:m.banner,description:clean(m.description??'',96,0),open:m.open===true};
}
const member=(g,id)=>g?.members.find(m=>m.owner===id);
const grantable=(rank,key)=>permissions.includes(key)&&(key!=='announce'||rank==='officer');
const can=(g,m,key)=>!!m&&(m.rank==='leader'||grantable(m.rank,key)&&g.rights[m.rank].includes(key));
function validate(data){
  check(data.version===1&&Array.isArray(data.guilds),'Invalid guild file.');
  const owners=new Set(),ids=new Set(),names=new Set(),tags=new Set();
  for(const g of data.guilds){
    profile(g);
    check(typeof g.id==='string'&&!ids.has(g.id)&&!names.has(g.name.toLowerCase())&&!tags.has(g.tag),'Duplicate guild.');
    ids.add(g.id);names.add(g.name.toLowerCase());tags.add(g.tag);
    check(g.members.length<=limit&&g.members.filter(m=>m.rank==='leader').length===1);
    for(const key of ['members','applications','invites','events','history'])check(Array.isArray(g[key]));
    for(const role of ['member','officer'])check(g.rights[role].every(k=>permissions.includes(k)));
    for(const m of g.members){
      check(typeof m.owner==='string'&&!owners.has(m.owner)&&['member','officer','leader'].includes(m.rank));
      owners.add(m.owner);
    }
  }
}
export function createGuilds({sessions,send,social,move,newParty,capacity,file,now=Date.now,directory=()=>[]}){
  const path=file&&resolve(file);
  let data=path&&existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{version:1,guilds:[]};
  validate(data);
  const chat=new Map(),rallies=new Map(),delivery=new WeakMap(),rates=new WeakMap();
  const group=(owner,state=data)=>state.guilds.find(g=>member(g,owner));
  const camp=p=>!!p?.ws&&p.guildClient&&sessions.get(p.owner)===p&&p.room?.phase==='camp'&&!p.room.study;
  const together=(p,q)=>!!member(group(p.owner),q.owner)&&social.communicate(p,q);
  const allowed=(p,x)=>x===p.owner||social.communicate(p,sessions.get(x)??{owner:x});
  const compatible=(p,g)=>g.members.every(m=>allowed(p,m.owner));
  const live=x=>{const q=sessions.get(x);return q?.ws?q:null};
  const fresh=row=>row.until>now();
  const servers=g=>directory().filter(s=>s.guild===g.id).map(({id,name,locked})=>({id,name,locked:!!locked}));
  function commit(next){
    validate(next);
    if(path){
      const tmp=path+'.'+randomUUID()+'.tmp';
      try{
        writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx',flush:true});
        // Windows may briefly lock an existing file immediately after read.
        // Retry only the atomic replacement. Never unlink the working copy.
        for(let attempt=0;;attempt++){
          try{renameSync(tmp,path);break}
          catch(e){
            if(process.platform!=='win32'||attempt>=2||!['EBUSY','EPERM','EACCES'].includes(e.code))throw e;
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5);
          }
        }
      }catch{
        try{unlinkSync(tmp)}catch{}
        throw Error('Guild save failed. No changes made.');
      }
    }
    data=next;
  }
  const person=(p,rank)=>({owner:p.owner,name:p.captain.name,key:randomUUID(),rank});
  function summary(g){
    const {id,name,tag,emblem,banner,description,open}=g;
    return {id,name,tag,emblem,banner,description,open,count:g.members.length};
  }
  function rally(g){
    const r=rallies.get(g.id);
    const host=r?.online[0];
    return r?.code&&camp(host)&&can(g,member(g,host.owner),'party')?r:null;
  }
  function snapshot(p){
    const g=group(p.owner),base={t:'guild',persistent:!!path,emblems,banners,permissions};
    if(!g){
      const listings=[];
      for(const row of data.guilds){
        const invited=row.invites.some(i=>i.owner===p.owner&&fresh(i));
        const pending=row.applications.some(i=>i.owner===p.owner&&fresh(i));
        if((row.open||invited||pending)&&compatible(p,row))listings.push({...summary(row),invited,pending});
      }
      return {...base,listings};
    }
    const me=member(g,p.owner),members=[],targets=[];
    for(const m of g.members){
      const visible=allowed(p,m.owner),peer=live(m.owner);
      members.push({key:m.key,rank:m.rank,self:m===me,online:visible&&!!peer,
        name:visible?peer?.captain.name??m.name:'Blocked member'});
    }
    if(can(g,me,'invite'))for(const q of p.room.players){
      if(camp(q)&&!group(q.owner)&&compatible(q,g)&&!g.invites.some(i=>i.owner===q.owner&&fresh(i)))
        targets.push({id:q.id,name:q.captain.name});
    }
    const applications=can(g,me,'review')?g.applications.filter(i=>fresh(i)&&allowed(p,i.owner))
      .map(({key,name})=>({key,name})):[];
    const room=rally(g),approved=servers(g);
    const notice=g.announcement&&allowed(p,g.announcement.author)?g.announcement:null;
    return {...base,guild:{...summary(g),members,rank:me.rank,rights:g.rights,
      access:permissions.filter(k=>can(g,me,k)),targets,applications,
      announcement:notice?.text??'',announcedAt:notice?.at,announcedBy:notice?.name,
      canClear:can(g,me,'announce')&&!!g.announcement?.text,
      events:g.events.filter(e=>e.at>now()-3600000&&allowed(p,e.author)).map(e=>({
        id:e.id,title:e.title,at:e.at,attending:e.going.includes(p.owner),count:e.going.length})),
      history:g.history.filter(h=>allowed(p,h.author)).map(({at,text})=>({at,text})),
      chat:(chat.get(g.id)??[]).filter(c=>allowed(p,c.author)).map(({name,text,at})=>({name,text,at})),
      party:room?{here:room===p.room,count:room.online.length,joinable:room!==p.room&&room.players.size<capacity&&social.allowed(p,room)}:null,
      servers:can(g,me,'server')?approved:[],server:approved.find(s=>s.id===g.server)}};
  }
  let scheduled=false;
  function refresh(){
    if(scheduled)return;
    scheduled=true;
    queueMicrotask(()=>{
      scheduled=false;
      for(const p of sessions.values())if(camp(p)){
        const message=snapshot(p),digest=JSON.stringify(message),old=delivery.get(p);
        if(old?.ws!==p.ws||old.digest!==digest){
          delivery.set(p,{ws:p.ws,digest});send(p,message);
        }
      }
    });
  }
  function apply(p,m){
    const t=now(),id=p.owner,action=m.action;
    if(['create','edit','announce','clearAnnouncement','schedule','invite','apply','chat'].includes(action))
      check(!social.silenced?.(p),'Communication restricted by a moderator.');
    const rate=rates.get(p)??{credit:12,at:t};
    rate.credit=Math.min(12,rate.credit+(t-rate.at)/500)-1;rate.at=t;rates.set(p,rate);
    check(rate.credit>=0,'Please wait a moment.');
    if(action==='refresh'){delivery.delete(p);return}
    const next=structuredClone(data),all=next.guilds,own=group(id,next);
    let g=own??all.find(g=>g.id===m.guild),me=member(own,id);
    const requireRight=right=>check(can(g,me,right),'Your rank does not permit this.');
    const leader=()=>check(me?.rank==='leader','Only the leader can do that.');
    const note=text=>{
      g.history.push({author:id,at:t,text:p.captain.name+' '+text});
      g.history=g.history.slice(-30);
    };
    const invitees=owner=>{
      for(const row of all)for(const key of ['applications','invites'])
        row[key]=row[key].filter(i=>i.owner!==owner&&fresh(i));
    };
    const join=q=>{
      check(!group(q.owner,next)&&compatible(q,g)&&g.members.length<limit,'Membership unavailable.');
      g.members.push(person(q,'member'));invitees(q.owner);note(q===p?'joined the guild':'approved a new member');
    };
    if(action==='create'){
      check(!own&&all.length<128,'Guild creation unavailable.');
      g={id:randomUUID(),...profile(m),members:[person(p,'leader')],rights:{
        officer:['invite','review','announce','events','party','chat'],member:['chat']},
        applications:[],invites:[],events:[],history:[]};
      invitees(id);all.push(g);note('founded the guild');
    }else{
      check(g&&g.id===m.guild,'Refresh the guild list.');
      if(!own){
        const mine=i=>i.owner===id&&fresh(i);
        if(action==='accept'){check(g.invites.some(mine),'Invitation expired.');join(p)}
        else if(action==='decline')g.invites=g.invites.filter(i=>i.owner!==id);
        else if(action==='withdraw')g.applications=g.applications.filter(i=>i.owner!==id);
        else if(action==='apply'){
          g.applications=g.applications.filter(fresh);
          check(g.open&&compatible(p,g)&&g.members.length<limit&&!g.applications.some(mine)&&g.applications.length<64,'Applications unavailable.');
          g.applications.push({...person(p,'member'),until:t+7*day});
        }else check(false);
      }else switch(action){
        case 'edit':
          requireRight('edit');Object.assign(g,profile(m));note('updated the banner and listing');break;
        case 'invite':{
          requireRight('invite');
          const q=[...p.room.players].find(q=>q.id===m.target);
          g.invites=g.invites.filter(fresh);
          check(camp(q)&&!group(q.owner)&&compatible(q,g)&&g.invites.length<64&&g.members.length<limit&&!g.invites.some(i=>i.owner===q.owner),'Invitation unavailable.');
          g.invites.push({owner:q.owner,until:t+day});note('sent an invitation');break;
        }
        case 'approve':case 'reject':{
          requireRight('review');
          const a=g.applications.find(i=>i.key===m.target&&fresh(i));check(a);
          if(action==='approve'){
            const q=live(a.owner);check(q,'Applicant must be online for approval.');join(q);
          }else g.applications=g.applications.filter(i=>i!==a);
          break;
        }
        case 'permissions':
          leader();check(['member','officer'].includes(m.rank)&&Array.isArray(m.rights)&&m.rights.every(k=>grantable(m.rank,k)));
          g.rights[m.rank]=[...new Set(m.rights)];note('updated '+m.rank+' permissions');break;
        case 'rank':case 'transfer':case 'kick':case 'leave':{
          const target=action==='leave'?me:g.members.find(x=>x.key===m.target);
          check(target&&(action==='leave'||target!==me));
          if(action==='rank'){
            leader();check(['member','officer'].includes(m.rank));target.rank=m.rank;note('changed a rank');
          }else if(action==='transfer'){
            leader();check(allowed(p,target.owner));target.rank='leader';me.rank='officer';note('transferred leadership');
          }else{
            if(action==='kick'){
              requireRight('remove');check(me.rank==='leader'||target.rank==='member');
            }
            check(target.rank!=='leader'||g.members.length===1,'Transfer leadership before leaving.');
            g.members=g.members.filter(x=>x!==target);
            for(const e of g.events)e.going=e.going.filter(x=>x!==target.owner);
            if(!g.members.length)all.splice(all.indexOf(g),1);
            else note(action==='kick'?'removed a member':'left the guild');
            commit(next);
            chat.set(g.id,(chat.get(g.id)??[]).filter(c=>c.author!==target.owner));
            if(!g.members.length){chat.delete(g.id);rallies.delete(g.id)}
            return;
          }
          break;
        }
        case 'announce':
          requireRight('announce');
          g.announcement={author:id,name:p.captain.name,at:t,text:clean(m.text,120)};
          note('published an announcement');break;
        case 'clearAnnouncement':
          requireRight('announce');check(g.announcement?.text,'There is no announcement to clear.');
          delete g.announcement;note('cleared the announcement');break;
        case 'chat':{
          requireRight('chat');
          const line={author:id,name:p.captain.name,text:clean(m.text,120),at:t};
          check(!(rate.nextChat>t),'Please wait before sending another message.');
          rate.nextChat=t+1500;
          chat.set(g.id,[...chat.get(g.id)??[],line].slice(-30));return;
        }
        case 'schedule':
          requireRight('events');g.events=g.events.filter(e=>e.at>t-3600000);
          check(g.events.length<8&&Number.isSafeInteger(m.at)&&m.at>t&&m.at<t+90*day,'Choose a time within 90 days.');
          g.events.push({id:randomUUID(),title:clean(m.title,56),at:m.at,author:id,going:[id]});
          g.events.sort((a,b)=>a.at-b.at);note('scheduled a guild event');break;
        case 'cancel':case 'rsvp':{
          const e=g.events.find(e=>e.id===m.target&&e.at>t-3600000);check(e);
          if(action==='cancel'){requireRight('events');g.events=g.events.filter(x=>x!==e);note('cancelled an event')}
          else{e.going=e.going.filter(x=>x!==id);if(m.going===true)e.going.push(id)}
          break;
        }
        case 'server':
          requireRight('server');check(m.server===''||servers(g).some(s=>s.id===m.server),'Choose an approved guild server.');
          g.server=m.server;note('updated the guild server');break;
        case 'party':{
          requireRight('party');check(!p.room.code&&!rally(g),'Return to public Warcamp or join the existing party.');
          const r=newParty();check(social.allowed(p,r));
          move(p,r);rallies.set(g.id,r);return;
        }
        case 'joinParty':{
          const r=rally(g);check(r&&p.room!==r&&!p.room.code&&r.players.size<capacity&&social.allowed(p,r),'Party unavailable.');
          move(p,r);return;
        }
        default:check(false);
      }
    }
    commit(next);
  }
  function command(p,m){
    if(!camp(p))return;
    try{apply(p,m)}
    catch(e){send(p,{t:'error',message:e.constructor===Error?e.message:'Guild action unavailable.'})}
    refresh();
  }
  return {refresh,command,together,chatRank(owner){const g=group(owner);return g?{id:g.id,rank:member(g,owner)?.rank}:undefined},belongs:(owner,id)=>group(owner)?.id===id,guildOwner:id=>data.guilds.find(g=>g.id===id)?.members.find(m=>m.rank==='leader')?.owner,leader(owner){const g=group(owner);return member(g,owner)?.rank==='leader'?g.id:undefined}};
}
