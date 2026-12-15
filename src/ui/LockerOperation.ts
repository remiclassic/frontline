import { DIFFICULTY, MODES } from '../config';
import { weeklyOperation } from '../loot/Operations';
import type { Profile } from '../loot/Types';
import { BATTLEGROUPS, type BattlegroupId } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { meter, rule } from './LockerCommon';

export function lockerOperation(p:Profile){
  const op=weeklyOperation(p);
  const itinerary=op.stages.map((stage,i)=>{
    const opponents=BATTLEGROUPS[stage.battlegroups![1] as BattlegroupId];
    const state=i<op.stage?'✓':i===op.stage?'▶':String(i+1);
    return `<div class="lk-node ${i<op.stage?'met':''}">
      <b>${state}</b><span>${MAPS[stage.map].name} · ${MODES[stage.mode].name}
      <small>${DIFFICULTY[stage.difficulty].name} · ${stage.weather} · ${opponents.name}</small></span></div>`;
  }).join('');
  const count=op.collection.filter(c=>c.earned).length;
  return rule('Operation · '+op.name,op.completed?'Cleared':op.stage+' / 3')+
    '<p>Win each stage in order. Defeats keep your progress. The route resets Monday at 00:00 UTC.</p>'+
    itinerary+
    '<p>Stages 1 and 2 grant Rare and Epic '+op.setName+' gear. The elite finale grants a set pattern and a guaranteed signature. Missing signatures take priority.</p>'+
    '<p><b>'+(op.completed?'Awarded':'Finale reward')+' · '+op.reward+'</b></p>'+
    rule(op.theme.name+' · Week '+(op.week%4+1),'Season seals')+
    '<div class="lk-gauge"><span>Seals</span>'+meter(count/4,'Season seals')+'<b>'+count+' / 4</b></div>'+
    '<p>'+op.collection.map(c=>(c.earned?'✓ ':'◇ ')+c.name).join(' · ')+'</p>'+
    '<p>Collect a seal from each weekly finale this season to earn 4 star alloy.</p>';
}
