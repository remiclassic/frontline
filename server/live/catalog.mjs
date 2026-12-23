// Build the worker first. Run with node --expose-gc server/live/catalog.mjs
// Optional positional arguments restrict the check to selected battlefield IDs.
import assert from 'node:assert/strict';
import {allowed,battlefield} from './generated/field.mjs';

const requested=process.argv.slice(2);
const maps=requested.length?requested:Object.keys(allowed);
const modes=new Set();
let count=0,peak=0,chains=0,expiries=0,freeplay=0,worksites=0;
const skipped=[];
for(const map of maps){
  assert.ok(Object.hasOwn(allowed,map)&&allowed[map].length,'Unsupported map '+map);
  for(const mode of allowed[map]){
    const people=['left','right'].map(id=>({id,ws:true,last:0,setup:{cls:'medic',squad:1}}));
    const sim=battlefield(people,true,{map,mode,seed:435});
    try{
      for(let tick=1;tick<=6;tick++)sim.step(tick);
      const frame=JSON.parse(JSON.stringify({world:sim.world(),players:sim.view()}));
      const {world:w,players}=frame;
      assert.equal(w.op.map,map);
      assert.equal(w.op.mode,mode);
      assert.equal(sim.match.battle.mode,mode);
      assert.equal(w.size,people.length);
      assert.equal(w.flags.length,sim.match.objectives.length);
      assert.equal(w.vehicles.length,sim.match.vehicles.length);
      assert.equal(players.length,sim.match.soldiers.length);
      for(const [i,p] of people.entries()){
        assert.equal(players[i][0],p.id);
        assert.equal(players[i][10],'alive');
        for(const j of [1,2,8])assert.ok(Number.isFinite(players[i][j]));
      }
      const m=sim.match,[a,b]=m.teams[0];
      // Accelerate uncontested capture clocks after the normal startup checks.
      // Use real rules and colliders, skipping travel and isolating the two seats from AI.
      if(['aas','raas','frontlines','invasion','siege','crowns','conquest','skirmish','koth','caches','skyfall','mechcontrol','breakthrough','duel'].includes(mode)){
        for(const s of m.soldiers)if(s!==a&&s!==b)s.state='dead';
        if(mode==='siege')for(const section of m.dyn.sections)if(section.kind==='gate')m.dyn.setStage(m.col,section,3);
        for(let j=0;j<m.objectives.length;j++){
          if(m.colossus){
            const next=m.objectives.find(o=>o.owner!==0);
            if(!next)break;
            const u=m.colossus.units[0];
            u.active=true;u.pos.set(next.def.x,m.terrain.heightAt(next.def.x,next.def.z),next.def.z);
            const work={C:'bridge',D:'city',E:'lift',F:'gate'}[next.def.id];
            if(work==='lift')u.lifted=true;
            else if(work)m.dyn.reach.open(work);
          }
          const o=m.objectives.find(o=>o.owner!==0&&m.mode.canCapture(m,o,0));
          if(!o)break;
          for(const s of [a,b])s.pos.set(o.def.x,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
          if(mode==='caches')m.mode.tick(m,6);
          for(let k=0;k<120&&o.owner!==0;k++){m.updateObjectives(1);m.mode.tick(m,1);}
          assert.equal(o.owner,0,'Locked '+map+'/'+mode+'/'+o.def.id);
          const capture=sim.world().flags[o.idx];
          assert.equal(capture[0],0);
          if(mode==='crowns')assert.equal(capture[9],1);
        }
        assert.ok(m.objectives.every(o=>o.owner===0),'incomplete chain');
        if(mode==='mechcontrol'){
          m.mode.tick(m,m.ticketsStart);
          assert.equal(m.mode.verdict(m)?.winner,0);
        }
        if(['frontlines','invasion','siege','crowns','breakthrough','duel'].includes(mode))assert.equal(m.mode.verdict(m)?.winner,0);
        chains++;
      }
      if(mode==='sandbox'){
        m.time=m.duration+1;
        assert.equal(m.mode.verdict(m),null);
        freeplay++;
      }
      if(mode==='tdm'){
        const enemy=m.teams[1][0],reserve=m.tickets[1];
        for(let i=0;i<=reserve&&!m.mode.verdict(m);i++){
          enemy.state='dead';m.spawn(enemy,'hq');
        }
        assert.equal(m.mode.verdict(m)?.winner,0);
        chains++;
      }
      if(mode==='mechclash'){
        for(let i=0;i<m.ticketsStart;i++){
          if(!a.vehicle){a.respawnT=0;m.deployPlayer('hq');}
          assert.ok(a.vehicle?.mech);
          m.damageVehicle(a.vehicle,a.vehicle.spec.hp*2,null);
        }
        assert.equal(m.mode.verdict(m)?.winner,1);
        chains++;
      }
      if(mode==='territory'){
        for(const s of m.soldiers)if(s!==a&&s!==b)s.state='dead';
        const n=m.territory.own.length;
        for(let i=0;i<2*n&&!m.mode.verdict(m);i++){
          const {x,z}=m.mode.focus(m,0);
          for(const s of [a,b])s.pos.set(x,m.terrain.heightAt(x,z),z);
          for(let j=0;j<50;j++)m.mode.tick(m,.5);
        }
        assert.equal(m.mode.verdict(m)?.winner,0);
        assert.deepEqual(sim.world().cells,Array.from(m.territory.own));
        chains++;
      }
      if(mode==='survival'&&!m.survival){
        // Expedition maps replace the wave rules. Verify their deadline separately.
        assert.equal(m.mode.verdict(m),null);
        m.time=m.duration;
        assert.equal(m.mode.verdict(m)?.winner,1);
        expiries++;
        m.time=.2;
        const p=m.player;
        const visit=({x,z},dt=3.1)=>{
          p.pos.set(x,m.terrain.heightAt(x,z),z);m.mode.tick(m,dt);
        };
        if(map==='reedlight'){
          visit(m.objectives[1].def);
          visit(m.objectives[0].def);
        }else if(['whirlpool','farlantern'].includes(map)){
          const boat=m.vehicles.find(v=>v.type==='boat'&&v.team===0&&!v.seats[0]);
          assert.ok(boat&&m.enterVehicle(p,boat));
          boat.speed=0;
          for(let j=0;j<4;j++){
            const {x,z}=m.objectives[j+(map==='farlantern'?1:0)].def;
            boat.pos.set(x,0,z);m.mode.tick(m,4);
            if(map==='farlantern'){boat.pos.set(-35,0,35);m.mode.tick(m,.1);}
          }
          if(map==='whirlpool'){boat.pos.set(-370,0,-20);m.mode.tick(m,.1);}
        }else{
          for(let j=0;j<100&&!m.mode.verdict(m);j++){
            const goal=m.mode.focus(m,0,p);
            const calf=sim.world().expedition?.calf;
            if(calf?.leg===3){
              const dx=goal.x-calf.x,dz=goal.z-calf.z;
              const k=Math.min(1,18/Math.hypot(dx,dz));
              visit({x:calf.x+k*dx,z:calf.z+k*dz});
            }else if(map==='ledger'&&j===2){
              p.pos.set(41,4,4);m.mode.tick(m,.2);
            }else visit(goal);
          }
        }
        assert.equal(m.mode.verdict(m)?.winner,0,m.mode.status(m,0));
        chains++;
      }
      if(mode==='survival'&&m.survival){
        const sv=m.survival;
        for(let i=0;i<=sv.waves+1&&!m.mode.verdict(m);i++){
          for(const s of sv.pending)s.state='alive';
          m.mode.tick(m,.1);
          for(const s of m.teams[1])s.state='dead';
          m.mode.tick(m,30);
        }
        assert.equal(m.mode.verdict(m)?.winner,0);
        chains++;
      }
      if(mode==='convoy'){
        const c=m.convoy;
        assert.ok(c?.truck);
        for(const s of m.soldiers)if(s!==a&&s!==b)s.state='dead';
        m.mode.tick(m,0); // Snap the truck to its route after collision resolution.
        for(let j=0;j<1800&&c.dist<c.total-.5;j++){
          for(const s of [a,b])s.pos.copy(c.truck.pos);
          m.mode.tick(m,1);
          if(c.state==='waiting'&&map==='cinder'){
            const valve=m.mode.focus(m,0,a);
            a.pos.set(valve.x,m.terrain.heightAt(valve.x,valve.z),valve.z);
            m.mode.tick(m,2);
          }
        }
        assert.equal(m.mode.verdict(m)?.winner,0,JSON.stringify([a.pos,a.team,m.soldiers.includes(a),c.state,c.dist,c.total,a.state,b.state,c.truck.alive,c.truck.pos,c.path.slice(0,4)]));
        assert.ok(sim.world().markers.some(q=>q.kind==='convoy'));
        chains++;
      }
      if(mode===allowed[map].find(k=>['conquest','aas','invasion','koth','siege','sandbox','tdm'].includes(k))){
        const truck=m.supplyTruck(0,a.pos.x,a.pos.z,1,4000);
        if(truck){
          let placed=false;
          for(let j=0;j<256&&!placed;j++){
            const x=(j%16-8)*12,z=(Math.floor(j/16)-8)*12;
            a.pos.set(x,m.terrain.heightAt(x,z),z);a.yaw=0;
            truck.pos.set(x+12,m.terrain.heightAt(x+12,z),z);truck.speed=0;
            if(m.campPlan(a).err)continue;
            assert.equal(m.buildFob(a),'');
            const f=m.fobs.at(-1);
            assert.ok(sim.world().field.camps.some(c=>c.id===f.id));
            m.destroyFob(f,null,true);
            assert.ok(!sim.world().field.camps.some(c=>c.id===f.id));
            placed=true;worksites++;
          }
          if(!placed)skipped.push(map);
        }
      }
      peak=Math.max(peak,process.memoryUsage().rss);
      modes.add(mode);count++;
    }catch(e){
      console.error('Startup failed',map,mode);
      throw e;
    }finally{sim.dispose();}
    global.gc?.();
  }
}
console.log({maps:maps.length,modes:modes.size,combinations:count,chains,expiries,freeplay,worksites,skipped,peakMiB:Math.round(peak/1048576)});
