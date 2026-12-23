import type { FactionId } from '../sim/Factions';
import type { Operation } from './Operations';
import { build, cap, hold, destroy, elim, survive, opt, say, wx, sup, tix, wave, type T, type MissionDef } from './ScenarioKit';

/**
 * Campaigns: six operations of six missions each, written as plain scenario data and run by the same scenario
 * runtime as everything else. Every campaign has the same shape of branches:
 *
 *   1 opener ── win ──▶ 2 exploit ──────────────▶ 4 main battle ── win ──▶ 6 finale
 *            └─ loss ─▶ 3 recover ── win ──────▶ 4            └─ loss ─▶ 5 last stand ── win ──▶ 6
 *                                 └─ loss ─────────────────────────────▶ 5            └─ loss ─▶ end
 *
 * so a player sees four or five of the six missions, and tickets and supplies left over carry forward.
 */

interface CampaignDef { id: string; name: string; desc: string; player: FactionId; enemy: FactionId; side: T; missions: MissionDef[]; }

/** The branch shape every campaign shares (see the comment at the top). */
const NEXT: [number, number][] = [[1, 2], [3, 3], [3, 4], [5, 4], [5, -1], [-1, -1]];

function campaign(c: CampaignDef): Operation {
  if (c.missions.length !== 6) throw new Error('a campaign has six missions: ' + c.id);
  return {
    id: c.id, name: c.name, desc: c.desc, campaign: true, player: c.player, enemy: c.enemy, side: c.side,
    missions: c.missions.map((d, i) => ({ title: d.title, brief: d.brief, scenario: build(c, d), win: NEXT[i][0], loss: NEXT[i][1] })),
  };
}

// The player's side in each mission below is team `side`; goals written with P are the player's, with E the enemy's.
const P: T = 0, E: T = 1, P1: T = 1, E1: T = 0;

