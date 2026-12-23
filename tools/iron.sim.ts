import {test, expect} from 'vitest';
import {match,world,seed,run,sane,cleanup} from '../tests/harness';
import {fieldBattle} from '../src/core/Battlefields';
import {front} from '../src/sim/Modes';

const sizes=(process.env.IRON_SIZES||'12,20,50').split(',').map(Number);
const modes=['breakthrough','duel'] as const;
for(const mode of modes)for(const teamSize of sizes){
  test(mode+' '+teamSize+' v '+teamSize,()=>{
    const w=world('titans-reach');
    seed(Number(process.env.IRON_SEED)||34);
    const m=match(w,{...fieldBattle(w.def.id,mode),teamSize});
    m.setCommanding(true);
    const units=m.colossus!.units;
    const seen=new Set<string>();
    const history:string[]=[];
    let last='';
    try{
      while(!m.over && m.time<m.duration+1){
        run(m,2,.10);
        const i=front(m,0),o=m.objectives[i];
        const line=units.map(u=>u.state+' '+(u.operation?.work||u.trip?.phase||'')).join(' ');
        for(const u of units)seen.add(u.state);
        const code=m.objectives.map(o=>o.owner<0?'-':o.owner).join('');
        if(code!==last || Math.round(m.time)%120===0){
          const msg=[Math.round(m.time),code,line,...units.map(u=>[Math.round(u.pos.x),Math.round(u.pos.z),u.escorts,Math.round(u.power)].join('/')),o?.n.join('/'),m.tickets.map(Math.floor).join('/')].join(' ');
          history.push(msg);
          console.log(msg);
          last=code;
        }
        expect(sane(m)).toBe('');
      }
      console.log(mode,teamSize,Math.round(m.time),m.endReason,Array.from(seen).join(', '),units.map(u=>({trips:u.trips,transported:u.transported,rescued:u.rescued})));
      expect(m.over).toBe(true);
      expect(m.endReason.length).toBeGreaterThan(0);
      expect(units.length).toBe(mode==='duel'?2:1);
      expect(history.length).toBeGreaterThan(1);
    } finally { cleanup(w,m); }
  },300000);
}
