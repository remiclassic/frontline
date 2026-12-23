import {Triangle,Vector3} from 'three/webgpu';
import {expect,it} from 'vitest';
import {Duel} from '../src/dev/IronwildDuel';

const dt=1/60;
function start(mode='trainer',shield='kite'){
 const d=new Duel(shield,mode,135);
 for(let i=0;i<92;i++)d.step(dt);
 expect(d.match.phase).toBe('fight');
 return d;
}
it('lets the rival close, land hits, win and reset a real round',()=>{
 const d=start('rival');
 let damaged=false;
 for(let i=0;i<2400&&d.match.round===1;i++){
  d.step(dt);
  damaged ||= d.player.hp<100;
 }
 expect(damaged).toBe(true);
 expect(d.losses).toBe(1);
 expect(d.match.round).toBe(2);
 expect(d.player.hp).toBe(100);
 d.dispose();
},15000);
it('runs forward, strafes and dodges using arena stamina',()=>{
 const d=start();
 for(let i=0;i<20;i++)d.step(dt,{forward:1});
 expect(d.player.z).toBeLessThan(1);
 for(let i=0;i<12;i++)d.step(dt,{right:1});
 expect(d.player.x).toBeGreaterThan(.4);
 d.step(dt,{dodge:true,right:-1});
 expect(d.player.phase).toBe('dodge');
 expect(d.player.stamina).toBeLessThan(100);
 d.dispose();
});
it('blocks an incoming attack then lands a close bash',()=>{
 const d=start();
 for(let i=0;i<200&&!d.match.blocks;i++)d.step(dt,{guard:true});
 expect(d.match.blocks).toBe(1);
 expect(d.player.hp).toBe(100);
 for(let i=0;i<34&&d.distance>1.12;i++)d.step(dt,{guard:true,forward:1});
 expect(d.distance).toBeLessThan(1.32);
 d.step(dt,{guard:true,attack:true});
 expect(d.player.bashing).toBe(true);
 for(let i=0;i<30;i++)d.step(dt);
 expect(d.enemy.hp).toBeLessThan(100);
 d.dispose();
});
for(const shield of ['kite','buckler'])it('times a '+shield+' parry and follows up with a riposte',()=>{
 const d=start('trainer',shield);
 for(let i=0;i<200&&d.enemy.phase!=='release';i++)d.step(dt);
 d.step(dt,{parry:true});
 for(let i=0;i<14&&!d.match.parries;i++)d.step(dt);
 expect(d.match.parries).toBe(1);
 d.step(dt,{attack:true});
 expect(d.player.counter).toBe(true);
 expect(d.player.bashing).toBe(false);
 d.dispose();
});
it('buffers the three V4 strikes off held attack',()=>{
 const d=start();
 let peak=0;
 for(let i=0;i<120;i++){
  d.step(dt,{forward:i<27?1:0,held:i>18});
  peak=Math.max(peak,d.player.combo);
 }
 expect(peak).toBe(3);
 expect(d.enemy.hp).toBeLessThan(100);
 d.dispose();
});


it('keeps the ready point forward and above the sword hand',()=>{
 const d=start();
 const sword=d.hero.weapon;
 const tip=sword.position.clone().set(.158,.962,0).applyQuaternion(sword.quaternion);
 expect(tip.z).toBeLessThan(-.5);
 expect(tip.y).toBeGreaterThan(.35);
 d.dispose();
});
it('plays one finishing impact on contact and none on a missed chain',()=>{
 for(const advance of [true,false]){
  const d=start();
  if(!advance){d.player.z=7;d.enemy.z=-7}
  const impacts:string[]=[];
  let heavySwing=false;
  for(let i=0;i<120;i++){
   const events=d.step(dt,{forward:i<27?(advance?1:-1):0,held:i>18});
   for(const c of d.cues)if(c.kind==="swing"&&c.heavy)heavySwing=true;
   const contacts=d.cues.filter((c:{kind:string})=>c.kind!=='swing');
   expect(contacts.length).toBe(events.filter((e:{kind:string})=>['hit','break','block','parry'].includes(e.kind)).length);
   for(const c of contacts)impacts.push(c.kind);
  }
  expect(heavySwing).toBe(true);
  expect(impacts.filter(kind=>kind==='finish')).toHaveLength(advance?1:0);
  d.dispose();
 }
});
it('keeps both wrists continuous through contact and the finishing recovery',()=>{
 const d=new Duel('kite','trainer',135);
 for(let i=0;i<92;i++)d.step(dt);
 const wrists=d.hero.paws.map((paw:any)=>paw.mesh.quaternion.clone());
 let finished=false;
 for(let i=0;i<160;i++){
  d.step(dt,{forward:i<27?1:0,held:i>18&&i<103});
  if(d.player.combo===3&&d.player.phase==='release')finished=true;
  for(let j=0;j<2;j++){
   const rotation=d.hero.paws[j].mesh.quaternion;
   expect(wrists[j].angleTo(rotation)).toBeLessThan(.65);
   wrists[j].copy(rotation);
  }
 }
 expect(finished).toBe(true);
 d.dispose();
});
import {ShieldReplay} from '../src/dev/IronwildShieldReplay';

