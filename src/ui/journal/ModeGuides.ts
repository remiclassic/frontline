import { MECH_MODE_IDS, MODE_IDS, MODES, type GameMode } from '../../config';
import type { JournalTopic } from './Topics';

// Keep the journal's names and rules in step with the battle picker. A new mode
// needs its own instructions here before it can ship.
type BattleGuide = Omit<JournalTopic, 'section' | 'id' | 'title' | 'intro'> & { intro?: string };
const battles: Record<GameMode, BattleGuide> = {
  conquest: {
    image: 'fields/ironwood.jpg', tags: 'capture flag control point tickets majority',
    steps: [
      'Open the map with [KeyM] and find a neutral flag. Move inside its circle with your squad.',
      'Outnumber the other side inside the circle until the flag changes hands. Equal numbers stall the capture.',
      'Check the flags again. If your team leads, help defend the point most at risk.',
    ],
    tip: 'When time runs out, the team with more tickets wins. A revive can save a ticket.',
    related: ['mode-aas', 'mode-koth'],
  },
  aas: {
    image: 'fields/reactor.jpg', tags: 'AAS flags linear attack defend locked',
    steps: [
      'Read the Attack and Defend letters under the clock. Find the matching flags on the map with [KeyM].',
      'Hold the attack circle with more allies than rivals. A flag deeper along the route stays locked.',
      'Check the letters after every capture. Your new flag may now be the one to defend.',
    ],
    related: ['mode-raas', 'mode-frontlines'],
  },
  raas: {
    image: 'fields/alpine.jpg', tags: 'RAAS missing flag hidden seed random route',
    intro: 'Advance along a hidden route. Each capture reveals the next flag to your side.',
    steps: [
      'Find the Attack letter under the clock, then open [KeyM] to locate that point.',
      'Outnumber rivals in its circle and wait for control to change. Check the map again for the next flag.',
      'Look at the result screen to see the route and its seed. The same seed on this field gives the same route.',
    ],
    related: ['mode-aas', 'mode-caches'],
  },
  territory: {
    image: 'fields/dust.jpg', tags: 'squares zones sectors grid neutral headquarters HQ',
    intro: 'Claim connected squares of land. Holding 70% of the map wins immediately.',
    steps: [
      'Open [KeyM]. Choose a square that shares an edge with your territory, following a path back to HQ.',
      'Bring more teammates into the square than the rival team has there. Stay until the colour changes.',
      'Keep a route home open. Cut-off ground gradually turns neutral.',
    ],
    tip: 'A diagonal corner alone cannot connect two squares.',
    related: ['mode-conquest', 'mode-frontlines'],
  },
  frontlines: {
    image: 'fields/frost.jpg', tags: 'tug of war flag chain line control',
    steps: [
      'Look for the first flag beyond your own line. Hold its circle with a local majority.',
      'Check the map after a flag changes hands. Move back if your team just lost ground.',
      'Take the whole line to win early, or hold more flags when the clock runs out.',
    ],
    related: ['mode-aas', 'mode-invasion'],
  },
  invasion: {
    image: 'fields/coast.jpg', tags: 'attack defend flags sectors respawn reinforcements',
    steps: [
      'Check your side at deployment. West takes the sectors in order. East starts with all of them.',
      'Follow the named sector under the timer. Once it falls, both sides move to the next one.',
      'As a defender, keep the last sector contested while the clock runs down. Your side has unlimited reinforcements.',
    ],
    related: ['mode-siege', 'mode-crowns'],
  },
  siege: {
    image: 'fields/kingsfall.jpg', tags: 'siege blocked locked gate wall bridge winch keep breach',
    intro: 'Open a route into the castle and take each banner in order. Defenders win if time or attacker tickets run out.',
    steps: [
      'Choose Deploy → Castle Siege. As an attacker, follow the named banner under the clock.',
      'Face a gate or a cracked section marked with a split gold seal. Hold Use [KeyE] to open a passage.',
      'Check the map for a green opening. Cross into the courtyard with your squad and hold the banner.',
    ],
    tip: 'Climbing over the wall alone leaves the banner locked. Open a ground route or secure the previous banner first.',
    related: ['mode-invasion', 'mode-breakthrough'],
  },
  convoy: {
    image: 'fields/valley.jpg', tags: 'escort stuck supply truck halted waiting blocked delivery',
    steps: [
      'West escorts the truck. Stay within 24 m and it drives itself. Up to four escorts increase its speed.',
      'East can halt the truck by moving within 15 m. Read the status under the timer to tell a blocked truck from one waiting for allies.',
      'If the truck is lost, regroup at the new marker. Its replacement starts up to 45 m back along the route.',
    ],
    tip: 'A lost truck also costs the escort team 25 tickets.',
    related: ['mode-invasion', 'mode-skyfall'],
  },
  koth: {
    image: 'fields/capital.jpg', tags: 'KOTH hill flag capture central point',
    steps: [
      'Open [KeyM] and locate the single objective. The hill can be a building or a courtyard.',
      'Enter the circle with your squad. Bring in another teammate if both sides have equal numbers.',
      'Stay close after the flag turns. The team that owns it drains the other side’s tickets.',
    ],
    related: ['mode-skirmish', 'mode-conquest'],
  },
  tdm: {
    image: 'fields/iron.jpg', tags: 'TDM death match tickets no flags',
    steps: [
      'Open the scoreboard with [Tab] to follow your team. Watch the ticket bars for the remaining team lives.',
      'Stay near teammates who can revive you. A downed ally can still return without spending a ticket.',
      'Keep more tickets than your rivals until time runs out, or reduce their total to zero.',
    ],
    related: ['mode-skirmish', 'mode-mechclash'],
  },
  survival: {
    image: 'fields/jungle.jpg', tags: 'waves horde overrun position reinforcement timer',
    steps: [
      'Choose Survival in Custom Battle. Match length sets the number of waves. Check the total above Start battle.',
      'Use the opening countdown to reach your team’s flag. Losing the position or running out of tickets ends the run.',
      'Watch the remaining count under the timer. Regroup and revive allies between waves.',
    ],
    tip: 'For the five-wave zombie challenge, choose Zombie Survival at the war table.',
    related: ['mode-zombies', 'mode-koth'],
  },
  sandbox: {
    image: 'fields/valley.jpg', tags: 'sandbox unlimited free roam exploration practice quit',
    intro: 'Explore a battlefield at your own pace. Sandbox has unlimited time and no victory screen.',
    steps: [
      'Choose Deploy → Custom Battle. Select a compatible field such as Green Valley, then Sandbox.',
      'Pick a layer with vehicles to try the fleet. Start the battle and choose a deployment point.',
      'Pause and return to the Warcamp or menu when you finish exploring.',
    ],
    related: ['custom-battle', 'map-editor'],
  },
  skirmish: {
    image: 'fields/briarwood.jpg', tags: 'short quick match respawn infantry',
    steps: [
      'Find the single clearing on [KeyM] and move into the circle. Only the players inside count toward capture.',
      'Bring teammates into the circle to break a tie. Hold it to drain tickets while reinforcements are enabled.',
      'After a return, follow the same marker. The five-minute limit leaves little time to roam.',
    ],
    related: ['mode-koth', 'mode-tdm'],
  },
  caches: {
    image: 'fields/alpine.jpg', tags: 'hidden caches scout search grid missing supplies',
    intro: 'Locate the hidden caches on foot, then hold a majority to drain rival tickets.',
    steps: [
      'Read the search grid under the clock. Open the map with [KeyM] and go to that square.',
      'Leave your vehicle. Walk around until the search percentage climbs, then stay nearby until the marker appears.',
      'Move into the revealed circle to capture it. Repeat for the next grid.',
    ],
    tip: 'Scouts detect caches from farther away and fill the search meter twice as fast.',
    related: ['mode-territory', 'mode-raas'],
  },
  crowns: {
    image: 'fields/sunstone.jpg', tags: 'crownfall beacon shatter restore defenders',
    intro: 'West tries to shatter the crowns in sequence. East protects the last intact crown until time runs out.',
    steps: [
      'Follow the beacon named under the timer. Only that one can change hands.',
      'As West, hold the circle with more allies than rivals until the intact percentage reaches zero.',
      'As East, move back inside to restore a contested beacon. Once a crown breaks, fall back to the next one.',
    ],
    related: ['mode-invasion', 'mode-siege'],
  },
  skyfall: {
    image: 'fields/skyfall.jpg', tags: 'drop airship glider parachute jump boarding landing zone',
    intro: 'Glide in with your squad and hold a single landing zone.',
    steps: [
      'Choose Deploy → Skyfall, pick a field and start the battle. Open the match shop with [Digit9] before the drop.',
      'Use Jump [Space] on board or wait for the countdown. Your glider opens automatically.',
      'Look toward the objective and steer with your movement controls. Hold the circle with your squad after landing.',
    ],
    tip: 'Reinforcements return on foot nearby. The flight only happens at the start.',
    related: ['mode-koth', 'playlists'],
  },
  breakthrough: {
    image: 'fields/titans-reach.jpg', tags: 'Iron Colossus giant titan palm escort ladder bridge gate locked',
    intro: 'Escort the Iron Colossus through seven sectors on Titan’s Reach, or defend the pass.',
    steps: [
      'Choose Deploy → Iron Colossus → Colossus Breakthrough. Pick the escort or defenders at deployment.',
      'On escort duty, use [KeyE] at the core to help it wake. Hold [Comma] for orders such as Create crossing or Lift squad.',
      'Use [KeyE] by a lowered hand to board. Follow the escort until the order changes to Secure, then hold the sector.',
    ],
    tip: 'A locked sector needs the Colossus nearby and its route clear. Check for unfinished crossings, lifts or gates.',
    related: ['mode-duel', 'mode-siege'],
  },
  duel: {
    image: 'fields/titans-reach.jpg', tags: 'Iron Colossus giants duel Broken City escort',
    steps: [
      'Choose Deploy → Iron Colossus → Clash of Colossi. Move with your giant toward the Broken City.',
      'Hold [Comma] for orders. Use Clear road at the rubble, then wait for the Secure order before taking the circle.',
      'Keep the chain connected. Take the far end to win outright or hold more sectors when time expires.',
    ],
    related: ['mode-breakthrough', 'mode-frontlines'],
  },
  mechclash: {
    image: 'fields/brassworks.jpg', tags: 'play mech battles arena foundry pilot robot wrecks',
    steps: [
      'Open Quick access → Mech Foundry → Mech battles. Choose an arena and Mech Clash.',
      'Use Customize to pick a frame. Check its ability beside the Start battle button.',
      'Start the round in your mech. Watch the team counters. Each wreck removes one point from its own side.',
    ],
    tip: 'Both teams start in mechs here. You can skip earning the personal airdrop.',
    related: ['mode-mechcontrol', 'mode-tdm'],
  },
  mechcontrol: {
    image: 'fields/starfrost.jpg', tags: 'play mech battles arena foundry relay power drain robot',
    steps: [
      'Open Quick access → Mech Foundry → Mech battles. Pick Relay Control to see the three rings on the arena chart.',
      'Stand your mech inside a ring with more allies than rivals until its letter changes colour.',
      'Hold two relays to drain one power per second. A third doubles the rate.',
    ],
    related: ['mode-mechclash', 'mode-conquest'],
  },
};

