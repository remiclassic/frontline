import type {RiverSpecies} from '../world/RiverSpecies';
export const beatNames=['Falls pool','Kingfisher bend','East Bridge','Reed flats','South narrows'] as const;
export const beat=(z:number)=>z< -92?0:z< -45?1:z<0?2:z<55?3:4;
export const recovery=90000;
export const biting=(hour:number)=>hour>=5&&hour<8||hour>=17&&hour<20;
export function riverWeight(s:RiverSpecies,hour:number,rain:boolean,z:number){
 const night=hour>=20||hour<5;
 switch(s.name){
  case 'Crown sturgeon':return beat(z)===0&&rain?5:1;
  case 'Rosefin':return biting(hour)&&beat(z)===1?4:1;
  case 'Golden perch':return beat(z)===3?2:1;
  case 'Midnight pike':return night?4:.6;
  case 'Brook trout':return rain?2:1;
  default:return 1;
 }
}
export function fishingHint(hour:number,rain:boolean,z:number){
 const note=hour>=20||hour<5?'Pike feed after dark':rain&&beat(z)===0?'Look for a crown in the rain':rain?'Trout rise with the rain':biting(hour)&&beat(z)===1?'Rosefin are rising':'Watch for a dip in the float';
 return beatNames[beat(z)]+' · '+note;
}
