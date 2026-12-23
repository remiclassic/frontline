import {it,expect} from 'vitest';
import {battlefield} from '../server/live/field';
import {guidedReach,campaignRoutes} from '../src/sim/LiveCampaign';
import {fieldKeys} from '../src/sim/LiveInfantry';
import {applyReach,reachFrame} from '../src/sim/LiveReach';

it('a guest operates a shared sky turret while the host remains on foot and the raid replicates',()=>{
  const route=campaignRoutes.find(r=>r.id===guidedReach)!;
  const op={...route.missions[0],seed:123,chapter:{id:route.id,index:0,reserves:0,supplies:0}};
  const seats=Array.from({length:2},(_,i)=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0,controls:[] as number[]}));
  const sim=battlefield(seats,true,op);
  try{
    const m=sim.match,[host,guest]=m.teams[0],a=m.colossus!.assault!,t=a.turrets;
    const station=t.stations.find(s=>!s.deck)!;
    guest.pos.copy(station.pos);guest.pos.x+=1.5;
    const press=(key:string,tick:number)=>{
      const bit=1<<fieldKeys.indexOf(key);
      seats[1].controls=[bit,bit,0,station.yaw,station.pitch,0,0,0];
      seats[1].last=tick;
      sim.step(tick);
    };
    press('KeyE',1);
    expect(t.occupant===guest).toBe(true);
    const e=1<<fieldKeys.indexOf('KeyE');
    seats[0].controls=[e,e,0,1,0,0,0,0];
    for(let i=2;i<=130;i++)sim.step(i);
    expect(t.occupant===guest).toBe(true);
    expect(host.pos.distanceTo(guest.pos)).toBeGreaterThan(2);
    const w=JSON.parse(JSON.stringify(sim.world().reach));
    expect(w.owner).toBe(1);
    expect(w.craft.length).toBeGreaterThan(0);
    t.raid.craft.length=0;
    applyReach(m,w);
    expect(reachFrame(m)).toEqual(w);
    press('Space',131);
    expect(t.flight.active).toBe(true);
    for(let i=132;i<185;i++)sim.step(i);
    expect(t.occupant===guest).toBe(true);
    expect(guest.pos.y).toBeGreaterThan(host.pos.y);
    let sawBolt=false;
    for(let i=185;i<=330;i++){
      sim.step(i);
      if(!sawBolt&&t.raid.bolts.length){
        const snapshot=JSON.parse(JSON.stringify(reachFrame(m)));
        t.raid.bolts.length=0;
        applyReach(m,snapshot);
        expect(reachFrame(m)).toEqual(snapshot);
        sawBolt=true;
      }
    }
    expect(sawBolt).toBe(true);
    seats[1].ws=false;
    sim.step(331);
    expect(t.seated).toBe(false);
    expect(t.flight.active).toBe(false);
  }finally{sim.dispose();}
},60000);

it('restores opened engineering works and the passenger reference plane on ordinary Reach',()=>{
  const op={map:'titans-reach',mode:'breakthrough' as const,seed:451};
  const seats=()=>Array.from({length:2},(_,i)=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0}));
  const server=battlefield(seats(),true,op),client=battlefield(seats(),true,op);
  try{
    const m=server.match,copy=client.match,giant=m.colossus!.units[0];
    expect(m.colossus!.assault).toBeUndefined();
    m.colossus!.platforms.attach(m.soldiers[1],giant,'deck');
    for(const key of ['bridge','city','gate'] as const){
      expect(copy.dyn.reach!.isOpen(key)).toBe(false);
      m.dyn.reach!.open(key);
      const state=JSON.parse(JSON.stringify(server.world().reach));
      applyReach(copy,state);
      expect(copy.dyn.reach!.isOpen(key)).toBe(true);
      const count=copy.col.all.length;
      applyReach(copy,state);
      expect(copy.col.all.length).toBe(count);
      const rider=copy.colossus!.platforms.riders.get(copy.soldiers[1])!;
      expect(rider.surface).toBe('deck');
      expect(rider.unit===copy.colossus!.units[0]).toBe(true);
    }
    m.colossus!.platforms.detach(m.soldiers[1]);
    applyReach(copy,server.world().reach);
    expect(copy.colossus!.platforms.riders.has(copy.soldiers[1])).toBe(false);
  }finally{client.dispose();server.dispose();}
},60000);

it('guest holds the final spillway and operates the wrist lever with the host absent from G',()=>{
  const route=campaignRoutes.find(r=>r.id===guidedReach)!;
  const op={...route.missions[0],seed:125,chapter:{id:route.id,index:0,reserves:0,supplies:0}};
  const seats=Array.from({length:2},(_,i)=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0,controls:[] as number[]}));
  const sim=battlefield(seats,true,op);
  try{
    const m=sim.match,[host,guest]=m.teams[0],a=m.colossus!.assault!,unit=m.colossus!.units[0];
    // Stage the encounter after the march. This tests the last objective only.
    for(const obj of m.objectives){
      obj.owner=0;obj.control=-1;m.ev.emit('capture',{team:0,obj});
    }
    unit.active=true;unit.target=6;unit.pos.set(582,59,-15);
    const g=m.objectives[6].def;
    guest.pos.set(g.x,59,g.z);
    expect(host.pos.distanceTo(guest.pos)).toBeGreaterThan(100);
    m.mode.tick(m,15);
    expect(a.holdProgress).toBeCloseTo(.45);
    a.chains.tick(3);
    expect(sim.world().reach?.arms?.[1].active).toBe(true);
    guest.pos.copy(a.chains.sides[1].lever);guest.pos.y-=1.2;
    const e=1<<fieldKeys.indexOf('KeyE');
    seats[1].controls=[e,e,0,0,0,0,0,0];
    sim.step(1);
    expect(a.chains.phase).toBe('resolved');
    guest.pos.set(g.x,59,g.z);
    m.mode.tick(m,15);
    expect(sim.world().reach?.hold).toBe(1);
    m.mode.tick(m,6);
    expect(m.mode.verdict(m)?.winner).toBe(0);
  }finally{sim.dispose();}
},60000);
