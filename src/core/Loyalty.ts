import { build, cap, hold, opt, say, sup, wave, wx, type MissionDef } from './ScenarioKit';
import { COMPANY } from './Hearth';
import type { Scenario } from '../sim/Scenario';

/** Each letter has its own objectives, mid-mission change and ending.
 * Use the same scenario runner and debrief as campaigns. */
const letters: Pick<MissionDef,'title'|'map'|'briefing'|'goals'|'events'|'time'|'weather'|'bg'|'waves'|'own'>[]=[
  {title:'The Missing Page',map:'valley',time:'morning',weather:'fog',bg:['light','recon'],
    briefing:'Clover left the last page of the evacuation roll beside the ford. Secure River Crossing long enough for the search party to check the banks.',
    goals:[hold(0,'D',75,'Keep River Crossing D for 75 seconds'),opt({team:0,kind:'rescue',count:1,text:'Bring a teammate back to their feet'})],
    events:[say(7,'Clover · Look for blue paper under the willow.',0),wx(95,'clear','The mist lifts off the ford.')]},
  {title:'A Bushel for the Mill',map:'valley',time:'sunset',bg:['combined','light'],
    briefing:'The cider press is silent. Bramble has a cart of fruit at the Farmstead. Secure both ends of the lane before the fruit spoils.',
    goals:[cap(0,'A','Raise our colours at the Farmstead A'),cap(0,'C','Open Central Village C'),opt({team:0,kind:'transport',count:150,text:'Carry passengers for 150 m'})],
    events:[say(15,'Bramble · Two stops. The orchard and then the mill.',0)],waves:[wave(100,1,30,'An eastern patrol has arrived.') ]},
  {title:'The Ferry Bell',map:'medcoast',time:'sunset',weather:'rain',bg:['marines','light'],
    briefing:'Rivet’s ferry bell went missing during a gale. Hold the Harbour while the divers search, then collect them by the pier.',
    goals:[hold(0,'D',60,'Keep the Harbour D for one minute'),opt(cap(0,'E','Secure the cape E'))],
    events:[say(10,'Rivet · The tide turns soon. I’ll meet you at the pier.',0),wx(120,'overcast','The squall has passed.')]},
  {title:'The Barley Pot',map:'alpine',time:'afternoon',weather:'overcast',bg:['mountain','combined'],own:['F'],
    briefing:'Snow has cut off the shelters on the ridge. Guard Glacier Camp for Oak’s relief party and keep a route open through Saddle Fort.',
    goals:[hold(0,'F',150,'Guard Glacier Camp F for 150 seconds'),cap(0,'C','Open Saddle Fort C')],
    events:[wx(52,'rain','A snowstorm rolls down the mountain.'),sup(75,0,150,'Oak · The sledges came through! Supplies delivered.')]},
  {title:'A Dark Skylight',map:'capital',time:'night',bg:['recon','combined'],
    briefing:'The lamps have gone out. Wisp knows a path through the streets by starlight. Reach Assembly Square and secure it for the lamplighters.',
    goals:[hold(0,'D',70,'Keep Assembly Square D for 70 seconds'),opt(cap(0,'C','Take the River Bridge C'))],
    events:[say(6,'Wisp · The North Needle is just above the rooftops.',0),say(92,'Wisp · Listen for the chimes in the square.',0)]},
  {title:'Letters to the Hill',map:'jungle',time:'morning',bg:['rangers','recon'],
    briefing:'A season of letters is waiting in Acorn’s satchel. Clear a path across the river and reach the temple steps.',
    goals:[cap(0,'C','Secure River Crossing C'),hold(0,'B',45,'Hold the Old Temple B for 45 seconds')],
    events:[say(12,'Acorn · The steps start just past the river.',0),wx(120,'fog','Mist gathers beneath the canopy.')]},
  {title:'The Singing Wheels',map:'frost',time:'morning',weather:'rain',bg:['mechanized','mountain'],
    briefing:'A line of stranded travellers waits behind Timber’s cart. Get them moving and hold the bridge open for the rest of the convoy.',
    goals:[hold(0,'D',60,'Guard Ice Bridge D for one minute'),{team:0,kind:'transport',count:120,text:'Carry passengers for 120 m'}],
    events:[say(6,'Timber · Find a ride at headquarters. Your squad can board with you.',0),wx(96,'clear','The snow has stopped.')]},
];
export const loyalty:Scenario[]=letters.map((letter,i)=>build({id:'company',player:'nwc',enemy:'ironwood',side:0},{
  ...letter,id:COMPANY[i].name.toLowerCase(),brief:letter.title,desc:letter.briefing,rating:2,minutes:10,size:12,
  tickets:[250,250],plan:'attack'
}));
