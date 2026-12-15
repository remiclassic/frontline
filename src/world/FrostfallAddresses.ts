import { frostBuildings } from './Frostfall';

/** Reuse the street addresses and site IDs from saved expeditions. The
 * original tenant is often different from the building's last wartime use. */
const leases:Record<string,[string,string]>={
  yards:['Parcel office','The final post went out by dog sled. Someone is still sorting the returns.'],
  bakery:['Bakery','On the back of a ration card, a recipe for bread without flour.'],
  aid:['Field hospital','Finch sent the last children north to Bellflower. Bed six is still made up.'],
  'co-op':['Grocer','Everyone who lent a seed was promised a share in the first harvest.'],
  refuge:['Hostel','There are names carved into the frames of all the lower bunks.'],
  repair:['Tram repair','The drivers hid a complete wheelset from the salvage crews.'],
  works:['Winch factory','The last shift ran the cranes by hand until the bay froze.'],
  cinema:['Cinema','Winter, Year One. Lanterns drift up from the old tram parade.'],
  orchard:['Flats','A pressed apple blossom rests inside an envelope marked Spring.'],
  ward:['Abandoned school','When the teachers took the children south, Mercy became an emergency ward.'],
  switch:['Substation','One red line on the repair chart runs all the way to the north gate.'],
  dorm:['Worker housing','Three generations of the same family worked the foundry.'],
  courts:['Courtyard flats','The tenants drew lots for the rooms with afternoon sun.'],
  clinic:['Pharmacy','An empty prescription book. Every page has been folded into a bird.'],
  vault:['Bank','When the money ran out they filled the deposit boxes with city records.'],
  arcade:['Department store','The winter sale started the morning the trams stopped.'],
  dispatch:['Police station','The last call was from a child asking when the streetlights would come on.'],
  signal:['Broadcast studio','An old weather forecast promises a thaw by Friday.'],
  survey:['Survey office','A note in the margin says the lower tunnels predate the streets.'],
  tower:['Watch tower','Every evening a pair of lamps answered from the hills.'],
  aurora:['Research institute','The freight lift still runs below the laboratory.'],
  glass:['Conservatory','The violets are paper. Someone has watered them anyway.'],
  plant:['Power station','They kept one turbine running with parts from the other six.'],
  annex:['Annex laboratory','Each sample has a date, a depth and the name of a lost street.'],
  'hs-pantry':['Food hall','A chalk tally reserves one bowl for every neighbour still out on watch.'],
  'hs-tallow':['Tenement','Pots of candle ends were the rent here last winter.'],
  'hs-willow':['Apartments','Thin willow rods have been woven into draught screens.'],
  'hs-market':['Indoor market','The market opened after dusk so the night shift could trade.'],
  'hs-dye':['Dye house','Before the frost, a blue apron marked a master dyer.'],
  'hs-lofts':['Garment lofts','They made a wedding dress from six hundred ration bags.'],
  'hs-law':['Courthouse flats','The judge signed a lifelong lease for everyone sheltering here.'],
  'hs-refuge':['Sanctuary','Bellflower keeps the porch light on for every Finch ambulance.'],
  'hs-hotel':['Grand hotel','A porter kept the keys polished long after the last guest left.'],
  'hs-exchange':['Telephone exchange','Even now an operator sometimes answers the night line.'],
  'hs-ash':['Barracks flats','Names on the doors have been painted over in ash.'],
  'hs-stores':['Tailor shops','Every shop window displays the same red scarf.'],
  'hs-court':['Candle makers','The longest candle here burned for twelve nights.'],
  'hs-bath':['Bathhouse','They filled the pools with hot water from the tram boilers.'],
  'hs-belfry':['Bell tower','Two bells meant a clear road. Three meant the last truck was leaving.'],
  'hs-archive':['Records vault','The curator catalogued every voice on the emergency channel.'],
  'hs-salt':['Salt warehouse','There is a receipt here for a whole street bought with one sack of salt.'],
  'hs-scope':['Observatory','Pencil lines on the roof trace the first lights of the aurora.'],
  'fm-outfit':['Skate outfitter','The last pair of racing skates went to a messenger on the ice road.'],
  'fm-mall':['Fashion salon','The department store held its last winter show by candlelight.'],
  'fm-exchange':['Clock exchange','One clock on the exchange floor still keeps time for the old port.'],
  'fm-suites':['Piano lounge','The last guests paid the pianist in books to keep the fire alive.'],
  'fm-parcel':['Freight terminal','No van came for the last delivery. Try the garage lift behind the office.'],
  'fm-trust':['Bullion vault','A stamp on the ingots shows a sun rising over the Frozen Mile.'],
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
