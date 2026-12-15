import { expect,it } from 'vitest';
import type { Match } from '../src/sim/Match';
import { FROSTFALL } from '../src/world/Frostfall';
import { EventBus } from '../src/core/Events';
import { frostFlight } from '../src/sim/FrostFlight';
import { frostCitizens,frostContacts } from '../src/sim/FrostCrowd';
import { frostSurvivors } from '../src/sim/FrostSurvivors';
import { world } from './harness';

const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
function escape(x:number,z:number,y=8,night=true){
  const {terrain,col}=world('frostfall',FROSTFALL);
  const player={team:0,state:'alive',pos:{x,y,z},lastShotT:0,lastHurtT:-99};
  const city={clock:0};
  const m={terrain,col,player,time:0,battle:{time:night?'night':'morning'},soldiers:[player],
    ev:new EventBus(),frostfall:{city}} as unknown as Match;
  const flight=frostFlight(m);
  const step=(t:number)=>{m.time=city.clock=t;flight.update();};
  return {m,player,step,flight};
}

it('finds same-floor hiding places throughout the city and tracks mail and story actors during the escape',()=>{
  const points=[...frostContacts,...frostSurvivors.filter(q=>q.quest)];
  const stalled:string[]=[],blocked:string[]=[],unsafe:string[]=[];
  for(const point of points){
    const {m,step,flight}=escape(point.x+1.4,point.z+.38,point.y);
    const person=frostCitizens.find(q=>q.id===point.id)!;
    let prev=point;
    const mobile:number[]=[];
    for(let i=0;i<=80;i++){
      step(i/20);
      const q=flight.at(point),pose=flight.pose(person);
      if(distance(q,pose)>1e-6||distance(prev,q)>.35)unsafe.push(point.id);
      prev=q;
      if(pose.pace>0)mobile.push(i);
      if(i%5!==0)continue;
      for(const who of frostCitizens){
        if(!flight.state(who.id))continue;
        const p=flight.pose(who),r={...p};
        m.col.resolveCharacter(r,.335,p.y,1.75);
        if(distance(p,r)>.005||Math.abs(Math.max(m.terrain.heightAt(p.x,p.z),m.col.groundTop(p.x,p.z,p.y))-p.y)>.15)
          blocked.push(who.id+' at '+point.id);
      }
    }
    const hide=flight.at(point);
    if(distance(point,hide)<1.6||!mobile.length)stalled.push(point.id);
    expect(flight.state(point.id),point.id).toBe('hiding');
    expect(hide.y).toBe(point.y);
    if('lot' in point)expect(flight.survivor(hide)?.id).toBe(point.id);
    else expect(flight.contact(hide)?.id).toBe(point.id);
    expect(flight.survivor({...hide,y:hide.y+2})).toBeUndefined();
  }
  expect(new Set(blocked)).toEqual(new Set());
  expect(unsafe).toEqual([]);
  expect(stalled).toEqual([]);
});

it('night fighting reaches farther and keeps people in cover through repeated combat, with a gradual return',()=>{
  const q=frostContacts.find(p=>p.id==='nia')!;
  const day=escape(q.x+36,q.z,q.y,false);
  day.step(0);expect(day.flight.state(q.id)).toBeUndefined();
  const {player,flight,step}=escape(q.x+36,q.z);
  for(let i=0;i<5*20;i++)step(i/20);
  const hidden=flight.at(q);
  expect(flight.state(q.id)).toBe('hiding');
  expect(distance(hidden,q)).toBeGreaterThan(2);
  for(let i=5*20;i<24*20;i++){
    if(i%24===0)player.lastShotT=i/20;
    step(i/20);
  }
  expect(flight.at(q)).toEqual(hidden);
  let previous=hidden,returned=false;
  for(let i=24*20;i<61*20;i++){
    step(i/20);
    returned||=flight.state(q.id)==='returning';
    const here=flight.at(q);
    if(distance(previous,here)>.12)throw Error('Teleported back to work');
    previous=here;
  }
  expect(returned).toBe(true);
  expect(flight.at(q)).toBe(q);
  expect(flight.count).toBe(0);
});

it('keeps a match isolated and never advances a reaction on duplicate paused draws',()=>{
  const a=escape(0,111),b=escape(0,111),c=escape(-203,70);
  for(let i=0;i<50;i++){
    const time=i*.05;
    a.step(time);a.step(time);b.step(time);c.step(time);
  }
  expect(frostFlight(a.m)).toBe(a.flight);
  const actor=frostCitizens.find(p=>a.flight.state(p.id)&&p.to)!;
  expect(a.flight.pose(actor)).toEqual(b.flight.pose(actor));
  expect(c.flight.state(actor.id)).toBeUndefined();
});
