import type { Scenario } from '../sim/Scenario';
import type { FactionId } from '../sim/Factions';
import { build, cap, hold, destroy, elim, survive, opt, say, wx, sup, tix, wave, type T, type MissionDef } from './ScenarioKit';

/**
 * Stand-alone example scenarios, one or more on every battlefield, written with the same kit as the campaigns.
 * They show the format off (factions, goals, optional goals, timed events, reinforcement waves, starting owners)
 * and can be copied into the scenario editor. Modes whose result depends on their own rules (invasion, convoy,
 * survival) are left out: a scenario's victory conditions replace the mode's.
 */
const ex = (player: FactionId, enemy: FactionId, side: T, d: MissionDef): Scenario => build({ id: '', player, enemy, side }, d);
const P: T = 0, E: T = 1;

export const MORE_EXAMPLES: Scenario[] = [
  // ---------------------------------------------------------------- Green Valley
  ex('aurora', 'nwc', P, {
    id: 'radiosilence', title: 'Radio Silence', brief: 'Take the Radio Tower in the dark and keep it quiet.', map: 'valley', time: 'night', minutes: 12, rating: 2,
    bg: ['recon', 'combined'], tickets: [180, 180], plan: 'attack', desc: 'A night raid on the valley relay: take the tower and hold it while the Coalition is deaf.',
    briefing: 'The Coalition coordinates the whole valley through the Radio Tower. Take it under cover of darkness and hold it for four minutes; without it, their squads are fighting blind.',
    goals: [cap(P, 'B', 'Take the Radio Tower'), hold(P, 'B', 240, 'Hold the Radio Tower for four minutes'), opt(elim(P, 12, 'Defeat twelve defenders'))],
    events: [say(4, 'Command: radio silence until the tower is ours.', P)],
  }),
  ex('tidewater', 'ironwood', P, {
    id: 'valleyking', title: 'King of the Valley', brief: 'One village, two forces, eight minutes.', map: 'valley', mode: 'koth', minutes: 8, size: 8, rating: 1,
    bg: ['combined', 'combined'], tickets: [150, 150], plan: 'battle', desc: 'A short fight over the Central Village. Whoever holds it drains the other side.',
    briefing: 'Both sides want the Central Village and only one can have it. Hold it and the enemy bleeds tickets; lose it and you do.',
    goals: [opt(elim(P, 15, 'Defeat fifteen enemy soldiers'))],
    events: [say(3, 'Command: the village. Take it and keep it.', P)],
  }),
  // ---------------------------------------------------------------- Dust Basin
  ex('mdp', 'karst', P, {
    id: 'caravanraid', title: 'Caravan Raid', brief: 'Hit the supply convoys crossing the basin.', map: 'dust', minutes: 12, time: 'morning', rating: 4,
    bg: ['recon', 'logistics'], tickets: [190, 200], plan: 'attack', desc: 'Fast raiders against a supply column: burn the trucks and get out.',
    briefing: 'A Karst supply column is crossing the Dust Basin. Destroy three of their vehicles and thin out the escort; do not get pinned down near their outposts.',
    goals: [destroy(P, 3, 'Destroy three Karst vehicles'), elim(P, 15, 'Defeat fifteen escorts'), opt(cap(P, 'C', 'Take the Old Market'))],
    events: [say(4, 'Command: trucks first, then the escort.', P), wx(300, 'fog', 'A dust storm is rolling across the basin.')],
  }),
  ex('karst', 'mdp', P, {
    id: 'basinbrawl', title: 'Basin Brawl', brief: 'No objectives: every death costs a ticket.', map: 'dust', mode: 'tdm', minutes: 8, size: 8, rating: 1,
    bg: ['light', 'light'], tickets: [100, 100], plan: 'battle', desc: 'Infantry only, eight on eight, first to run out of tickets loses.',
    briefing: 'No objectives, no vehicles to speak of: two light infantry companies meet in the basin. Every soldier lost costs a ticket.',
    goals: [opt(elim(P, 20, 'Defeat twenty enemy soldiers'))],
    events: [say(3, 'Command: stay together and trade well.', P)],
  }),
  // ---------------------------------------------------------------- Frostline
  ex('karst', 'aurora', P, {
    id: 'icebridgeambush', title: 'Ice Bridge Ambush', brief: 'Seize the bridge and hold it against the guard.', map: 'frost', minutes: 14, time: 'sunset', weather: 'overcast', rating: 3,
    bg: ['bastion', 'mountain'], tickets: [200, 200], plan: 'attack', desc: 'Karst pioneers try to take and fortify the only crossing on the frozen river.',
    briefing: 'Take the Ice Bridge, dig in and hold it for four minutes. The Highland Guard will come at it from the high ground; build cover before they arrive.',
    goals: [cap(P, 'D', 'Take the Ice Bridge'), hold(P, 'D', 240, 'Hold the Ice Bridge for four minutes'), opt(destroy(P, 2, 'Destroy two Guard vehicles'))],
    events: [say(4, 'Command: take it, then build.', P), sup(120, P, 150, 'Command: construction supplies at your outposts.')],
  }),
  ex('nwc', 'aurora', P, {
    id: 'whiteout', title: 'Whiteout', brief: 'A tug of war along the frozen front in thick fog.', map: 'frost', mode: 'frontlines', weather: 'fog', minutes: 15, rating: 3,
    bg: ['combined', 'mountain'], tickets: [250, 220], plan: 'battle', desc: 'Fog, snow and one line of objectives: push the front or be pushed.',
    briefing: 'Visibility is down to a few dozen metres. Only the points on the front line can change hands: push it forward and keep your squads together.',
    goals: [opt(elim(P, 25, 'Defeat twenty-five guardsmen'))],
    events: [say(3, 'Command: you will hear them before you see them.', P), wx(420, 'rain', 'Snow is starting to fall.')],
  }),
  // ---------------------------------------------------------------- Ironworks
  ex('nwc', 'mdp', P, {
    id: 'foundrynight', title: 'Foundry Night', brief: 'Take the square and the plant before dawn.', map: 'iron', time: 'night', minutes: 15, rating: 3,
    bg: ['combined', 'mechanized'], tickets: [220, 200], plan: 'attack', desc: 'A night assault into the heart of the industrial city.',
    briefing: 'Take Foundry Square and the Power Plant before first light. The Pact has carriers in the streets: engineers and support gunners up front.',
    goals: [cap(P, 'C', 'Take Foundry Square'), cap(P, 'D', 'Take the Power Plant'), opt(destroy(P, 2, 'Destroy two carriers'))],
    events: [say(4, 'Command: quiet until the square.', P)], waves: [wave(360, E, 50, 'Pact reserves are moving into the city.')],
  }),
  ex('karst', 'tidewater', P, {
    id: 'blocks', title: 'Block by Block', brief: 'Territory control through the city blocks.', map: 'iron', mode: 'territory', minutes: 15, rating: 3,
    bg: ['bastion', 'marines'], tickets: [250, 220], plan: 'battle', desc: 'Every hundred metres of the city is a region to win; ground cut off is lost.',
    briefing: 'The city is split into regions. Take ground that borders what you hold and keep it connected to your headquarters: cut-off blocks fall.',
    goals: [opt(elim(P, 25, 'Defeat twenty-five marines'))],
    events: [say(3, 'Command: build as you go.', P)],
  }),
  // ---------------------------------------------------------------- Broken Coast
  ex('tidewater', 'nwc', P, {
    id: 'fishingvillage', title: 'The Fishing Village', brief: 'Take the village above the beach and hold it.', map: 'coast', time: 'morning', minutes: 12, rating: 2,
    bg: ['marines', 'combined'], tickets: [200, 180], plan: 'attack', desc: 'A landing at dawn on the broken coast.',
    briefing: 'Take the Fishing Village and hold it for three minutes: it gives the landing a harbour for the boats that follow.',
    goals: [cap(P, 'C', 'Take the Fishing Village'), hold(P, 'C', 180, 'Hold the village for three minutes'), opt(cap(P, 'B', 'Take Lighthouse Point'))],
    events: [say(4, 'Command: off the beach and into the village.', P)],
  }),
  ex('ironwood', 'mdp', P, {
    id: 'fortroute', title: 'The Fort Road', brief: 'A random route through the coast: advance and secure.', map: 'coast', mode: 'raas', minutes: 15, rating: 4,
    bg: ['rangers', 'combined'], tickets: [260, 210], plan: 'battle', desc: 'Neither side knows the route ahead until the next point is revealed.',
    briefing: 'The route through the coast is drawn at the start. Take the points in order; each new one is only revealed when the last one falls.',
    goals: [opt(elim(P, 25, 'Defeat twenty-five Pact soldiers'))],
    events: [say(3, 'Command: next point, then the next.', P)],
  }),
  // ---------------------------------------------------------------- Alpine Divide
  ex('aurora', 'karst', P, {
    id: 'glaciercamp', title: 'Glacier Camp', brief: 'Take the camp on the glacier in falling snow.', map: 'alpine', weather: 'rain', minutes: 16, size: 16, rating: 4,
    bg: ['mountain', 'bastion'], tickets: [240, 240], plan: 'attack', desc: 'A long fight up the glacier in a snowstorm.',
    briefing: 'The Karst have fortified the Glacier Camp on the southern ice. Take it and hold it for four minutes; their strongpoints will be dug in and the snow will hide them.',
    goals: [cap(P, 'F', 'Take the Glacier Camp'), hold(P, 'F', 240, 'Hold the Glacier Camp for four minutes'), opt(cap(P, 'C', 'Take the Saddle Fort'))],
    events: [say(4, 'Command: the ice is yours if you want it.', P)], waves: [wave(420, E, 60, 'Karst reinforcements are on the glacier road.')],
  }),
  ex('aurora', 'mdp', P, {
    id: 'highground', title: 'The High Ground', brief: 'King of the Hill on the Divide.', map: 'alpine', mode: 'koth', minutes: 10, rating: 2,
    bg: ['mountain', 'strike'], tickets: [180, 180], plan: 'battle', desc: 'One objective in the middle of the Divide, held by whoever can.',
    briefing: 'One point matters today. Hold it and the Pact bleeds; let them have it and you do.',
    goals: [opt(elim(P, 20, 'Defeat twenty Pact soldiers'))],
    events: [say(3, 'Command: the high ground answers to us.', P)],
  }),
  // ---------------------------------------------------------------- Reactor Zone
  ex('nwc', 'karst', P, {
    id: 'meltdownwatch', title: 'Meltdown Watch', brief: 'Hold the reactor block in the steam and fog.', map: 'reactor', weather: 'fog', minutes: 12, rating: 4,
    bg: ['rearguard', 'bastion'], tickets: [200, 220], plan: 'defend', desc: 'A defence of the reactor block while engineers make it safe.',
    briefing: 'Our engineers are inside the Reactor Block making it safe. Hold it for four minutes. The Karst know exactly where we are.',
    goals: [hold(P, 'C', 240, 'Hold the Reactor Block for four minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'C', 'Take the Reactor Block')],
    events: [say(3, 'Command: four minutes. The engineers need four minutes.', P), tix(180, P, 30, 'Command: a section from the substation has joined you.')], waves: [wave(150, E, 60, 'Karst assault pioneers are moving on the block.')],
  }),
  ex('karst', 'mdp', P, {
    id: 'coolingtowers', title: 'Under the Cooling Towers', brief: 'A front line across the plant.', map: 'reactor', mode: 'frontlines', minutes: 15, rating: 3,
    bg: ['bastion', 'strike'], tickets: [250, 220], plan: 'battle', desc: 'Push the front across the power plant, one point at a time.',
    briefing: 'Only the points on the front line can change hands. Push it east through the plant, and build where you stand.',
    goals: [opt(destroy(P, 2, 'Destroy two Pact carriers'))],
    events: [say(3, 'Command: every stone a fortress.', P)],
  }),
  ex('ironwood', 'karst', P, {
    id: 'substation', title: 'Substation Sabotage', brief: 'A night raid on the plant\'s vehicles.', map: 'reactor', time: 'night', minutes: 12, rating: 4,
    bg: ['rangers', 'bastion'], tickets: [170, 220], plan: 'attack', desc: 'Few rangers, no armour, and a lot of Karst vehicles to burn.',
    briefing: 'Slip into the plant after dark and destroy three Karst vehicles, then take down twelve of the garrison. There are not many of you: pick your fights.',
    goals: [destroy(P, 3, 'Destroy three Karst vehicles'), elim(P, 12, 'Defeat twelve defenders'), opt(cap(P, 'B', 'Take the Substation'))],
    events: [say(4, 'Command: quiet now. Burn the vehicles.', P)],
  }),
  // ---------------------------------------------------------------- Mediterranean Coast
  ex('mdp', 'tidewater', P, {
    id: 'monasterysiege', title: 'Monastery Siege', brief: 'Take the monastery on the ridge and hold it.', map: 'medcoast', minutes: 14, rating: 3,
    bg: ['strike', 'marines'], tickets: [220, 200], plan: 'attack', desc: 'Pact armour climbs to the monastery above the coast.',
    briefing: 'Take the Monastery and hold it for four minutes. From its walls you can see every road to the harbour.',
    goals: [cap(P, 'B', 'Take the Monastery'), hold(P, 'B', 240, 'Hold the Monastery for four minutes'), opt(destroy(P, 2, 'Destroy two Tidewater vehicles'))],
    events: [say(4, 'Command: up the hill. Carriers lead.', P), wx(360, 'overcast', 'Cloud is coming in off the sea.')],
  }),
  ex('tidewater', 'karst', P, {
    id: 'harbourlights', title: 'Harbour Lights', brief: 'Take the harbour and the cape battery by night.', map: 'medcoast', time: 'night', minutes: 16, size: 16, rating: 4,
    bg: ['marines', 'bastion'], tickets: [240, 240], plan: 'attack', desc: 'A night landing against a fortified harbour.',
    briefing: 'The Karst hold the Harbour and the Cape Battery with dug-in strongpoints. Take both before dawn; boats are on the shore if you want to come in from the sea.',
    goals: [cap(P, 'D', 'Take the Harbour'), cap(P, 'E', 'Take the Cape Battery'), opt(elim(P, 25, 'Defeat twenty-five defenders'))],
    events: [say(4, 'Command: lights out, boats in.', P)], waves: [wave(420, E, 60, 'Karst reinforcements have reached the harbour.')],
  }),
  ex('tidewater', 'mdp', P, {
    id: 'oldtownstreets', title: 'Old Town Streets', brief: 'Team deathmatch in the alleys.', map: 'medcoast', mode: 'tdm', minutes: 10, size: 8, rating: 1,
    bg: ['light', 'light'], tickets: [100, 100], plan: 'battle', desc: 'Eight on eight in narrow streets. Every death costs a ticket.',
    briefing: 'No objectives. Two infantry platoons in the Old Town: keep your squad together and trade well.',
    goals: [opt(elim(P, 20, 'Defeat twenty Pact soldiers'))],
    events: [say(3, 'Command: watch the corners.', P)],
  }),
  // ---------------------------------------------------------------- Emerald Jungle
  ex('ironwood', 'nwc', P, {
    id: 'templerun', title: 'Temple Run', brief: 'Take the old temple and hold its terraces.', map: 'jungle', minutes: 14, time: 'morning', weather: 'overcast', rating: 3,
    bg: ['rangers', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'Up the temple steps through the jungle.',
    briefing: 'Take the Old Temple and hold it for three minutes. The Coalition will try to take it back from the river side.',
    goals: [cap(P, 'B', 'Take the Old Temple'), hold(P, 'B', 180, 'Hold the temple for three minutes'), opt(elim(P, 15, 'Defeat fifteen defenders'))],
    events: [say(4, 'Command: up the steps.', P), wx(300, 'rain', 'Rain on the canopy.')],
  }),
  ex('tidewater', 'ironwood', P, {
    id: 'riverpatrol', title: 'River Patrol', brief: 'Clear the river crossing and sink what you find.', map: 'jungle', weather: 'rain', minutes: 12, rating: 3,
    bg: ['marines', 'rangers'], tickets: [200, 220], plan: 'attack', desc: 'Marines on the river against rangers in the trees.',
    briefing: 'Take the River Crossing. Ranger quads and transports have been seen along the banks: destroy two if you can.',
    goals: [cap(P, 'C', 'Take the River Crossing'), opt(destroy(P, 2, 'Destroy two ranger vehicles'))],
    events: [say(4, 'Command: the river is ours today.', P)],
  }),
  ex('ironwood', 'mdp', P, {
    id: 'greenhell', title: 'Green Hell', brief: 'Territory control under the canopy.', map: 'jungle', mode: 'territory', minutes: 15, rating: 4,
    bg: ['rangers', 'strike'], tickets: [230, 200], plan: 'battle', desc: 'Rangers on foot against a strike column in the jungle.',
    briefing: 'The jungle is split into regions. Their carriers are strong on the tracks and weak in the trees: fight where they cannot follow.',
    goals: [opt(destroy(P, 2, 'Destroy two carriers'))],
    events: [say(3, 'Command: the forest fights with us.', P)],
  }),
  // ---------------------------------------------------------------- Capital District
  ex('nwc', 'karst', P, {
    id: 'embassy', title: 'Embassy Evacuation', brief: 'Hold Embassy Row until the last convoy is out.', map: 'capital', time: 'night', minutes: 12, rating: 4,
    bg: ['rearguard', 'bastion'], tickets: [180, 260], plan: 'defend', desc: 'A night defence of the embassy quarter.',
    briefing: 'The last evacuation convoy is leaving Embassy Row. Hold it for six minutes, and bring everyone home.',
    goals: [hold(P, 'B', 360, 'Hold Embassy Row for six minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'B', 'Take Embassy Row')],
    events: [say(3, 'Command: six minutes. Then everyone goes home.', P), sup(150, P, 150, 'Command: supplies delivered to your outposts.')], waves: [wave(200, E, 60, 'Karst armour is moving down Embassy Row.')],
  }),
  ex('nwc', 'karst', P, {
    id: 'assembly', title: 'Assembly Square', brief: 'Take the bridge and the square.', map: 'capital', minutes: 16, size: 16, rating: 4,
    bg: ['combined', 'bastion'], tickets: [270, 240], plan: 'attack', desc: 'A daylight assault across the river into the government quarter.',
    briefing: 'Take the River Bridge, then Assembly Square beyond it. The Karst have fortified the colonnade: armour and engineers together.',
    goals: [cap(P, 'C', 'Take the River Bridge'), cap(P, 'D', 'Take Assembly Square'), opt(destroy(P, 2, 'Destroy two Karst carriers'))],
    events: [say(4, 'Command: across the bridge.', P)], waves: [wave(420, E, 60, 'The Karst garrison has been reinforced.')],
  }),
  ex('mdp', 'aurora', P, {
    id: 'capitalclash', title: 'Capital Clash', brief: 'A random route through the capital.', map: 'capital', mode: 'raas', minutes: 15, rating: 3,
    bg: ['strike', 'mountain'], tickets: [220, 220], plan: 'battle', desc: 'Neither side knows the next point until the last one falls.',
    briefing: 'The route through the capital is drawn at the start. Take each point in turn; the next one is revealed only when the last one falls.',
    goals: [opt(elim(P, 25, 'Defeat twenty-five guardsmen')), opt(survive(P, 600, 'Still be fighting after ten minutes'))],
    events: [say(3, 'Command: strike first.', P)],
  }),
  ...[
    ['oakheart','Orchard Road','Bring the valley patrol through the village and into the woods.'],
    ['frostwatch','Pass of Pines','Climb the switchbacks and secure the snowy courtyard.'],
    ['sunstone','Amber Bells','Cross the fountain squares and reach the sandstone keep.'],
  ].map(([map,title,brief],i)=>ex('aurora','ironwood',P,{
    id:map+'march',map,title,brief,desc:brief,briefing:brief+' Capture each banner to raise the next gate. The defenders win if time expires.',
    mode:'siege',minutes:18,rating:i+2,bg:['combined','combined'],tickets:[300,300],plan:'attack',
    goals:[cap(P,'A','Take the village'),cap(P,'B','Take the grounds'),cap(P,'C','Take the courtyard'),cap(P,'D','Take the keep')],
    events:[say(3,'The first banner lies in the outer village.',P)],
  })),
  ex('ironwood','mdp',P,{
    id:'lastbroadcast', map:'ironwood', title:'The Last Broadcast', brief:'Get the relay back on the air.',
    desc:'A supply column needs two minutes of clear radio contact before it can cross the river.',
    briefing:'Take Ironwood Relay on the central rise. Hold it until the whole message gets through. If the bridge is lost, look for the southern ford by Reed Farm.',
    layer:'signature', time:'morning', size:20, minutes:15, rating:3, plan:'attack',
    bg:['combined','mechanized'], tickets:[260,240], supplies:100,
    goals:[cap(P,'D','Restore the relay'),hold(P,'D',120,'Broadcast for two minutes'),opt(cap(P,'F','Secure Reed Farm'))],
    events:[sup(150,P,150,'The farmers have sent timber for the forward camps.'),wx(300,'rain','Rain is sweeping in from Bellwood.')],
  }),
  ex('tidewater','karst',P,{
    id:'gulltide', map:'shattered', title:'At the Turn of the Tide', brief:'Hold the harbour until the fleet arrives.',
    desc:'Bring the first landing party from Netmakers Row to Gull Quay before the fog lifts.',
    briefing:'Your boats are waiting offshore. Reach the quay by water or cross the hills beside Broken Fort. Keep the landing open for ninety seconds.',
    mode:'aas', layer:'signature', time:'sunset', size:20, minutes:15, rating:3, plan:'attack',
    bg:['marines','light'], tickets:[225,210], own:['A'],
    goals:[cap(P,'C','Take Gull Quay'),hold(P,'C',90,'Keep the quay open'),opt(cap(P,'E','Reach the Salt Stores'))],
    events:[wx(35,'fog','Sea mist is spreading across the harbour.'),wx(270,'clear','The fleet can see the quay again.')],
  }),
  ex('nwc','aurora',P,{
    id:'fangwatch', map:'twinfang', title:'The Two Keeps', brief:'Win the crossing and protect the keep.',
    desc:'A tug of war between two keeps. The northern shallows let a squad bypass the bridge.',
    briefing:'Each side starts with one keep. Take Fang Bridge and Ash Keep to win. If the other side occupies Ember Keep for ninety seconds, the gorge is lost.',
    mode:'frontlines', layer:'signature', time:'sunset', size:16, minutes:12, rating:3, plan:'defend',
    bg:['mechanized','mechanized'], tickets:[210,210],
    goals:[cap(P,'C','Cross Fang Bridge'),cap(P,'E','Take Ash Keep')], enemy:[cap(E,'A','Take Ember Keep')],
    events:[say(25,'The northern ford is shallow enough for the carriers.',P)],
  }),
  ex('aurora','mdp',P,{
    id:'snowbell', map:'frostbite', title:'Snowbell Night Mail', brief:'Stay at the station through the snowfall.',
    desc:'The night mail is overdue. Protect the platform until the last passengers reach safety.',
    briefing:'Switchback Station stands below Fort Rime. The frozen lake offers a second approach to the platform. Hold the station for four uninterrupted minutes.',
    time:'night', weather:'rain', minutes:12, size:16, rating:4, plan:'defend',
    bg:['mountain','combined'], tickets:[165,225],
    goals:[hold(P,'C',240,'Keep the station for four minutes')], enemy:[cap(E,'C','Occupy the station')],
    events:[wx(120,'overcast','The snowfall has eased. Watch the ice.'),wx(225,'rain','Another squall is coming over Fort Rime.')],
  }),
  ex('nwc','karst',P,{
    id:'crownprocession', map:'kingsfall', title:'The Bell Ringers', brief:'Raise the banners up to Crown Hall.',
    desc:'The market opens the first gate. Three courtyards stand between your column and Crown Hall.',
    briefing:'Capture each banner in turn to raise the next gate. The orchard path leads around the walls. The chapel stands above the road to Crown Hall.',
    mode:'siege', layer:'signature', time:'morning', weather:'overcast', size:16, minutes:20, rating:4, plan:'attack',
    bg:['mechanized','logistics'], tickets:[310,310],
    goals:[cap(P,'A','Clear Pilgrim Market'),cap(P,'B','Take Orchard Gate'),cap(P,'C','Raise the chapel banner'),cap(P,'D','Enter Crown Hall')],
    events:[sup(200,P,200,'The orchard wagons have brought fresh supplies.')],
  }),
  ex('tidewater','ironwood',P,{
    id:'dyersbell', map:'ashwick', title:'The Dyers’ Bell', brief:'Meet the evening shift on Mill Bridge.',
    desc:'A short contest for the bridge between the two banks of the city canal.',
    briefing:'Mill Bridge is the only scoring point. The southern ford leads back to the opposite bank if the bridge falls. Keep the bridge for a full minute for a bonus.',
    mode:'koth', layer:'signature', time:'sunset', size:8, minutes:8, rating:2, plan:'battle',
    bg:['light','light'], tickets:[85,85], goals:[opt(hold(P,'C',60,'Hold the bridge for a minute'))],
    events:[wx(180,'fog','Mist is gathering over the canal.')],
  }),
  ex('mdp','nwc',P,{
    id:'lastshift', map:'blackhammer', title:'Last Shift', brief:'Claim the loading yard before the whistle.',
    desc:'Six a side, five minutes and one loading yard between the factory gates.',
    briefing:'Meet the other shift beneath the crane. Cut through the open bays or take the outside route past the containers. Each second in control costs the other team tickets.',
    mode:'skirmish', layer:'signature', weather:'overcast', size:6, minutes:5, rating:1, plan:'battle',
    bg:['light','light'], tickets:[80,80], goals:[opt(hold(P,'B',30,'Hold the yard for thirty seconds'))],
  }),
  ex('ironwood','aurora',P,{
    id:'antlertrail', map:'hollowlands', title:'The Antler Trail', brief:'Find the missing stores in the basin.',
    desc:'A race to find three supply caches in the old forest as morning mist clears.',
    briefing:'Check the indicated grids on foot. Scouts can find supplies from farther away. Hold more of the stores than the opposing patrol to drain their tickets.',
    mode:'caches', layer:'signature', time:'morning', weather:'fog', size:16, minutes:15, rating:3, plan:'battle',
    bg:['rangers','mountain'], tickets:[180,180], goals:[opt(survive(P,420,'Keep the patrol in the field for seven minutes'))],
    events:[wx(200,'clear','First sunlight is reaching the forest floor.')],
  }),
  ex('karst','tidewater',P,{
    id:'marshlights', map:'dreadmarsh', title:'Lanterns in the Reeds', brief:'Light the way to the Salt Works.',
    desc:'Guide the salt caravan from Reed Hamlet across the marsh as the lanterns are lit.',
    briefing:'Claim Lantern Bridge, then follow the causeway to the Salt Works. A relief patrol from Reed Hamlet will join you after four minutes.',
    mode:'aas', layer:'signature', time:'sunset', weather:'fog', size:12, minutes:15, rating:4, plan:'attack',
    bg:['recon','recon'], tickets:[165,205],
    goals:[cap(P,'C','Light Lantern Bridge'),hold(P,'E',45,'Guard the Salt Works for 45 seconds')],
    waves:[wave(240,P,35,'The relief patrol has reached Reed Hamlet.')],
  }),
  ex('aurora','karst',P,{
    id:'embervigil', map:'emberfall', title:'Ember Vigil', brief:'Stand watch at the Ashen Temple.',
    desc:'Survive two ash squalls while guarding the temple on the rim of the caldera.',
    briefing:'Hold the temple for three uninterrupted minutes. The opposing army wins if it occupies the site for ninety seconds. Watch the paths past the kiln and the fumarole.',
    mode:'conquest', layer:'signature', time:'sunset', weather:'overcast', size:12, minutes:10, rating:4, plan:'defend',
    bg:['light','light'], tickets:[145,180],
    goals:[hold(P,'C',180,'Guard the temple for three minutes')], enemy:[cap(E,'C','Take the temple')],
    events:[wx(40,'rain','Ash is falling on the temple.'),wx(90,'overcast','The paths are visible again.'),wx(150,'rain','The second squall has reached the rim.')],
  }),
  ex('nwc','karst',P,{
    id:'ravenbell', map:'ravenspike', title:'The Chapel Bell', brief:'Carry the line through the ruined chapel.',
    desc:'Two woodland companies meet under the rose window as a storm arrives.',
    briefing:'Take the chapel at C and hold for two minutes. Amber lanterns mark the timber galleries. The boards are quicker than the mud.',
    mode:'frontlines', layer:'signature', time:'sunset', weather:'clear', size:12, minutes:15, rating:3, plan:'attack',
    bg:['light','light'], tickets:[180,180],
    goals:[cap(P,'C','Reach the rose window'),hold(P,'C',120,'Keep the bell for two minutes'),opt(cap(P,'B','Take the redoubt'))],
    events:[wx(55,'rain','Rain is filling the craters.'),wx(180,'overcast','The storm has passed over the wood.')],
  }),
  ex('ironwood','aurora',P,{
    id:'briarsignal', map:'briarwood', title:'First Train', brief:'Hold the clearing under the timber trestle.',
    desc:'Fog drifts across the tracks as the first train arrives.',
    briefing:'The railway runs above the clearing. Hold C to drain the opposing tickets. The sawmill path runs high above the cut.',
    mode:'koth', layer:'signature', time:'morning', weather:'clear', size:12, minutes:10, rating:2, plan:'battle',
    bg:['light','light'], tickets:[110,110], goals:[opt(hold(P,'C',75,'Hold the clearing for 75 seconds'))],
    events:[wx(100,'fog','The morning mist has reached the railway.'),wx(194,'clear','The mist is lifting.')],
  }),
  ex('aurora','mdp',P,{
    id:'larkpass', map:'greywatch', title:'The Lark Ascent', brief:'Climb from Goat Market to Fort Lark.',
    desc:'A mountain crossing at first light. The road turns sharply at the chapel.',
    briefing:'Begin at Goat Market. Claim Chapel Bend and keep Fort Lark for ninety seconds.',
    mode:'aas', layer:'signature', time:'morning', weather:'clear', size:16, minutes:15, rating:4, plan:'attack',
    bg:['light','recon'], tickets:[210,190], own:['A'],
    goals:[cap(P,'B','Secure Chapel Bend'),hold(P,'C',90,'Hold Fort Lark for 90 seconds')],
    events:[wx(210,'rain','Clouds are gathering along the ridge.')],
  }),
  ex('tidewater','nwc',P,{
    id:'lockkeeper', map:'mourning', title:'The Lock Keeper', brief:'Keep the old crossings open.',
    desc:'The rain has reached Printer Street and the canal bells are sounding.',
    briefing:'Hold the majority of five districts. The lock and Bell Bridge provide two ways across town.',
    mode:'conquest', layer:'signature', time:'afternoon', weather:'rain', size:16, minutes:15, rating:3, plan:'battle',
    bg:['light','light'], tickets:[170,170],
    goals:[opt(cap(P,'B','Reach the Lock House')),opt(hold(P,'C',60,'Keep Bell Bridge for a minute'))],
    events:[wx(120,'overcast','The rain is easing over the canal.')],
  }),
];
