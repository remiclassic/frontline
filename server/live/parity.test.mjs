import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {squadFrame} from './rules.mjs';

function match(classes,run,squads=[],abilities,map='valley'){
  const seats=classes.map((cls,i)=>({id:'seat'+i,ws:true,last:0,setup:{cls,squad:squads[i]??0,abilities}}));
  const sim=battlefield(seats,true,{map,mode:'conquest',seed:35});
  let tick=0;
  const step=(buttons=0,edges=0,held=0,i=1,yaw=0)=>{
    seats[i].controls=[held,edges,buttons,yaw,0,0,0,0];
    seats[i].last=++tick;
    sim.step(tick);
  };
  const m=sim.match;
  try{run({sim,m,seats,step,allies:m.teams[0].slice(0,seats.length)});}
  finally{sim.dispose();}
}

test('reserved Captain keeps health and position without replaying controls',()=>match(['medic','leader'],({m,seats,step,allies:[a]})=>{
  step();
  a.hp=55;a.lastHurtT=m.time;
  const start=a.pos.clone(),p=seats[0];
  p.controls=[1,1,1,0,0,0,0,0];p.ws=null;p.reserved=true;
  for(let i=0;i<20;i++)step();
  assert.equal(p.controls,undefined);
  assert.equal(a.state,'alive');
  assert.ok(a.pos.distanceTo(start)<.2);
  p.ws=true;step();
  assert.equal(a.hp,55);
  p.ws=null;p.reserved=false;step();
  assert.equal(a.state,'dead');
}));

for(const id of ['bramble','echo','mending','roots','spring','veil','grapple','sentry','bulwark','rally','recall','tracker','jammer','cache']){
  test('saved second-seat ability — '+id,()=>match(['rifleman','engineer'],({m,sim,step,allies:[a,b]})=>{
    const at=(s,x,z)=>s.pos.set(x,m.terrain.heightAt(x,z),z);
    at(b,-120,-105);at(a,-118,-105);
    a.hp=52;a.lastHurtT=m.time;a.spawnT=b.spawnT=-100;
    if(['jammer','roots','echo'].includes(id)){
      const e=m.teams[1][0];e.ai=null;e.state='alive';at(e,-120,-112);
    }
    step();
    step(8192<<6);
    const use=m.liveSkills.get(b).powers[id];
    assert.ok(use,sim.world().panels[1].notice);
    assert.equal(use.owner,b);
    const wire=JSON.parse(JSON.stringify(sim.world().field));
    const remote=wire.casts.find(c=>c.index===m.soldiers.indexOf(b));
    assert.ok(remote);
    assert.equal(remote.powers.some(p=>p.key===id),use.until>m.time);
    assert.equal(m.liveSkills.get(a).powers[id],undefined);
    if(id==='bulwark'){
      a.spawnShield=0;
      const before=a.hp;
      m.damage(a,20,null);
      assert.equal(a.hp,before-10);
      assert.equal(use.shield,50);
      step(8192<<6,0,0,0);
      const other=m.liveSkills.get(a).powers.bulwark;
      const hp=a.hp;
      m.damage(a,20,null);assert.equal(a.hp,hp-10);
      assert.equal(use.shield+other.shield,100);
    }
    step(8192<<6);
    assert.equal(m.liveSkills.get(b).powers[id],use);
  },[],[id,id==='veil'?'echo':'veil']));
}

const signature=8192<<8;
for(const terrain of (process.env.FRONTLINE_SIGNATURE_MAPS??'valley').split(','))
for(const cls of ['leader','medic','support','engineer','crewman','marksman','rifleman','scout']){
  test('second seat signature and cooldown — '+cls+' on '+terrain,()=>match(['rifleman',cls],({m,sim,step,allies:[a,b]})=>{
    a.pos.copy(b.pos);a.pos.x+=1.5;
    a.hp=44;a.bleed=1;a.bandages=0;a.grenades=0;a.suppress=.8;
    const bag=b.slots.find(s=>s.def.kind==='sandbag');
    if(cls==='engineer'){assert.ok(bag);bag.ammo--;}
    if(cls==='crewman'){a.state='down';a.downT=30;a.stabT=-99;}
    if(cls==='marksman'){
      const e=m.teams[1][0];e.ai=null;e.pos.copy(b.pos);e.pos.z-=4;e.state='alive';
    }
    step(signature);
    const skill=m.liveSkills.get(b).signature;
    assert.equal(skill?.id,cls,sim.world().panels[1].notice);
    assert.equal(m.liveSkills.get(a).signature,undefined);
    if(cls==='medic'){assert.ok(a.hp>44);assert.ok(b.medSupply<100);}
    if(cls==='support')assert.ok(a.bandages>0);
    if(cls==='engineer')assert.equal(bag.ammo,bag.def.mag);
    if(cls==='crewman')assert.ok(a.stabT>0);
    if(cls==='marksman')assert.ok(sim.world().field.marks.some(q=>q.label==='Contact'));
    if(cls==='leader'){
      assert.equal(a.suppress,0);
      m.suppressSoldier(a,.6);assert.equal(a.suppress,.3);
    }
    step(signature);
    assert.equal(m.liveSkills.get(b).signature,skill);
    assert.match(sim.world().panels[1].notice,/Ready in/);
  },[],undefined,terrain));
}