for(const shield of ['kite','buckler']){
 for(const mode of ['block','parry','bash']){
  it(shield+' '+mode+' flows into three landed cuts with a stable shield arm',()=>{
   const d=start('trainer',shield),review=new ShieldReplay(mode);
   const arm=d.hero.armU[0],paw=d.hero.paws[0].mesh;
   const shoulder=arm.quaternion.clone(),wrist=paw.quaternion.clone();
   const contacts:string[]=[];
   let counter=false;
   for(let i=0;i<244;i++){
    review.step(d);
    counter ||= !!d.player.counter;
    for(const c of d.cues)if(c.kind!=='swing')contacts.push(c.kind);
    expect(shoulder.angleTo(arm.quaternion)).toBeLessThan(.79);
    expect(wrist.angleTo(paw.quaternion)).toBeLessThan(.65);
    shoulder.copy(arm.quaternion);wrist.copy(paw.quaternion);
   }
   expect(contacts.slice(0,4)).toEqual([mode,'hit','hit','finish']);
   if(mode==='parry')expect(counter).toBe(true);
   expect(review.finisher).toBeGreaterThan(review.contact);
   d.dispose();
  });
 }
}
for(const shield of ['kite','buckler']){
 for(const mode of ['run','circle','brace','left','right']){
  it(shield+' '+mode+' lands a single return after defending',()=>{
   const d=start('trainer',shield),review=new ShieldReplay(mode);
   const evade=mode==='left'||mode==='right';
   let counter=false,hits=0,blocked=false;
   for(let i=0;i<170;i++){
    review.step(d);
    const p=d.player;
    blocked ||= d.cues.some((cue:any)=>cue.kind==='block');
    if(p.evadeCounter)counter=true;
    hits+=d.cues.filter((cue:any)=>cue.kind==='hit'&&cue.from===d.hero).length;
    if(p.phase==='dodge'){
     expect(d.hero.root.position.y).toBeLessThan(.101);
     for(const foot of d.hero.support)expect(foot.world.y).toBeLessThan(.13);
    }
   }
   expect(d.player.hp).toBe(100);
   expect(review.contact).toBeGreaterThan(0);
   expect(review.counter).toBeGreaterThan(review.contact);
   expect(blocked).toBe(!evade);
   expect(counter).toBe(evade);
   expect(hits).toBe(1);
   d.dispose();
  });
 }
}
for(const shield of ['kite','buckler']){
 for(const mode of ['hitguard','hitdodge','hitreturn','break']){
  it(shield+' '+mode+' respects stagger and recovers into the requested move',()=>{
   const d=start('trainer',shield),review=new ShieldReplay(mode);
   const damage:string[]=[],wrists=d.hero.paws.map((paw:any)=>paw.mesh.quaternion.clone());
   let next='',dropped=false;
   for(let i=0;i<188;i++){
    review.step(d);
    const p=d.player;
    for(const c of d.cues)if(c.kind==='hit'||c.kind==='break')damage.push(c.kind);
    if(i===review.contact){
     expect(p.phase).toBe('stagger');
     expect(p.hp).toBeLessThan(100);
     if(mode==='break')expect(p.stamina).toBe(0);
    }
    if(i===review.recovered)next=p.phase;
    if(p.phase==='stagger'){
     dropped ||= d.hero.pose.collapse>.8;
     for(let j=0;j<2;j++)expect(wrists[j].angleTo(d.hero.paws[j].mesh.quaternion)).toBeLessThan(.6);
    }
    for(let j=0;j<2;j++)wrists[j].copy(d.hero.paws[j].mesh.quaternion);
   }
   expect(review.recovered-review.contact).toBe(mode==='break'?44:14);
   expect(dropped).toBe(mode==='break');
   expect(next).toBe(({hitguard:'guard',hitdodge:'dodge',hitreturn:'windup',break:'idle'} as Record<string,string>)[mode]);
   expect(review.stable).toBeGreaterThanOrEqual(review.recovered);
   expect(damage).toEqual(mode==='break'?['break']:mode==='hitreturn'?['hit','hit']:['hit']);
   if(mode==='hitreturn')expect(d.enemy.hp).toBeLessThan(100);
   else expect(d.player.phase).toBe('guard');
   d.dispose();
  });
 }
}

