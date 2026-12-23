import test from 'node:test';
import assert from 'node:assert/strict';
import {Room} from './rules.mjs';
import {createDecoder} from './delta.mjs';
import {pose,relay,clientAddress,warcampConfig,campFrame} from './warcampOnly.mjs';

function fixture(count=2){
  const room=new Room('01AAF31AA1');
  const players=Array.from({length:count},(_,i)=>{
    const decode=createDecoder();
    const p={id:String(i),chat:true,captain:{name:'Pilot '+i},delta:true,campMotion:true,frames:[],
      ws:{readyState:1,bufferedAmount:0,send:raw=>p.frames.push(decode(JSON.parse(raw)))}};
    room.add(p);p.x=i;return p;
  });
  return {room,players};
}
test('social process configuration is isolated and only accepts loopback proxy metadata by opt-in',()=>{
  assert.equal(warcampConfig({}),undefined);
  const env={WARCAMP_ONLY:'1',TRUST_WARCAMP_PROXY:'1',BIND_HOST:'127.0.0.1'};
  assert.throws(()=>warcampConfig({...env,FLEET_KEY:'unexpected'}));
  const cfg=warcampConfig({...env,WARCAMP_HZ:'60',CAMP_LIMIT:'500'});
  assert.deepEqual(cfg,{hz:12,limit:32,proxy:true});
  assert.equal(warcampConfig({...env,WARCAMP_HZ:'15',CAMP_LIMIT:'100'}).limit,100);
  const req={socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':'203.0.113.2'}};
  assert.equal(clientAddress(req,cfg),'203.0.113.2');
  assert.equal(clientAddress(req,null),'127.0.0.1');
  req.socket.remoteAddress='203.0.113.9';
  assert.equal(clientAddress(req,cfg),'203.0.113.9');
});
test('movement budget limits bursts and rejects implausible coordinates while preserving character duties',()=>{
  const {players:[p]}=fixture();
  const move=(x,t)=>pose(p,{x,y:1,z:2,yaw:0,emote:'wave',work:[1,2,3,4]},t);
  move(111,0);move(116,100);move(-50,110);move(121,120);move(126,130);
  assert.equal(p.x,121);assert.equal(p.emote,'wave');assert.deepEqual(p.work,[1,2,3,4]);
  move(126,1000);move(NaN,2000);move(146,8000);assert.equal(p.x,126);
  move(-2,8000);assert.equal(p.x,-2);
});
test('only the current party leader can rally other eligible members. Chat is opt-in, rate limited and scoped',()=>{
  const {room,players:[a,b,c,d]}=fixture(4);
  const messages=[],social={communicate:(p,q)=>p!==c&&q!==c};
  const say=(p,m,now=1000)=>relay(p,m,social,(q,msg)=>messages.push([q.id,msg]),now);
  const rally={t:'rally',code:'1011AFBCAA'};
  say(b,rally);say(a,{...rally,code:'bad'});assert.equal(messages.length,0);
  say(a,rally);say(a,rally);assert.deepEqual(messages.splice(0),[['1',rally],['3',rally]]);
  room.code='';say(a,rally,9000);assert.equal(messages.length,0);
  d.chat=false;
  const chat={t:'chat',text:' Ready  now ',name:'spoof'};
  say(d,chat);say(c,chat);say(a,{...chat,text:'a'.repeat(161)});say(a,{...chat,text:'b\u202E'});
  assert.equal(messages.length,0);
  say(a,chat);say(a,chat);
  assert.deepEqual(messages,[['0',{t:'chat',id:'0',name:'Pilot 0',text:'Ready now'}],
    ['1',{t:'chat',id:'0',name:'Pilot 0',text:'Ready now'}]]);
});
test('nearby poses delta-decode across spatial changes, reconnect baselines and idle reduction',()=>{
  const {room,players}=fixture(20);room.code='';
  const [a,b]=players;
  campFrame(room,10);
  assert.equal(a.frames[0].players.length,9);
  campFrame(room,100);assert.equal(a.frames.length,1);
  b.x=1.25;campFrame(room,200);
  assert.equal(a.frames[1].players[1][1],1.25);assert.ok(a.frames[1].shifts);
  assert.equal(a.frames[0].players[1][1],1);
  a.ws.bufferedAmount=40000;b.x=2;campFrame(room,400);
  assert.equal(a.frames.length,2);
  a.ws.bufferedAmount=0;b.x=115;campFrame(room,450);
  assert.equal(a.frames[2].base,undefined);
  assert.ok(a.frames[2].players.every(row=>row[0]!==b.id));
  assert.equal(b.frames.at(-1).players.length,1);
  a.ws={...a.ws};campFrame(room,500);
  assert.equal(a.frames.at(-1).base,undefined);
  campFrame(room,1600);assert.equal(a.frames.length,5);
});

test('camp saddle is shared, versioned, and released on disconnect',()=>{
 const {room,players:[a,b]}=fixture();
 const act=(p,trail,revision,t,x=1.6,campId=room.id)=>pose(p,{x,z:42,y:4,yaw:0,trail,revision,campId},t);
 const read=(t)=>{campFrame(room,t);return b.frames.at(-1).stable;};
 act(a,'repair',0,10,5);
 assert.equal(read(11).phase,'broken');
 act(a,'repair',0,20);
 assert.equal(read(21).phase,'ready');
 act(b,'ride',1,22,1.6,'wrong');
 act(a,'ride',1,23);act(b,'ride',1,24);
 assert.equal(read(25).owner,a.id);
 assert.deepEqual(a.frames.at(-1).stable,b.frames.at(-1).stable);
 act(b,'park',2,26);assert.equal(read(27).owner,a.id);
 act(a,undefined,2,28,4);assert.equal(read(29).x,4);
 a.ws=null;assert.equal(read(30).phase,'ready');
 act(b,'ride',2,31);assert.equal(read(32).phase,'ready');
 act(b,'ride',3,33);assert.equal(read(34).owner,b.id);
 act(b,'park',4,35);assert.equal(read(36).phase,'ready');
 act(b,'ride',5,37);assert.equal(read(38).owner,b.id);
 assert.equal(read(5100).phase,'ready');
 assert.equal(read(5100).owner,undefined);
});

test('two social clients share the ridge hunt without accepting client damage',()=>{
 const {room,players:[a,b]}=fixture();
 const act=(p,x,hunt,stage,t,yaw=0)=>pose(p,{x,z:79,y:4,yaw,hunt,stage,campId:room.id,hp:0},t);
 act(a,0,'tracks',0,0);campFrame(room,1);
 assert.equal(a.frames.at(-1).expedition.stage,0);
 act(b,-90,'tracks',0,10);campFrame(room,11);
 assert.equal(a.frames.at(-1).expedition.stage,1);
 act(b,-103,'pitch',1,1010);campFrame(room,1011);
 assert.equal(a.frames.at(-1).expedition.stage,2);
 act(a,-116,'rifle',2,7000,Math.PI/2);campFrame(room,7001);
 const hunt=b.frames.at(-1).expedition;
 assert.ok(hunt.hp>0&&hunt.hp<180);
 assert.deepEqual(a.frames.at(-1).expedition,hunt);
 act(a,-116,'rifle',2,7010,Math.PI/2);campFrame(room,7011);
 assert.equal(b.frames.at(-1).expedition.hp,hunt.hp);
});
