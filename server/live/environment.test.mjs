import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Room} from './rules.mjs';
import {environmentHost} from './environment.mjs';

function setup(policy='exploration'){
 const room=new Room(),a={id:'A',ws:true},b={id:'B',ws:true};
 room.add(a);room.add(b);
 const registry=new Map([
  ['stone',{actions:['take','release']}],
  ['academy-crate',{actions:['break','claim'],reward:'scrap'}],
  ['bell',{actions:['ring']}],
  ['quartermaster',{actions:['break'],protected:true}]
 ]);
 let time=0,db=JSON.stringify({epoch:1,version:0,grants:[],seats:[a,b].map(p=>({id:p.id,next:0,seq:0})),
   objects:[...registry.keys()].map(id=>({id,x:-36.03,y:4,z:-16.14,revision:0,state:'ready'}))});
 const store={read:()=>JSON.parse(db),commit(version,epoch,next){
   const old=store.read();if(old.version!==version||old.epoch!==epoch)return false;
   db=JSON.stringify(next);return true;
 }};
 const poses=new Map([a,b].map(p=>[p.id,{x:-36,y:4,z:-16}]));
 const host=()=>environmentHost({registry,policy,store,epoch:store.read().epoch,position:id=>poses.get(id),tick:()=>time});
 room.environment=host();
 const send=(p,verb,id,revision,seq=revision+1)=>room.input(p,{environment:{epoch:store.read().epoch,verb,id,revision,seq}});
 return {a,b,room,poses,send,store,advance:()=>time+=10,migrate(){
   const next=store.read();next.epoch++;db=JSON.stringify(next);room.environment=host();
 }};
}
test('room grants one owner and one atomic loot receipt across reconnect, late join and migration',()=>{
 const {a,b,send,room,store,migrate,advance}=setup();
 assert.equal(send(a,'take','stone',0),true);
 assert.equal(send(b,'take','stone',0),false);
 assert.equal(send(b,'release','stone',1),false);
 const old=room.environment;
 const initial=old.view();assert.equal(initial.full,true);
 a.ws=false;advance();assert.equal(send(a,'release','stone',1),false);
 a.ws=true;assert.equal(send(a,'release','stone',1),true);
 assert.equal(old.view(initial.version).objects.length,1);
 advance();assert.equal(send(a,'break','academy-crate',0,3),true);
 migrate();assert.equal(old.view(),undefined);
 assert.equal(room.environment.view().objects[1].state,'open');
 assert.equal(old.change('B',{epoch:1,seq:4,verb:'claim',id:'academy-crate',revision:1}),false);
 advance();assert.equal(send(b,'claim','academy-crate',1),true);
 assert.equal(send(a,'claim','academy-crate',1,4),false);
 migrate();assert.equal(send(a,'claim','academy-crate',2,5),false);
 assert.deepEqual(store.read().grants,[{seat:'B',source:'academy-crate',reward:'scrap'}]);
});
test('policies protect quest objects and disregard untrusted social movement',()=>{
 const s=setup('social');
 assert.equal(s.send(s.a,'break','academy-crate',0),false);
 assert.equal(s.send(s.a,'ring','bell',0),true);
 assert.equal(s.send(s.b,'ring','bell',1),false);
 const c=setup('competitive');assert.equal(c.send(c.a,'ring','bell',0),false);
 const x=setup();assert.equal(x.send(x.a,'break','quartermaster',0),false);
 x.poses.delete('A');x.room.input(x.a,{x:-36,y:4,z:-16,yaw:0});
 assert.equal(x.send(x.a,'break','academy-crate',0),false);
 assert.equal(x.send({...x.b},'break','academy-crate',0),false);
 x.store.commit=()=>false;
 assert.equal(x.send(x.b,'break','academy-crate',0),false);
 assert.equal(x.room.environment.view().version,0);
});