for(const shield of ['kite','buckler']){
 it(shield+' recovers from a practice knockdown, blocks and returns a hit',()=>{
  const d=start('trainer',shield),review=new ShieldReplay('fall');
  let hp=0;
  for(let i=0;i<311;i++){
   review.step(d);
   if(i===review.contact)hp=d.player.hp;
   if(i===review.floor){
    expect(d.hero.hips.position.y).toBeLessThan(.19);
    expect(d.player.phase).toBe('stagger');
   }
   if(i===review.recovered)expect(d.player.phase).toBe('guard');
  }
  expect(review.contact).toBeGreaterThan(0);
  expect(review.floor).toBeGreaterThan(review.contact);
  expect(review.rise).toBeGreaterThan(review.floor);
  expect(review.recovered).toBeGreaterThan(review.rise);
  expect(review.blocked).toBeGreaterThan(review.recovered);
  expect(review.stable).toBeGreaterThan(review.blocked);
  expect(d.player.hp).toBe(hp);
  expect(d.enemy.hp).toBeLessThan(100);
  d.dispose();
 });
}

for(const action of ['guard','dodge','attack']){
 it('live overhead allows a buffered '+action+' after rising',()=>{
  const d=start();
  d.liveFalls=true;
  const f=d.player;
  for(let i=0;i<270&&!d.falls.has(f);i++)d.step(dt);
  expect(d.falls.has(f)).toBe(true);
  while(f.remaining>.27)d.step(dt);
  d.step(dt,{[action]:true,right:1});
  expect(f.phase).toBe('stagger');
  for(let i=0;i<25&&d.falls.has(f);i++)d.step(dt,{guard:action==='guard'});
  expect(f.phase).toBe(action==='attack'?'windup':action);
  if(action==='dodge')expect(f.dodgeX).toBeGreaterThan(.5);
  d.dispose();
 });
}
it('live bash floors the rival and follow-ups deal damage without restarting the fall',()=>{
 const d=start();
 d.liveFalls=true;
 for(let i=0;i<84;i++)d.step(dt,{forward:i<65?1:0,bash:i===66});
 expect(d.falls.has(d.enemy)).toBe(true);
 const hp=d.enemy.hp;
 for(let i=0;i<105;i++){
  const before=d.enemy.progress;
  d.step(dt,{held:i<55,forward:i<30?1:0});
  if(d.falls.has(d.enemy))expect(d.enemy.progress).toBeGreaterThanOrEqual(before);
 }
 expect(d.enemy.hp).toBeLessThan(hp);
 expect(d.falls.has(d.enemy)).toBe(false);
 d.dispose();
});

