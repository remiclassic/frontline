import { craft, requirements } from './Economy';
import { craftFrontier, frontierRecipes, frontierRequirement } from './FrontierForge';
import type { Hunter } from './Hunts';
import { recipes } from './Recipes';

/** Collection shortcuts use the same gates, stock and payout as their home stations.
 * The caller commits the returned draft with saveHunter(next, previous). */
export function stitchRequirements(h:Hunter,id:string):string {
  if(!id)return 'No crafting pattern';
  const guild=recipes.find(r=>r.stitchId===id);
  if(guild)return requirements(h,guild).reason;
  const commission=frontierRecipes.find(r=>r.stitchId===id);
  return commission?frontierRequirement(h,commission):'No crafting pattern';
}

export function craftStitch(h:Hunter,id:string,bonusXp=0):Hunter|null {
  if(!id)return null;
  const guild=recipes.find(r=>r.stitchId===id);
  if(guild)return craft(h,guild.id,{autoEquip:false,bonusXp});
  const commission=frontierRecipes.find(r=>r.stitchId===id);
  return commission&&bonusXp===0?craftFrontier(h,commission.id):null;
}
