import { describe, expect, it } from 'vitest';
import { BlackwakeRun, type WakeOptions, type WakeSave, validWakeSave } from '../src/sim/Blackwake';

const options:WakeOptions={difficulty:'story',assist:true,medic:false};
const idle={x:0,z:0,attack:false,dodge:false,skill:false,use:false};
const guided={...idle,use:true,attack:true,skill:true};
const checkpoint=(room:WakeSave['room']):WakeSave=>({room,clues:1,shortcut:true,secret:false});

describe('Blackwake expedition',()=>{
  for(const route of ['alongside','beacon',undefined] as const){
    for(const first of ['baker','porter',undefined] as const){
      it('can guide a complete party from '+route+' with '+first,()=>{
        const run=new BlackwakeRun({...options,route,first});
        const seen=new Set<number>();
        for(let i=0;i<30*240&&!run.finished&&!run.dead;i++){
          run.step(1/30,guided);
          if(!seen.has(run.room)){
            seen.add(run.room);
            expect(validWakeSave(run.snapshot())).toBe(true);
          }
        }
        expect(run.finished).toBe(true);
        expect(seen.size).toBe(5);
      });
    }
  }
  it('retains both sources and the hidden register after a wipe',()=>{
    const run=new BlackwakeRun({...options,assist:false,route:'alongside',first:'baker'});
    const useAt=(x:number,z:number)=>{
      Object.assign(run.hero,{x,z});
      run.step(.02,{...idle,use:true});
      run.step(.02,idle);
    };
    useAt(-13,13);
    expect(run.snapshot()).toEqual(checkpoint(0));
    useAt(13,13);useAt(-15,-18);
    expect(run.snapshot().secret).toBe(true);
    expect(run.hero.max).toBe(120);
    run.restart();
    expect(run.fixtures.find(f=>f.kind==='wall'&&f.x===-13)?.solid).toBe(false);
    expect(run.hero.hp).toBe(120);
    expect(run.revision).toBe(3);
  });

  it('opens Penn’s supply route, and a spent Tide Pulse must recharge',()=>{
    const run=new BlackwakeRun({...options,first:'porter',assist:false});
    Object.assign(run.hero,{x:13,z:13,hp:50});
    run.step(.1,{...idle,use:true,skill:true});
    expect(run.snapshot().clues).toBe(2);
    expect(run.hero.hp).toBe(87);
    run.step(.1,{...idle,skill:true});
    expect(run.hero.hp).toBe(87);
    expect(run.skillCd).toBeGreaterThan(8);
  });

  it('deflects early strikes, then breaks a tower plate after a charge',()=>{
    const run=new BlackwakeRun({...options,assist:false,difficulty:'normal'},checkpoint(1));
    Object.assign(run.hero,{x:4,z:-6});
    for(let i=0;i<20;i++)run.step(.1,{...idle,attack:true});
    expect(run.boss!.hp).toBe(run.boss!.max);
    for(let i=0;i<27;i++)run.step(.1,idle);
    expect(run.boss!.armor).toBe(1);
    expect(run.fixtures.some(f=>f.active&&!f.solid)).toBe(true);
  });

  it('requires a rescue and resets the choir after a defeat',()=>{
    const run=new BlackwakeRun({...options,assist:false,difficulty:'veteran'},checkpoint(2));
    expect(run.captive).toBe(true);
    run.hero.z=6;
    run.step(.1,{...idle,use:true});
    expect(run.captive).toBe(false);
    for(let i=0;i<300;i++)run.step(.1,idle);
    expect(run.dead).toBe(true);
    run.restart();
    expect(run.captive).toBe(true);
    expect(run.dead).toBe(false);
    expect(run.boss!.hp).toBe(run.boss!.max);
  });

  it('telegraphs a rupture before closing the floor and saves only completed phases',()=>{
    const run=new BlackwakeRun(options,checkpoint(3));
    run.foes[0].hp*=.6;
    run.step(.1,idle);
    expect(run.zones[0].kind).toBe('crack');
    expect(run.fixtures[0].active).toBe(false);
    for(let i=0;i<36;i++)run.step(.1,idle);
    expect(run.fixtures[0].active).toBe(true);
    expect(run.revision).toBe(0);
    expect(new BlackwakeRun(options,run.snapshot()).boss!.phase).toBe(1);
  });

  it('keeps unguided aim on the player even on Story and rewards a precise crest hit',()=>{
    const make=()=>new BlackwakeRun({...options,assist:false,route:'alongside'});
    const miss=make(),body=make(),crest=make();
    miss.step(.02,{...idle,attack:true,yaw:Math.PI});
    body.step(.02,{...idle,attack:true,yaw:0});
    crest.step(.02,{...idle,attack:true,yaw:0,pitch:Math.atan2(.38,16)});
    expect(miss.foes[0].hp).toBe(miss.foes[0].max);
    expect(miss.hitMarker).toBe(0);
    expect(body.hitMarker).toBeGreaterThan(0);
    expect(body.critical).toBe(false);
    expect(crest.critical).toBe(true);
    expect(crest.foes[0].hp).toBeLessThan(body.foes[0].hp);
  });

  it('keeps manual aim for harder difficulties, including with extra reaction time',()=>{
    for(const difficulty of ['normal','veteran'] as const){
      const run=new BlackwakeRun({...options,difficulty,route:'alongside'});
      run.step(.02,{...idle,attack:true,yaw:1.5});
      expect(run.aimYaw).toBe(1.5);
      expect(run.hero.z).toBe(22);
    }
  });

  it('charges the active kit, respects reload downtime and changes the view on movement',()=>{
    const run=new BlackwakeRun({...options,cls:'marksman',assist:false});
    run.step(.02,{...idle,attack:true});
    expect(run.shotId).toBe(1);
    expect(run.ammo).toBe(run.capacity-1);
    run.step(.01,{...idle,reload:true});
    expect(run.reloadCd).toBe(run.reloadTime);
    run.step(.2,{...idle,attack:true});
    expect(run.shotId).toBe(1);
    for(let i=0;i<30;i++)run.step(.2,idle);
    expect(run.ammo).toBe(run.capacity);
    run.step(.1,{...idle,jump:true});
    expect(run.eyeHeight).toBeGreaterThan(1.75);
    for(let i=0;i<9;i++)run.step(.12,{...idle,crouch:true});
    expect(run.eyeHeight).toBeLessThan(1.75);
  });

  it('rejects impossible evidence, rooms, and untrusted extra state',()=>{
    expect(validWakeSave({...checkpoint(0),secret:true})).toBe(false);
    expect(validWakeSave({...checkpoint(3),clues:0})).toBe(false);
    expect(validWakeSave({...checkpoint(2),hp:200})).toBe(false);
    expect(validWakeSave({...checkpoint(4),room:5})).toBe(false);
  });
});