for(const mode of ['rabbitko','otterko']){
 it(mode+' releases equipment once, settles above the sand and resets',()=>{
  const d=start(),replay=new ShieldReplay(mode);
  const victim=mode==='rabbitko'?d.player:d.enemy;
  for(let i=0;i<68;i++)replay.step(d);
  let settled:any[]=[];
  for(let i=0;i<130;i++){
   replay.step(d);
   const ko=d.knockouts.get(victim);
   if(!ko)continue;
   expect(victim.hp).toBe(0);
   expect(ko.items.length).toBe(mode==='rabbitko'?2:1);
   for(const drop of ko.items){
    if(d.elapsed-ko.time>=drop.release)
     expect(drop.item.position.y).toBeGreaterThanOrEqual(drop.floor(drop.item.quaternion)-.00001);
   }
   if(i===119)settled=ko.items.map((drop:any)=>drop.item.position.clone());
   if(i===129)ko.items.forEach((drop:any,j:number)=>expect(drop.item.position.distanceTo(settled[j])).toBeLessThan(.001));
  }
  expect(replay.contact).toBeGreaterThan(0);
  expect(replay.settle).toBeGreaterThan(replay.release);
  expect(d.wins+d.losses).toBe(1);
  for(let i=0;i<40;i++)d.step(dt);
  expect(d.knockouts.size).toBe(0);
  expect(victim.hp).toBe(100);
  d.dispose();
 });
}

