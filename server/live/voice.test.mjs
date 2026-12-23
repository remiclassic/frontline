import assert from 'node:assert/strict';
import test from 'node:test';
import {route,campSample,selectTalkers,admitAudio,muteAlias} from './voice.mjs';
test('mute aliases are stable across seat changes and scoped to the listening account',()=>{
  const alias=muteAlias('listener','speaker','secret');
  assert.equal(alias,muteAlias('listener','speaker','secret'));
  assert.notEqual(alias,muteAlias('speaker','listener','secret'));
  assert.notEqual(alias,muteAlias('other','speaker','secret'));
  assert.notEqual(alias,muteAlias('listener','speaker','rotated'));
  assert.match(alias,/^[A-Za-z0-9_-]{22}$/);
});
test('a stalled sender cannot flood listeners and regular 25 Hz audio resumes immediately',()=>{
  const state={};
  for(let t=0;t<1000;t+=40)assert.ok(admitAudio(state,t));
  assert.equal(Array.from({length:40},()=>admitAudio(state,5000)).filter(Boolean).length,3);
  assert.ok(!admitAudio(state,5039));
  for(let t=5040;t<6000;t+=40)assert.ok(admitAudio(state,t));
});
test('100 simultaneous talkers share four slots fairly with bounded permission checks',()=>{
  const list=Array.from({length:100},(_,i)=>({id:String(i),cursor:i}));
  const group={list,active:new Set(list)};
  const heard=list.map(()=>new Set());
  let checks=0;
  for(let step=0;step<26;step++){
    let subscribed=0;
    for(const [i,dst] of list.entries()){
      const selected=selectTalkers(dst,group,step*1000,src=>{checks++;return src!==dst;});
      assert.equal(selected.size,4);subscribed+=selected.size;
      assert.ok(!selected.has(dst));
      for(const src of selected)heard[i].add(src);
    }
    assert.equal(subscribed,400);
  }
  for(const set of heard)assert.equal(set.size,99);
  assert.ok(checks<=26*100*12);
});
test('large-room speaker rotation immediately excludes blocked, muted and out-of-range talkers',()=>{
  const {a,b,room,prefs,social}=setup(),state={};
  const list=Array.from({length:99},(_,i)=>({...a,id:'seat'+i,x:i<91?90:2}));
  for(const src of list)room.players.add(src);
  const group={list,active:new Set(list)};
  const blocked=new Set([list[91]]);
  social.communicate=src=>!blocked.has(src);
  prefs.muted=[list[92].id];prefs.channel='shout';
  let checks=0;
  const select=t=>selectTalkers(state,group,t,src=>{checks++;return route(src,b,prefs,prefs,social);});
  assert.equal(select(0).size,0);assert.equal(checks,12);
  for(let t=50;t<=450;t+=50)select(t);
  const selected=[...state.selected];
  assert.equal(selected.length,4);
  assert.ok(selected.every(src=>list.indexOf(src)>=93));
  blocked.add(selected[0]);prefs.muted.push(selected[1].id);selected[2].x=60;
  group.active.delete(selected[3]);list.splice(list.indexOf(selected[3]),1);
  const next=select(500);
  assert.ok(!selected.some(src=>next.has(src)));
});
test('sparse listeners get a full turn after slow scans through distant players',()=>{
  const list=Array.from({length:100},(_,i)=>i);
  const group={list,active:new Set(list)},state={};
  const select=t=>[...selectTalkers(state,group,t,i=>i>=84)];
  for(let t=0;t<700;t+=100)assert.deepEqual(select(t),[]);
  assert.deepEqual(select(700),[84,85,86,87]);
  assert.deepEqual(select(1600),[84,85,86,87]);
  assert.deepEqual(select(1700),[88,89,90,91]);
});
test('camp samples reject malformed and stale poses and quarantine abrupt changes',()=>{
  const p={x:0,y:0,z:0,yaw:0,room:{},poseTime:0};
  let state=campSample(undefined,p,0);
  assert.equal(state.ready,false);
  for(let t=50;t<=2000;t+=50){
    p.poseTime=t;p.x+=.385;state=campSample(state,p,t);
    assert.equal(state.ready,t>=500);
  }
  for(const delta of [{x:NaN},{y:81},{z:-146},{yaw:Infinity},{poseTime:3100},{poseTime:25}])
    assert.equal(campSample(state,{...p,...delta},2100),undefined);
  p.x=70;p.poseTime=2050;state=campSample(state,p,2050);
  assert.equal(state.ready,false);
  for(let t=2100;t<=6100;t+=50){
    p.poseTime=t;state=campSample(state,p,t);
    assert.equal(state.ready,t>=6050);
  }
  assert.equal(campSample(state,{...p,room:{}},6100).ready,false);
  assert.equal(campSample(state,p,8000),undefined);
});
test('repeated small jumps cannot renew a free movement allowance',()=>{
  const p={x:0,y:0,z:0,yaw:0,room:{},poseTime:0};
  let s=campSample(undefined,p,0);
  for(let t=50;t<=3000;t+=50){
    p.x+=2;p.poseTime=t;s=campSample(s,p,t);
    assert.equal(s.ready,false);
  }
});
test('prevalidated camp movement never carries the 500 ms gate into a new room or stale session',()=>{
  const p={x:1,y:0,z:1,yaw:0,room:{},poseTime:0};
  const at=(sample,t)=>campSample(sample,{...p,poseTime:t},t);
  let s=at(undefined,0);
  s=at(s,499);assert.equal(s.ready,false);
  s=at(s,500);assert.equal(s.ready,true);
  p.room={};
  s=at(s,501);assert.equal(s.ready,false);
  s=at(s,1000);assert.equal(s.ready,false);
  s=at(s,1001);assert.equal(s.ready,true);
  s=at(s,2600);assert.equal(s.ready,false);
  assert.equal(at(s,3100).ready,true);
});
function setup(){
  const room={players:new Set(),phase:'camp',id:'r',code:''};
  const player=(id,x)=>({id,x,y:0,z:0,yaw:0,team:0,room});
  const a=player('a',0),b=player('b',1);
  room.players.add(a);room.players.add(b);
  const prefs={room:'r',scope:'team',muted:[]},social={friends:()=>false,communicate:()=>true};
  const mix=channel=>route(a,b,{...prefs,channel},prefs,social);
  return {room,a,b,mix,prefs,social};
}
test('proximity channels attenuate in 3D and follow listener rotation',()=>{
  const {b,mix}=setup();
  for(const [mode,limit] of [['whisper',3],['local',20],['shout',50]]){
    b.x=1;b.yaw=0;assert.ok(mix(mode).x<0);
    b.yaw=Math.PI;assert.ok(mix(mode).x>0);
    b.x=limit-.1;assert.ok(mix(mode).volume<.1);
    b.x=limit;assert.equal(mix(mode),undefined);
    b.x=0;b.y=limit;assert.equal(mix(mode),undefined);b.y=0;
  }
});
test('private channels respect friend, block, mute, team and live room boundaries',()=>{
  const {a,b,room,prefs,mix,social}=setup();
  assert.equal(mix('party'),undefined);room.code='private';assert.ok(mix('party'));
  prefs.scope='friends';assert.equal(mix('party'),undefined);social.friends=()=>true;
  prefs.muted=['b'];assert.equal(mix('party'),undefined);prefs.muted=[];
  social.communicate=()=>false;assert.equal(mix('party'),undefined);social.communicate=()=>true;
  a.team=1;assert.equal(mix('local'),undefined);a.team=0;
  b.room={...room};assert.equal(mix('party'),undefined);b.room=room;
  room.players.delete(a);assert.equal(mix('local'),undefined);
});
test('lightweight sweep and packet routes agree on range, revocation and stale field snapshots',()=>{
  const {a,b,room,prefs,social}=setup();
  const permission=(now,expected)=>{
    const settings={...prefs,channel:'shout'};
    assert.equal(!!route(a,b,settings,prefs,social,true,now),expected);
    assert.equal(!!route(a,b,settings,prefs,social,false,now),expected);
  };
  b.x=49.999;permission(0,true);
  b.x=50;permission(0,false);
  b.x=NaN;permission(0,false);
  room.phase='play';
  room.field={players:[a,b].map(p=>[p.id,1,0,0,0,0,0,0,0,'','alive',100])};
  permission(100,true);permission(600,true);permission(601,false);
  room.field.players=[...room.field.players];permission(602,true);
  social.communicate=()=>false;permission(602,false);
});
test('field radios read authoritative live seats and reject dead or unrelated listeners',()=>{
  const {room,mix}=setup();
  room.phase='play';
  const row=id=>[id,0,0,0,0,0,0,0,0,'','alive',100,0,'leader',0,'kit',1];
  const b=row('b'),vehicle=Array(20).fill(1);vehicle[13]=0;vehicle.push(0,1);
  room.field={players:[row('a'),b],world:{vehicles:[vehicle]}};
  const refresh=()=>{room.field.players=[...room.field.players];};
  assert.ok(mix('squad'));assert.ok(mix('command'));assert.ok(mix('vehicle'));
  vehicle[13]=1;refresh();assert.equal(mix('vehicle'),undefined);
  vehicle[13]=0;vehicle[7]=0;refresh();assert.equal(mix('vehicle'),undefined);
  vehicle[7]=1;vehicle.pop();refresh();assert.equal(mix('vehicle'),undefined);
  b[13]='medic';refresh();assert.equal(mix('command'),undefined);
  b[16]=2;refresh();assert.equal(mix('squad'),undefined);
  room.code='party';b[4]=1;refresh();assert.equal(mix('party'),undefined);
  b[4]=0;b[10]='dead';refresh();assert.equal(mix('local'),undefined);
  room.mode='versus';room.field=undefined;assert.equal(mix('party'),undefined);
});
