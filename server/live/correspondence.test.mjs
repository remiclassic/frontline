import test from 'node:test';
import assert from 'node:assert/strict';
import {correspondence} from './correspondence.mjs';
import {battleText} from './voice.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
function lab(t){
 const dir=mkdtempSync(join(tmpdir(),'fa-mail-'));
 let now=Date.now();
 const sessions=new Map(),blocked=new Set(),friends=new Set();
 const players=[0,1,2,3].map(n=>({id:'seat'+n,owner:'private'+n,captain:{name:'Player '+n},chat2:true,ws:true,x:n*16,y:0,z:0,textRadio:true,received:[]}));
 const [a,b,c,d]=players;
 const room=(...online)=>{
   const r={online,players:new Set(online),phase:'camp'};
   for(const p of online){p.room=r;p.campPose={room:r}}
   return r;
 };
 room(a,b,c);room(d);
 const social={communicate:(x,y)=>!blocked.has(x.owner)&&!blocked.has(y.owner),friends:(x,y)=>friends.has(x.owner)&&friends.has(y.owner)};
 const send=(p,m)=>p.received.push(m);
 const make=()=>correspondence({sessions,send,file:join(dir,'test.db'),social,clock:()=>now,
  guilds:{chatRank:p=>sessions.get(p)?.rank},peers:{chatRoom:p=>p.peer}});
 let mail=make();
 t.after(()=>{mail.close();rmSync(dir,{recursive:true,force:true})});
 for(const p of players){sessions.set(p.owner,p);mail.open(p);p.handle=p.received[0].prefs.handle;}
 const post=(ch,body,extra={},p=a)=>{now+=6000;mail.command(p,{ch,body,...extra})};
 function check(body,...expected){
   assert.deepEqual(players.filter(p=>p.received.some(m=>m.body===body)).map(x=>x.id),expected.map(x=>x.id));
   for(const p of players)assert.ok(!JSON.stringify(p.received).includes('private'));
 }
 const restart=()=>{mail.close();mail=make();for(const p of players){p.received=[];if(p.ws)mail.open(p)}};
 return {players,a,b,c,d,sessions,send,social,friends,blocked,post,check,restart,room};
}
test('room, proximity, membership and opt-in',t=>{
 const {a,b,c,d,post,check,blocked}=lab(t);
 post('say','près 😃');check('près 😃',a,b);
 post('shout','hola');check('hola',a,b,c);
 post('p','bad');check('bad');
 a.room.code='abc';post('camp','no');check('no');
 blocked.add(c.owner);post('p','party');check('party',a,b);
 for(const p of [a,d])post('', '',{action:'prefs',world:true,dm:'friends'},p);
 post('world','open');check('open',a,d);
 post('lfg','raid');check('raid',a,b,d);
 post('system','forged');check('forged');
 post('p','https://x.example');check('https://x.example');
 post('p','<script>');check('<script>');
});
test('officers, guild revocation and host migration',t=>{
 const {a,b,c,d,post,check,restart}=lab(t);
 a.rank={id:'g',rank:'leader'};b.rank={id:'g',rank:'member'};d.rank={id:'g',rank:'officer'};
 post('o','leaders');check('leaders',a,d);post('o','forged',{},b);check('forged');
 post('g','guild');check('guild',a,b,d);
 d.rank=undefined;restart();check('leaders',a);check('guild',a,b);
 a.peer=c.peer={list:[{p:a},{p:c},{p:d}]};post('all','battle');check('battle',a,c);
 a.peer=undefined;post('all','stale');check('stale');
});
test('offline delivery, restart, mutual blocks, mute, clear and duplicate suppression',t=>{
 const {a,b,post,check,restart,friends,blocked}=lab(t);
 const whisper=body=>post('w',body,{target:b.handle});
 whisper('stranger');check('stranger');
 friends.add(a.owner);friends.add(b.owner);
 b.ws=null;whisper('offline');check('offline',a);
 b.ws=true;restart();check('offline',a,b);
 whisper('once');whisper('once');assert.equal(b.received.filter(m=>m.body==='once').length,1);
 post('','',{action:'clear',target:a.handle},b);restart();check('offline',a);
 post('','',{action:'mute',target:a.handle},b);whisper('quiet');check('quiet',a);
 blocked.add(a.owner);restart();check('once');whisper('blocked');check('blocked');
});
test('live team, squad, command, vehicle, dead player and enemy isolation',t=>{
 const {a,b,c,d,room,send,social,check}=lab(t);
 const r=room(a,b,c,d);r.phase='play';
 const rows=r.online.map((p,i)=>{const x=[];x[0]=p.id;x[4]=i===3?1:0;x[10]='alive';x[11]=100;x[13]=i===2?'medic':'leader';x[16]=i===2?1:0;return x});
 const v=[];v[6]=100;v[7]=1;v[13]=0;v[20]=0;v[21]=2;
 r.field={players:rows,world:{vehicles:[v]}};
 let now=Date.now();
 for(const [ch,list] of [['s',[a,b]],['t',[a,b,c]],['cmd',[a,b]],['v',[a,c]]]){
   now+=2000;r.field.players=rows.slice();battleText(a,{ch,body:ch},send,social,now);check(ch,...list);
 }
 rows[0][10]='dead';r.field.players=rows.slice();battleText(a,{ch:'t',body:'ghost'},send,social,now+2000);check('ghost');
});