for(const actor of ['rabbit','otter'])for(const take of [1,2,3]){
 it(actor+' performs paired sword finisher '+take+' with one impact and one KO',()=>{
  const d=start(),review=new ShieldReplay(actor+take);
  const source=actor==='rabbit'?d.player:d.enemy;
  const target=actor==='rabbit'?d.enemy:d.player;
  let impacts=0,paired=0;
  for(let i=0;i<375&&review.end<0;i++){
   review.step(d);
   if(source.execution){
    const pair=source.execution;
    expect(pair.source).toBe(source);
    expect(pair.target).toBe(target);
    expect(pair.attack).toBe('Sword_Execution'+take);
    expect(target.execution).toBe(pair);
    expect(target.hp).toBe(1);
    if(pair.frame>6){
     expect(d.hero.protector.clip).toBe(actor==='rabbit'?pair.attack:pair.reaction);
     expect(d.rival.protector.clip).toBe(actor==='rabbit'?pair.reaction:pair.attack);
     paired++;
    }
    impacts+=d.cues.filter((c:any)=>c.kind==='finish').length;
   }
  }
  expect(paired).toBeGreaterThan(60);
  expect(impacts).toBe(1);
  expect(target.hp).toBe(0);
  expect(source.kos).toBe(1);
  expect(d.wins+d.losses).toBe(1);
  for(let i=0;i<110;i++)d.step(dt);
  expect(target.execution).toBeUndefined();
  expect(target.hp).toBe(100);
  d.dispose();
 });
}
for(const actor of ['rabbit','otter'])for(const take of [1,2,3]){
 it(actor+' finisher '+take+' aligns the grip, strike and planted stance',()=>{
  const d=start(),review=new ShieldReplay(actor+take);
  const r=actor==='rabbit'?d.hero:d.rival,v=actor==='rabbit'?d.rival:d.hero;
  const world=(o:any)=>o.getWorldPosition(r.root.position.clone());
  let checked=0;
  for(let i=0;i<360&&review.end<0;i++){
   review.step(d);
   const e=d.player.execution;
   if(!e||!e.source.execution)continue;
   if(take===3?!(e.frame>=59&&e.frame<59.5)&&(e.frame<63||e.frame>94):review.contact!==i)continue;
   checked++;
   const h=world(r.weapon);
   expect(h.distanceTo(world(r.paws[1].mesh))).toBeLessThan(.025);
   // A centreline-to-bone check would reward running the sword
   // through the coat. Check the bevel against the posed triangle.
   const surface=d.fit.surface;
   if(take!==3||e.frame<59.5){
    expect(surface.touch).toBeTruthy();
    // Independently locate the nearest triangle on the rendered victim.
    const tri=new Triangle(),closest=new Vector3();
    let distance=Infinity;
    for(const part of [v.spine.children[0],v.head,...v.armU,...v.armL,...v.legU,...v.legL,...v.boot,...v.paws.map(p=>p.mesh)]){
     const geo=part.geometry;
     const pos=geo.attributes.position,index=geo.index;
     const point=part.worldToLocal(surface.touch.clone());
     for(let n=0;n<(index?.count??pos.count);n+=3){
      if(part.isSkinnedMesh){
       part.getVertexPosition(index?index.getX(n):n,tri.a);
       part.getVertexPosition(index?index.getX(n+1):n+1,tri.b);
       part.getVertexPosition(index?index.getX(n+2):n+2,tri.c);
      }else{
      tri.a.fromBufferAttribute(pos,index?index.getX(n):n);
      tri.b.fromBufferAttribute(pos,index?index.getX(n+1):n+1);
      tri.c.fromBufferAttribute(pos,index?index.getX(n+2):n+2);
      }
      tri.closestPointToPoint(point,closest);
      distance=Math.min(distance,closest.distanceTo(point));
     }
    }
    expect(distance).toBeLessThan(.001);
    expect(d.cues.some((c:any)=>c.contactPoint?.distanceTo(surface.touch)<.001)).toBe(true);
    const p=r.weapon.worldToLocal(surface.touch.clone());
    expect(Math.abs(p.z)).toBeLessThan(.002);
    const edge=surface.edge;
    const radius=Math.hypot(p.x,p.y+surface.pivot);
    const j=edge.findIndex(([length]:number[])=>length>=radius-.00001);
    expect(j).toBeGreaterThan(0);
    const [,x,y]=edge[j-1],[,u,vv]=edge[j];
    const gap=Math.abs((p.x-x)*(vv-y)-(p.y+surface.pivot-y)*(u-x))/Math.hypot(u-x,vv-y);
    expect(gap).toBeLessThan(.004);
   }
   if(take===3){
    const toward=world(v.hips).sub(world(r.hips)).setY(0).normalize();
    const look=toward.clone().set(0,0,-1).applyQuaternion(r.head.getWorldQuaternion(r.head.quaternion.clone()));
    expect(look.dot(toward)).toBeGreaterThan(.45);
    for(const boot of r.boot)expect(Math.abs(world(boot).y)).toBeLessThan(.045);
   }
  }
  expect(checked).toBeGreaterThan(0);
  d.dispose();
 });
}
for(const actor of ['rabbit','otter'])for(const take of [1,2,3]){
 it(actor+' '+take+' separates execution accents and keeps the otter elbow clear',()=>{
  const d=start(),review=new ShieldReplay(actor+take);
  const sounds:string[]=[];
  for(let i=0;i<375&&review.end<0;i++){
   review.step(d);
   for(const cue of d.cues)if(cue.take)sounds.push(cue.kind);
   if(review.contact===i){
    const r=d.rival;
    const elbow=r.spine.worldToLocal(r.armL[0].getWorldPosition(r.root.position.clone()));
    expect(r.armU[0].visible&&r.armL[0].visible).toBe(true);
    expect(elbow.x<-.16||elbow.z<-.19).toBe(true);
   }
  }
  expect(sounds).toEqual(take===3?['swing','finish','land','swing','drive']:['swing','finish','land']);
  d.dispose();
 });
}
for(const take of [1,2,3]){
 it('keeps both otter paws on the longsword throughout take '+take+' and recovery',()=>{
  const d=start(),review=new ShieldReplay('otter'+take),r=d.rival;
  const blade=r.weapon.quaternion.clone();
  for(let i=0;i<370;i++){
   review.step(d);
   if(i>=76){
    for(let j=0;j<2;j++){
     const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone());
     const grip=r.weapon.localToWorld(r.root.position.clone().set(0,j?0:-.144,0));
     expect(palm.distanceTo(grip)).toBeLessThan(.01);
    }
    const elbow=r.spine.worldToLocal(r.armL[0].getWorldPosition(r.root.position.clone()));
    expect(Math.hypot(elbow.x,elbow.z)).toBeGreaterThan(.2);
    expect(blade.angleTo(r.weapon.quaternion)).toBeLessThan(.31);
   }
   blade.copy(r.weapon.quaternion);
   if(review.end>=0&&i>review.end+23)break;
  }
  expect(review.end).toBeGreaterThan(0);
  d.dispose();
 });
}
for(const mode of ['cut','reverse','chop','point','bind','turn','slip','stepout']){
 it('otter '+mode+' maintains both grips and resolves the expected contact',()=>{
  const d=start(),review=new ShieldReplay(mode),r=d.rival;
  const expected=({bind:'block',turn:'parry',slip:'evade',stepout:'evade'} as Record<string,string>)[mode]||'hit';
  for(let i=0;i<143;i++){
   review.step(d);
   for(let j=0;j<2;j++){
    const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone());
    const grip=r.weapon.localToWorld(r.root.position.clone().set(0,j?0:-.144,0));
    expect(palm.distanceTo(grip)).toBeLessThan(.01);
   }
   if(i===review.contact){
    if(expected==='hit'){
     expect(d.player.hp).toBeLessThan(100);
     expect(r.support[0].planted).toBe(true);
    }else if(expected==='evade'){
     expect(d.enemy.evadeWindow).toBeGreaterThan(0);
     expect(r.root.position.y).toBeLessThan(.1);
    }else expect(d.enemy.impact?.kind).toBe(expected);
   }
  }
  expect(review.contact).toBeGreaterThan(review.entry);
  expect(d.enemy.hp).toBe(100);
  d.dispose();
 });
}
for(const mode of ['chain','catchcut','riposte','leftcut','rightcut']){
 it('otter links '+mode+' with both palms attached and a planted contact',()=>{
  const d=start(),review=new ShieldReplay(mode),r=d.rival;
  for(let i=0;i<(mode==='chain'?241:183);i++){
   review.step(d);
   for(let j=0;j<2;j++){
    const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone());
    const socket=r.weapon.localToWorld(r.root.position.clone().set(0,j?0:-.144,0));
    expect(palm.distanceTo(socket)).toBeLessThan(.01);
   }
   if(i===review.end||i===review.second){
    expect(r.support[0].planted).toBe(true);
    expect(d.player.hp).toBeLessThan(100);
   }
  }
  expect(review.contact).toBeGreaterThan(review.entry);
  expect(review.counter).toBeGreaterThan(review.contact);
  expect(review.end).toBeGreaterThan(review.counter);
  if(mode==='chain'){
   expect(review.second).toBeGreaterThan(review.counter);
   expect(review.end).toBeGreaterThan(review.second);
  }
  expect(d.enemy.hp).toBe(100);
  d.dispose();
 });
}
for(const mode of ['wound','recoil','shatter']){
 it('otter recovers from '+mode+' with both hands on the hilt',()=>{
  const d=start(),review=new ShieldReplay(mode),r=d.rival;
  for(let i=0;i<(mode==='shatter'?291:183);i++){
   review.step(d);
   if(i===review.contact){
    expect(d.enemy.phase).toBe('stagger');
    expect(d.enemy.impact?.kind).toBe(mode==='wound'?'hit':mode==='recoil'?'recoil':'break');
   }
   for(let j=0;j<2;j++){
    const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone());
    const grip=r.weapon.localToWorld(r.root.position.clone().set(0,j?0:-.144,0));
    expect(palm.distanceTo(grip)).toBeLessThan(.01);
   }
   if(i===review.counter)expect(r.support.every((foot:{planted:boolean})=>foot.planted)).toBe(true);
   if(i===review.end)expect(r.support[0].planted).toBe(true);
  }
  expect(review.contact).toBeGreaterThan(0);
  if(mode==='shatter'){
   expect(review.floor).toBeGreaterThan(review.contact);
   expect(review.rise).toBeGreaterThan(review.floor);
   expect(review.recovered).toBeGreaterThan(review.rise);
  }
  expect(review.recovered).toBeGreaterThan(review.contact);
  expect(review.counter).toBeGreaterThanOrEqual(review.recovered);
  expect(review.end).toBeGreaterThan(review.counter);
  expect(d.player.hp).toBeLessThan(100);
  d.dispose();
 });
}
for(const mode of ['riseguard','riseevade','shatter']){
 it(mode+' keeps the hilt attached and the boots above sand throughout recovery',()=>{
  const d=start(),r=d.rival,review=new ShieldReplay(mode);
  let lateral=0,low=Infinity,grounded=0;
  for(let i=0;i<445;i++){
   review.step(d);
   if(i===review.contact)lateral=d.enemy.impact?.right??0;
   if(d.falls.has(d.enemy)){
    grounded++;
    for(let j=0;j<2;j++){
     const sole=r.boot[j].getWorldPosition(r.root.position.clone());
     low=Math.min(low,sole.y);
     const grip=r.weapon.localToWorld(sole.set(0,j?0:-.144,0));
     const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone());
     expect(grip.distanceTo(palm)).toBeLessThan(.01);
    }
   }
   if(review.end>=0)break;
  }
  expect(grounded).toBeGreaterThan(90);
  expect(low).toBeGreaterThan(-.005);
  expect(review.floor).toBeGreaterThan(review.contact);
  expect(review.rise).toBeGreaterThan(review.floor);
  expect(review.recovered).toBeGreaterThan(review.rise);
  if(mode==='riseguard'){
   expect(lateral).toBeGreaterThan(.5);
   expect(review.blocked).toBeGreaterThan(review.recovered);
   expect(review.counter).toBeGreaterThan(review.blocked);
  }else if(mode==='riseevade'){
   expect(lateral).toBeLessThan(-.5);
   expect(review.dodge).toBeGreaterThanOrEqual(review.recovered);
   expect(review.counter).toBeGreaterThan(review.dodge);
  }
  expect(review.end).toBeGreaterThan(review.counter);
  d.dispose();
 });
}
for(const mode of ['otter2','otter3','rabbit1']){
 it(mode+' keeps held blade clear of sand and limits stepping discontinuities',()=>{
  const d=start(),review=new ShieldReplay(mode),r=d.rival;
  const last=r.boot.map((b:any)=>b.getWorldPosition(r.root.position.clone()));
  let peak=0,tip=Infinity;
  for(let i=0;i<390;i++){
   review.step(d);
   const pair=d.enemy.execution;
   if(!pair)continue;
   if(pair.source===d.enemy||pair.frame<pair.impact){
    tip=Math.min(tip,r.weapon.localToWorld(r.root.position.clone().set(0,1.27,0)).y);
   }
   if(pair.source===d.enemy){
    for(let j=0;j<2;j++){
     const at=r.boot[j].getWorldPosition(r.root.position.clone());
     if(pair.frame>8&&pair.frame<pair.end-11)peak=Math.max(peak,last[j].distanceTo(at));
     last[j].copy(at);
    }
   }
  }
  expect(tip).toBeGreaterThan(.005);
  expect(tip).toBeLessThan(2);
  expect(peak).toBeLessThan(.115);
  d.dispose();
 });
}
for(const mode of ['otter3','rabbit3','shatter','riseevade','riseguard']){
 it(mode+' keeps the otter brush clear and the inverted knees continuous',()=>{
  const d=start(),r=d.rival,review=new ShieldReplay(mode);
  let low=Infinity,peak=0;
  const last=r.legL.map((o:any)=>o.quaternion.clone());
  for(let i=0;i<430;i++){
   review.step(d);
   if(review.entry<0)continue;
   if(d.enemy.execution&&d.enemy.execution.frame>2&&d.enemy.execution.target===d.enemy){
    for(let j=0;j<2;j++)peak=Math.max(peak,last[j].angleTo(r.legL[j].quaternion));
   }
   for(let j=0;j<2;j++)last[j].copy(r.legL[j].quaternion);
   for(const segment of r.tail){
    const e=segment.matrixWorld.elements,a=segment.geometry.attributes.position;
    for(let k=0;k<a.count;k++)low=Math.min(low,e[1]*a.getX(k)+e[5]*a.getY(k)+e[9]*a.getZ(k)+e[13]);
   }
   if(review.end>=0)break;
  }
  expect(low).toBeGreaterThan(-.005);
  expect(low).toBeLessThan(.1);
  expect(peak).toBeLessThan(.69);
  d.dispose();
 });
}
it('samples both trails from the final hand and contact transforms',()=>{
 for(const mode of ['cut','chop','turn','chain','combo','parry']){
  const d=start(),review=new ShieldReplay(mode);
  let samples=0;
  for(let i=0;i<230;i++){
   review.step(d);
   for(const rig of [d.rival,d.hero]){
    const trail=rig.ribbon,latest=trail.samples[0];
    if(!trail.count||Math.abs(latest.t-d.elapsed)>1e-5)continue;
    const edge=rig.weapon;
    expect(edge.getWorldQuaternion(edge.quaternion.clone()).angleTo(latest.turn)).toBeLessThan(.0001);
    expect(edge.getWorldPosition(edge.position.clone()).distanceTo(latest.at)).toBeLessThan(.0001);
    samples++;
   }
  }
  expect(samples).toBeGreaterThan(4);
  d.dispose();
 }
});

