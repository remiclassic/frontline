import { expect,test } from 'vitest';
import { cleanup,match,world,seed } from './harness';
import { stepFleet } from '../src/world/atlas/Fleet';
import { moveOnFoot } from '../src/sim/VehicleContact';

test('both market gangways reach the flagship and outer decks support riders through a tide',()=>{
  seed(44);
  const w=world('lanternfleet'),m=match(w,{mode:'conquest',vehicles:true});
  try{
    for(const s of [-1,1]){
      const p=m.player.pos;
      p.set(82*s,2.06,67);
      for(let i=0;i<325;i++){
        moveOnFoot(m,-.25*s,0,1.76);
        p.y=m.groundAt(p.x,p.z,p.y);
      }
      expect(Math.abs(p.x)).toBeLessThan(3);
      expect(p.y).toBeCloseTo(2.04,2);
      let deck=2.04;
      for(let j=0;j<40;j++){
        deck=w.col.groundTop(6.42*s,84-j*.57,deck);
        expect(deck).toBeCloseTo(2.04+.278*(j+1),3);
      }
      expect(w.col.groundTop(0,58.4,deck)).toBeCloseTo(13.16,2);
      let berth=0;
      for(let j=9;j>=0;j--){
        berth=w.col.groundTop(s*17,86.84+j*.68,berth);
        expect(berth).toBeCloseTo(2.04-.18*(j+1),2);
      }
    }
    const boats=m.vehicles.filter(v=>v.type==='boat');
    for(const [x,start] of [[-55,86.88],[86,70.88]]){
      let floor=0;
      for(let j=10;j>=0;j--){
        floor=w.col.groundTop(x,start+j*.76,floor);
        expect(floor).toBeCloseTo(2.06-j*.215,3);
      }
    }
    expect(boats.some(v=>v.team===0)).toBe(true);
    expect(boats.some(v=>v.team===1)).toBe(true);
    const decks=w.col.all.filter(c=>c.hx===6&&c.hz===15&&c.z>130);
    expect(decks).toHaveLength(45);
    let y=decks[0].y1;
    for(let i=1;i<=1300;i++){
      stepFleet(w.col,i/10);
      y=w.col.groundTop(decks[0].x,decks[0].z,y);
      expect(y).toBeCloseTo(decks[0].y1,4);
    }
  }finally{cleanup(w,m);}
},60000);
