import { expect, it } from 'vitest';
import { mechMode } from '../src/config';
import { fieldBattle, fieldModes } from '../src/core/Battlefields';
import { MAPS } from '../src/world/maps';
import { cleanup, match, run, sane, seed, world } from './harness';

// The harness switches active layouts by cache key. Alternate fresh slots so
// the test worker doesn't need to retain every level's geometry at once.
let slot=0;
for(const [id,def] of Object.entries(MAPS)){
  const featured=fieldModes(def)[0];
  it(id+' launches its featured '+featured+' activity and deploys the player',()=>{
    const previous=Math.random;
    try{
      seed(44);
      const battle=fieldBattle(id);
      expect(battle.map).toBe(id);
      expect(battle.mode).toBe(featured);
      expect(def.modes).toContain(featured);
      const w=world('direct-'+(++slot%2),def,true);
      const m=match(w,battle),p=m.player;
      try{
        if(p.state!=='alive')expect(m.deployPlayer('hq')).toBe(true);
        expect(p.state).toBe('alive');
        if(featured==='skyfall'){
          // The battle clock starts only when the riders touch down.
          expect(m.drop?.player.s).toBe(p);
          for(let i=0;i<400 && m.drop?.active;i++)m.update(.05);
          expect(m.drop?.player.landed).toBe(true);
        }
        run(m,1);
        expect(m.time).toBeGreaterThan(.95);
        expect(m.over).toBeFalsy();
        expect(m.battle.mode).toBe(featured);
        expect(sane(m)).toBe('');
        expect(p.state).toBe('alive');
        expect(p.hp).toBeGreaterThan(0);
        if(mechMode(featured)){
          expect(m.mechs?.arena).toBe(true);
          expect(p.vehicle?.mech).toBeTruthy();
        }else if(!p.vehicle){
          const {x,y,z}=p.pos;
          expect(y).toBeGreaterThanOrEqual(m.infantryFloor(p)-.1);
          // Probe a step away in eight directions with the actual body radius.
          const open=Array.from({length:8},(_,i)=>i*Math.PI/4).some(angle=>{
            const next={x:x+Math.cos(angle),z:z+Math.sin(angle)};
            return !w.col.resolveCircle(next,.45,y,1.7) && w.terrain.heightAt(next.x,next.z)<y+.5;
          });
          expect(open,'No clear first step from '+p.pos.toArray()).toBe(true);
        }
      }finally{cleanup(w,m);}
    }finally{Math.random=previous;}
  },60000);
}
