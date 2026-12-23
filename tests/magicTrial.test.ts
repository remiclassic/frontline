import {expect,test,onTestFinished,vi} from 'vitest';
import {MagicTrial,type TrialCatalog,type TrialId} from '../src/warcamp/MagicTrial';
import {PerspectiveCamera} from 'three/webgpu';
import {Settings} from '../src/core/Settings';
import type {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';
import {newProfile} from '../src/loot/Store';
import {equipLoot} from '../src/loot/Effects';
import {POWERS,type PowerId} from '../src/sim/Powers';
import {Match} from '../src/sim/Match';
import {DEFAULT_BATTLE} from '../src/config';
import {world,cleanup,run} from './harness';

function start(id:TrialId){
 const catalog=Object.fromEntries([...Object.keys(POWERS),'ember','frost','shock'].map(k=>[k,[k,'']])) as TrialCatalog;
 const t=new MagicTrial(id,id,'',{team:0,cls:'rifleman',spawn:'hq'},catalog);
 const w=world('valley');
 const m=new Match(w.terrain,w.col,w.nav,{training:false,playerClass:'rifleman',playerTeam:0,
   battle:{...DEFAULT_BATTLE,map:'valley',mode:'tdm',teamSize:4,vehicles:false,events:false,switching:'off'}},w.builder.vehicleSpawns,w.builder.dyn);
 onTestFinished(()=>cleanup(w,m));
 const profile=newProfile(),before=JSON.stringify(profile);
 equipLoot(m,t.loaner(profile),false);
 expect(m.deployPlayer('hq')).toBe(true);
 const input={endFrame:()=>{},active:true,mouseDX:0,mouseDY:0,moveX:0,moveY:0,buttons:[],btnPressed:[],hit:()=>false,down:()=>false};
 const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
 t.select(id,m,pc);
 const abilities=pc.abilities;
 expect(JSON.stringify(profile)).toBe(before);
 run(m,.35);
 return {m,abilities,pc,t};
}
test.each(Object.keys(POWERS) as PowerId[])('trial %s uses combat input and cooldown',id=>{
 const {m,abilities,pc}=start(id);
 const p=m.player,from=p.pos.clone();
 const cast=()=>abilities.handle(m,{hit:key=>key==='Minus'});
 expect(abilities.slots(m)[0].id).toBe(id);
 cast();
 const use=m.powers[id]!;
 expect(use).toBeDefined();
 cast();
 expect(m.powers[id]).toBe(use);
 if(id==='recall')expect(p.pos.distanceTo(from)).toBeGreaterThan(15);
 if(id==='tracker')expect(use.targets?.[0].entity).toBe(m.hunt);
 if(id==='jammer')expect(m.teams[1][0].cooldown).toBeGreaterThan(3);
 if(id==='cache')expect(p.slots[0].reserve).toBeGreaterThan(0);
 for(let i=0;i<27;i++){pc.update(1/60);m.update(1/60);}
 if(id==='mending')expect(p.hp).toBeGreaterThan(54);
 if(id==='grapple')expect(p.pos.distanceTo(from)).toBeGreaterThan(1);
 expect(m.over).toBe(false);
});
test.each(['ember','shock','frost'] as const)('trial %s uses normal direct-hit effects',id=>{
 const {m}=start(id),hits:string[]=[];
 m.ev.on('elementImpact',e=>hits.push(e.element));
 expect(m.loot?.held[id]).toBe({ember:12,shock:22,frost:18}[id]);
 const random=vi.spyOn(Math,'random').mockReturnValue(0);
 onTestFinished(()=>random.mockRestore());
 for(let i=0;i<2;i++)m.hitSoldier(m.player,m.teams[1][0],10,false);
 expect(hits).toEqual([id,id==='ember'?'scorch':id]);
});

test('all 17 drills can rotate through the same match without leaking marks, powers or hit listeners',()=>{
 const {m,pc,t,abilities}=start('tracker');
 const hits:string[]=[];
 m.ev.on('elementImpact',e=>hits.push(e.element));
 expect(t.ids).toHaveLength(17);
 for(const id of [...t.ids,'tracker','ember','tracker','ember'] as TrialId[]){
   const clock=m.time;
   t.select(id,m,pc);
   expect(m.time).toBe(clock);
   expect(m.marks).toHaveLength(0);
   expect(m.powers).toEqual({});
   expect(!!m.hunt).toBe(id==='tracker');
   expect(m.player.state).toBe('alive');
   expect(m.teams[1][0].state).toBe(id==='tracker'?'dead':'alive');
   if(id==='ember'){
     hits.length=0;
     m.hitSoldier(m.player,m.teams[1][0],10,false);
     expect(hits).toEqual(['ember']);
   }else if(!t.element){
     expect(m.loot!.held.ember+m.loot!.held.frost+m.loot!.held.shock).toBe(0);
     abilities.handle(m,{hit:key=>key==='Minus'});
     expect(m.powers[id as PowerId],id).toBeDefined();
   }
   run(m,.2);
 }
});
import type {Game} from '../src/Game';

test('every ordered loaner pair and element uses both combat slots, surviving retry',()=>{
 const {t,m,pc,abilities}=start('echo');
 const g={switchMagicTrial:(id:TrialId)=>t.select(id,m,pc)} as Game;
 const powers=Object.keys(POWERS) as PowerId[];
 let count=0;
 for(const a of powers)for(const b of powers)if(a!==b)for(const e of ['ember','frost','shock'] as const){
   t.equip(g,a,b,e);
   expect(abilities.slots(m).slice(0,2).map(s=>s.id)).toEqual([a,b]);
   expect(m.loot!.held[e]).toBe({ember:12,frost:18,shock:22}[e]);
   expect(m.loot!.held.ember+m.loot!.held.frost+m.loot!.held.shock).toBe(m.loot!.held[e]);
   expect(!!m.hunt).toBe([a,b].includes('tracker'));
   if(e==='ember'){
     abilities.handle(m,{hit:key=>key==='Equal'});
     expect(m.powers[b],a+' / '+b).toBeDefined();
   }
   count++;
 }
 expect(count).toBe(546);
 t.equip(g,'mending','cache','shock');
 t.equip(g,'echo','echo','ember');
 t.select(t.id,m,pc);
 expect(m.player.hp).toBe(54);
 expect(m.player.slots[0].reserve).toBe(0);
 abilities.handle(m,{hit:key=>key==='Minus'||key==='Equal'});
 run(m,.5);
 expect(m.player.hp).toBeGreaterThan(54);
 expect(m.player.slots[0].reserve).toBeGreaterThan(0);
 expect(m.loot!.held.shock).toBe(22);
},30000);
