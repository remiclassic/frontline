import type { Operation, OpMission } from './Operations';
import { blankScenario, type Scenario, type ScenarioGoal } from '../sim/Scenario';

function chapter(id:string,title:string,map:string,brief:string,goals:ScenarioGoal[],next:number,extra:Partial<Scenario>={},loss=next):OpMission {
  const scenario:Scenario={
    ...blankScenario(), id, name:title, map, desc:brief, briefing:brief, goals,
    teamSize:12, minutes:10, tickets:[250,230], rating:3,
    factions:['nwc','ironwood'],time:'morning',layer:'standard',
    victory:[{team:0,when:'goals'},{team:1,when:'tickets'},{team:1,when:'time'}],
    ...extra
  };
  return {title,brief,scenario,win:next,loss};
}
const route=(text:string):ScenarioGoal=>({kind:'journey',team:0,text});
const hold=(obj:string,seconds:number,text:string,optional=false):ScenarioGoal=>({team:0,kind:'hold',obj,seconds,text,optional});
const capture=(obj:string,text:string,optional=false):ScenarioGoal=>({team:0,kind:'capture',obj,text,optional});
const coast:Partial<Scenario>={
  factions:['tidewater','karst'],vehicles:['boat','truck','rover','medic'],owners:{A:0,B:1,C:-1,D:1,E:1},
  waves:[{team:0,at:120,tickets:35,text:'The last cutter has returned with reinforcements.'}]
};

export const LEGENDS:Operation[]=[
  {
    id:'tidewatch',name:'Tidewatch · The Pearl Sound',player:'tidewater',enemy:'karst',side:0,
    desc:'A floating headquarters, a shipyard to raise and a fortress on a tidal island. Two voyages with the Tidewatch crews.',
    missions:[
      chapter('pearl-harbour','The Saltwrights','coast',
        'Start on the flight deck. Board the marked cargo ferry with E. Sail east to the gold buoy west of B and brake there for five seconds to build the landing. Leave the helm with E, step right onto the pier and follow the lanterns through the sea cave to the fort.',
        [route('Moor at the buoy and build the landing'),capture('B','Raise the island banner'),hold('C',45,'Protect Fishing Village for 45 s',true)],1,
        {...coast,weather:'overcast',events:[{kind:'weather',at:85,weather:'clear',text:'The squall has passed. Look for the yellow harbour lights.'}]}),
      chapter('pearl-flight','The Albatross','coast',
        'Board the Cloudberry on the aft pad. Climb with Space, fly east with W and pass over B at least 12 m above ground to signal the fleet. Land with Ctrl and leave with E. The island guard must hold the fort for 30 seconds.',
        [route('Send the signal above B'),hold('B',30,'Guard the island fort for 30 s'),capture('E','Reopen the mainland harbour',true)],-1,
        {...coast,time:'sunset',rating:4})
    ]
  },
  {
    id:'crownroad',name:'The King’s Return',player:'nwc',enemy:'ironwood',side:0,
    desc:'Bring a kingdom home across six chapters. A lost shipment changes the route to the high citadel.',
    missions:[
      chapter('crown-rail','The Last Train','valley',
        'The Ironwood Express holds the last seed grain in the valley. Drive it to the end of the rails with W, then hold Farmstead while the millers unload.',
        [route('Deliver the Ironwood Express'),hold('A',45,'Secure Farmstead for 45 s'),capture('C','Reach Central Village',true)],1,
        {weather:'fog',owners:{A:0},events:[{kind:'message',at:40,text:'Every bag goes to the winter granary. Leave room for the millers.'}]},2),
      chapter('crown-winter','The Long Winter','frost',
        'Drive your loaded supply truck to Ranger Camp. Stop within 32 m of A for five seconds, then keep the fire lit through the blizzard.',
        [route('Unload winter provisions at A'),hold('A',90,'Keep Ranger Camp for 90 s'),{team:0,kind:'rescue',count:2,optional:true}],3,
        {time:'night',weather:'rain',owners:{A:0},supplies:[200,0],events:[{kind:'weather',at:130,weather:'fog',text:'The snow is lifting. Follow the light at the camp.'}]}),
      chapter('crown-river','The Great Crossing','valley',
        'The grain is lost. Take the Otter Ferry through the flooded channel and reach the far shore. The bridge must be in our hands before the wagons return.',
        [route('Float the ferry across to the east bank'),hold('D',30,'Keep the bridge open for 30 s')],3,
        {weather:'rain',owners:{D:1},events:[{kind:'weather',at:160,weather:'overcast',text:'Rain is easing at the ford.'}]}),
      chapter('crown-cloud','Castle in the Clouds','frostwatch',
        'Pilot the Cloudberry to the first mountain court. Fly above A with at least 12 m of clearance, land outside the gate and lead the ascent to the second court.',
        [route('Signal the airship over A'),capture('B','Take the second court'),capture('C','Raise a third banner',true)],4,
        {mode:'siege',minutes:15,weather:'overcast',rating:4}),
      chapter('crown-wild','The Fallen Kingdom','valley',
        'Reclaim the old grain road in order from west to east. The first banner opens the route through the central village.',
        [route('Secure Farmstead, then Central Village, then the crossing'),{team:0,kind:'rescue',count:3,optional:true}],5,
        {minutes:16,owners:{A:-1,C:1,D:1},time:'sunset',waves:[{at:135,team:1,tickets:40,text:'Riders have reached the east road.'}]}),
      chapter('crown-return','The King’s Return','oakheart',
        'The winter patrol and the valley guard have joined forces. Lead the united column through the gates and hold the High Keep until the coronation bells sound.',
        [hold('D',45,'Hold the High Keep for 45 s'),{team:0,kind:'transport',count:100,optional:true}],-1,
        {mode:'siege',teamSize:20,minutes:22,tickets:[410,350],rating:5,battlegroups:['mechanized','combined'],
          waves:[{at:100,team:0,tickets:60,text:'The winter patrol is here.'},{at:260,team:0,tickets:60,text:'The valley guard has crossed the ford.'}]})
    ]
  }
];
