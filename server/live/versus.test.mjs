import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield,allowed} from './generated/field.mjs';
import {squadFrame,versusModes} from './rules.mjs';

const entries=Object.entries(allowed);
for(const mode of versusModes){
  const map=entries.find(([,modes])=>modes.includes(mode))[0];
  test('opposing squads on '+map+' / '+mode,()=>{
    const seats=Array.from({length:4},(_,i)=>({id:'seat'+i,ws:true,last:0,setup:{cls:'medic',squad:1}}));
    const sim=battlefield(seats,true,{map,mode,seed:32,versus:true});
    try{
      const m=sim.match;
      for(let tick=1;tick<=30;tick++){
        for(const seat of seats){
          seat.last=tick;seat.controls=[0,0,0,.33,.11,0,0,0];
        }
        sim.step(tick);
      }
      const state={players:sim.view(),world:sim.world()};
      assert.deepEqual(state.players.slice(0,4).map(q=>[q[0],q[4],q[16]]),[
        ['seat0',0,0],['seat1',0,0],['seat2',1,1],['seat3',1,1]]);
      assert.equal(m.battle.mode,mode);
      assert.ok(m.soldiers.slice(4).every(s=>!s.isPlayer));
      for(const team of [0,1]){
        const player=m.soldiers[team*2];
        assert.ok(player.isPlayer);
        assert.equal(player.state,'alive');
        if(!m.drop&&!player.vehicle)assert.ok(Math.abs(player.yaw-.33)<.01);
        const frame=JSON.parse(JSON.stringify(squadFrame(state,team)));
        const w=frame.world;
        assert.ok(!w.deployments);
        assert.ok(w.panels[team*2]);
        assert.equal(w.panels[2-team*2],null);
        assert.equal(w.orders[1-team],null);
        assert.ok(w.field.marks.every(mark=>mark.team===team));
        assert.equal(w.spawns.length,state.world.deployments[team].spawns.length);
        if(mode==='raas'||mode==='caches'){
          assert.equal(w.op.seed,1);
          m.objectives.forEach((o,i)=>{
            if(m.known(o,team))assert.equal(w.flags[i][11],o.defIdx);
            else assert.deepEqual(w.flags[i],[-1,0,0,0,0,0,0,0,0,0,0,-1]);
          });
        }
      }
    }finally{sim.dispose();}
  });
}
test('reject unsupported opposing mission before terrain creation',()=>{
  assert.throws(()=>battlefield([{},{}],true,{map:'valley',mode:'survival',versus:true}),/Unsupported versus/);
});

test('odd split, reserved seats, opposing commands, substitutions and reconnect',()=>{
  const seats=Array.from({length:5},(_,i)=>({id:'seat'+i,ws:true,last:0}));
  const sim=battlefield(seats,true,{map:'valley',mode:'conquest',seed:36,versus:true});
  try{
    const m=sim.match;
    const [a,,,b]=m.soldiers;
    assert.deepEqual(m.soldiers.slice(0,5).map(s=>s.team),[0,0,0,1,1]);
    for(const s of m.soldiers.slice(5)){
      assert.equal(s.ai.reactMul,1);
      assert.equal(s.ai.aimMul,1);
    }
    for(const i of [0,3]){
      seats[i].controls=[0,0,(i?4:3)<<5,0,0,0,0,0];
      seats[i].last=1;
    }
    sim.step(1);
    const state={players:sim.view(),world:sim.world()};
    for(const team of [0,1]){
      const {world}=squadFrame(state,team);
      assert.ok(world.calls[team]);
      assert.equal(world.calls[1-team],'');
      assert.equal(world.orders[1-team],null);
      assert.ok(world.orders[team]);
    }
    b.hp=64;b.lastHurtT=m.time;
    seats[3].ws=null;seats[3].reserved=true;
    sim.step(2);
    assert.equal(b.ai,null);
    seats[3].ws=true;sim.step(3);
    assert.equal(b.hp,64);
    assert.equal(sim.view()[3][0],'seat3');
    seats[0].ws=null;seats[0].reserved=false;
    for(let tick=4;tick<60;tick++)sim.step(tick);
    assert.ok(a.ai);
    assert.equal(a.isPlayer,false);
    assert.equal(sim.view()[0][0],'bot0');
    assert.ok(m.player.isPlayer);
    assert.ok(sim.world().panels[3]);
  }finally{sim.dispose();}
});