test('independent rally ownership, spawn lists, cooldown and respawn use',()=>match(
  ['leader','leader','rifleman','rifleman'],({sim,m,step,allies:[a,b,c,d]})=>{
    c.pos.copy(a.pos);c.pos.x+=2;d.pos.copy(b.pos);d.pos.x+=2;
    const view=i=>JSON.parse(JSON.stringify(squadFrame({world:sim.world()},i))).world;
    const rally=8192<<3;
    step(rally);
    assert.ok(view(1).field.rally);
    assert.equal(view(0).field.rally,null);
    assert.ok(!view(0).spawns.some(p=>p.kind==='rally'));
    assert.equal(view(0).field.rallyCd,0);
    step(rally,0,0,0);
    const own=view(0).field.rally,other=view(1).field.rally;
    assert.notEqual(own.id,other.id);
    assert.ok(view(1).field.rallyCd<view(0).field.rallyCd);
    const index=view(1).spawns.findIndex(p=>p.kind==='rally');
    assert.ok(index>=0);
    b.state='dead';b.respawnT=0;step((index+1)<<8);
    assert.equal(view(1).field.rally.uses,other.uses-1);
    assert.equal(view(0).field.rally.uses,own.uses);
    assert.ok(!('deployments' in view(0)));
  },[0,1,0,1]));

test('drag, carry, release, stabilise, revive and dress through second-seat controls',()=>{
  match(['rifleman','medic','support'],({m,sim,step,allies:[patient,medic,helper]})=>{
    const face=by=>{patient.pos.copy(by.pos);patient.pos.z-=1.6;};
    face(helper);patient.state='down';patient.downT=40;patient.stabT=-99;
    step(0,1<<13,0,2);
    assert.equal(sim.world().field.care[2][6],0);
    step(0,1<<11,0,2);assert.ok(helper.carrying);
    step(0,1<<13,0,2);assert.equal(patient.draggedBy,null);
    face(helper);
    const stock=helper.bandages;
    for(let i=0;i<58;i++)step(0,0,1<<10,2);
    assert.equal(helper.bandages,stock-1);assert.ok(patient.stabT>m.time);
    face(medic);
    for(let i=0;i<20;i++)step(0,0,1<<10);
    const care=sim.world().field.care[0];
    assert.ok(care[9]>0);assert.equal(care[10],1);
    for(let i=0;i<32;i++)step(0,0,1<<10);
    assert.equal(patient.state,'alive');
    patient.bleed=1;face(medic);
    for(let i=0;i<100;i++)step(0,0,1<<17);
    assert.equal(patient.bleed,0);
  });
});

test('slow frames preserve held work without extending movement or allowing a single packet to remove a station',()=>{
  match(['engineer','medic'],({sim,m,seats,allies:[,b]})=>{
    b.pos.set(-120,m.terrain.heightAt(-120,-105),-105);
    const st=m.installStructure(0,'medstation',-120,-108,0);
    st.done=true;st.hp=st.maxHp;
    const transmit=(tick,key)=>{seats[1].last=tick;seats[1].controls=[0,0,key,0,0,0,0,0];};
    transmit(1,1<<25);
    for(let tick=1;tick<=45;tick++)sim.step(tick);
    assert.ok(m.built.includes(st));
    for(let tick=46;tick<=105;tick++){
      if((tick-46)%22===0)transmit(tick,1<<25);
      sim.step(tick);
    }
    assert.ok(!m.built.includes(st));
  });
});

