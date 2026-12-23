import { expect, test } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import { BIG_VALLEY } from '../src/world/BigValley';
import { seed, world } from './harness';

test('mixed pine heights, open glades and dense stands coexist across Big Valley',()=>{
  const w=world(BIG_VALLEY.id,BIG_VALLEY,true);
  seed(3731);
  const m=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  try{
    const v=m.hunt!.valley!,trees=[...v.trees.values()];
    // A dense cell averages under six metres between trunks, with touching crowns.
    const cells=new Uint16Array(25*25);
    for(const {pos} of trees)cells[Math.floor((pos.x+400)/32)*25+Math.floor((pos.z+400)/32)]++;
    const dense=cells.filter(n=>n>=31).length;
    const glades=cells.filter(n=>n<=2).length;
    const small=trees.filter(t=>t.height<.9).length,tall=trees.filter(t=>t.height>1.65).length;
    expect(dense).toBeGreaterThan(70);
    expect(glades).toBeGreaterThan(25);
    expect(small).toBeGreaterThan(250);
    expect(tall).toBeGreaterThan(250);
    expect(trees.length).toBeGreaterThan(9000);
    expect(trees.length).toBeLessThan(19000);
    // A hunter on the same line is safe past a sapling but within a tall pine's reach.
    m.deployPlayer('hq');
    for(const t of [trees.find(t=>t.height<.85)!,trees.find(t=>t.height>1.7)!]){
      v.clearTrees(t.pos,0);
      for(const other of v.fallen)if(other!==t)other.hit=true;
      m.player.pos.copy(t.pos);m.player.pos.z-=15;
      const hp=m.player.hp;
      v.update(.85);
      expect(m.player.hp<hp).toBe(t.height>1);
    }
  }finally{m.disposeBattleObjects();}
});
