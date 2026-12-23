import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCamps} from './camps.mjs';
test('camp assignment prefers friends then guild, respects blocks and reserved seats',()=>{
 const p={camps:true},rooms=new Set();
 function make(id,players){
   const r={id,players:new Set(players),online:players.filter(q=>!q.away),phase:'camp'};
   rooms.add(r);return r;
 }
 const free=make('free',[]),guild=make('guild',[{guild:true}]),friends=make('friends',[{friend:true}]);
 const full=make('full',[{friend:true},{away:true}]);
 make('blocked',[{blocked:true}]);make('party',[]).code='secret';
 const messages=[];
 const api=createCamps({rooms,capacity:2,social:{allowed:(p,r)=>!r.online.some(q=>q.blocked),friends:(p,q)=>q.friend},
   guilds:{together:(p,q)=>q.guild},move:(p,r)=>{p.room=r},send:(_,m)=>messages.push(m)});
 api.enter(p);assert.equal(p.room,friends);
 api.enter(p,full.id);assert.equal(messages.at(-1).t,'error');
 api.enter(p,'blocked');assert.equal(p.room,friends);
 rooms.delete(friends);api.enter(p);assert.equal(p.room,guild);
 api.enter(p,free.id);assert.equal(p.room,free);
});
test('party discovery requires a leader, explicit entry, authorization and an unreserved seat',()=>{
 const p={camps:true},leader={captain:{name:'Lake'}};
 const home={id:'home',phase:'camp',online:[],players:new Set()};
 const party={id:'private',phase:'camp',code:'hidden',online:[leader],players:new Set([leader])};
 const rooms=new Set([party,home]);
 const api=createCamps({rooms,capacity:8,partyCapacity:2,send:()=>{},social:{allowed:()=>true,friends:()=>!!p.friend},move:(p,r)=>p.room=r});
 api.enter(p);assert.equal(p.room,home);
 assert.equal(api.list(p).length,1);
 party.visibility='friends';
 api.enter(p,party.id);assert.equal(p.room,home);
 p.friend=true;
 const [entry]=api.list(p);assert.equal(entry.host,'Lake');assert.equal(entry.code,undefined);
 api.enter(p);assert.equal(p.room,home);
 party.visibility='party';
 api.enter(p,party.id);assert.equal(p.room,home);
 party.visibility='public';
 party.players.add({});api.enter(p,party.id);assert.equal(p.room,home);
 party.players.delete([...party.players][1]);
 api.enter(p,party.id);assert.equal(p.room,party);
 api.enter(p);assert.equal(p.room,home);
 party.online=[];assert.equal(api.list(p).length,1);
});