export const modeGuides: JournalTopic[] = [
  {
    id: 'custom-battle', section: 'modes', title: 'Set up a custom battle',
    image: 'warcamp/dispatch.webp', tags: 'war table game modes settings faction battlegroup size AI difficulty layers',
    intro: 'Choose the map, rules and teams for one battle against AI.',
    steps: [
      'At the Warcamp, open Deploy → Custom Battle. Select a map and choose Use setup for its suggested rules.',
      'Pick a game mode and a compatible layer. The layer sets the layout. Battlegroups determine what each side brings.',
      'Set battle size, AI difficulty and reinforcements. Read the summary above Start battle before deploying.',
    ],
    tip: 'If a mode is missing, try a different map. For mech arenas, use Mech Foundry → Mech battles.',
    related: ['mode-conquest', 'playlists', 'mode-sandbox'],
  },
  {
    id: 'playlists', section: 'modes', title: 'Build a playlist',
    image: 'fields/ravenspike.jpg', tags: 'make create playlists rotation queue favourite favorite map results field tour',
    intro: 'Pick a ready-made tour or put up to 24 battles in your own rotation.',
    steps: [
      'Open Deploy → Play options → Playlists. Select a map and mode under My queue. Use stars to pin favourites.',
      'Choose Add for each round, then Play queue. Sandbox stays outside queues because it has no finish.',
      'At Results, choose Next Battle to advance. Your queue repeats after its last round.',
    ],
    tip: 'Resume restarts the saved round with your current battle rules.',
    related: ['custom-battle', 'replays', 'scenarios'],
  },
  {
    id: 'replays', section: 'modes', title: 'Watch a replay',
    image: 'fields/airship.jpg', tags: 'replays film video footage highlights cinema photo screenshot camera PNG',
    intro: 'Review the action on the Results screen before starting your next battle.',
    steps: [
      'Choose Watch 3D Replay when available. Drag the timeline to a moment you want to see again.',
      'Try Orbit or Aerial for a wider view. Pause, drag to look around and choose Save PNG to keep a picture.',
      'For a tactical overview, choose Watch Map Replay from Results. Select a timestamp to jump to a change of ownership.',
    ],
    tip: 'Before a battle, open Deploy → Play options → Playlists to set the map replay length to 30, 90 or 180 seconds.',
    related: ['playlists', 'custom-battle'],
  },
  {
    id: 'mode-zombies', section: 'modes', title: 'Zombie Survival',
    image: 'fields/mourning.jpg', tags: 'Hollow Night horde escape zombies Dawn Gate Howler Dawnwoken undead skin lantern Bell Thief Grave Sovereign legendary Nightmare boss Cinderfall Hollow Crown Grave Call embers barricade planks propane Skitter Blight Goliath',
    intro: 'Survive five waves and escape through the Dawn Gate to unlock Dawnwoken on any difficulty. On Nightmare, defeat the Grave Sovereign after wave five and escape to earn his legendary skin. Your three powers carry over to future nights.',
    steps: [
      'Open Deploy → Zombie Survival. Choose Story for smaller packs and more escape time.',
      'Face a teal doorway and press Use [KeyE] to add up to three planks. Check the rear entrance too. Your squad can pass. Each break restores four planks.',
      'Use [KeyE] to carry and place a red propane tank. Shoot it as a pack arrives. The blast spares your squad.',
      'Wave one · Step into the lantern ring. Soul Siphon heals you for 5 HP per kill.',
      'Watch for ambushes from wave two. Look low for Skitters. Leave the green acid pools and dodge out of the Goliath’s orange circle.',
      'Wave three · Defeat the crowned Bell Thief with your squad. Death Knell stuns nearby zombies when a Brute or Howler falls.',
      'Wave four · Spend six seconds inside the bell ring. You can step out and return. Second Heart saves you from one fatal hit per run.',
      'Stay close to the squad. Hold Revive [KeyF] by a fallen ally. During breaks, look for a Ward or Flare.',
      'Nightmare only · Dodge the blazing circles of Cinderfall. When Hollow Crown forms, run into its safe center or beyond the outer rim.',
      'Damage the Sovereign during Grave Call to stop his summons. An interrupt reloads your squad and gives you 50% more damage for three seconds.',
      'When the Dawn Gate opens, follow its marker. Stay inside for four uninterrupted seconds before time runs out.',
      'Once you earn the Sovereign, Crown powers can replace your first two abilities with any outfit. Each costs three embers. Kills, boss damage and time in combat refill the meter.',
      'Aim Cinderfall at a visible infected within 30 m. Use Hollow Crown when surrounded to stagger lesser enemies and gain a 30 HP ward for four seconds.',
    ],
    tip: 'Preview your undead skin at the Tailor. Equip or remove it there or in Zombie Survival. Your usual outfit stays underneath.',
    related: ['mode-survival', 'wardrobe'],
  },
  ...[...MODE_IDS, ...MECH_MODE_IDS].map((mode): JournalTopic => ({
    id: 'mode-' + mode, section: 'modes', title: MODES[mode].name, intro: MODES[mode].desc, ...battles[mode],
  })),
  {
    id: 'scenarios', section: 'modes', title: 'Build a scenario',
    image: 'warcamp/scroll.webp', tags: 'missions scenarios import export example editor objectives victory conditions',
    intro: 'A scenario adds custom goals, events and victory conditions to a battlefield.',
    steps: [
      'Open Deploy → Play options → Scenarios. Copy an example or choose New scenario.',
      'Pick your battlefield and side. Add a goal, then set a victory condition for the team that completes it.',
      'Resolve the problems listed below Victory. Use Playtest to try the mission, then Save to keep it.',
    ],
    tip: 'Export saves a scenario file. Include the map separately if your scenario uses a custom battlefield.',
    related: ['map-editor', 'operations'],
  },
  {
    id: 'map-editor', section: 'modes', title: 'Make a battlefield',
    image: 'fields/greywatch.jpg', tags: 'map editor terrain maps custom validation create import export',
    intro: 'Create a map, test its routes and use it in your own battles.',
    steps: [
      'Open Deploy → Play options → Map Editor. Choose Open / New to pick a starting map.',
      'Shape the terrain and place objectives. Check Validation for problems as you work.',
      'Choose a mode and Playtest. Save the map, then find it under My maps in Custom Battle.',
    ],
    tip: 'Use Layers to try a different objective layout on the same terrain.',
    related: ['custom-battle', 'scenarios'],
  },
  {
    id: 'story', section: 'campaign', title: 'Story Mode · The Ninth Bell',
    image: 'fields/bellgarden.jpg', tags: 'find unlock story chapters detours puzzles investigation decisions journal progress autosave',
    intro: 'Lead your company through sixteen chapters. Each chapter briefing shows the next puzzle, field stage or decision.',
    steps: [
      'Open Deploy → Story Mode. Choose Start story or select an available chapter and follow its highlighted action.',
      'On puzzle boards, try Hint or Undo, then Check answer. Finish for me can show a solution and marks that chapter as assisted.',
      'Open Detours for side stories. The Journal tab inside Story Mode records decisions and completed chapters.',
    ],
    tip: 'The story saves after each puzzle, field stage and choice. An unfinished battle starts over. Replay chapter is practice.',
    related: ['operations', 'realm'],
  },
  {
    id: 'operations', section: 'campaign', title: 'Campaigns and operations',
    image: 'warcamp/march.webp', tags: 'missions carry over short legendary operations branch campaign save',
    intro: 'Follow a series of linked missions. A victory and a defeat can lead to different destinations.',
    steps: [
      'Open Deploy → Play options → Campaigns. Pick a campaign, a Legendary Operation or a short operation.',
      'Find the row marked Next. Read the required goals and the win and loss paths, then choose Play.',
      'Return to the same campaign to continue. The next mission inherits a quarter of remaining tickets, up to 100.',
    ],
    tip: 'Each consecutive win adds 100 construction supplies for the next mission, up to 300. A loss resets that bonus.',
    related: ['story', 'realm', 'scenarios'],
  },
  {
    id: 'realm', section: 'campaign', title: 'Grand Campaign',
    image: 'warcamp/campaign.webp', tags: 'realm kingdom castles faction army turns seed auto rival territories',
    intro: 'Hold all three castles at once to win the kingdom.',
    steps: [
      'Open Deploy → Grand Campaign. Pick an empty slot, set difficulty and choose your kingdom.',
      'On the Frontier map, choose a neighbouring region and Play battle. A rival attack makes the threatened town your next destination.',
      'Return to the kingdom after each battle to check your army, stores and new borders. Use Recruit when your army runs low.',
    ],
    tip: 'Auto shows the odds and cost before you confirm. It advances the turn without awarding career XP.',
    related: ['settlements', 'operations', 'mode-siege'],
  },
  {
    id: 'settlements', section: 'campaign', title: 'Settlements and trade',
    image: 'fields/oakheart.jpg', tags: 'kingdom realm economy stores shortages damage herbs roads trade town goods markets',
    intro: 'In Grand Campaign, your towns produce goods and supply nearby battles.',
    steps: [
      'Open Settlements and select an owned town. Check its speciality, production and any shortage.',
      'Use Rebuild to clear damage and shortages. Choose Upgrade to increase production or Link to connect neighbouring towns.',
      'Barter food for missing goods. Visit market when available to help a resident with an errand.',
    ],
    tip: 'A shortage interrupts trade routes. An attack closes the local market until you defend the town.',
    related: ['realm', 'frontier', 'hunts'],
  },
  {
    id: 'hunts', section: 'campaign', title: 'Beast Hunts',
    image: 'fields/frost.jpg', tags: 'lodge mastery unlock contract harvest Thornback Frostfang Stonemaw trophy research tonic',
    intro: 'Complete a contract with a squad of four and bring the harvest back to the lodge.',
    steps: [
      'Open Beast Hunts → Contracts. Start with Thornback, read the field advice and choose Accept hunt.',
      'Thin the herd and seal caves. Dodge the dirt circles, then lure Thornback into charging a crystal boulder.',
      'In Ember Pass, shoot the ice on a brazier. Dodge as Frostfang leaps into the fire.',
      'In the Shatterpeaks, break amber pillars near Stonemaw and jump the expanding shock waves.',
      'When the beast falls, approach it and press Use [KeyE] to secure the harvest before time expires.',
      'Review your research in Bestiary. Visit the Blacksmith to forge a set or the Apothecary to trade spare material for a trail tonic.',
    ],
    tip: 'Repeat contracts to build Hunter Mastery. Frostfang opens at 100 XP and Stonemaw at 250 XP.',
    related: ['frontier', 'mode-zombies'],
  },
  {
    id: 'frontier', section: 'campaign', title: 'Wild Frontiers · Extract cargo',
    image: 'fields/hollowlands.jpg', tags: 'resource wars expedition swarm cargo extraction loot cache carry evacuate',
    intro: 'Bank cargo at green pads, then decide when to call for final extraction.',
    steps: [
      'Open Wild Frontiers. Try Resource Wars at threat I. Read the expedition goal, choose a role and deploy.',
      'On foot, press Use [KeyE] beside a cache or fallen beast. Stay close while gathering. Board a vehicle to stow a full pack.',
      'Stop in a green ring until your cargo is secured. Contested pads pause the delivery.',
      'After a personal delivery, press Use [KeyE] on foot at the pad to call final extraction. Hold it for 15 seconds to leave.',
    ],
    tip: 'The last ride ends the match. Your army keeps banked goods even in defeat. Unsecured cargo can be lost.',
    related: ['frontier-orders', 'frontier-craft', 'hunts'],
  },
  {
    id: 'frontier-orders', section: 'campaign', title: 'Frontier cargo bonuses',
    image: 'fields/emberfall.jpg', tags: 'wild frontiers titan hunt leviathan ancient relic long night crystal rush lost expedition monster infestation siege of the beasts score',
    intro: 'Each Wild Frontiers expedition values a different haul. Read the reward above the Expedition selector before you deploy.',
    steps: [
      'Try Crystal Rush for a first bonus run. Collect frost crystals or fire amber and bank them at a green pad for triple value.',
      'In Kingdom Salvage, look for parts, iron and silver ore. Those deliveries score five times their usual value.',
      'For Royal Expedition, bank a crystal, a relic and either a titan heart or fragment. Completing the set adds 1,500 points.',
    ],
    tip: 'Playing Hold the Kingdom? Bring timber or iron back to restore the keep. Losing it can cost you victory even with more cargo.',
    related: ['frontier', 'frontier-craft'],
  },
  {
    id: 'frontier-craft', section: 'campaign', title: 'Frontier warehouse',
    image: 'warcamp/supplies.webp', tags: 'cargo stock materials recipes upgrades crafting expeditions warehouse bestiary',
    intro: 'Find the source of a missing material and see which recipes use your deliveries.',
    steps: [
      'Choose Wild Frontiers → Warehouse. Select a good to see its source, weight and value.',
      'Compare In stock with the recipe costs. Recovered tracks past deliveries, and rival cargo belongs to the other army.',
      'Pick a recipe to open Crafting. Install upgrades for future expeditions or use Send to Warcamp on a supply recipe.',
    ],
    tip: 'Check the Bestiary for where creatures live after you encounter them.',
    related: ['frontier', 'frontier-orders', 'settlements'],
  },
];
