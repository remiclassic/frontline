import {test,expect} from 'vitest';
import {BlackwakeRun,validWakeSave,type WakeSave} from '../src/sim/Blackwake';
import {wakePlaces,type WakeZoneId,blankDepths} from '../src/sim/BlackwakeRooms';
import {readFileSync,writeFileSync} from 'node:fs';
import {Match} from '../src/sim/Match';
import {EMBER_PASS,SHATTERPEAKS} from '../src/world/MountainMaps';
import {world} from './harness';
import {BEASTS} from '../src/core/Hunts';
import {huntingGround} from '../src/HuntSession';

test('restore every Blackwake zone and rebuild each hunt twice without settling a reward',()=>{
 const evidence=new Map<string,string>();
 for(const zone of Object.keys(wakePlaces) as WakeZoneId[]){
   const room:WakeSave['room']=zone==='done'?4:zone==='gatehouse'?1:zone==='chapel'?2:['well','spire','sanctum'].includes(zone)?3:0;
   const state:WakeSave={room,clues:3,secret:true,shortcut:false,depths:{...blankDepths(room),zone,drain:zone==='vault'}};
   expect(validWakeSave(state),zone).toBe(true);
   const opts={difficulty:'story',medic:false,assist:true} as const;
   const host=new BlackwakeRun(opts,state);
   const guest=new BlackwakeRun(opts,JSON.parse(JSON.stringify(host.snapshot())));
   expect(guest.zone).toBe(zone);
   expect(guest.snapshot()).toEqual(host.snapshot());
   expect(guest.boss).toEqual(host.boss);
   if(host.boss){
     expect(host.boss.hp).toBeGreaterThan(0);
     evidence.set('boss/'+host.boss.name,'Matching name, HP and phase after checkpoint reload');
   }
   evidence.set('dungeon/'+zone,'Zone and save state restored from valid synthetic checkpoint');
 }
 for(const id of ['frostfang','stonemaw','thornback'] as const){
   const battle=huntingGround(id);
   for(let attempt=0;attempt<2;attempt++){
     const def=id==='thornback'?undefined:id==='frostfang'?EMBER_PASS:SHATTERPEAKS;
     const w=world(def?.id??battle.map,def,true);
     const match=new Match(w.terrain,w.col,w.nav,{hunt:id,training:false,playerTeam:0,playerClass:'rifleman',battle},[],w.builder.dyn);
     try{
       expect(match.deployPlayer('hq')).toBe(true);
       expect(match.hunt?.id).toBe(id);
       evidence.set('boss/'+BEASTS[id].name,'Hunt deployment and fresh restart');
       if(def){
         const mount=match.hunt!.mountain!;
         expect(mount.sites.length).toBeGreaterThan(0);
         let prev=match.hunt!.camp;
         for(const site of mount.sites){
           match.nav.findPath(prev.x,prev.z,site.pos.x,site.pos.z);
           expect(match.nav.lastPartial).toBe(false);
           prev=site.pos;
         }
         evidence.set('mountain/'+id,'Spawn to seal route reachable across two fresh starts');
       }
     }finally{match.disposeBattleObjects()}
   }
 }
 const file='docs/alpha-adventures.json',matrix=JSON.parse(readFileSync(file,'utf8'));
 for(const k of Object.keys(matrix.records))if(/^(boss|mountain|dungeon)\//.test(k))expect(evidence.has(k),k).toBe(true);
 if(process.env.WRITE_ALPHA_EVIDENCE==='1'){
   for(const [k,v] of evidence)matrix.records[k].automated=v+' · simulation only · tests/alphaBossRecovery.test.ts';
   writeFileSync(file,JSON.stringify(matrix,null,2)+'\n');
 }
},60000);