for(const take of [1,2,3]){
 it('keeps the fallen otter arms settled at the KO boundary '+take,()=>{
  const d=start(),review=new ShieldReplay('rabbit'+take),r=d.rival;
  const palms=()=>r.paws.map(p=>p.mesh.getWorldPosition(r.root.position.clone()));
  let previous=palms(),settled=0;
  for(let i=0;i<370&&settled<8;i++){
   review.step(d);
   const next=palms();
   if(!d.enemy.hp){
    for(let j=0;j<2;j++)expect(next[j].distanceTo(previous[j])).toBeLessThan(.015);
    settled++;
   }
   previous=next;
  }
  expect(settled).toBe(8);
  d.dispose();
 });
}
it('plants both otter boots through the Protector 03 return to guard',()=>{
 const d=start(),review=new ShieldReplay('otter3'),r=d.rival;
 let samples=0;
 for(let i=0;i<370;i++){
  review.step(d);
  if((d.enemy.execution?.frame??0)<108&&!d.enemy.kos)continue;
  for(const boot of r.boot){
   const y=boot.getWorldPosition(r.root.position.clone()).y;
   expect(y).toBeGreaterThan(-.001);
   expect(y).toBeLessThan(.03);
  }
  if(++samples===42)break;
 }
 expect(samples).toBe(42);
 d.dispose();
});

