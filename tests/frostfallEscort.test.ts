import {test,expect} from 'vitest';
import {frostHaven,FROSTFALL} from '../src/world/Frostfall';
import {frostBattle} from '../src/sim/Frostfall';
import {Match} from '../src/sim/Match';
import {world,seed,run} from './harness';

test('both escorts follow from Lantern Yard through Finch to East Convoy',()=>{
  const initial=Math.random,w=world('frostfall',FROSTFALL);
  seed(704);
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:frostBattle(),frostfall:{entry:frostHaven,squad:true}},w.builder.vehicleSpawns,w.builder.dyn);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    const tick=1/60,p=m.player;
    m.update(tick);
    for(const s of m.soldiers)if(!m.squad.includes(s)){m.kill(s);s.respawnT=Infinity;}
    for(const b of m.frostfall!.wild.beasts)b.hp=0;
    for(const [x,z] of [[0,95],[-25,95],[-25,77],[-25,94],[0,94],[14,100],[100,100]]){
      const dx=x-p.pos.x,dz=z-p.pos.z,n=Math.ceil(Math.hypot(dx,dz)/(7.4*tick));
      p.yaw=Math.atan2(-dx,-dz);
      for(let i=0;i<n;i++){p.pos.x+=dx/n;p.pos.z+=dz/n;m.update(tick);}
      if(z===77)run(m,1.6,tick);
    }
    run(m,36-m.time,tick);
    expect(m.squad).toHaveLength(3);
    for(const ally of m.squad.slice(1))expect(ally.pos.distanceTo(p.pos)).toBeLessThan(10);
  }finally{
    m.disposeBattleObjects();
    Math.random=initial;
  }
});
