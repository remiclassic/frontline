import {StreetSheet} from './FrostSceneArt';
import {tramCars} from './FrostSceneTransit';
import {overhead} from './FrostSceneRigging';
import {urbanDebris} from './FrostSceneDebris';
import type {FrostWorks} from './FrostfallWorks';

/** Last street layer. Do not consume the city random stream here; a
 * painterly change must not move loot, parked traffic or navigation. */
export function frostScene(city:FrostWorks){
  const sheet=new StreetSheet();
  tramCars(city,sheet);
  overhead(city,sheet);
  urbanDebris(city,sheet);
  sheet.finish(city);
}
