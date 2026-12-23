import {randomUUID,randomInt} from 'node:crypto';
import {createRequire} from 'node:module';
import {existsSync,openSync,closeSync} from 'node:fs';

// Only the authenticated social process handles correspondence. Account keys
// never appear in packets, public handles are random and not login credentials.
export function correspondence({file=':memory:',sessions,social,peers,guilds,send,clock=Date.now}){
 const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite');
 if(file!==':memory:'&&!existsSync(file))closeSync(openSync(file,'wx',0o600));
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=150;
 CREATE TABLE IF NOT EXISTS profile(owner TEXT PRIMARY KEY,handle TEXT UNIQUE,name TEXT,dm TEXT DEFAULT 'friends',world INTEGER DEFAULT 0,bannedUntil INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS letters(seq INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT UNIQUE,stamp INTEGER,author TEXT,target TEXT,name TEXT,body TEXT,channel TEXT);
 CREATE INDEX IF NOT EXISTS inbox ON letters(target,seq);
 CREATE INDEX IF NOT EXISTS outbox ON letters(author,seq);
 CREATE TABLE IF NOT EXISTS reports(id TEXT,reporter TEXT,author TEXT,body TEXT,stamp INTEGER,reason TEXT,PRIMARY KEY(id,reporter));
 CREATE TABLE IF NOT EXISTS hidden(owner TEXT,other TEXT,through INTEGER,PRIMARY KEY(owner,other));
 CREATE TABLE IF NOT EXISTS muted(owner TEXT,other TEXT,PRIMARY KEY(owner,other));`);
 const sql=s=>db.prepare(s),day=86400000;
 const prune=()=>db.exec('DELETE FROM letters WHERE stamp < '+(clock()-14*day)+' OR seq <= (SELECT max(seq)-20000 FROM letters);DELETE FROM reports WHERE stamp < '+(clock()-30*day));
 prune();const timer=setInterval(prune,3600000);timer.unref();
 const profile=owner=>sql('SELECT * FROM profile WHERE owner=?').get(owner);
 const muted=(p,q)=>sql('SELECT 1 FROM muted WHERE owner=? AND other=?').get(p.owner,q.owner);
 const rank=p=>guilds?.chatRank(p.owner);
 const officer=p=>['leader','officer'].includes(rank(p)?.rank);
 const brief=(p,note)=>send(p,{t:'text',note});
 const saved=new WeakMap();
 function emit(p,row,history=false){
   const from=profile(row.author),mine=p.owner===row.author,dm=row.channel==='w';
   const peer=dm&&mine?profile(row.target):from;
   if(!peer||!from)return;
   const packet={t:'text',id:row.id,at:row.stamp,ch:row.channel,name:row.name,body:row.body,mine,history,
     handle:peer.handle,to:dm&&mine?peer.name:undefined,seat:sessions.get(row.author)?.id,ref:row.ref};
   let seen=saved.get(p);
   if(!seen)saved.set(p,seen=new Map());
   seen.set(row.id,row);if(seen.size>120)seen.delete(seen.keys().next().value);
   send(p,packet);
 }
 function settings(p){
   const a=profile(p.owner);
   send(p,{t:'text',prefs:{dm:a.dm,world:!!a.world,group:rank(p)?.id,guild:!!rank(p),officer:officer(p),handle:a.handle,
     muted:sql('SELECT handle,name FROM profile JOIN muted ON other=profile.owner WHERE muted.owner=? LIMIT 100').all(p.owner)}});
 }
 async function history(p,before=Number.MAX_SAFE_INTEGER){
   const g=rank(p),a=profile(p.owner);
   const rows=sql(`SELECT * FROM letters WHERE seq<? AND stamp>? AND
     ((channel='w' AND (target=? OR author=?)) OR (channel='g' AND target=?) OR (channel='o' AND target=?))
     ORDER BY seq DESC LIMIT 40`).all(before,clock()-14*day,p.owner,p.owner,g?.id??'',officer(p)?g.id:'');
   const parties=[...new Set(rows.map(row=>row.author===p.owner&&row.channel==='w'?row.target:row.author))];
   if(social.loadContacts)for(let i=0;i<parties.length;i+=4)await Promise.all(parties.slice(i,i+4).map(owner=>social.loadContacts(owner)));
   if(sessions.get(p.owner)!==p||!p.ws||profile(p.owner).dm!==a.dm)return;
   for(const row of rows.slice().reverse()){
     if(row.channel!=='w'&&(rank(p)?.id!==row.target||row.channel==='o'&&!officer(p)))continue;
     const other=row.author===p.owner&&row.channel==='w'?row.target:row.author;
     const q=sessions.get(other)??{owner:other};
     if(muted(p,q)||!social.communicate(q,p))continue;
     if(row.channel==='w'){
       if(row.author!==p.owner&&(a.dm==='off'||a.dm==='friends'&&!social.friends(p,q)))continue;
       if(sql('SELECT 1 FROM hidden WHERE owner=? AND other=? AND through>=?').get(p.owner,other,row.seq))continue;
     }
     emit(p,row,true);
   }
   send(p,{t:'text',more:rows.length===40?rows.at(-1).seq:0});
 }
 function open(p){
   sql('INSERT INTO profile(owner,handle,name) VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name').run(p.owner,randomUUID(),p.captain.name);
   settings(p);void history(p).catch(()=>{});
 }
 function command(p,m){
   if(!p.chat2||!p.ws||!p.room||sessions.get(p.owner)!==p)return;
   const now=clock();
   if((p.nextLetter??0)>now)return;
   p.nextLetter=now+250;
   const a=profile(p.owner);if(!a)return;
   const target=typeof m.target==='string'&&m.target.length<=40?sql('SELECT * FROM profile WHERE handle=?').get(m.target):null;
   if(m.action==='prefs'){
     if(['off','friends','open'].includes(m.dm)&&typeof m.world==='boolean')
       sql('UPDATE profile SET dm=?,world=? WHERE owner=?').run(m.dm,+m.world,p.owner);
     return settings(p);
   }
   if(m.action==='history'){
     if(p.lastHistory>now-2000)return;p.lastHistory=now;
     if(Number.isSafeInteger(m.before)&&m.before>0)void history(p,m.before).catch(()=>{});
     return;
   }
   if(m.action==='report'){
     if(p.lastReport>now-5000)return;p.lastReport=now;
     const row=saved.get(p)?.get(m.id);
     if(!row||row.author===p.owner||!['spam','harassment','other'].includes(m.reason))return;
     sql('INSERT OR IGNORE INTO reports VALUES(?,?,?,?,?,?)').run(row.id,p.owner,row.author,row.body,now,m.reason);
     return brief(p,'Report submitted for review.');
   }
   if(target&&['mute','unmute','clear'].includes(m.action)){
     if(m.action==='clear')sql('INSERT OR REPLACE INTO hidden VALUES(?,?,(SELECT coalesce(max(seq),0) FROM letters))').run(p.owner,target.owner);
     else if(m.action==='unmute')sql('DELETE FROM muted WHERE owner=? AND other=?').run(p.owner,target.owner);
     else sql('INSERT OR IGNORE INTO muted SELECT ?,? WHERE (SELECT count(*) FROM muted WHERE owner=?)<100').run(p.owner,target.owner,p.owner);
     settings(p);return;
   }
   if(a.bannedUntil>now||!social.communicate(p,p))return brief(p,'Messaging unavailable.');
   const ch=m.ch,room=p.room,group=rank(p),browser=peers?.chatRoom(p);
   let body=typeof m.body==='string'?m.body.normalize('NFC').trim():'';
   if(m.roll===true)body='🎲 '+randomInt(1,101)+' / 100';
   if(!body||[...body].length>160||/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/u.test(body)||/(?:https?:|www\.|discord\.gg|[\w-]+\.(com|org|net|io|gg|xyz)\b)/i.test(body))return brief(p,'Use plain text without links, up to 160 characters.');
   body=body.replace(/\s+/gu,' ');
   if(p.textUntil>now||p.textLast===body.toLowerCase()&&p.textAt>now-12000)return brief(p,'Please wait before repeating a message.');
   p.textLast=body.toLowerCase();p.textAt=now;p.textUntil=now+(['world','lfg'].includes(ch)?5000:900);
   const row={id:randomUUID(),stamp:now,author:p.owner,name:p.captain.name,body,channel:ch,target:''};
   let audience=room.online;
   const deny=()=>brief(p,'Channel or Captain unavailable.');
   if(ch==='w'){
     const dst=target??(typeof m.seat==='string'&&room.online.some(q=>q.id===m.seat)?profile(room.online.find(q=>q.id===m.seat).owner):null);
     if(!dst||dst.owner===p.owner||dst.dm==='off'||a.dm==='off')return deny();
     const q=sessions.get(dst.owner)??{owner:dst.owner};
     const friend=social.friends(p,q);
     if(!friend&&(dst.dm!=='open'||a.dm!=='open'||!q.ws||q.room!==room))return deny();
     if(!social.communicate(p,q)||muted(p,q))return deny();
     row.target=q.owner;audience=[p,q];
   }else if(ch==='g'||ch==='o'){
     if(!group||ch==='o'&&!officer(p))return deny();
     row.target=group.id;audience=[...sessions.values()].filter(q=>rank(q)?.id===group.id&&(ch==='g'||officer(q)));
   }else if(ch==='world'||ch==='lfg'){
     if(ch==='world'&&!a.world)return deny();
     audience=[...sessions.values()].filter(q=>q.chat2&&(ch==='lfg'||profile(q.owner)?.world));
   }else if(ch==='all'){
     if(!browser)return deny();
     audience=browser.list.filter(s=>s.p&&peers.chatRoom(s.p)===browser).map(s=>s.p);
   }else{
     if(room.phase!=='camp'||room.transferring||!room.players.has(p))return deny();
     if(ch==='p'?!room.code:ch==='camp'?room.code:!['say','shout','me'].includes(ch))return deny();
     if(ch==='say'||ch==='shout'){
       const range=ch==='say'?20:60;
       audience=audience.filter(q=>q===p||q.campPose?.room===room&&p.campPose?.room===room&&Math.hypot(q.x-p.x,q.z-p.z,q.y-p.y)<=range);
     }
   }
   if(m.ref==='location'&&['say','shout','camp','p'].includes(ch)&&p.campPose?.room===room)
     row.ref={kind:'location',x:Math.round(p.x),z:Math.round(p.z)};
   if(m.ref==='kit'&&p.setup&&typeof p.setup.cls==='string'&&typeof p.setup.kit==='string'&&/^[a-z]{1,24}$/.test(p.setup.kit))
     row.ref={kind:'kit',cls:p.setup.cls,kit:p.setup.kit};
   if(row.target)sql('INSERT INTO letters(id,stamp,author,target,name,body,channel) VALUES(?,?,?,?,?,?,?)').run(row.id,now,row.author,row.target,row.name,body,ch);
   for(const q of audience){
     if(!q.ws||!social.communicate(p,q)||muted(q,p))continue;
     if(q.chat2)emit(q,row);
     else if(q.chat&&['camp','p'].includes(ch))send(q,{t:'chat',id:p.id,name:row.name,text:body});
   }
 }
 return {open,command,settings,muted,close(){clearInterval(timer);db.close()}};
}
