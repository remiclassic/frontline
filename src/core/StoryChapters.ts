import { DEFAULT_BATTLE, type BattleConfig, type Difficulty, type GameMode } from '../config';
import { huntingGround, type HuntOrder } from '../HuntSession';
import { frontierBattle, type FrontierOrder } from '../sim/FrontierRules';
import { blankScenario, scenarioBattle, type Scenario, type ScenarioGoal, type ScenarioSquad } from '../sim/Scenario';
import { MAPS } from '../world/maps';
import { fieldBattle } from './Battlefields';

export type StoryChoices = {
  repair?: 'mast' | 'span';
  train?: 'millwrights' | 'printers';
  seal?: 'public' | 'council';
  basin?: 'orchard' | 'rail';
};

export type StoryChapter = {
  id: string;
  title: string;
  map: string;
  intro: string;
  objective: string;
  outro: string;
  puzzleFirst: boolean;
};

export type StoryPhase = {
  battle: BattleConfig;
  scenario?: Scenario;
  hunt?: HuntOrder;
  frontier?: FrontierOrder;
  objective: string;
};

// The order and short IDs form the chapter-select and save contract. Keep the dispatches
// free of answers so a briefing works on either side of the chapter's investigation.
function chapter(id: string, title: string, map: string, puzzleFirst: boolean,
  intro: string, objective: string, outro: string): StoryChapter {
  return { id, title, map, puzzleFirst, intro, objective, outro };
}

