import {expect,test} from 'vitest';
import {communityDecoder,type Listing} from '../src/warcamp/Community';
import {defaults} from '../src/core/Captain';

const me='a'.repeat(32),peer='b'.repeat(32);
const host:Listing={id:'test',name:'Pioneer',description:'',map:'valley',capacity:2,players:2,locked:false,region:'iad',phase:'queue',rules:'',trust:'unverified',endpoint:'wss://game.example.org/community'};
const roster={t:'roster',room:'ABABABABAB',players:[me,peer].map(id=>({id,captain:{...defaults,name:'Fox',private:'ignored'}}))};
const row=(id:string,team:number)=>[id,0,0,0,team,0,0,0,0,'','alive',100,25,'rifleman',0,'',team,0,30,0,false,false,1,1,0,0,false,false,0,0,
 {gait:{mode:'walk'},ready:{},slots:[],pos:{},award:200}];
const state=()=>({t:'state',phase:'play',mode:'duel',tick:10,score:[0,1],arena:'valley',players:[row(me,0),row(peer,1)]});
function joining(){
 const read=communityDecoder(host,me);
 read(JSON.stringify({t:'welcome',id:me,protocol:1}));
 return (value:unknown)=>read(JSON.stringify(value));
}
test('untrusted hosts cannot supply account, journal, voice URL, or official authority messages',()=>{
 const decode=joining();
 for(const t of ['social','study','guild','camps','journal','community','error','welcome'])
   expect(()=>decode({...roster,t})).toThrow();
 const voice=decode({t:'voice',key:'1'.repeat(36),url:'wss://different.example/voice'});
 expect(voice).not.toHaveProperty('url');
 expect(decode(roster)?.players?.[0].captain).not.toHaveProperty('private');
 const frame=decode({...state(),world:{op:{chapter:'16'}},round:'forged',pack:{},reward:500});
 expect(frame?.players?.[0]).toHaveLength(30);
 for(const key of ['world','round','pack','reward'])expect(frame).not.toHaveProperty(key);
});
test('rejects malformed and reordered match data before the render loop',()=>{
 const decode=joining(),frame=state();
 expect(()=>decode(frame)).toThrow();
 decode(roster);decode(frame);
 expect(()=>decode({...frame,players:[...frame.players].reverse()})).toThrow();
 expect(()=>decode({...frame,arena:'dust'})).toThrow();
 expect(()=>decode({...frame,players:[...frame.players,row('c'.repeat(32),1)]})).toThrow();
 const broken=state();broken.players[0][17]=200;
 expect(()=>decode(broken)).toThrow();
 const again=communityDecoder(host,me);
 expect(()=>again(' '.repeat(100001))).toThrow();
 expect(()=>again(JSON.stringify({t:'welcome',id:peer,protocol:1}))).toThrow();
});
