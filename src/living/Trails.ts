import {livingEnabled,livingRelease} from './Traits';
export const regional=()=>livingRelease||(livingEnabled()&&new URLSearchParams(location.search).has('region'));
export const districts=['Crownpine Approach','Foxglove Ridge','Academy Outskirts','East Bridge Road','Riverlands'];
// Survey coordinates in metres. Stable order doubles as the journal index.
export const trails=[
 [1.25,48,'herb','Supper patch','Someone has carefully replanted the roots around a spoon.',4],
 [-1.6,54,'fire','South road bivouac','The watch always leaves a clean bowl for the next traveller.',19],
 [1.45,61,'scrap','Broken tow cart','A split insignia hangs from the chain. The other half is on the ochre frame uphill.',8],
 [-1.6,68,'frame','The last tow','The Captain’s seat is empty. The winch log counts twelve stretchers through Crown Gate and thirteen names.',9],
 [1.2,78,'cairn','Roll of the missing','Each stone carries a name. The last is a thumbprint.',3],
 [-3,88,'bell','Crest sentry','The clapper is wrapped in a torn piece of a signal flag.',25],
 [-36,43,'herb','Foxglove cuttings','A gardener has marked the best roots with red thread.',5],
 [-50,65,'fire','Woodcutters’ halt','The axe marks point west. A woodcarver left supper on the bend.',0],
 [-70,75,'cache','Forester’s lunch','A small wooden animal guards a forgotten crust.',1],
 [-94,80,'cairn','Hare stones','Tracks wind between the stones. A carving fits in your palm.',11],
 [-33,-46,'bell','Silent drill','An order is scratched into the post. Draw the watch away first.',14],
 [-38,-59,'watch','The night ledger','The watch kept score in chalk. One patrol slipped through unseen.',15],
 [-53,-63,'cache','False stores','The arrows are gone. Only a fistful of fletching remains.',7],
 [-74,-72,'fire','Rain watch','A dry fuse rests in the cook’s salt tin.',16],
 [-95,-86,'cairn','Old milepost','Three roads are carved here. Only two survived the thaw.',2],
 [66,-38,'scrap','East convoy','A patrol lashed a broken rotor to a supply rack.',18],
 [99,-32,'fire','Ferrymen’s hearth','The river watch paid for their meals with stories.',29],
 [96,-6,'herb','Reed bed','Blue thread marks the safest bank above the long bend.',6],
 [91,26,'cache','Flood chest','A scout’s blade wrapped in sailcloth. A purple stain marks the smugglers’ false bottom.',27],
 [64,43,'cairn','Homeward stones','Each crossing left one stone facing home.',28],
] as const;
export const district=(i:number)=>i<6?0:i<10?1:i<15?2:i<17?3:4;
export function policy(x:number,z:number){
 if(z< -42&&x< -25&&x> -70&&z> -78)return 'training';
 return Math.abs(x)<55&&Math.abs(z)<42?'social':'adventure';
}