it('leads with the longsword bevel from the Protector 03 downswing through contact',()=>{
 const d=start(),review=new ShieldReplay('otter3'),r=d.rival;
 let samples=0;
 for(let i=0;i<340;i++){
  review.step(d);
  const e=d.enemy.execution;
  if(!e||e.frame<53||e.frame>65)continue;
  const normal=r.root.position.clone().set(0,0,1).applyQuaternion(r.weapon.quaternion);
  expect(Math.abs(normal.y)).toBeLessThan(.04);
  samples++;
 }
 expect(samples).toBeGreaterThan(20);
 d.dispose();
});
it('carries the otter through the Protector 02 fall without a chest snap',()=>{
 const d=start(),review=new ShieldReplay('rabbit2'),r=d.rival;
 const last=r.spine.quaternion.clone();
 let samples=0;
 for(let i=0;i<240;i++){
  review.step(d);
  const e=d.enemy.execution;
  if(e&&e.frame>=31&&e.frame<=43){
   expect(last.angleTo(r.spine.quaternion)).toBeLessThan(.3);
   if(e.frame>=37)expect(r.weapon.getWorldPosition(r.root.position.clone())
    .distanceTo(r.paws[1].mesh.getWorldPosition(r.root.position.clone()))).toBeGreaterThan(.12);
   samples++;
  }
  last.copy(r.spine.quaternion);
 }
 expect(samples).toBeGreaterThan(20);
 d.dispose();
});

