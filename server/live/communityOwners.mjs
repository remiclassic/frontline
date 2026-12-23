import {randomBytes,createHmac} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {Resolver} from 'node:dns/promises';
import {digest} from './communityDirectory.mjs';
import {endpoint} from './communityProtocol.mjs';

const dns=new Resolver({timeout:2500,tries:2});
const random=()=>randomBytes(32).toString('hex');
const day=86400000;
function requireThat(ok,message){if(!ok)throw Error(message)}
function host(raw){
  const name=typeof raw==='string'?raw.trim().toLowerCase():'';
  requireThat(name.length<=220&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(name)&&
    !/(^|\.)(?:localhost|local|internal|invalid|arpa|onion|frontlineascendant\.com)$/.test(name),'Enter your public server hostname without a path or port.');
  return name;
}
export function createOwners({directory,config,path,leader,member=()=>false,now=Date.now,lookup=name=>dns.resolveTxt(name)}){
  const alias=owner=>createHmac('sha256',config.privateKey).update('owner-v1/'+owner).digest('hex');
  const pending=new Map(),rates=new Map();
  let rows=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):[],active=0;
  const current=p=>p.ws?.readyState===1&&p.room?.phase==='camp'&&!p.room.transferring;
  const owns=(p,row)=>row.guild?leader(p.owner)===row.guild:row.owner===alias(p.owner);
  const prune=()=>{
    for(const [k,c] of pending)if(c.until<=now())pending.delete(k);
    for(const [k,c] of rates)if(c.until<=now())rates.delete(k);
  };
  function refresh(guildOwner){
    let changed=false;
    for(const row of rows){
      if(row.guild&&!row.disabled&&guildOwner&&alias(guildOwner(row.guild)??'')!==row.owner){
        directory.remove(row.id);
        row.disabled=true;
        delete row.operatorHash;
        changed=true;
      }
    }
    const keep=rows.filter(r=>r.expires+7*day>now());
    if(changed||keep.length!==rows.length){
      for(const row of rows)if(!keep.includes(row))directory.remove(row.id);
      save(keep);
    }
  }
  function save(next){
    const tmp=path+'.'+random()+'.tmp';
    try{
      writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'});
      renameSync(tmp,path);
      rows=next;
    }catch{try{unlinkSync(tmp)}catch{}throw Error('Could not save registration. Try later.')}
  }
  function enroll(row){
    directory.enroll({id:row.id,endpoint:row.endpoint,operatorHash:row.operatorHash,guild:row.guild,expires:row.expires,passwordHash:row.passwordHash,unlisted:!!row.unlisted,
      eligible:row.guildOnly?p=>member(p.owner,row.guild):undefined,trust:'unverified'});
  }
  for(const row of rows)if(!row.disabled)enroll(row);
  function view(p){
    const online=new Map(directory.list().map(s=>[s.id,s]));
    for(const r of rows)if(r.unlisted&&owns(p,r))online.set(r.id,directory.list({id:r.id})[0]);
    return {leader:!!leader(p.owner),servers:rows.filter(r=>owns(p,r)).map(r=>({
      id:r.id,endpoint:r.endpoint,guild:!!r.guild,disabled:r.disabled,access:r.guildOnly?'guild':r.unlisted?'private':r.passwordHash?'locked':'public',expires:r.expires,online:!!online.get(r.id),name:online.get(r.id)?.name
    }))};
  }
  async function command(p,m){
    requireThat(current(p)&&p.owner,'Return to shared Warcamp.');
    const user=alias(p.owner);
    prune();refresh();
    let rate=rates.get(user);
    if(!rate){
      requireThat(rates.size<1024,'Directory busy.');
      rate={count:0,attempts:0,until:now()+60000};rates.set(user,rate);
    }
    requireThat(++rate.count<=30,'Too many requests. Wait a minute.');
    if(m.action==='mine')return view(p);
    if(m.action==='revoke'){
      const old=rows.find(r=>r.id===m.id&&owns(p,r));
      requireThat(old,'Server unavailable.');
      save(rows.filter(r=>r!==old));directory.remove(old.id);pending.delete(user);
      return view(p);
    }
    requireThat(++rate.attempts<=8,'Too many registration requests. Wait a minute.');
    if(m.action==='claim'){
      const name=host(m.hostname),url=endpoint('wss://'+name+'/community');
      const old=rows.find(r=>r.endpoint===url);
      const guild=m.guild===true?leader(p.owner):undefined;
      requireThat(!m.guild||guild,'Only guild leaders can register a guild server.');
      requireThat(!config.hosts.some(r=>r.endpoint===url)&&(!old||owns(p,old)&&old.guild===guild),'Hostname already enrolled.');
      requireThat(old||rows.length<128&&rows.filter(r=>owns(p,r)).length<3,'Registration limit reached.');
      const access=old?(old.guildOnly?'guild':old.unlisted?'private':old.passwordHash?'locked':'public'):m.access??'public';
      requireThat(['private','public','locked','guild'].includes(access)&&(access!=='guild'||guild),'Choose a valid audience.');
      const token=random();
      const challenge={name:'_frontline.'+name,value:'frontline='+token,until:now()+15*60000};
      pending.set(user,{...challenge,url,guild,old,access});
      return {...view(p),challenge};
    }
    const c=pending.get(user);
    requireThat(m.action==='verify'&&c&&c.value===m.value,'Start a new registration.');
    requireThat(active<4&&!c.busy,'Verification busy. Try again shortly.');
    const socket=p.ws;
    c.busy=true;active++;
    let records;
    try{records=await lookup(c.name)}catch{records=[]}finally{active--;c.busy=false}
    requireThat(records.some(r=>r.join('')===c.value),'TXT record not found yet. Wait for DNS and retry.');
    requireThat(current(p)&&p.ws===socket&&pending.get(user)===c&&now()<c.until&&(!c.guild||leader(p.owner)===c.guild),'Registration expired.');
    requireThat(rows.find(r=>r.endpoint===c.url)===c.old,'Registration changed.');
    requireThat(c.old||rows.length<128&&rows.filter(r=>owns(p,r)).length<3,'Registration limit reached.');
    const secret=random(),id=c.old?.id??'host-'+random().slice(0,24);
    const code=['locked','private'].includes(c.access)?random().slice(0,24):undefined;
    const row={id,owner:user,passwordHash:code&&digest(code),unlisted:c.access==='private',guildOnly:c.access==='guild',endpoint:c.url,guild:c.guild,operatorHash:digest(secret),expires:now()+30*day};
    save([...rows.filter(r=>r!==c.old),row]);
    if(c.old)directory.remove(id);
    enroll(row);pending.delete(user);
    return {...view(p),issued:{secret,code,config:{id,protocol:1,endpoint:c.url,directory:'https://camp.frontlineascendant.com/community-directory',
      origins:['https://frontlineascendant.com'],publicKey:directory.publicKey,port:8190,region:'iad',name:'Community battle',map:'valley',
      rotation:['valley','dust','frost'],mode:'duel',ai:'fill',capacity:8,reserved:0,minPlayers:2,roles:{}}}};
  }
  return {command,refresh};
}