const builds=['wall','barrier','crate','medstation','tower','repair','shelter','turret'];
for(const [n,kind] of builds.entries()){
  test('second seat preview, rotate, confirm, complete, repair and remove — '+kind,()=>match(
    ['engineer','engineer'],({m,sim,step,allies:[a,b]})=>{
      const camp=m.installFob(0,-120,-120,0,500,100);
      const at=(s,x,z)=>s.pos.set(x,m.terrain.heightAt(x,z),z);
      at(b,-120,-105);at(a,-117,-105);
      const panel=()=>sim.world().panels[1];
      step(0,1<<29);
      assert.ok(panel().open);
      step(n>=6?8192<<(n-6):0,n<6?1<<(20+n):0);
      assert.equal(panel().kind,kind);
      step(4,1<<12);
      assert.equal(m.built.length,0);
      assert.equal(panel().yaw,Math.PI/4);
      assert.equal(panel().err,'');
      const budget=camp.supplies;
      step(4);step(1);
      const st=m.built[0];
      assert.equal(st?.kind,kind,panel().err);
      assert.ok(camp.supplies<budget);
      const paid=camp.supplies;
      step(4);assert.equal(camp.supplies,paid);
      assert.equal(m.built.length,1);
      step(0,1<<29);
      for(let i=0;i<180&&!st.done;i++)step();
      assert.ok(st.done);
      st.hp-=25;const hp=st.hp;
      step();assert.ok(st.hp>hp);
      assert.ok(sim.world().field.structures.some(q=>q.done&&q.id===st.id));
      if(kind==='shelter')assert.ok(sim.world().spawns.some(q=>q.key==='st'+st.id&&q.ok));
      if(kind==='medstation'||kind==='crate'){
        b.hp=60;b.bleed=1;b.bandages=0;
        const old=camp.ammo;
        m.structureTick();
        assert.ok(b.bandages>0);
        if(kind==='medstation'){assert.equal(b.bleed,0);assert.equal(b.hp,69);}
        else assert.ok(camp.ammo<old);
      }
      if(kind==='repair'){
        const truck=m.supplyTruck(0,b.pos.x,b.pos.z,0,2000);assert.ok(truck);
        at(truck,st.x+6,st.z);truck.speed=0;truck.hp=50;
        m.structureTick();
        assert.ok(truck.hp>50);
        assert.ok(sim.world().workEffects.some(q=>q[2]===-1));
      }
      if(kind==='turret'||kind==='tower'){
        const e=m.teams[1][0];e.state='alive';e.vehicle=null;e.spottedT=-100;st.scanT=0;
        at(e,st.x+12,st.z);
        const before=camp.ammo;
        m.structureTick();
        if(kind==='tower')assert.equal(e.spottedT,m.time);
        else{
          assert.equal(camp.ammo,before-1);
          assert.ok(sim.world().workEffects.some(q=>q[2]===st.id));
          camp.ammo=0;
          assert.notEqual(m.wardStatus(st),'Guarding');
        }
      }
      m.damageStructure(st,st.maxHp+1,null);
      assert.ok(!sim.world().field.structures.some(q=>q.id===st.id));
      m.destroyFob(camp,null,true);
      assert.equal(sim.world().field.camps.length,0);
    }));
}
test('second Captain casts a ward for both seats only on completion, respects cancellation and cooldown',()=>match(['leader','medic'],({sim,m,seats,allies:[a,b]})=>{
  let t=0;
  function input(n=0){
    seats[1].last=++t;
    seats[1].controls=[0,0,0,0,0,0,0,0,n];
    sim.step(t);
  }
  input();
  a.pos.copy(b.pos);a.pos.x+=2;
  input(41);
  assert.equal(sim.view()[1][30].duty.variant,'F');
  input(-1);
  assert.equal(b.duty,undefined);
  assert.equal(a.wardPoints,0);
  input(9);
  assert.ok(b.duty);
  for(let i=0;i<600&&b.duty;i++)input();
  assert.equal(a.wardPoints,15);
  assert.equal(b.wardPoints,15);
  const until=a.wardUntil;
  input(9);
  assert.equal(b.duty,undefined);
  assert.equal(a.wardUntil,until);
  assert.match(sim.view()[1][30].notice,/Ready in/);
}));
test('both seats complete all 19 field jobs and replicate each take',()=>{
  for(let job=1;job<=19;job++){
    const seats=['leader','medic'].map((cls,i)=>({id:'p'+i,ws:true,last:0,setup:{cls}}));
    const sim=battlefield(seats,true);
    try{
      const m=sim.match;
      for(const b of m.teams[1])b.ai=null;
      let started=false;
      for(let tick=1;tick<=800;tick++){
        seats.forEach((p,i)=>{
          p.last=tick;
          p.controls=[0,0,0,0,0,0,0,0,tick===3?job+32*i:0];
        });
        sim.step(tick);
        if(tick<3)continue;
        const [a,b]=sim.view().map(q=>q[30]);
        if(!a.duty){
          assert.ok(started&&a.notice&&b.notice,'job '+job);
          assert.notEqual(a.notice,'Stopped');
          assert.notEqual(b.notice,'Stopped');
          break;
        }
        started=true;
        assert.equal(a.duty.variant,'M');
        assert.equal(b.duty.variant,'F');
        assert.equal(a.duty.key,b.duty.key);
        assert.equal(a.duty.progress,b.duty.progress);
        assert.ok(tick<800);
      }
    }finally{sim.dispose();}
  }
});
