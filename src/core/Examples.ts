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
];
