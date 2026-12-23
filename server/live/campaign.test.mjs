import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield,campaignRoutes} from './generated/field.mjs';
import {mission,conclude} from './campaign.mjs';
import {Room} from './rules.mjs';

test('Riverline holds the bridge, awards reserves and carries them into the next deployment',()=>{
  const op=mission('riverline'),room=new Room();
  room.queue('front',op);
  const seats=['a','b'].map(id=>({id,ws:true,last:0}));
  const sim=battlefield(seats,true,op);
  try{
    const m=sim.match;
    assert.equal(sim.world().goal,'D');
    for(let t=0;t<361;t++)m.scenario.tick(1);
    const verdict=m.scenario.verdict();
    assert.equal(verdict.winner,0);
    conclude(room,{...verdict,reserve:160});
    assert.equal(room.next.title,'Push to the Depot');
    room.queue('front',room.next);
    assert.equal(room.state().next,undefined);
    assert.equal(room.op.chapter.reserves,40);
    assert.equal(room.op.chapter.supplies,100);
  }finally{sim.dispose();}
});

test('reject unknown campaigns and unavailable chapters',()=>{
  assert.equal(mission('bad'),undefined);
  assert.equal(mission('highpass',-1),undefined);
});

for(const route of campaignRoutes)for(const [index,step] of route.missions.entries()){
  test(route.name+' · '+step.title,()=>{
    const op=mission(route.id,index,15,100);
    const seats=Array.from({length:8},(_,i)=>({id:'p'+i,ws:true,last:0,setup:{cls:i%2?'medic':'leader',squad:i%2}}));
    const sim=battlefield(seats,true,op);
    try{
      const m=sim.match,side=step.side;
      for(let tick=1;tick<=45;tick++)sim.step(tick);
      const frame=JSON.parse(JSON.stringify(sim.world()));
      assert.equal(frame.op.title,step.title);
      if(route.id==='sanctuary-assault'){
        assert.ok(frame.reach);
        assert.ok(m.colossus.assault);
        assert.equal(m.battle.flagship,true);
      }else assert.ok(frame.status.includes(m.scenario.goalLines(side)[0]));
      assert.equal(m.opts.playerTeam,side);
      assert.equal(m.battle.mode,op.mode);
      assert.ok(m.teams[1-side].some(s=>s.state==='alive'),'opposing force unavailable');
      for(const [i,row] of sim.view().slice(0,8).entries()){
        assert.equal(row[0],seats[i].id);
        assert.equal(row[4],side);
        assert.equal(row[10],'alive');
        assert.equal(row[13],seats[i].setup.cls);
      }
      for(const won of [false,true]){
        const room=new Room();
        room.queue('front',op);
        conclude(room,{winner:won?side:1-side,reserve:80,reason:'result'});
        const next=won?step.win:step.loss;
        assert.equal(room.winner,won?0:1);
        assert.equal(room.state().next,route.missions[next]?.title);
        if(next>=0)assert.deepEqual(room.next.chapter,{id:route.id,index:next,reserves:20,supplies:won?200:0});
      }
      // Finish via the shared scenario clock and use the resulting branch to create another match.
      m.time=m.duration;
      sim.step(46);
      assert.ok(sim.over);
      const resolved=new Room();
      resolved.queue('front',op);
      conclude(resolved,{winner:sim.winner,reason:m.endReason,reserve:m.tickets[side]});
      assert.ok(resolved.state().reason);
      if(resolved.next&&index===0&&route.id!=='sanctuary-assault'){
        const next=battlefield(seats,true,resolved.next);
        try{
          const follow=next.match,config=follow.opts.scenario;
          assert.equal(next.world().op.title,resolved.next.title);
          assert.equal(config.playerTeam,resolved.next.side);
          const baseline=mission(route.id,resolved.next.chapter.index);
          const clean=battlefield(seats,true,baseline);
          try{
            const t=config.playerTeam;
            assert.equal(config.tickets[t],clean.match.opts.scenario.tickets[t]+resolved.next.chapter.reserves);
            assert.equal(config.supplies[t],clean.match.opts.scenario.supplies[t]+resolved.next.chapter.supplies);
          }finally{clean.dispose();}
        }finally{next.dispose();}
      }
    }finally{sim.dispose();}
  });
}