for(const actor of ['rabbit','otter'])for(const take of [1,2,3]){
 it(actor+' presents an edge to the cut in Protector '+take,()=>{
  const d=start(),review=new ShieldReplay(actor+take);
  const rig=actor==='rabbit'?d.hero:d.rival;
  const point=()=>rig.weapon.localToWorld(rig.root.position.clone().set(actor==='rabbit'?.1014:0,.78,0));
  let last=point(),hit=false,drive=false;
  for(let i=0;i<340;i++){
   review.step(d);
   const pair=d.player.execution,now=point();
   if(pair&&review.contact===i){
    const inverse=rig.weapon.getWorldQuaternion(rig.weapon.quaternion.clone()).invert();
    const travel=now.clone().sub(last).applyQuaternion(inverse);
    expect(Math.abs(travel.x)).toBeGreaterThan(.005);
    expect(Math.abs(travel.z)).toBeLessThan(.25*Math.abs(travel.x));
    hit=true;
   }
   if(take===3&&pair&&pair.frame>=58&&pair.frame<=62){
    const face=rig.root.position.clone().set(0,0,1).applyQuaternion(rig.weapon.quaternion);
    expect(Math.abs(face.y)).toBeLessThan(.04);
    drive=true;
   }
   last=now;
  }
  expect(hit).toBe(true);
  expect(drive).toBe(take===3);
  d.dispose();
 });
}
