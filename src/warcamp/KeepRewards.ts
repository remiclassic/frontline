import { acquire, roll } from '../loot/Economy';
import type { Profile } from '../loot/Types';

export function keepReward(profile:Profile,repair=false){
  const key=repair?'keep-smith':'keep-choir';
  if(profile.receipts[key])throw Error('Already claimed at Golden Crown.');
  let message:string;
  if(repair){
    if(profile.supplies.repair>=20)throw Error('Repair kit storage full.');
    profile.supplies.repair++;
    message='Field repair kit added to supplies';
  }else{
    const item=roll(profile,'Golden Crown · Royal crypt',key,{kind:'armor',slot:'chest',rarity:4});
    acquire(profile,item);
    message='Legendary armour · '+item.name;
  }
  profile.receipts[key]=1;
  profile.history.unshift(message);
  return message;
}
