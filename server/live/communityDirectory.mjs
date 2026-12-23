// Trusted service only. Never distribute this module, its config or its key.
import {createHash,createHmac,createPrivateKey,createPublicKey,generateKeyPairSync,randomUUID,sign,timingSafeEqual} from 'node:crypto';
import {appearance,check,endpoint,heartbeatMs,protocol,rotationFor,settings,ticketMs,validId} from './communityProtocol.mjs';

export const digest=s=>createHash('sha256').update(s).digest('hex');
function matches(secret,hash){
  return typeof secret==='string'&&secret.length<=256&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash)&&
    timingSafeEqual(Buffer.from(digest(secret),'hex'),Buffer.from(hash,'hex'));
}
function text(v,n){check(typeof v==='string'&&v.length<=n&&!/[\u0000-\u001f<>]/.test(v));return v;}
export function createDirectory({privateKey,local=false,now=Date.now}={}){
  const key=privateKey?createPrivateKey(privateKey):generateKeyPairSync('ed25519').privateKey;
  check(key.asymmetricKeyType==='ed25519');
  const publicKey=createPublicKey(key).export({type:'spki',format:'pem'});
  const aliasKey=createHmac('sha256',key.export({type:'pkcs8',format:'der'})).update('community-id-v1').digest();
  const subject=(id,owner)=>createHmac('sha256',aliasKey).update(JSON.stringify([id,owner])).digest('hex').slice(0,32);
  const admins=new Map(),live=new Map(),misses=new Map();
  function enroll({id,endpoint:url,operatorHash,guild,passwordHash,unlisted=false,reservedOwners=[],trust='unverified',approved,eligible,expires=Infinity}){
    check(validId(id)&&!admins.has(id)&&/^[a-f0-9]{64}$/.test(operatorHash));
    check(!guild||validId(guild));
    check(!passwordHash||/^[a-f0-9]{64}$/.test(passwordHash));
    check(typeof unlisted==='boolean'&&(!unlisted||passwordHash),'Unlisted hosts require an access code');
    check(trust==='unverified'||trust==='verified'&&approved);
    const address=endpoint(url,local);
    check(![...admins.values()].some(a=>a.endpoint===address||a.operatorHash===operatorHash));
    check(Array.isArray(reservedOwners)&&reservedOwners.every(owner=>typeof owner==='string'));
    admins.set(id,{id,endpoint:address,operatorHash,guild,passwordHash,unlisted,reservedSubjects:new Set(reservedOwners.map(owner=>subject(id,owner))),trust,approved,eligible,expires});
  }
  function authenticate(id,secret){
    const a=admins.get(id);
    check(a&&!a.revoked&&a.expires>now()&&matches(secret,a.operatorHash),'Registration denied');
    return a;
  }
  function prune(){
    for(const [k,v] of misses)if(v.until<=now())misses.delete(k);
    for(const [id,r] of live){
      if(r.until<=now()||admins.get(id)?.expires<=now()){live.delete(id);continue;}
      for(const [sub,exp] of r.pending)if(exp<=now())r.pending.delete(sub);
    }
  }
  function register(config,secret){
    prune();
    const a=authenticate(config.id,secret),spec=settings(config);
    check(config.endpoint===a.endpoint,'Endpoint not enrolled');
    const rotation=rotationFor(config);
    const {tag='',color='#b29461'}=config;
    check(typeof tag==='string'&&/^[A-Z0-9-]{0,8}$/.test(tag)&&typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color),'Invalid branding');
    if(a.trust==='verified'){
      const approved={minPlayers:2,ai:'fill',roundBreakSeconds:10,...a.approved};
      check(JSON.stringify(rotation)===JSON.stringify(rotationFor(approved))&&
        ['capacity','reserved','mode','minPlayers','ai','roundBreakSeconds'].every(k=>approved[k]===spec[k]),'Rules not approved');
    }
    check(/^[a-z]{3,10}$/.test(config.region)&&typeof config.region==='string');
    const entry={...spec,rotation,tag,color,name:text(config.name,56),description:text(config.description??'',200),rules:text(config.rules??'',240),
      region:config.region,endpoint:a.endpoint,trust:a.trust,guild:a.guild,locked:!!a.passwordHash};
    const prior=live.get(a.id);
    if(prior?.entry.instance===spec.instance){
      check(JSON.stringify(prior.entry)===JSON.stringify(entry),'New instance required');
      return;
    }
    live.set(a.id,{entry,until:now()+3*heartbeatMs,players:0,phase:'starting',pending:new Map(),online:new Set()});
  }
  function heartbeat(id,secret,{instance,subjects,phase}){
    prune();authenticate(id,secret);
    const r=live.get(id);
    check(r&&r.entry.instance===instance,'Register first');
    check(['queue','play','end','loading','offline'].includes(phase)&&Array.isArray(subjects)&&subjects.length<=r.entry.capacity&&
      subjects.every(s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s))&&new Set(subjects).size===subjects.length);
    if(phase==='offline'){live.delete(id);return;}
    r.phase=phase;r.players=subjects.length;r.online=new Set(subjects);r.until=now()+3*heartbeatMs;
    for(const sub of subjects)r.pending.delete(sub);
  }
  function list({region,id}={}){
    prune();
    return [...live.values()].filter(r=>r.phase!=='starting'&&(!region||r.entry.region===region)&&
      (id===undefined?!admins.get(r.entry.id).unlisted:r.entry.id===id))
      .map(({entry:{instance,...data},phase,players,pending,online})=>{
        const privileged=admins.get(data.id).reservedSubjects;
        const ordinary=[...online,...pending.keys()].filter(id=>!privileged.has(id)).length;
        const openSeats=phase==='queue'?Math.max(0,Math.min(data.capacity-players-pending.size,data.capacity-data.reserved-ordinary)):0;
        return {...data,phase,players,openSeats,waiting:pending.size,globalRewards:false,ranked:false};
      });
  }
  function issue(id,members,{password,requester=members?.[0]?.owner}={}){
    prune();
    const a=admins.get(id),r=live.get(id);
    check(r&&r.phase==='queue','Server unavailable or match in progress');
    if(a.eligible)check(Array.isArray(members)&&members.every(a.eligible),'This server is for guild members.');
    if(a.passwordHash){
      const key=subject(id,requester),prior=misses.get(key);
      check(!prior||prior.count<5,'Too many attempts. Wait one minute.');
      if(!matches(password,a.passwordHash)){
        if(misses.size<4096||prior)misses.set(key,{count:(prior?.count??0)+1,until:now()+60000});
        throw Error('Incorrect password');
      }
      misses.delete(key);
    }
    check(Array.isArray(members)&&members.length&&members.length<=r.entry.capacity,'Invalid party');
    const party=randomUUID(),iat=now(),exp=iat+ticketMs;
    const claims=members.map(({owner,captain})=>{
      check(typeof owner==='string'&&owner.length>0&&owner.length<=128);
      const sub=subject(id,owner);
      check(!r.online.has(sub)&&!r.pending.has(sub),'Already joined or invited');
      return {...settings(r.entry),type:'community-entry',subject:sub,party,priority:a.reservedSubjects.has(sub),
        endpoint:a.endpoint,captain:appearance(captain),nonce:randomUUID(),iat,exp};
    });
    check(new Set(claims.map(c=>c.subject)).size===claims.length,'Duplicate member');
    const available=r.entry.capacity-r.players-r.pending.size;
    const ordinary=[...r.online,...r.pending.keys()].filter(sub=>!a.reservedSubjects.has(sub)).length;
    check(claims.length<=available&&ordinary+claims.filter(c=>!c.priority).length<=r.entry.capacity-r.entry.reserved,'Server full');
    const tickets=claims.map(c=>{
      const body=Buffer.from(JSON.stringify(c)).toString('base64url');
      return {endpoint:a.endpoint,ticket:body+'.'+sign(null,Buffer.from(body),key).toString('base64url'),subject:c.subject,exp};
    });
    for(const c of claims)r.pending.set(c.subject,exp);
    return tickets;
  }
  function revoke(id){const a=admins.get(id);check(a);a.revoked=true;live.delete(id);}
  return {enroll,register,heartbeat,list,issue,revoke,remove(id){live.delete(id);admins.delete(id)},publicKey,prune,protocol};
}
