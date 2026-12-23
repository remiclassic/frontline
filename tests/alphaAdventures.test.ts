import {test,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {freshBell,bellAction,bellLobby,afterField,openDispatches,type BellRun} from '../src/sim/BellRun';
import {storyPuzzles,puzzleSolved} from '../src/core/StoryPuzzles';
import {sequence,sceneNames,type Moment} from '../src/core/BellScript';
import {wakePlaces,wakeRoom,blankDepths,type WakeZoneId} from '../src/sim/BlackwakeRooms';
import {blackwakeScript} from '../src/ui/BlackwakeFilm';
import {bankScript} from '../src/ui/BankFilm';
import {quayScript} from '../src/ui/QuayFilm';
import {newProfile} from '../src/loot/Store';
import {legendaryMission,settleLegendary} from '../src/loot/Legendary';
import {targets} from '../src/loot/Economy';
import {practiceChoices} from '../src/warcamp/PeerChoices';
import {createPractice} from '../src/warcamp/PeerSimulation';
import {defaults} from '../src/core/Captain';
import type {PeerRoster} from '../src/warcamp/PeerPanel';
const file='docs/alpha-adventures.json';
const hash=(o:unknown)=>createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,16);

test('party checkpoints, vote combinations, scripts, reward receipts and room data',()=>{
 const matrix=JSON.parse(readFileSync(file,'utf8'));
 const passed=new Map<string,string>();
 function record(k:string,label:string){
   expect(matrix.records[k],k).toBeDefined();passed.set(k,label);
 }
 for(let mask=0;mask<16;mask++){
   let run=freshBell(),promotions=0;
   for(let n=0;n<300;n++){
     const {id,stage}=run;
     const party=promotions++%2?['a','b']:['b','a'];
     const session=bellLobby(JSON.parse(JSON.stringify(run)));
     expect(session.run).toEqual(run);
     const act=(a:string,i=0)=>bellAction(session,a,party[i],party);
     expect(bellAction(session,'next','stranger',party)).toBeUndefined();
     let next:BellRun|undefined;
     if(stage==='talk'){act('brief');next=act('talk',1)}
     if(stage==='board'){
       for(const [i,step] of storyPuzzles[id].entries()){
         const solution=step.board.kind==='basin'?[mask>>3]:step.goal.slice();
         expect(puzzleSolved(step,solution),id+' '+i).toBe(true);
         session.state=solution;
         next=act('check',i%2);
         record('puzzle/'+id+'/'+i,'Guided solution accepted · cooperative state machine');
         if(next)break;
       }
     }
     if(stage==='vote'){
       const bit=(mask>>Math.max(0,Number(id)/4-1))&1;
       if(id==='16'){
         const index=storyPuzzles[id].findIndex(step=>step.board.kind==='basin');
         expect(puzzleSolved(storyPuzzles[id][index],[bit])).toBe(true);
         record('puzzle/16/'+index,'Both basin vote outcomes checked');
       }
       expect(act('vote'+bit,1)).toBeUndefined();next=act('vote'+bit);
     }
     if(stage==='battle'){
       expect(afterField(run,true,false).stage).toBe('battle');
       next=afterField(run,true,true);
     }
     if(stage==='bell'){expect(act('ring',1)).toBeUndefined();next=act('ring')}
     if(stage==='done'){
       record((id.startsWith('D')?'dispatch':'chapter')+'/'+id,'16 vote paths · JSON checkpoint reload and alternating party leader · simulated field outcomes');
       if(run.returnTo)next=act('returnMain');
       else if(openDispatches(run).length)next=act('dispatch'+openDispatches(run)[0].id);
       else if(id==='16')break;
       else next=act('next');
     }
     expect(next,id+' '+stage).toBeDefined();run=next!;
   }
   expect(Object.keys(run.book)).toHaveLength(28);
   const choices={repair:mask&1?'span':'mast',train:mask&2?'printers':'millwrights',seal:mask&4?'council':'public',basin:mask&8?'rail':'orchard'} as const;
   expect([run.book['04'],run.book['08'],run.book['12'],run.book['16']]).toEqual(Object.values(choices));
   for(const id of Object.keys(run.book))for(const moment of Object.keys(sceneNames) as Moment[]){
     const beats=sequence(id,moment,choices);if(!beats.length)continue;
     const k=id+'/'+moment+'/'+hash(beats);
     for(const [i,beat] of beats.entries()){
       if(Array.isArray(beat))expect(beat[1].trim()).toBeTruthy();
       else beat.replies.forEach((reply,j)=>{
         expect(reply.every(s=>s.trim())).toBe(true);
         record('reply/'+k+'/'+i+'/'+j,'Reply and speaker content validated · no UI playback');
       });
     }
     record('cinematic/'+k,'Choice-dependent script generated and checked · no UI playback');
   }
 }
 for(const k of Object.keys(matrix.records)){
   const [,book,scene]=k.split('/');
   const fn=({Bank:bankScript,Quay:quayScript,Blackwake:blackwakeScript} as Record<string,Function>)[book];
   if(!k.startsWith('cinematic/')||!fn)continue;
   for(const route of ['alongside','beacon'])for(const first of ['porter','baker'])for(const cls of ['engineer','medic']){
     const shots=fn({scene,route,first,cls,secret:first==='porter',won:cls==='medic',ending:route==='beacon'?'hold':'evacuate'});
     expect(shots.length).toBeGreaterThan(0);
     for(const shot of shots){expect(shot[1]).toBeGreaterThan(0);expect(shot[3].trim()).toBeTruthy()}
   }
   record(k,'Eight script combinations checked · no UI playback');
 }
 for(const zone of Object.keys(wakePlaces) as WakeZoneId[]){
   const room=wakeRoom({room:1,clues:1,secret:false,shortcut:false,depths:{...blankDepths(1),zone}});
   expect(room.width*room.depth).toBeGreaterThan(0);
   if(zone!=='done')expect(room.fixtures.length).toBeGreaterThan(0);
   record('dungeon/'+zone,'Room fixture generation only · synthetic zone');
 }
 for(const target of Object.keys(targets)){
   const p=newProfile('alpha-fixture');
   for(const low of [true,false,true]){
     const {run,battle}=legendaryMission(p,low,target);
     const original=structuredClone(p);
     settleLegendary(p,run,battle,false);settleLegendary(p,run,{...battle,seed:0},true);
     expect(p).toEqual(original);
     expect(settleLegendary(p,run,battle,true)).toContain('Legendary win');
     const paid=structuredClone(p);
     settleLegendary(p,run,battle,true);expect(p).toEqual(paid);
   }
   record('legendary/'+target,'Loss, altered seed, win and duplicate rejected · ephemeral offline profile only');
 }
 for(const k of Object.keys(matrix.records))if(/^(chapter|dispatch|reply|cinematic|puzzle|dungeon|legendary)\//.test(k))expect(passed.has(k),k).toBe(true);
 if(process.env.WRITE_ALPHA_EVIDENCE==='1'){
   for(const [k,v] of passed)matrix.records[k].automated=v+' · tests/alphaAdventures.test.ts';
   writeFileSync(file,JSON.stringify(matrix,null,2)+'\n');
 }
},90000);

test('fresh replica catches up after guest disconnect, then takes over the mission',()=>{
 const matrix=JSON.parse(readFileSync(file,'utf8'));
 const results=new Map<string,string>();
 const choices=practiceChoices();
 for(const scenario of choices){
   let row='';
   if(scenario.key.startsWith('route:')){
     const [,route,index]=scenario.key.split(':');
     row=(route==='sanctuary-assault'?'raid':'mission')+'/'+route+'/'+index;
   }else if(scenario.key==='front:survival'&&matrix.records['exploration/'+scenario.map])row='exploration/'+scenario.map;
   else continue;
   const players=Array.from({length:2},(_,i)=>({id:'seat'+i,name:'Player '+i,captain:{...defaults,name:'Player '+i},setup:{cls:'rifleman',kit:'default'},connected:true}));
   const room={room:'103BABE025',activity:scenario.key,map:scenario.map,me:'seat0',players} as PeerRoster;
   const host=createPractice(room);
   let replica:ReturnType<typeof createPractice>|undefined;
   try{
     host.roster(players);
     const replay=[];
     for(let i=0;i<6;i++){
       players[1].connected=i<2||i>=5;
       host.roster(players);
       if(players[1].connected)host.input('seat1',[1,0,0,.15,0,0,0,0]);
       host.step();replay.push(JSON.parse(JSON.stringify(host.step()!.packet)));
     }
     replica=createPractice({...room,me:'seat1'});
     replica.roster(players);
     for(const p of replay){
       replica.step(p.turns[0]);const actual=replica.step(p.turns[1])!.packet;
       expect(actual.check,row+' '+p.tick).toEqual(p.check);
     }
     players[0].connected=false;replica.roster(players);
     replica.step();expect(replica.step()!.packet.tick).toBe(14);
     results.set(row,'Fresh guest replay after absence, checksums and takeover tick · tests/alphaAdventures.test.ts');
   }finally{host.sim.dispose();replica?.sim.dispose()}
 }
 for(const k of Object.keys(matrix.records))if(/^(raid|mission|exploration)\//.test(k))expect(results.has(k),k).toBe(true);
 if(process.env.WRITE_ALPHA_EVIDENCE==='1'){
   for(const [k,v] of results)matrix.records[k].automated=v;
   writeFileSync(file,JSON.stringify(matrix,null,2)+'\n');
 }
},240000);
