import type { GeoAcc } from './Geo';
import { type DistrictSite, tenement } from './District';
import { districtGate } from './DistrictGate';
import { tradingDistricts } from './TradingDistricts';
import { worksDistricts } from './WorksDistricts';
import { citadelDistricts } from './CitadelDistricts';
import { wildDistricts } from './WildDistricts';

// The cart lane follows the actual line from the fork (-45,-18) to C.
// Leave a cross alley at the third plot on each side and a broad apron
// around the well for the turn towards the river.
export function buildDistrict(site:DistrictSite,vista:GeoAcc){
  tradingDistricts(site,vista);
  worksDistricts(site,vista);
  citadelDistricts(site,vista);
  wildDistricts(site);
  if(site.map.id!=='valley')return;
  const angle=-Math.atan2(8,45), c=Math.cos(angle),s=Math.sin(angle);
  for(const [side,run,offset,w,d,kind] of [
    [-1,-36.3,7.3,6.6,4.7,11],[-1,-29.85,7.02,6.18,3.95,0],
    [-1,-23.52,7.21,6.32,4.11,6],[-1,-15.57,7.68,5.32,3.8,4],
    [-1,-9.73,7.33,6.28,4.15,3],[-1,-3.93,10.4,5,3.08,8],
    [ 1,-31.3,7.29,6.4,3.88,2],[1,-25.23,7.54,5.58,4.05,5],
    [ 1,-19.64,7.28,5.52,3.61,1],[1,-11.8,7.91,5.11,4.06,10],
    [ 1,-6.15,7.69,5.99,3.95,7],
  ]){
    tenement(site,c*run+side*s*offset,-10-s*run+side*c*offset,angle+(side>0?Math.PI:0),w,d,kind);
  }
  // The wall continues into a small guard court east of the bell. Leave
  // the clearing between the arcades free for traffic towards the ford.
  tenement(site,30,-9.31,-1.49,6.35,4.2,9);
  tenement(site,30.67,-2.48,-1.49,7.08,5.1,8);
  districtGate(site,vista,site.solid);
}
