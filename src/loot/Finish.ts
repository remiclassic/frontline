import type { Item, Profile } from './Types';
import type { Element } from './Definitions';

export function rolledElement(item:Item):Element|undefined {
  for(const {stat,value} of item.affixes){
    if(value>0 && (stat==='ember'||stat==='frost'||stat==='shock'))return stat;
  }
}
/** Base IDs alone cannot identify the element of a fitted Storm cell. Read
 * the actual roll once while the caller still has the item instances. */
export function moduleElement(profile:Pick<Profile,'mods'|'items'>,item:Item):Element|undefined {
  for(const id of profile.mods[item.id]??[]){
    const fitted=profile.items.find(i=>i.id===id);
    if(fitted?.baseId==='module')return rolledElement(fitted);
  }
}
