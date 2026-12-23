import { frostBuildings } from './Frostfall';

/** Reuse the street addresses and site IDs from saved expeditions. The
 * original tenant is often different from the building's last wartime use. */
const leases:Record<string,[string,string]>={
  yards:['Parcel office','Someone has turned every forwarding label face down. A note on the chute reads “They know which houses are empty.”'],
  bakery:['Bakery','A last batch of bread sits fossilised in its tins. The baker scratched “Keep the flour. Hide the smoke” into the worktop.'],
  aid:['Field hospital','Bed six, stripped and made again. Under the pillow, a child’s crossing tag still smells faintly of soap.'],
  'co-op':['Grocer','The seed ledger ends on departure day. Someone returned this morning and crossed out the names of the hungry.'],
  refuge:['Hostel','The lower bunks carry the names of the people who sailed. Someone sleeps under the beds now.'],
  repair:['Tram repair','Bo’s bus has twenty small handprints on the glass. A blanket covers the driver’s mirror.'],
  works:['Winch factory','The harbour crane held the gangway up for six hours. A chalk line marks where the ice finally took its weight.'],
  cinema:['Cinema','A winter parade. Then a splice, a crowd behind wire and the same cheery music. The reel ends before the gate opens.'],
  orchard:['Flats','A pressed apple blossom rests in an envelope for the New Lands. Beside it, seven drafts of a letter beginning “We are safe.”'],
  ward:['Abandoned school','A key sticks under middle C. Inside the piano, twenty small coats folded in order of height.'],
  switch:['Substation','Two blocks went dark to keep the pier lights on. Someone has circled both streets in red.'],
  dorm:['Worker housing','A shift whistle plays on the hour. The foundry is empty, but mattresses are still warm between the furnaces.'],
  courts:['Courtyard flats','The sunniest rooms used to cost extra. Their windows are boarded over from the inside now.'],
  clinic:['Pharmacy','A prescription folded into a bird. Inside, in shaking pencil, “We have to move again before morning.”'],
  vault:['Bank','Gold boxes filled with birth certificates. Every family on this shelf was declared safely across on the same day.'],
  arcade:['Department store','The sale mannequins wear coats cut open at the seams. A line of bare footprints leads up the stairs.'],
  dispatch:['Police station','The last caller asks when the streetlights will come on. The dispatcher lets the line run until the child falls asleep.'],
  signal:['Broadcast studio','An announcer promises a thaw by Friday. In the silence after the forecast, someone whispers for the door to be held shut.'],
  survey:['Survey office','The official map stops at the old seawall. A child has drawn a dotted path through the hill, straight past the gates.'],
  tower:['Watch tower','A hill lamp answered at dusk until the fifth night. The watch log now says “Cover the lens. They learned our signal.”'],
  aurora:['Research institute','The freight lift carries labels for the lower lab. The last entry lists twelve passengers and no return journey.'],
  glass:['Conservatory','The violets are paper. Someone has watered them anyway. A ferry ticket floats in the tray.'],
  plant:['Power station','They burned the benches to keep the last turbine turning. It still feeds a single light over the ice.'],
  annex:['Annex laboratory','The jars are labelled by street and depth. The youngest specimen is a wool mitten with a name sewn in it.'],
  'hs-pantry':['Food hall','The soup tally includes one bowl for the lookout. Nobody has touched it in three nights.'],
  'hs-tallow':['Tenement','A strip of candle wick tied to a doorknob tells the tenants when the stairs are safe. This one has been cut.'],
  'hs-willow':['Apartments','A willow screen hides six bedrolls. Cups hang from its edge on threads, ready to rattle at a touch.'],
  'hs-market':['Indoor market','The shutters come down at the first distant bell. Traders finish by touch beneath the counters.'],
  'hs-dye':['Dye house','A blue apron once marked a master dyer. Strips of it now bind the handles of the doors so they close without a sound.'],
  'hs-lofts':['Garment lofts','A half-finished wedding dress made from ration sacks. Both names on the pattern are on the missing board downstairs.'],
  'hs-law':['Courthouse flats','Shelter leases signed for life. The judge gave up her bench to the first family turned away at the pier.'],
  'hs-refuge':['Sanctuary','The porch light stays on for Finch ambulances. The staff take turns watching the bend in the road.'],
  'hs-hotel':['Grand hotel','Two identical breakfast slips for 801. One is dated this morning. The other was printed the day the liners left.'],
  'hs-exchange':['Telephone exchange','An operator answers in a whisper, “Don’t give your address, even if the voice sounds familiar.”'],
  'hs-ash':['Barracks flats','Names on the doors have been rubbed out with ash. A fresh one is written on the inside of the frame.'],
  'hs-stores':['Tailor shops','Each window shows the same red scarf. One is knotted twice, and the shop beneath it is empty.'],
  'hs-court':['Candle makers','The longest candle burned for twelve nights. They watched it in shifts, pacing so they wouldn’t fall asleep.'],
  'hs-bath':['Bathhouse','Hot water once ran from the tram boilers. Now the pipes carry the sound of people running under the street.'],
  'hs-belfry':['Bell tower','Two bells meant a clear road. Three meant the last truck. The keeper cut the rope after the fourth.'],
  'hs-archive':['Records vault','The curator counted every voice on the emergency channel. Someone has gone through the recordings erasing addresses.'],
  'hs-salt':['Salt warehouse','One sack of salt paid for a whole street. The receipt is pinned to a door with a spoon bent into a hook.'],
  'hs-scope':['Observatory','Children marked the aurora on this chart. The adults marked the gaps between the search parties.'],
  'fm-outfit':['Skate outfitter','A child’s skate hangs on the last hook. Its mate went to a messenger who tried the ice road after the ships left.'],
  'fm-mall':['Fashion salon','A winter show by candlelight fills the poster. Behind it, a long list of people who paid for passage in cash.'],
  'fm-exchange':['Clock exchange','All the clocks read departure time except one. It counts the hours since the harbour gates shut.'],
  'fm-suites':['Piano lounge','A waltz stops after four bars. From beneath the piano a voice asks you to wait until the boots outside have passed.'],
  'fm-parcel':['Freight terminal','The last van never left. Children’s luggage fills the lift lobby. Beyond the doors the cable descends into the garage.'],
  'fm-trust':['Bullion vault','The ingots bear a rising sun, the emblem printed on the New Lands tickets. The mould is still warm.'],
};
export const frostVenues:Record<string,{name:string;role:string;story:string}>=Object.fromEntries(
  frostBuildings.map(({id,name,kind})=>{
    const [role,story]=leases[id]??[kind,'The last tenants left a light in the window.'];
    return [id,{name,role,story}];
  }));

