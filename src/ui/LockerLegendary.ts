import { MODES } from '../config';
import { BATTLEGROUPS } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { legendaryMission } from '../loot/Legendary';
import { RARITIES } from '../loot/Definitions';
import { targets } from '../loot/Economy';
import type { Profile } from '../loot/Types';
import { button, meter, rule } from './LockerCommon';

export function legendaryPanel(p:Profile){
  const {battle,enemy,rarity,stage,target}=legendaryMission(p);
  const tier=RARITIES[rarity];
  return button({type:'legendary'},'Deploy · Legendary',{cls:'lk-gold'})+
    rule('Legendary mission',stage+' cleared')+
    '<div class="lk-banner"><h2>'+MAPS[battle.map].name+'</h2><p>'+MODES[battle.mode].name+' · Veteran · '+BATTLEGROUPS[enemy].name+'</p></div>'+
    '<p>Win for a bonus item and 1 star alloy. Choose a targeted loot category to change the route and reward. Defeat keeps your progress.</p>'+
    '<p class="lk-special" style="color:'+tier.color+'">'+tier.icon+' '+tier.name+' · '+targets[target]+
      (target==='tech'?' · +6 research':target==='scrap'?' · +18 salvage':'')+'</p>'+
    '<div class="lk-gauge"><span>Exotic every 3 wins</span>'+meter(stage%3/3,'Exotic progress')+'<b>'+stage%3+' / 3</b></div>'+
    rule('Field conditions')+'<p>Elite opposition · '+battle.waves+'s respawn waves · '+battle.time+
    (battle.hazards?' · Hazards active':'')+'</p><p>Hazards begin after two wins. Respawn waves slow after four.</p>';
}