export const CAMPAIGNS = [
  campaign({
    id: 'highpass', name: 'Operation High Pass', player: 'aurora', enemy: 'mdp', side: 0,
    desc: 'The Highland Guard holds the Alpine Divide against a Meridian Pact column pushing up from the plains. Snow, thin air and long sightlines.',
    missions: [
      {
        id: 'lift', title: 'Up from the Lift Station', brief: 'Take the Saddle Fort and hold it before the column arrives.', map: 'alpine', time: 'morning', rating: 2,
        bg: ['mountain', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'A first grab for the valley floor of the Alpine Divide.',
        briefing: 'Pact scouts have reached the Alpine Divide ahead of their main column. We hold the Lift Station; push on to the Saddle Fort while they are still thin on the ground, and hold it for three minutes. The Summit Relay looks down on all of it; if you can spare a squad, take it.',
        goals: [cap(P, 'C', 'Take the Saddle Fort'), hold(P, 'C', 180, 'Hold the Saddle Fort for three minutes'), opt(cap(P, 'B', 'Take the Summit Relay'))],
        events: [say(4, 'Command: their column is an hour out. Move fast.', P)], waves: [wave(300, E, 50, 'Pact forward elements reinforced at the Divide.')],
      },
      {
        id: 'summit', title: 'The Summit Relay', brief: 'Take the fort, then the relay on the summit above it.', map: 'alpine', mode: 'aas', minutes: 16, rating: 3,
        bg: ['mountain', 'mechanized'], tickets: [220, 220], plan: 'attack', desc: 'Exploit the opening: over the saddle and down to the hamlet.',
        briefing: 'The column is late. Advance in order: the Saddle Fort first, then the Summit Relay above it, before their carriers can climb the pass. Their armour will come up the road: knock out what you can.',
        goals: [cap(P, 'C', 'Take the Saddle Fort'), cap(P, 'B', 'Take the Summit Relay'), opt(destroy(P, 2, 'Knock out two carriers on the pass road'))],
        events: [say(4, 'Command: carriers on the pass road. Engineers forward.', P), wx(420, 'overcast', 'Cloud is coming down over the Divide.')],
      },
      {
        id: 'pinewatch', title: 'Pinewatch Withdrawal', brief: 'The fort fell. Hold Pinewatch while the guard regroups.', map: 'frost', minutes: 12, time: 'sunset', rating: 3,
        bg: ['mountain', 'strike'], tickets: [180, 240], plan: 'defend', desc: 'A fighting withdrawal through the frozen forest.',
        briefing: 'We lost the fort. The guard is falling back through Pinewatch and needs six minutes to get clear. Hold the village; the Pact will come hard and fast.',
        goals: [hold(P, 'C', 360, 'Hold Pinewatch for six minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'C', 'Take Pinewatch')],
        events: [say(3, 'Command: six minutes. Not one less.', P), sup(150, P, 150, 'Command: supply sledges have reached your outposts.')], waves: [wave(200, E, 60, 'A second Pact wave is crossing the ice.')],
      },
      {
        id: 'saddle', title: 'Battle for the Saddle', brief: 'The main fight for the Divide: fort and glacier camp.', map: 'alpine', size: 16, minutes: 18, rating: 4,
        bg: ['mountain', 'strike'], tickets: [260, 260], supplies: 100, plan: 'attack', desc: 'The decisive battle for the middle of the Divide.',
        briefing: 'Everything the guard has is committed. Take the Saddle Fort and the Glacier Camp south of it; together they close the pass. The Summit Relay will tell you where their tanks are.',
        goals: [cap(P, 'C', 'Take the Saddle Fort'), cap(P, 'F', 'Take the Glacier Camp'), opt(hold(P, 'B', 180, 'Hold the Summit Relay for three minutes'))],
        events: [say(4, 'Command: this is the one. Close the pass.', P), wx(500, 'rain', 'Snow is falling on the saddle.')], waves: [wave(420, E, 70, 'The Pact has committed its reserve.')],
      },
      {
        id: 'icebridge', title: 'Last Stand at the Ice Bridge', brief: 'Hold the bridge until dark or lose the Divide.', map: 'frost', minutes: 12, time: 'sunset', weather: 'overcast', rating: 4,
        bg: ['mountain', 'mechanized'], tickets: [200, 240], plan: 'defend', desc: 'Everything left holds one crossing.',
        briefing: 'The Pact broke through. The Ice Bridge is the last crossing before the high valleys: hold it for six minutes and the snowfall will do the rest.',
        goals: [hold(P, 'D', 360, 'Hold the Ice Bridge for six minutes'), opt(destroy(P, 2, 'Destroy two carriers'))], enemy: [cap(E, 'D', 'Take the Ice Bridge')],
        events: [say(3, 'Command: hold the bridge. Help is coming over the ridge.', P), tix(300, P, 40, 'Command: a ski company has reached you.')],
      },
      {
        id: 'hydro', title: 'The Hydro Works', brief: 'Drive them off the Divide for good.', map: 'alpine', layer: 'armour', size: 16, minutes: 18, rating: 5,
        bg: ['mountain', 'armored'], tickets: [260, 240], supplies: 100, plan: 'attack', desc: 'The last push east to the dam.',
        briefing: 'They are pulling back to the Hydro Works. Take the hamlet and the dam and the Divide is ours. Expect every tank they have left.',
        goals: [cap(P, 'D', 'Take the Chapel Hamlet'), cap(P, 'E', 'Take the Hydro Works'), opt(elim(P, 30, 'Defeat thirty defenders'))],
        events: [say(4, 'Command: last push. Finish it.', P), wx(360, 'fog', 'Spray from the dam is hanging over the works.')],
      },
    ],
  }),
  campaign({
    id: 'containment', name: 'Operation Containment', player: 'nwc', enemy: 'karst', side: 0,
    desc: 'The Karst Republic has fortified a crippled reactor and the city behind it. The Northwind Coalition goes in to contain it before the stacks start smoking again.',
    missions: [
      {
        id: 'town', title: 'The Substation', brief: 'From Company Town, take the substation that feeds the plant.', map: 'reactor', time: 'morning', rating: 2,
        bg: ['rearguard', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'Cut the power to the plant.',
        briefing: 'The reactor is still drawing power from the Substation north of Company Town. We hold the town: take the Substation and hold it for three minutes, and the plant goes dark. Karst outposts dot the road: clear what you find.',
        goals: [cap(P, 'B', 'Take the Substation'), hold(P, 'B', 180, 'Hold the Substation for three minutes'), opt(elim(P, 15, 'Defeat fifteen defenders'))],
        events: [say(4, 'Command: cut the power and we cut their eyes.', P)], waves: [wave(360, E, 50, 'Karst reserves are moving up from the plant.')],
      },
      {
        id: 'railyard', title: 'The Rail Yard', brief: 'Cut the railway that supplies the plant.', map: 'iron', minutes: 16, rating: 3,
        bg: ['rearguard', 'bastion'], tickets: [250, 210], plan: 'attack', desc: 'Into the industrial city to cut the line.',
        briefing: 'With the power down they are bringing everything in by rail through Ironworks. Push through Foundry Square to the Power Plant and the line is cut.',
        goals: [cap(P, 'C', 'Take Foundry Square'), cap(P, 'D', 'Take the Power Plant'), opt(destroy(P, 2, 'Destroy two supply vehicles'))],
        events: [say(4, 'Command: the trains stop today.', P), wx(400, 'overcast', 'Smoke from the foundries is closing in.')],
      },
      {
        id: 'tenements', title: 'Holding the Tenements', brief: 'Pushed back: hold the Tenements through the night.', map: 'iron', minutes: 12, time: 'night', rating: 3,
        bg: ['rearguard', 'bastion'], tickets: [180, 240], plan: 'defend', desc: 'A night in the blocks.',
        briefing: 'The first push stalled at Company Town. Hold the Tenements for six minutes so the force can regroup behind them. Karst engineers will try to blow their way in.',
        goals: [hold(P, 'B', 360, 'Hold the Tenements for six minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'B', 'Take the Tenements')],
        events: [say(3, 'Command: six minutes and we bring everyone home.', P), sup(180, P, 150, 'Command: supplies delivered to your outposts.')], waves: [wave(240, E, 60, 'Karst assault pioneers are moving in.')],
      },
      {
        id: 'block', title: 'The Reactor Block', brief: 'The main assault on the plant itself.', map: 'reactor', size: 16, minutes: 18, rating: 4,
        bg: ['rearguard', 'bastion'], tickets: [260, 260], supplies: 100, plan: 'attack', desc: 'Into the plant.',
        briefing: 'Take the Reactor Block and the Fire Station south of it. The block is a maze of pipes and walls; the Fire Station is how they bring in men. Their strongpoints will be dug in.',
        goals: [cap(P, 'C', 'Take the Reactor Block'), cap(P, 'F', 'Take the Fire Station'), opt(destroy(P, 2, 'Destroy two armoured carriers'))],
        events: [say(4, 'Command: steady. Contain it, then hold it.', P), wx(420, 'fog', 'Steam from the cooling towers is drifting over the plant.')], waves: [wave(400, E, 70, 'The Karst garrison has been reinforced.')],
      },
      {
        id: 'firestation', title: 'The Fire Station Line', brief: 'Hold a line across the plant until relief arrives.', map: 'reactor', mode: 'frontlines', minutes: 12, rating: 4,
        bg: ['rearguard', 'bastion'], tickets: [180, 240], plan: 'battle', desc: 'A grinding fight along the plant.',
        briefing: 'The assault on the block failed. Hold a line across the plant and bleed them: whoever runs out of reinforcements first loses the plant.',
        goals: [opt(survive(P, 600, 'Hold out for ten minutes')), opt(elim(P, 30, 'Defeat thirty attackers'))],
        events: [say(3, 'Command: hold the line. Relief is on the way.', P), tix(360, P, 50, 'Command: a relief company has arrived.')],
      },
      {
        id: 'junction', title: 'The Rail Junction', brief: 'Close the ring: take the pumps and the junction.', map: 'reactor', layer: 'armour', size: 16, minutes: 18, rating: 5,
        bg: ['armored', 'bastion'], tickets: [260, 240], supplies: 100, plan: 'attack', desc: 'Finish the containment.',
        briefing: 'Take the Pump House and the Rail Junction and the plant is cut off for good. Armour leads; the Karst will not give ground easily.',
        goals: [cap(P, 'D', 'Take the Pump House'), cap(P, 'E', 'Take the Rail Junction'), opt(elim(P, 30, 'Defeat thirty defenders'))],
        events: [say(4, 'Command: close the ring.', P)],
      },
    ],
  }),
  campaign({
    id: 'blueshore', name: 'Operation Blue Shore', player: 'tidewater', enemy: 'mdp', side: 0,
    desc: 'Tidewater marines land on the Mediterranean coast to break a Pact blockade of the harbour towns.',
    missions: [
      {
        id: 'terraces', title: 'The Monastery Ridge', brief: 'From the terraces, take the monastery on the ridge.', map: 'medcoast', time: 'morning', rating: 2,
        bg: ['marines', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'Get a foothold above the beach.',
        briefing: 'The landing went in on the western beaches and the Olive Terraces are ours. Take the Monastery on the ridge and hold it for three minutes: from there we can see the whole coast.',
        goals: [cap(P, 'B', 'Take the Monastery'), hold(P, 'B', 180, 'Hold the Monastery for three minutes'), opt(elim(P, 15, 'Defeat fifteen defenders'))],
        events: [say(4, 'Command: off the beach, up the hill.', P)], waves: [wave(300, E, 50, 'Pact reserves are coming up from the Old Town.')],
      },
      {
        id: 'oldtown', title: 'The Old Town', brief: 'Push through the Old Town to the harbour.', map: 'medcoast', minutes: 16, rating: 3,
        bg: ['marines', 'mechanized'], tickets: [220, 220], plan: 'attack', desc: 'Street by street to the harbour.',
        briefing: 'The ridge is ours. Through the Old Town and down to the Harbour: once the cranes are ours the blockade is broken.',
        goals: [cap(P, 'C', 'Take the Old Town'), cap(P, 'D', 'Take the Harbour'), opt(destroy(P, 2, 'Destroy two Pact vehicles'))],
        events: [say(4, 'Command: watch the alleys.', P), wx(420, 'overcast', 'Cloud rolling in off the sea.')],
      },
      {
        id: 'lighthouse', title: 'Lighthouse Point', brief: 'Pushed off the ridge: hold the point.', map: 'coast', minutes: 12, time: 'sunset', rating: 3,
        bg: ['marines', 'strike'], tickets: [180, 240], plan: 'defend', desc: 'Hold on to the headland.',
        briefing: 'The landing stalled. Lighthouse Point is our last good landing site on this stretch: hold it for six minutes while the next wave comes ashore.',
        goals: [hold(P, 'B', 360, 'Hold Lighthouse Point for six minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'B', 'Take Lighthouse Point')],
        events: [say(3, 'Command: hold the point. The boats are coming.', P), sup(150, P, 150, 'Command: supplies landed at your outposts.')], waves: [wave(240, E, 60, 'A Pact strike column is moving on the point.')],
      },
      {
        id: 'harbour', title: 'Harbour Assault', brief: 'The main assault on the harbour and the fort.', map: 'coast', size: 16, minutes: 18, rating: 4,
        bg: ['marines', 'strike'], tickets: [320, 240], supplies: 100, plan: 'attack', desc: 'The decisive landing.',
        briefing: 'Take the Old Fort and the Harbour. The fort covers the harbour mouth; without it the blockade cannot hold. Boats are available on the shore.',
        goals: [cap(P, 'D', 'Take the Old Fort'), cap(P, 'E', 'Take the Harbour'), opt(destroy(P, 2, 'Destroy two Pact vehicles'))],
        events: [say(4, 'Command: everything goes in now.', P), wx(500, 'rain', 'A squall is coming in off the sea.')], waves: [wave(420, E, 70, 'The Pact has brought up its reserve.')],
      },
      {
        id: 'caravan', title: 'Rearguard at the Caravan Fort', brief: 'Cover the withdrawal inland.', map: 'dust', minutes: 12, rating: 4,
        bg: ['marines', 'armored'], tickets: [160, 260], plan: 'defend', desc: 'Hold the old fort while the force pulls back.',
        briefing: 'The harbour assault failed and the force is pulling back inland. Hold the Caravan Fort for eight minutes so the column can get clear.',
        goals: [hold(P, 'A', 480, 'Hold the Caravan Fort for eight minutes'), opt(destroy(P, 2, 'Destroy two tanks'))], enemy: [cap(E, 'A', 'Take the Caravan Fort')],
        events: [say(3, 'Command: eight minutes. Then we go.', P), wx(240, 'fog', 'A dust storm is closing in.'), tix(360, P, 40, 'Command: stragglers have reached the fort.')],
      },
      {
        id: 'cape', title: 'The Cape Battery', brief: 'Silence the battery and the coast is free.', map: 'medcoast', size: 16, minutes: 18, rating: 5,
        bg: ['marines', 'armored'], tickets: [260, 240], supplies: 100, plan: 'attack', desc: 'The last guns on the coast.',
        briefing: 'The Cape Battery still covers the shipping lane. Take the Harbour and then the battery on the cape: when it falls, the coast is free.',
        goals: [cap(P, 'D', 'Take the Harbour'), cap(P, 'E', 'Take the Cape Battery'), opt(elim(P, 30, 'Defeat thirty defenders'))],
        events: [say(4, 'Command: last guns on the coast. Silence them.', P)],
      },
    ],
  }),
  campaign({
    id: 'canopy', name: 'Operation Green Canopy', player: 'ironwood', enemy: 'tidewater', side: 0,
    desc: 'Ironwood rangers fight a Tidewater expedition for the river jungle and the old temple at its heart.',
    missions: [
      {
        id: 'stilt', title: 'The River Crossing', brief: 'From the stilt village, take the river crossing.', map: 'jungle', time: 'morning', weather: 'overcast', rating: 2,
        bg: ['rangers', 'combined'], tickets: [230, 200], plan: 'attack', desc: 'Into the river jungle.',
        briefing: 'The Tidewater expedition has come up the river in boats. We hold the Stilt Village: take the River Crossing and hold it for three minutes, and their boats have nowhere to land.',
        goals: [cap(P, 'C', 'Take the River Crossing'), hold(P, 'C', 180, 'Hold the River Crossing for three minutes'), opt(destroy(P, 1, 'Sink or destroy an enemy vehicle'))],
        events: [say(4, 'Command: the forest fights with us.', P), wx(360, 'rain', 'Rain on the canopy.')], waves: [wave(300, E, 50, 'More marines are coming up the river.')],
      },
      {
        id: 'temple', title: 'The Old Temple', brief: 'Take the temple and hold its terraces.', map: 'jungle', minutes: 15, rating: 3,
        bg: ['rangers', 'marines'], tickets: [230, 220], plan: 'attack', desc: 'Up the temple steps.',
        briefing: 'From the top of the Old Temple you can see the whole river. Take it and hold it for four minutes: they will want it back.',
        goals: [cap(P, 'B', 'Take the Old Temple'), hold(P, 'B', 240, 'Hold the temple for four minutes'), opt(elim(P, 20, 'Defeat twenty marines'))],
        events: [say(4, 'Command: up the steps, quietly.', P)], waves: [wave(360, E, 60, 'A marine company is landing below the temple.')],
      },
      {
        id: 'plantation', title: 'The Plantation', brief: 'Driven to the coast: hold the plantation through the night.', map: 'coast', minutes: 12, time: 'night', rating: 3,
        bg: ['rangers', 'marines'], tickets: [190, 240], plan: 'defend', desc: 'A night among the rows.',
        briefing: 'The first attack failed and the rangers have fallen back to the coast. Hold the Plantation for six minutes while the rest slip back into the forest.',
        goals: [hold(P, 'A', 360, 'Hold the Plantation for six minutes'), opt(elim(P, 20, 'Defeat twenty attackers'))], enemy: [cap(E, 'A', 'Take the Plantation')],
        events: [say(3, 'Command: six minutes, then into the trees.', P), sup(150, P, 120, 'Command: supplies cached at your outposts.')], waves: [wave(220, E, 60, 'Tidewater boats are landing more marines.')],
      },
      {
        id: 'research', title: 'The Research Station', brief: 'The main push along the river to the station.', map: 'jungle', size: 16, minutes: 18, rating: 4,
        bg: ['rangers', 'marines'], tickets: [300, 230], supplies: 100, plan: 'attack', desc: 'The decisive push along the river.',
        briefing: 'Take the River Crossing and the Research Station beyond it. The station is their headquarters on the river; lose it and the expedition is over.',
        goals: [cap(P, 'C', 'Take the River Crossing'), cap(P, 'D', 'Take the Research Station'), opt(destroy(P, 2, 'Destroy two enemy vehicles'))],
        events: [say(4, 'Command: everything goes in.', P), wx(500, 'rain', 'A cloudburst over the river.')], waves: [wave(420, E, 70, 'The expedition has committed its reserve.')],
      },
      {
        id: 'crossing', title: 'Ambush at the Crossing', brief: 'Hold the crossing and make them pay for it.', map: 'jungle', minutes: 12, time: 'sunset', rating: 4,
        bg: ['rangers', 'mechanized'], tickets: [200, 240], plan: 'defend', desc: 'Everything left holds the river.',
        briefing: 'They are coming across the River Crossing in force. Hold it for five minutes and they will have to turn back before dark.',
        goals: [hold(P, 'C', 300, 'Hold the River Crossing for five minutes'), opt(destroy(P, 2, 'Destroy two carriers'))], enemy: [cap(E, 'C', 'Take the River Crossing')],
        events: [say(3, 'Command: hold the river until dark.', P), tix(300, P, 40, 'Command: rangers from the hills have joined you.')],
      },
      {
        id: 'sawmill', title: 'The Sawmill', brief: 'Drive the last of them to the boats.', map: 'jungle', size: 16, minutes: 18, rating: 5,
        bg: ['rangers', 'marines'], tickets: [330, 220], supplies: 100, plan: 'attack', desc: 'The last stand of the expedition.',
        briefing: 'What is left of the expedition is dug in at the Research Station and the Sawmill. Take both and the river is ours again.',
        goals: [cap(P, 'D', 'Take the Research Station'), cap(P, 'E', 'Take the Sawmill'), opt(elim(P, 30, 'Defeat thirty marines'))],
        events: [say(4, 'Command: to the boats with them.', P)],
      },
    ],
  }),
  campaign({
    id: 'ironcapital', name: 'Operation Iron Capital', player: 'karst', enemy: 'nwc', side: 1,
    desc: 'The Karst Republic strikes west from its border fortresses towards the capital. Played from the east.',
    missions: [
      {
        id: 'eastgate', title: 'The Power Plant', brief: 'Out through the East Gate to take the Power Plant.', map: 'iron', time: 'morning', rating: 2,
        bg: ['bastion', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'Out of the fortresses and into the industrial city.',
        briefing: 'The offensive opens at the East Gate of the industrial city, which we hold. Take the Power Plant and hold it for three minutes: the city goes dark and the road west is open.',
        goals: [cap(P1, 'D', 'Take the Power Plant'), hold(P1, 'D', 180, 'Hold the Power Plant for three minutes'), opt(elim(P1, 15, 'Defeat fifteen defenders'))],
        events: [say(4, 'Command: every stone a fortress. Build as you go.', P1)], waves: [wave(300, E1, 50, 'Coalition reserves are coming up from the rail yard.')],
      },
      {
        id: 'foundry', title: 'Foundry Square', brief: 'Through the foundries to the Tenements.', map: 'iron', minutes: 16, rating: 3,
        bg: ['bastion', 'rearguard'], tickets: [220, 220], plan: 'attack', desc: 'Street fighting in the foundries.',
        briefing: 'The gate is ours. Advance through Foundry Square to the Tenements; the Coalition will have dug in among the blocks.',
        goals: [cap(P1, 'C', 'Take Foundry Square'), cap(P1, 'B', 'Take the Tenements'), opt(destroy(P1, 2, 'Destroy two Coalition vehicles'))],
        events: [say(4, 'Command: blocks one by one.', P1), wx(400, 'overcast', 'Smoke from the foundries.')],
      },
      {
        id: 'pumphouse', title: 'The Pump House', brief: 'Thrown back: hold the Pump House.', map: 'reactor', minutes: 12, time: 'sunset', rating: 3,
        bg: ['bastion', 'rearguard'], tickets: [210, 220], plan: 'defend', desc: 'Hold the pumps that cool the plant.',
        briefing: 'The first push failed. Hold the Pump House for five minutes; if the pumps fall, the plant and everything behind it goes with them.',
        goals: [hold(P1, 'D', 300, 'Hold the Pump House for five minutes'), opt(elim(P1, 20, 'Defeat twenty attackers'))], enemy: [cap(E1, 'D', 'Take the Pump House')],
        events: [say(3, 'Command: build, dig, hold.', P1), sup(150, P1, 150, 'Command: construction supplies delivered.')], waves: [wave(240, E1, 60, 'The Coalition has brought up another company.')],
      },
      {
        id: 'bridge', title: 'The River Bridge', brief: 'Into the capital: take and hold the river bridge.', map: 'capital', size: 16, minutes: 18, rating: 4,
        bg: ['bastion', 'rearguard'], tickets: [260, 260], supplies: 100, plan: 'attack', desc: 'The battle for the capital begins.',
        briefing: 'Assembly Square is ours. Take the River Bridge, the only road across the river, and hold it for four minutes. The Coalition will fight for every column.',
        goals: [cap(P1, 'C', 'Take the River Bridge'), hold(P1, 'C', 240, 'Hold the River Bridge for four minutes'), opt(destroy(P1, 2, 'Destroy two Coalition vehicles'))],
        events: [say(4, 'Command: the capital. Take it.', P1), wx(480, 'rain', 'Rain over the capital.')], waves: [wave(420, E1, 70, 'Coalition reinforcements are crossing the river.')],
      },
      {
        id: 'museum', title: 'Night at Museum Park', brief: 'Hold the park until morning.', map: 'capital', minutes: 12, time: 'night', rating: 4,
        bg: ['bastion', 'armored'], tickets: [160, 260], plan: 'defend', desc: 'Everything left holds the park.',
        briefing: 'The assault on the bridge failed and the Coalition is counter-attacking with armour. Hold Museum Park for eight minutes.',
        goals: [hold(P1, 'E', 480, 'Hold Museum Park for eight minutes'), opt(destroy(P1, 2, 'Destroy two tanks'))], enemy: [cap(E1, 'E', 'Take Museum Park')],
        events: [say(3, 'Command: eight minutes. Not a step back.', P1), tix(300, P1, 40, 'Command: militia from the suburbs have joined you.')],
      },
      {
        id: 'station', title: 'Central Station', brief: 'The last Coalition stronghold in the capital.', map: 'capital', size: 16, minutes: 18, rating: 5,
        bg: ['bastion', 'rearguard'], tickets: [260, 240], supplies: 100, plan: 'attack', desc: 'The end of the road west.',
        briefing: 'The Coalition holds Embassy Row and Central Station. Take both and the capital is ours.',
        goals: [cap(P1, 'B', 'Take Embassy Row'), cap(P1, 'A', 'Take Central Station'), opt(elim(P1, 30, 'Defeat thirty defenders'))],
        events: [say(4, 'Command: finish it.', P1)],
      },
    ],
  }),
  campaign({
    id: 'longroad', name: 'Operation Long Road', player: 'mdp', enemy: 'aurora', side: 1,
    desc: 'A Meridian Pact column drives from the desert across the river valleys into the mountains. Played from the east.',
    missions: [
      {
        id: 'pump', title: 'The Sunken Ruins', brief: 'From the pump station, take the ruins that cover it.', map: 'dust', time: 'morning', rating: 2,
        bg: ['strike', 'combined'], tickets: [220, 200], plan: 'attack', desc: 'The column sets out from the desert.',
        briefing: 'The column cannot cross the basin without water. We hold the Pump Station; take the Sunken Ruins that cover it and hold them for three minutes. Highland Guard patrols have been seen in the hills.',
        goals: [cap(P1, 'D', 'Take the Sunken Ruins'), hold(P1, 'D', 180, 'Hold the Sunken Ruins for three minutes'), opt(elim(P1, 15, 'Defeat fifteen defenders'))],
        events: [say(4, 'Command: strike first, yield nothing.', P1), wx(400, 'fog', 'A dust storm over the basin.')], waves: [wave(300, E1, 50, 'Guard patrols are converging on the station.')],
      },
      {
        id: 'market', title: 'The Old Market', brief: 'Drive across the basin to Relay Hill.', map: 'dust', minutes: 16, rating: 3,
        bg: ['strike', 'mountain'], tickets: [220, 220], plan: 'attack', desc: 'Across the basin at speed.',
        briefing: 'Water secured. Drive through the Old Market to Relay Hill: from the hill the guard can call down everything they have, so take it.',
        goals: [cap(P1, 'C', 'Take the Old Market'), cap(P1, 'B', 'Take Relay Hill'), opt(destroy(P1, 2, 'Destroy two Guard vehicles'))],
        events: [say(4, 'Command: speed is armour.', P1)],
      },
      {
        id: 'ruins', title: 'Holding the Ruins', brief: 'Stopped in the basin: hold the ruins.', map: 'dust', minutes: 12, time: 'sunset', rating: 3,
        bg: ['strike', 'mountain'], tickets: [180, 240], plan: 'defend', desc: 'Dig in among the ruins.',
        briefing: 'The first attack failed. Hold the Sunken Ruins for six minutes while the column regroups behind them.',
        goals: [hold(P1, 'D', 360, 'Hold the Sunken Ruins for six minutes'), opt(elim(P1, 20, 'Defeat twenty attackers'))], enemy: [cap(E1, 'D', 'Take the Sunken Ruins')],
        events: [say(3, 'Command: six minutes.', P1), sup(150, P1, 150, 'Command: supplies reached your outposts.')], waves: [wave(240, E1, 60, 'Guard marksmen are moving into the ruins.')],
      },
      {
        id: 'depot', title: 'The River Valley', brief: 'The main battle for the valley crossing.', map: 'valley', size: 16, minutes: 18, rating: 4,
        bg: ['strike', 'mountain'], tickets: [260, 260], supplies: 100, plan: 'attack', desc: 'The column reaches the river.',
        briefing: 'The road to the mountains crosses the valley. Take the Central Village and the River Crossing and the column can cross.',
        goals: [cap(P1, 'C', 'Take the Central Village'), cap(P1, 'D', 'Take the River Crossing'), opt(destroy(P1, 2, 'Destroy two Guard vehicles'))],
        events: [say(4, 'Command: across the river today.', P1), wx(480, 'overcast', 'Cloud over the valley.')], waves: [wave(420, E1, 70, 'The guard has brought up its reserve.')],
      },
      {
        id: 'mineworks', title: 'The Mine Works', brief: 'Hold the mine works against the guard counter-attack.', map: 'frost', minutes: 12, time: 'night', rating: 4,
        bg: ['strike', 'mountain'], tickets: [160, 260], plan: 'defend', desc: 'A night in the mine.',
        briefing: 'The valley battle went badly and the guard is counter-attacking. Hold the Mine Works for eight minutes and the column can get back on the road.',
        goals: [hold(P1, 'E', 480, 'Hold the Mine Works for eight minutes'), opt(elim(P1, 25, 'Defeat twenty-five attackers'))], enemy: [cap(E1, 'E', 'Take the Mine Works')],
        events: [say(3, 'Command: eight minutes in the dark.', P1), tix(300, P1, 40, 'Command: a recovery company has reached you.')],
      },
      {
        id: 'divide', title: 'The Alpine Divide', brief: 'The end of the road: the fort and the lift station.', map: 'alpine', size: 16, minutes: 18, rating: 5,
        bg: ['strike', 'mountain'], tickets: [260, 240], supplies: 100, plan: 'attack', desc: 'The column reaches the mountains.',
        briefing: 'The guard is making its last stand on the Divide. Take the Saddle Fort and the Lift Station and the long road is over.',
        goals: [cap(P1, 'C', 'Take the Saddle Fort'), cap(P1, 'A', 'Take the Lift Station'), opt(elim(P1, 30, 'Defeat thirty guardsmen'))],
        events: [say(4, 'Command: the last mile.', P1), wx(400, 'rain', 'Snow on the Divide.')],
      },
    ],
  }),
];