export const frostMerchants=[
  {id:'mara',name:'Mara · Tailor',x:-8.7,y:8,z:118},
  {id:'kit',name:'Kit · Mechanic',x:8.7,y:8,z:118},
  {id:'roe',name:'Roe · The Stove tavern',x:-4.5,y:8,z:126},
  {id:'board',name:'Community noticeboard',x:6.72,y:8,z:107},
] as const;

type Kind='lift'|'projector'|'switch'|'drawer'|'bell'|'radio'|'piano'|'tap'|'terminal';
export type FrostFixture={id:string;lot:string;kind:Kind;name:string;x:number;y:number;z:number;floor:number};
export type FrostHomeDisplay={id:string;floor:number;decor:readonly string[]};
export type FrostLot=typeof frostBuildings[number];
export const freightLift=(id:string)=>id==='aurora'||id==='fm-parcel';

/** Points are the clear standing surface in front of each control. Raycasts
 * to the cabinet itself would always hit its solid front panel. */
export const frostFixtures=frostBuildings.flatMap(b=>{
  const result:FrostFixture[]=[];
  const add=(kind:Kind,name:string,x:number,z:number,floor=0)=>
    result.push({id:b.id+'-'+kind+'-'+floor,lot:b.id,kind,name,x:b.x+x,y:8+floor*4,z:b.z+z,floor});
  add('drawer',b.kind==='home'?'Bedside drawer':b.kind==='shop'?'Cash drawer':'File drawer',1.79,-4.65);
  add('switch','House lights',2.2,b.d/2-1.13);
  if(b.levels>1&&!freightLift(b.id))
    for(let i=0;i<b.levels;i++)add('lift','Lift',4.87,-7.29,i);
  const side=Math.min(-7.28,-b.w/2+2.02);
  if(b.id==='cinema')add('projector','Play the parade reel',side,4.78);
  else if(b.id==='ward'||b.id==='fm-suites')add('piano',b.id==='ward'?'Play a school tune':'Play a waltz',side,-3.94);
  else if(b.id==='hs-hotel'||b.id==='aid'||b.id==='hs-refuge')add('bell','Ring the desk bell',1.71,2.61);
  else if(b.kind==='relay'||b.id==='dispatch')add('radio','Tune the radio',side,3.7);
  else if(b.kind==='lab'||b.id==='arcade')add('terminal','Read the log',side,3.7);
  else if(b.kind==='shop'||b.kind==='clinic')add('tap','Turn the tap',side,3.7);
  else add('radio','Play the recording',side,3.7);
  return result;
});