export const storyChapters: StoryChapter[] = [
  chapter('01', 'The extra leaf', 'oakheart', false,
    'It’s Bell Day. You pull the rope for the morning roll. Eight brass tabs rise. A ninth knock tips Clover’s inkwell just as a Karst patrol rides in after the mail.',
    'Secure Outer Village, break through to Castle Grounds and identify the unclaimed leaf.',
    'On the back, two words in printer’s ink. “Still here.” The signature reads Fen. Marshal Rowan presses his seal into your paw. A tiny chip catches your sleeve. “Start at Printer Street.”'),
  chapter('02', 'Read it in the rain', 'mourning', true,
    'Rain has washed the addresses off a stack of proofs. The clerk took a rubbing across the canal before the cordon closed. His printing plate still shows the way.',
    'Decode the printer’s route and recover the copy at Silk Exchange.',
    'Eight stations are listed. The ninth has been cut away so neatly the paper still lies flat. Only one delivery mark survives, a chapel in the trenches.'),
  chapter('03', 'The silent beat', 'ravenspike', false,
    'A bell rings in a chapel with no roof. Wisp hears a gap where a note should be. The airship is already over the trench post.',
    'Drop with the squad, contest Ruined Chapel and send a reply.',
    'A page slides out of the bell book. At fourth dusk Prefect Senn will release the meltwater into a basin marked VACANT. Someone at Ironwood Relay tried to call it in.'),
  chapter('04', 'A light on the ford', 'ironwood', true,
    'One repair crew. A broken mast and a failing bridge. Fern rolls a map across the bonnet of a supply truck. “First get us a place to work.”',
    'Survey a campsite, establish a forward camp and restore the relay.',
    'The field phone clicks. “My name is Nell. Graft is the basin. That word on your paper is my house.” She asks for Bramble’s old orchard ledger. The crew waits for your order.'),
  chapter('05', 'Under the bark', 'valley', false,
    'Bramble kept the ledger in a dry loft. Thornback brought the loft down in one afternoon. Warden Lark meets you on the trail with three volunteers.',
    'Hunt and harvest Thornback, then count the households.',
    'Ash lifts the wet ink onto a clean sheet. Bramble puts a finger on the orchard brand. The same mark is carved into Rivet’s old lock register.'),
  chapter('06', 'Half a river', 'dreadmarsh', true,
    'The supply ferry lies crooked against a wall. Rivet reaches into the bell tower and takes down a little wooden model. “Show me how to make the two sides level.”',
    'Balance the locks, take the crossing and reach Drowned Priory.',
    'A brass gauge on the ferry reads nine marks. The survey crew who measured the surge never came home. Their last caravan ticket names the Hollowlands.'),
  chapter('07', 'No room for silver', 'hollowlands', true,
    'At Bracken Camp a torn tally is all that remains of the survey caravan. The infirmary wants medicine. The paymaster wants silver. You have one pannier.',
    'Read the manifest, bank cargo and escape the Hollowlands.',
    'Inside the lining are two freight slips, both signed at Switchback Station. Oak has gone ahead with bowls and barley for everyone on the list.'),
  chapter('08', 'The second carriage', 'frostbite', true,
    'Fen hobbles over on a bandaged leg. “Forty-two bowls. Did you count the server?” You hand yours to Nell. Take both crews to the junction. From there only one can catch the express to the foundry.',
    'Restore the timetable, deliver the train and escort the second crew by road.',
    'Senn calls Nell by name. “I heard all forty-three. I have eight towns below you.” The receiver goes quiet. He signs the release. Nell draws a second channel on the steamed glass.'),
  chapter('09', 'The lights between', 'shattered', true,
    'A survey launch capsizes below the lights. Senn orders a truce long enough for the Tidewater pilots to bring everyone in. One survivor has two bearings for an old survey post.',
    'Find the drowned post, then reclaim the three waterfront sectors.',
    'Inside a brass tube is a rubbing of a broken wheel. Six small marks run around the rim. In the centre is the stamp of Blackhammer Works.'),
  chapter('10', 'A wheel in negative', 'blackhammer', false,
    'The foreman recognises the stamp. “Crown Cut. We cast one wheel for it and buried the mould when the works closed.” Karst troops are searching the yard.',
    'Contest the Loading Yard and rebuild the casting bed.',
    'The wax cools. Six marks of water will fit through the Cut. Three still need a home. The foreman remembers a survey sewn into a royal banner. Only the ridge watchers know which one.'),
  chapter('11', 'A place above the clouds', 'greywatch', true,
    'Fog has erased the ridge. Wisp lays three roof sketches on the flight desk. “I drew these looking south. Keep that in mind when you go up.”',
    'Read the skyline, survey Goat Market and reach Fort Greywatch.',
    'The last watcher unwinds a thread of gold rush from her sleeve. It matches the border of the royal standard hanging over Crown Hall.'),
  chapter('12', 'The name in the wax', 'kingsfall', false,
    'Rain drums on the gates of Kingsfall. A messenger from the marshal asks you to send back the standard unopened. Clover offers you her letter knife.',
    'Carry the banners uphill and find who signed Graft away.',
    'Rowan sets his chipped seal on the table. “They asked me to hide their names. I hid the road as well.” The families came here to escape the draft. His engineer’s copy erased them from the flood map too.'),
  chapter('13', 'Forty-two stars', 'capital', false,
    'The Assembly needs an honest count before it will empty the orchard and rail yards. Fen’s medical transport has stalled by the crossing. There is one blank line in Clover’s book.',
    'Recover the medical transport, open Assembly Square and reconcile the roll.',
    'Nell reads back two separate all-clears. The orchard crew is safe. The last yard worker has crossed. Then the windows shake. Ash is falling on the Cut.'),
  chapter('14', 'What the ash uncovered', 'emberfall', false,
    'The old spillway is under a crust of black stone. The foundry needs fire amber to finish the wheel. Rivet packs two sheets of glass for impressions of the channel.',
    'Extract cargo from Emberfall and trace the old spillway.',
    'The outlet runs towards Twinfang. The foundry sends up the finished wheel. Both low sites can take water, but their gates share a spindle. Open either one and the other stays shut.'),
  chapter('15', 'The narrow country', 'twinfang', true,
    'A wagon carrying the wheel is too heavy for the old planks. Timber points to the shallows north of Fang Bridge. “We can lose the bridge. We can’t lose the road home.”',
    'Solve the detour and win the contest for connected territory.',
    'At the pass the entire sky moves. An immense iron hand comes down for the wheel. A voice from the deck asks who will walk the machine home.'),
  chapter('16', 'Let it answer', 'titans-reach', false,
    'Fourth dusk. Senn’s last guard holds the sanctuary. The melt is at the ninth mark. Nell sends one more message. “Whatever you choose, let us answer for ourselves.”',
    'Escort the Iron Colossus through seven sectors, then divide the river.',
    'Senn steps away from the gauge. Eight small clacks come down the line. A long pause. Then a ninth. “Sorry,” Nell says. “Had to find a chair. The little one wanted to do it.”'),

  chapter('D01', 'Two pulls before dawn', 'briarwood', false,
    'The night porter has a train full of empty cots and four dark signal houses. The cordon holds the clearing below the tracks.',
    'Win the fight under the trestle and clear the train.',
    'The porter unfolds the last cot, checks the hinges and falls asleep in it.'),
  chapter('D02', 'The wrong side of the cloth', 'ashwick', true,
    'The dyers left a pennant stitched into a piece of linen. Only one of the boats at the mill is waiting for you.',
    'Identify the boat, win the courtyard fight and reopen Bellwater Crossing.',
    'The pennant flutters over a boatload of dry blankets.'),
  chapter('D03', 'Whose shift was it?', 'iron', false,
    'A foundry clerk hid three families’ Bell Day leaves inside the shift lockers. The iron district is under curfew.',
    'Break the beacon line and return the leaves.',
    'Three families take turns at one enormous bread oven. Their leaves hang above the door.'),
  chapter('D04', 'One sled short', 'frost', false,
    'Three sleds ran boots out of Ranger Camp. Two came back. Snow is filling in the tracks and Frostfang is still on the trail.',
    'Harvest Frostfang and send a search party after the missing sled.',
    'The driver hangs boots in pairs along a washing line. By morning every pair has found its owner.'),
  chapter('D05', 'A window in the mist', 'alpine', false,
    'A surveyor has enough daylight left to flash four bearings. Stonemaw has made the pass impassable.',
    'Harvest Stonemaw and locate the surveyor.',
    'Her charts now paper one wall of a riverside school.'),
  chapter('D06', 'Mixed goods', 'jungle', false,
    'The boatwrights need resin. Someone has swapped every label in the storehouse and scattered the crates across the jungle.',
    'Win Hidden Supplies and sort the cargo.',
    'The patched skiff floats. The resin sets around one unmistakable pawprint.'),
  chapter('D07', 'The olives can wait', 'medcoast', true,
    'The growers offer their press cloth for the relief kitchens. How do you sling it from the Cloudberry without tearing the centre?',
    'Thread the sling and lead the coastal invasion.',
    'The cooks raise a new awning over a long outdoor table.'),
  chapter('D08', 'The salt ferry', 'coast', true,
    'The saltwrights have packed six sacks to preserve the catch for Graft. The harbour master refuses to sail with one rail in the water.',
    'Balance the sacks, moor the ferry and take Pearl Fort.',
    'Silver fish hang in rows outside the new smokehouse.'),
  chapter('D09', 'Fourteen seconds of quiet', 'frostwatch', false,
    'The mountain choir used to call the volunteer runners. Its youngest singer can still remember the tune, one bar at a time.',
    'Survive four waves in the Courtyard and finish the call.',
    'Four little music stands appear on the river steps. The runners are already coming.'),
  chapter('D10', 'The fountain measure', 'sunstone', false,
    'The potters have offered their kilns for roof tiles. Their fountain is on the far side of three gates.',
    'Take High Keep and measure the water for the test batch.',
    'An oak leaf is pressed into the first tile.'),
  chapter('D11', 'A road that moves', 'dust', true,
    'A caravan moves the water stop every time the cordon draws near. The driver has five full skins to take across the basin.',
    'Plan the water stops and win the changing objective chain.',
    'A caravan driver pours the spare skin into a sapling’s basin.'),
  chapter('D12', 'The roof with no chimney', 'reactor', true,
    'The laundry crew moved its dry sheets above the flood line. The laundress remembers a roof shape, but all the street signs have gone.',
    'Identify the store, survey the three roofs and secure the linen.',
    'White sheets billow from the shelter windows all along the river.'),
];

