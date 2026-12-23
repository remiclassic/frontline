import {it,expect} from 'vitest';
import {battlefield} from '../server/live/field';
import {freshBell,bellMission} from '../src/sim/BellRun';
import {wildFrame,applyWild} from '../src/sim/BellWild';
import {fieldKeys} from '../src/sim/LiveInfantry';

for(const id of ['D04','D05'])it(id+' shares pack, sites, boss and guest harvest',()=>{
  const op={...bellMission({...freshBell(),id,stage:'battle'}),seed:543};
  const players=Array.from({length:2},(_,i)=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0,controls:[] as number[]}));
  const sim=battlefield(players,true,op);
  try{
    const m=sim.match,h=m.hunt!,a=h.mountain!,guest=m.teams[0][1];
    expect(a.frost).toBe(id==='D04');
    expect(guest.isPlayer).toBe(true);
    const initial=wildFrame(m);
    expect(initial?.mountain?.pack.length).toBeGreaterThan(0);
    guest.pos.copy(h.pos).addScalar(1);
    h.update(.04);
    expect(h.engaged).toBe(true);
    h.hit(guest,500,-100);
    expect(a.completed).toBe(1);
    h.hit(m.teams[0][0],500,-101);
    h.hit(guest,100,-1);
    h.update(.04);
    const wire=JSON.parse(JSON.stringify(wildFrame(m)));
    expect(wire.mountain.completed).toBe(2);
    expect(h.hp).toBeLessThan(h.maxHp);
    a.pack.members.length=0;
    a.sites[0].active=false;
    h.hp=h.maxHp;
    applyWild(m,wire,1);
    expect(wildFrame(m)).toEqual(wire);
    h.hit(guest,100000,-1);
    h.update(1.3);
    guest.pos.copy(h.pos);
    const interact=1<<fieldKeys.indexOf('KeyE');
    players[1].controls=[interact,interact,0,0,0,0,0,0];
    sim.step(1);
    expect(h.harvested).toBe(true);
    expect(h.harvest()).toBe(false);
    expect(m.mode.verdict(m)?.winner).toBe(guest.team);
  }finally{sim.dispose();}
},60000);