const squad = (name:string, roles:ScenarioSquad['roles'], wave?:number):ScenarioSquad =>
  ({name,kind:'infantry',roles,...(wave===undefined?{}:{wave})});
const patrol = (name:string, wave?:number) => squad(name,['leader','medic','support','rifleman'],wave);
const posted = (unit:ScenarioSquad,x:number,z:number):ScenarioSquad => ({...unit,opening:{x,z,yaw:Math.PI/2}});
const take = (obj:string,text:string):ScenarioGoal => ({team:0,kind:'capture',obj,text});
const reach = (obj:string,text:string,seconds?:number):ScenarioGoal => ({team:0,kind:'checkin',obj,text,seconds});
const survey = (obj:string,text:string):ScenarioGoal => ({team:0,kind:'survey',obj,text});
const radio = (at:number,text:string):Scenario['events'][number] => ({kind:'message',team:0,at,text});

/** Construct fresh settings on every deployment. Match mutates its configuration in play.
 * Only a scenario owns authored goals. A drop, hunt, expedition or moving Colossus
 * must run its own rules all the way to a verdict. */
export function storyPhases(id:string, choices:StoryChoices, difficulty:Difficulty):StoryPhase[] {
  const c=storyChapters.find(chapter=>chapter.id===id);
  if(!c)throw new Error('Unknown story chapter '+id);
  const map=c.map, field=MAPS[map];
  const casual=difficulty==='casual', veteran=difficulty==='veteran';
  const reserve=casual?50:veteran?-20:0;
  const mast=choices.repair==='mast', press=choices.train==='printers', council=choices.seal==='council';
  const native=(mode:GameMode, objective:string, options:Partial<BattleConfig>={}):StoryPhase=>({
    battle:{ ...DEFAULT_BATTLE, map, mode, difficulty, events:false, layer:'standard',
      weather:field.weather.default, time:field.weather.time, factions:['nwc','karst'],
      battlegroups:['combined','combined'], ...options }, objective
  });
  const mission=(objective:string, goals:ScenarioGoal[], options:Partial<Scenario>={}, setup:Partial<BattleConfig>={}):StoryPhase=>{
    const scenario:Scenario={
      ...blankScenario(),id:'bell-'+id.toLowerCase(),name:c.title,desc:c.intro,briefing:objective,
      map,goals,difficulty,layer:'standard',weather:field.weather.default,time:field.weather.time,
      factions:['nwc','karst'],tickets:[200+reserve,240],
      victory:[{team:0,when:'goals'},{team:1,when:'tickets'},{team:1,when:'time'}],...options,
    };
    return {scenario,objective,battle:{...scenarioBattle(scenario),events:false,...setup}};
  };
  const hunt=(beast:HuntOrder['id'],objective:string):StoryPhase=>{
    const battle=huntingGround(beast);
    return {hunt:{id:beast},objective,battle:{...battle,difficulty,minutes:battle.minutes+(casual?3:veteran?-1:0),
      factions:['nwc','karst'],battlegroups:['combined','combined']}};
  };
  const expedition=(mode:FrontierOrder['mode'],objective:string):StoryPhase=>{
    const frontier:FrontierOrder={mode,map,minutes:15,teamSize:12,difficulty:casual?0:veteran?5:mode==='lost'?2:3,team:0};
    return {frontier,objective,battle:{...frontierBattle(frontier),factions:['nwc','karst'],seed:mode==='lost'?9043:9066}};
  };

  switch(id) {
    case '01': return [mission('Hold Outer Village A for 25 seconds. Follow the track to the split gold seal or force the gate. Face it and hold Use to break through, then enter Castle Grounds B.',[
      reach('A','Stay at friendly Outer Village A for 25 s',25),
      {kind:'breach',team:0,obj:'B',text:'Break through to Castle Grounds B'},
      {kind:'rescue',team:0,count:1,optional:true,text:'Revive one teammate'},
    ],{
      teamSize:6,minutes:8,time:'morning',vehicles:[],owners:{A:-1,B:1,C:1,D:1},
      squads:[[patrol('Bell patrol')],[posted(squad('Carts',['leader','rifleman','rifleman']),-149,-26),
        posted(squad('Gate',['medic','rifleman','rifleman'],0),-110,-18)]],
      waves:[{at:casual?43:29,team:1,tickets:12,text:'The gate patrol has arrived.'}],
      events:[radio(3,'Clover · Everyone is inside. Meet me under the banner in Outer Village.'),radio(24,'Bryn · More uniforms at the gate. Keep the post open!')],
    })];
    case '02': return [mission('Claim Printer Street A. Secure Silk Exchange E and spend 30 seconds there under friendly control. The northern lock is shallow.',[
      take('A','Take Printer Street A'),reach('E','Guard Silk Exchange E for 30 s',30),
      {...take('D','Take Glassworks D'),optional:true},
    ],{
      layer:'signature',minutes:12,teamSize:8,vehicles:[],owners:{A:-1,B:-1,C:-1,D:1,E:1},
      events:[radio(15,'Acorn · Look north from Printer Street. The lock path leads all the way to the glass yard.'),
        {kind:'weather',at:130,weather:'overcast',text:'The shower has passed. The roller is across the river.'}],
    })];
    case '03': return [native('skyfall','Visit the match shop, board and jump. Hold Ruined Chapel C to drain Karst tickets. The patrol saves the bell book even if the drop fails.',
      {...fieldBattle(map,'skyfall'),factions:['nwc','karst'],difficulty})];
    case '04': return [mission('Build a forward camp as a team. Stop 90 m beyond HQ, step out and open Build near the truck. Spend 60 seconds at friendly Ironwood Relay D.',[
      {team:0,kind:'outpost',text:'Establish a friendly forward camp'},reach('D','Guard Ironwood Relay D for 60 s',60),
    ],{
      minutes:18,openingRide:'truck',supplies:[150,0],vehicles:['truck','medic','rover'],owners:{A:0,B:0,C:0,D:-1,E:1,F:1,G:1},
      squads:[[squad('Receiver',['leader','engineer','medic','support']),patrol('Mast'),patrol('Bridge')],
        [posted(patrol('Line'),-23,-20),posted(patrol('Bridge'),104,-4),patrol('Reserve',0)]],
      waves:[{at:casual?150:100,team:1,tickets:30}],
      events:[radio(6,'Fern · Find flat ground near Amber Fields. Keep the truck stopped and leave the building site clear.'),
        radio(82,'Acorn · A Karst reserve is marching out of the timber yard.'),
        {at:140,kind:'supplies',team:0,amount:80,text:'Fern · Tools and canvas from the yard.'}],
    })];
    case '05': return [hunt('thornback','Thin the packs and seal caves before hunting Thornback. Bait a charge into a boulder to break his guard. Approach the fallen boar and use Interact to harvest.')];
    case '06': return [mission((mast?'The restored mast brings a clear approach. ':'Alder Bridge is open. Extra supplies have arrived. ')+
      'Sail for 3 seconds. Take B and C, then reach friendly Drowned Priory D.',[
      {kind:'afloat',team:0,seconds:3,text:'Travel by water for 3 s'},take('B','Secure Bell Tower B'),take('C','Take Lantern Bridge C'),reach('D','Reach friendly Drowned Priory D'),
    ],{
      mode:'aas',minutes:18,openingRide:'boat',weather:mast?'clear':'fog',supplies:[mast?0:240,0],
      battlegroups:[mast?'recon':'logistics','combined'],vehicles:['boat','rover','truck','medic'],
      events:[radio(4,'Rivet · Turn north to reach shore. The Otter transport at HQ floats too.'),
        mast?radio(95,'Clover · We can see all the way to the tower from here.'):
          {at:95,kind:'weather',weather:'clear',text:'The mist has lifted over the tower.'}],
    },{transport:'amphibian'})];
    case '07': return [expedition('lost','Search for herbs and lost supplies. Bank cargo personally in a friendly ring. Call evacuation on foot and hold a pad for 15 seconds. Escape even if Karst leads.')];
    case '08': return [
      mission('Drive the Express forward to the end of the track. Leave the train and report to friendly Switchback Station C.',[
        {team:0,kind:'rail',text:'Deliver the Express to the siding'},reach('C','Reach friendly Switchback Station C'),
      ],{
        teamSize:8,minutes:12,vehicles:['rover','medic'],openingRide:'train',owners:{A:0,B:0,C:-1,D:1,E:1},
        events:[radio(6,'Timber · The end of the siding is just north of the platform. I’ll wait for you at C.')],
      },{transport:'train'}),
      native('convoy','Escort the second crew’s marked truck. It moves automatically with allies within 24 m and no enemy within 15 m. Deliver it or exhaust the ambush.',
        {layer:'signature',minutes:18,tickets:240,battlegroups:['logistics','recon']}),
    ];
    case '09': return [mission('Take the Otter out on the water for 3 seconds. Claim A, C and E in order. Meet the surveyor at friendly Salt Stores E.',[
      {team:0,kind:'afloat',text:'Travel by water for 3 s'},take('A','Take Netmakers Row A'),take('C','Take Gull Quay C'),reach('E','Reach friendly Salt Stores E'),
    ],{
      mode:'invasion',minutes:24,teamSize:16,layer:'signature',openingRide:'amphibian',time:'sunset',weather:'clear',
      battlegroups:['airmobile','light'],tickets:[320+reserve,300],
      events:[radio(8,'Tidewater · The Otter floats as you drive into deep water. Look for the shore south of Netmakers Row.'),
        radio(125,'Clover · Our surveyor is safe. Meet the pilots at the salt stores.')],
    },{transport:'amphibian'})];
    case '10': return [native('skirmish',(press?'The printers marked the crane lane. Light infantry brings extra tickets. ':'The millwrights sent support and medics. ')+
      'Contest Loading Yard B. The press crew carries the mould out even on defeat.',
      {layer:'signature',minutes:5,tickets:press?100:130,teamSize:6,vehicles:false,battlegroups:[press?'light':'rearguard','light'],weather:'overcast'})];
    case '11': return [mission('Survey Goat Market A from 12 m up or visit on foot. Take each post in order, then report to friendly Fort Greywatch E.',[
      survey('A','Survey A from the air or on foot'),take('C','Take Fort Lark C'),take('D','Secure Slate Camp D'),reach('E','Reach friendly Fort Greywatch E'),
    ],{
      mode:'invasion',layer:'signature',teamSize:16,minutes:24,tickets:[360+reserve,300],openingRide:'heli',
      battlegroups:['light','recon'],weather:'clear',
      events:[radio(6,'Wisp · Climb above the rooftops. A pass within 45 metres of the market flag will do.'),
        radio(60,'Wisp · The old chapel is the next stop after the market. You can change soldiers on the tactical map.')],
    })];
    case '12': return [native('siege','Take Pilgrim Market, Orchard Gate, Chapel Court and Crown Hall in order. Hold Use at a gate to force the bridge or break the cracked stone under a split gold seal.',
      {layer:'signature',teamSize:16,minutes:28,tickets:360+reserve,battlegroups:['mechanized','logistics'],weather:'rain',time:'morning'})];
    case '13': return [mission((council?'Nell’s couriers secured the crossing. ':'A Karst patrol stood down after reading the order. ')+
      'Restore the marked Haven and report to Assembly Square D under your banner.',[
      {team:0,kind:'recover',text:'Restore the Haven to 85% hull and 75% mobility'},reach('D','Reach friendly Assembly Square D'),
      {team:0,kind:'transport',count:100,optional:true,text:'Carry passengers for 100 m'},
    ],{
      mode:'frontlines',minutes:18,strandedMedic:{x:-115,z:20},vehicles:['rover','medic','truck'],
      owners:{A:0,B:0,C:council?0:-1,D:1,E:1},
      squads:[[squad('Relief',['leader','medic','crewman','engineer']),patrol('Station'),patrol('Assembly')],
        council?[patrol('Bridge'),patrol('Square'),patrol('Court')]:[patrol('Bridge'),patrol('Square')]],
      events:[radio(6,'Clover · Send an engineer or switch to the Vehicle Specialist at the Haven. The recovery team is on call.')],
    })];
    case '14': return [expedition('crystal','Look for fire amber. Migration opens new seams at the temple. Bank cargo in person, call evacuation on foot and hold a friendly pad for 15 seconds.')];
    case '15': return [native('territory',(mast?'Relay scouts join the column. ':'The bridge brings extra supply trucks. ')+
      'Capture linked cells beside friendly territory. Take 70% of the map, lead on land at timeout or exhaust the enemy.',
      {teamSize:16,minutes:18,tickets:240,transport:'recovery',battlegroups:[mast?'recon':'logistics','mechanized'],time:'sunset'})];
    case '16': return [native('breakthrough',(press?'The printers marked a drain under Broken City, north of the road. ':'The millwrights sent extra reserves for the march. ')+
      'Escort the Colossus through all seven sectors. Follow its work orders at the ravine, city, terrace and gate.',
      {...fieldBattle(map,'breakthrough'),difficulty,factions:['nwc','karst'],teamSize:16,tickets:(press?400:460)+reserve})];
    case 'D01': return [native('koth','Take Under the Trestle C. Holding the clearing drains enemy tickets. Win the round.',
      {layer:'signature',vehicles:false,teamSize:8,tickets:100,minutes:8,time:'morning'})];
    case 'D02': return [
      native('tdm','Win the courtyard fight. Each death costs a ticket. Lead when time runs out or exhaust the enemy.',
        {vehicles:false,teamSize:8,minutes:5,tickets:45}),
      native('frontlines','Reopen Bellwater Crossing. Push from Dyers’ Row through Mill Bridge. Win by ground or tickets.',
        {layer:'signature',vehicles:false,teamSize:12,minutes:10,tickets:140,time:'sunset'}),
    ];
    case 'D03': return [native('crowns','Hold each active beacon circle until its crown breaks. Push from Foundry Square to Power Plant and East Gate.',
      {minutes:12,teamSize:12,tickets:180,vehicles:false})];
    case 'D04': return [hunt('frostfang','Light the braziers. Lure Frostfang into a gold ring and dodge the leap. Use Interact beside the fallen wolf to harvest.')];
    case 'D05': return [hunt('stonemaw','Break amber pillars near Stonemaw. Jump as the shock wave reaches you, then hit the exposed plate. Harvest the fallen elder.')];
    case 'D06': return [native('caches','Search the indicated grids on foot. Scouts find caches faster. Hold a majority to drain enemy tickets and win.',
      {seed:4306,minutes:12,teamSize:12,tickets:145,battlegroups:['recon','light']})];
    case 'D07': return [mission('Survey Olive Terraces A from the Cloudberry at 12 m or on foot. Follow the active banners to the last sector at Cape Battery E.',[
      survey('A','Survey Olive Terraces A'),reach('E','Reach friendly Cape Battery E'),
    ],{mode:'invasion',minutes:20,teamSize:16,openingRide:'airship',tickets:[300+reserve,300]},{transport:'airship'})];
    case 'D08': return [mission('Board the Cormorant at the flagship. Sail east, brake at the buoy for five seconds and follow the pier lanterns to Pearl Fort B.',[
      {kind:'journey',team:0,text:'Moor at the gold buoy for 5 s'},reach('B','Reach friendly Pearl Fort B'),
    ],{
      // Journey checks the route identity and constructs the Pearl Sound island, deck and jetty.
      id:'pearl-harbour',vehicles:['boat','truck','medic','rover'],owners:{A:0,B:1,C:-1,D:1,E:1},minutes:14,
    })];
    case 'D09': return [native('survival','Defend Courtyard C against all four waves. Keep the flag and at least one reinforcement.',
      {minutes:8,tickets:75,teamSize:12,vehicles:false})];
    case 'D10': return [native('siege','Take four banners from Outer Village to High Keep. Hold Use at a gate or wall to break through. Follow the side tracks to the split gold seals for a faster breach.',
      {teamSize:16,minutes:18,tickets:300+reserve,time:'sunset'})];
    case 'D11': return [native('raas','Follow the revealed chain from Caravan Fort. Attack the next flag and defend the previous one. Win on tickets.',
      {teamSize:12,seed:4311,minutes:12,tickets:165})];
    case 'D12': return [mission('Fly the Swift over A, D and F at 12 m or higher, or visit on foot. Secure the Fire Station and report there on the ground. No time limit.',[
      survey('A','Survey Company Town'),survey('D','Survey Pump House'),survey('F','Survey Fire Station'),reach('F','Reach friendly Fire Station F'),
    ],{mode:'sandbox',openingRide:'plane',teamSize:8,vehicles:['rover','medic'],victory:[{team:0,when:'goals'}]},{transport:'plane'})];
    default: throw new Error('Missing story battle '+id);
  }
}
