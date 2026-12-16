import {
  BUILD, CLASS_IDS, CLASSES, FOB_COST, FOB_MAX, FOB_SPAWN_COST, MAX_SQUAD_SIZE,
  RALLY_COOLDOWN, RALLY_USES, STRUCTS, WARD, type ClassId,
} from '../../config';
import { BEAST_IDS, BEASTS } from '../../core/Hunts';
import { MECH_COST, MECH_FRAMES } from '../../core/Mechs';
import { characterLabel } from '../../render/creatures/Species';
import { CAMP } from '../../sim/BuildSites';
import { CLASS_CHARACTER, movementFor, traversalFor } from '../../sim/CreatureMovement';
import { POWERS, type PowerId } from '../../sim/Powers';
import { signatureFor } from '../../sim/Signatures';
import type { JournalTopic } from './Topics';

// Character, movement and signature names come from the same definitions as deployment.
const roles: Record<ClassId, [string, string]> = {
  leader: ['Keep the squad together to clear suppression faster. Use the field optic to share longer-lasting marks.', 'rally'],
  rifleman: ['Start with extra supplies for a long outing, or choose the Pioneer kit to carry a folding barrier.', 'kits'],
  medic: ['Select the medical kit and hold Fire facing a wounded ally. Hold Aim to treat yourself. Hold [KeyF] beside a fallen ally to revive them.', 'healing'],
  engineer: ['Select the sandbag kit and click to place a wall. Stand near an unfinished camp structure to speed up the work.', 'defenses'],
  support: ['Select the ammunition box, click to drop it and stand nearby to restock with your squad.', 'pack'],
  marksman: ['Choose the Observer kit to carry a field optic. Use it to report distant contacts to the squad.', 'spotting'],
  scout: ['Use the field optic to share sightings. Try the Courier kit to bring supplies to distant teammates.', 'spotting'],
  crewman: ['Stay aboard a stopped vehicle to restore up to 60% hull. Step out and use the repair tool to finish the job.', 'recovery'],
};

function classGuide(cls: ClassId): JournalTopic {
  const id = CLASS_CHARACTER[cls], hero = characterLabel(id), move = movementFor(cls), skill = signatureFor(cls);
  const [role, next] = roles[cls];
  return {
    id: 'class-' + cls, section: 'soldier', title: `${CLASSES[cls].name} · ${hero.name}`,
    intro: `${hero.name} the ${hero.species} has a special move called ${move.name}.`,
    steps: [role, `${move.name} · ${move.hint}`, traversalFor[id], `Use [Slash] for ${skill.name}. ${skill.description}`],
    tip: `${skill.name} recharges in ${skill.cooldown} seconds. On touch, tap the gold slot. On a controller, hold LT and press D-pad up.`,
    tags: 'character hero class role signature special movement ' + cls,
    image: `portraits/${id}.webp`, related: [next, 'jumping', 'abilities'],
  };
}

function power(id: PowerId) {
  const p = POWERS[id];
  return `${p.name} · ${p.description} Recharges in ${p.cooldown}s.`;
}

export const fieldGuides: JournalTopic[] = [
  {
    id: 'movement', section: 'soldier', title: 'Sprint, crouch & crawl',
    intro: 'The thin bar under your health shows stamina. Ease off the sprint before it runs out.',
    steps: [
      'Move forward and hold [ShiftLeft] to sprint. On touch, push the stick all the way. Walk to catch your breath.',
      'At walking speed, use [KeyC] to crouch or hold [ControlLeft]. Press [KeyH] to lie down, move to crawl and press it again to stand.',
      'Stand or crouch beside a wall. Hold [KeyZ] or [KeyX] to lean left or right. Release to straighten up.',
    ],
    tip: 'Tap Aim or Crouch, then tap Prone to crawl or hold Lean L or Lean R to lean. On a controller, click the right stick to crawl or hold LT and press D-pad left or right to lean.',
    tags: 'stamina running tired winded prone crouching wall brace cover', image: 'fields/briarwood.jpg',
    related: ['combat-movement', 'jumping', 'traversal', 'pack'],
  },
  {
    id: 'combat-movement', section: 'soldier', title: 'Slides, dives & rolls',
    intro: 'In battle, sprint with [ShiftLeft] and choose how to reach cover. You have a moment to change direction after a sprint.',
    steps: [
      'Slide with [KeyC] or [ControlLeft]. Press [Space] to launch forward or vault low cover. To brake, let go of movement, aim or tap Crouch again.',
      'Dive with [KeyH] at speed or during a slide. You land prone. On a controller, hold L3 at speed and tap LB. On touch, tap Dive.',
      'Dodge from a crouch or slide to roll. Use [Backslash] or double-tap a direction. On touch, steer and tap Roll.',
      'For a dodge jump, dodge while standing and press [Space] as your leading foot comes down.',
      'Keep moving and tap [KeyC] just before landing. Sprint speed carries you into a slide. A bigger drop leads into a roll. Press [Space] near the end of a roll or dive to jump out.',
    ],
    tip: 'Try a slide jump, tap Crouch just before landing, then jump out of the next slide. Use A for Jump and B for Crouch on a controller.',
    tags: 'combat movement sprint sliding running slide jump dive diving prone dodge jump roll rolling shoulder landing momentum chain combos', image: 'fields/ravenspike.jpg',
    related: ['wall-movement', 'jumping', 'gamepad', 'touch'],
  },
  {
    id: 'wall-movement', section: 'soldier', title: 'Wall runs, kicks & scrambles',
    intro: 'Run along solid walls, low barriers and the curved sides of storage tanks. Face a ledge or container to climb onto it.',
    steps: [
      'Sprint alongside a wall and hold [Space] within arm’s reach. Hold A on a controller or Jump on touch. Keep moving forward to follow a curve.',
      'Release Jump while your feet are on the wall to kick away. You can also Dodge in midair beside a wall with [Backslash], a double flick or the touch button.',
      'To scramble, jump toward a ledge and keep holding Jump. Leave room for your hands and enough space to stand on top.',
      'Try the Parkour time trial in Training Grounds. Slide under the beam, jump along the wall, kick away and scramble onto the deck.',
    ],
    tip: 'Tap Crouch on the way down for a landing slide or roll. You can push from two different walls before touching down.',
    tags: 'parkour timer training wall jump run kick scramble ledge mantle climb tree', image: 'fields/blackhammer.jpg',
    related: ['combat-movement', 'jumping', 'class-scout', 'class-marksman'],
  },
  {
    id: 'jumping', section: 'soldier', title: 'Double jump & dodge',
    intro: 'A second jump gives you another push in midair. Each character has a different way to move.',
    steps: [
      'Press [Space] to jump, then press again in midair. On touch use Jump, or use A on a controller. Land to regain the extra jump.',
      'Move and press [Backslash] to dodge. You can also double-tap a direction or flick the left stick twice, returning to centre in between.',
      'Try Dodge without moving to hop back. For a sideways dodge on touch, hold the stick sideways and tap Dodge.',
    ],
    tip: 'Look up your character by name for their special move. Try Hawthorn’s Pounce, Clover’s High spring or Wisp’s Glide.',
    tags: 'doublejump evade dash jump twice air moves', image: 'fields/great-divide.jpg',
    related: ['combat-movement', 'class-leader', 'class-medic', 'class-marksman'],
  },
  {
    id: 'traversal', section: 'soldier', title: 'Vault, climb & swim',
    intro: 'Use the scenery to get around. Look for the Use prompt near doors, ladders and winches.',
    steps: [
      'Walk towards a low wall, fence or sill and press [Space] to vault. Approach a door and press [KeyE] to open it.',
      'Walk into a ladder and keep moving forward. To climb down, face the ladder from above, press [KeyE] and move back.',
      'Swim towards a shallow bank to get out of water. Ease off and float if you run low on stamina.',
      'In the Opening the gate drill, use [KeyE] at either brass winch. In Castle Siege, hold Use at a gate or a wall marked with a split gold seal.',
    ],
    tip: 'Practise in Training with Tower lookout and River crossing. On touch, tap Use at the ladder and pull the stick back to descend.',
    tags: 'jump obstacles climbing stairs swimming river crossing bridge castle gates ladder', image: 'fields/oakheart.jpg',
    related: ['movement', 'class-engineer', 'transport'],
  },
  {
    id: 'kits', section: 'soldier', title: 'Choose a class & kit',
    intro: 'Each class remembers its own kit. A class with no slots left in your squad will be unavailable.',
    steps: [
      'Open the Armory with [KeyI] in Warcamp, or choose a class and open Kit before deployment.',
      'Pick a kit first. First responder trades one smoke pouch for two dressings. A specialty kit puts a tool in your second slot.',
      'In Arsenal, choose Melee and equip a sword alongside your rifle and pistol. Clear melee leaves that slot empty.',
      'Use the mouse wheel or tap Swap to cycle through your gear. Melee follows class tools on [Digit4] or [Digit5]. From your primary, press D-pad right twice on a controller.',
      'On foot, press [Quote], hold View and press X, or tap ••• → Holster to walk hands free. Repeat to draw again or choose a slot. In third person, turn on Show stowed weapons on characters to see your gear.',
    ],
    tip: 'Changing kits keeps your melee and Beast Hunt choices. Guided training uses the recommended kit.',
    tags: 'loadout primary sidearm secondary pistol melee sword gear equipment weapon change character recommended holster draw put away stow unarmed', image: 'warcamp/supplies.webp',
    related: ['abilities', 'match-shop', 'pack'],
  },
  {
    id: 'abilities', section: 'soldier', title: 'Set up the ability bar',
    intro: 'Choose two powers for each class. The gold slot holds your signature.',
    steps: [
      'Open Armory → Abilities in camp or Kit → Abilities before deployment. Pick a slot and then a power. Choosing the other equipped power swaps them.',
      'Powers and signatures trigger automatically by default. Check the cards for triggers. Toggle Auto abilities with [F8], View + RB or the touch menu.',
      'To cast early, stand on firm ground and press [Minus] or [Equal]. Use [Slash] for your signature. On touch, tap the matching icon beside the minimap.',
      'Green time shows how long an effect lasts. Grey time shows the wait until it is ready again. Open [Backspace] to read the effects.',
    ],
    tip: 'On a controller, hold View and press A or B. For the signature, hold LT and press D-pad up.',
    tags: 'powers spell cooldown recharge ability skills gold slot hotbar magic', image: 'fields/starfrost.jpg',
    related: ['protection', 'exploration-powers', 'hunt-signatures'],
  },
  {
    id: 'protection', section: 'soldier', title: 'Shields, healing & stealth',
    intro: 'Choose a power to protect yourself or help the group recover. Only Mending mist leaves a healing field behind.',
    steps: [power('bramble'), power('mending'), power('veil')],
    tip: 'The mist stays where you cast it. Gather on the same floor with a clear path to its centre.',
    tags: 'power abilities magic ward heal invisibility hide', image: 'fields/ironwood.jpg',
    related: ['abilities', 'exploration-powers', 'healing'],
  },
  {
    id: 'exploration-powers', section: 'soldier', title: 'Pulse, snare & spring',
    intro: 'These powers help you find nearby creatures, slow their movement or jump higher.',
    steps: [power('echo'), power('roots'), power('spring')],
    tip: 'Changing soldiers or respawning keeps your cooldowns. Wait until the timer clears before casting again.',
    tags: 'power abilities reveal jump magic roots slow', image: 'fields/sunspire.jpg',
    related: ['abilities', 'protection', 'jumping'],
  },
  {
    id: 'hunt-signatures', section: 'soldier', title: 'Crafted signatures',
    intro: 'In Beast Hunts and Wild Frontiers, a beast set can replace your class signature in the gold slot. Use [Slash] or tap the slot to activate it.',
    steps: [
      'Visit the Beast Hunts Blacksmith. Choose Forge & wear with the harvested materials, or Wear set for one you already own.',
      ...BEAST_IDS.map(id => {
        const skill = signatureFor('leader', id);
        return `${BEASTS[id].set} grants ${skill.name}. ${skill.description}`;
      }),
    ],
    tip: 'Guild armor takes priority on the class wearing it. Check the listed signature in Abilities before you leave.',
    tags: 'equipment crafting hunt armor armour gear thornback frostfang stonemaw', image: 'fields/frost.jpg',
    related: ['abilities', 'kits', 'pack'],
  },
  {
    id: 'pack', section: 'soldier', title: 'Field pack & sharing',
    intro: 'Open your pack with [Backspace], ••• → Pack or View + D-pad down. It pauses play while you check supplies.',
    steps: [
      'Stand on dry ground within 4 m of an ally. Use Share to pass a bandage, smoke pouch or reserve pack to the closest teammate with room.',
      'Use Drop to leave a parcel. To pick one up, stand within 2.5 m and choose Collect in the pack.',
      'Choose a starting slot for your next spawn. You can also signal your squad with a wave, point or cheer.',
      'Stand still on foot and open Emotes with [F2], ••• → Emotes or View + D-pad up. Choose the center portrait to perform your equipped celebration. Move to stop.',
      'Use [KeyV] for first or third person and [BracketRight] to swap shoulders. On touch, tap View. On a controller, hold the left stick down and click the right stick.',
    ],
    tip: 'Rally in the pack is a gesture. Use [Period] on foot to place a squad spawn.',
    tags: 'inventory share collect supplies parcel ammo bandages camera perspective emotes', image: 'warcamp/supplies.webp',
    related: ['healing', 'class-support', 'rally'],
  },
  {
    id: 'match-shop', section: 'soldier', title: 'Match shop & credits',
    intro: 'You start with 300 match credits. Purchases survive respawns and reset at the end of the match.',
    steps: [
      'Choose Shop during deployment or press [Digit9] while alive. You can also use the pause menu or ••• → Shop.',
      'Select an item and choose Buy & equip. The Owned filter shows items you can switch back to for free.',
      'Select your equipped primary to upgrade it by one tier. Each of the three tiers improves recovery and handling by 8%.',
    ],
    tip: 'Earn more credits with time alive, score, assists, captures and revives. Some missions reserve your primary slot.',
    tags: 'money purchase upgrade buy coins equipment currency quartermaster', image: 'warcamp/ledger.webp',
    related: ['kits', 'abilities'],
  },
  ...CLASS_IDS.map(classGuide),
  {
    id: 'healing', section: 'squad', title: 'Bandage & revive',
    intro: 'Bleeding drains health until the wound is dressed. A downed teammate needs a revive before their timer runs out.',
    steps: [
      'Hold [KeyK] to stop your own bleeding. Once it stops, face a bleeding ally and hold the same key to help them.',
      'As a Medic, hold [KeyF] next to a downed ally until they stand. Other classes use a bandage to pause the timer once. In zombie survival everyone can revive.',
      'Select the Medic’s medical kit and hold Fire to heal a teammate or Aim to heal yourself. Refill at a supply box, outpost, HQ or Haven.',
    ],
    tip: 'On touch, hold Bandage under ••• or hold Aid or Revive beside a downed ally. On a controller, hold RB for first aid.',
    tags: 'help wounded bleeding health bandages dressing first aid incapacitated dying revive stabilize stabilise', image: 'portraits/rabbit.webp',
    related: ['evacuation', 'class-medic', 'pack'],
  },
  {
    id: 'evacuation', section: 'squad', title: 'Haven evacuation',
    intro: 'Any class can move a downed ally to a medical transport or aid station.',
    steps: [
      'Stand beside a fallen teammate and press [KeyJ] to drag them. Press [KeyE] to carry or [KeyJ] again to release.',
      'Walk beside a stopped Haven with a free passenger seat. When Load appears, press [KeyE].',
      'Keep the Haven still for five seconds so the patient revives. A working medical station can also revive a teammate nearby.',
    ],
    tip: 'For a guided rescue, choose Training → Medical → Haven evacuation. On touch, tap Drag, then Carry and finally Load beside the Haven.',
    tags: 'ambulance casualty casualties rescue carry dragging medical transport loading evac', image: 'fleet/medic.webp',
    related: ['healing', 'driving', 'command'],
  },
  {
    id: 'orders', section: 'squad', title: 'Give squad orders',
    intro: 'Direct your squad from the order wheel on foot, or choose a destination on the tactical map.',
    steps: [
      'Hold [KeyQ], move the mouse towards an order and release. On touch, hold Orders and slide. On a controller, hold D-pad up.',
      'Choose Follow me to travel together. Hold position keeps the squad in place. Use Need medic or Need ammo to ask for help.',
      'When you respawn, followers keep working in the field. Run back to them to rejoin, or use Regroup or Follow me to call them over. Squadmates on map orders keep their assignments.',
      'Press [KeyM] or tap the mini-map. Select a friendly objective to defend it, or another objective to send your squad there.',
    ],
    tip: 'Sending an order in the field replaces the squad’s current route. Use Tactical Pause to add several destinations.',
    tags: 'command radial wheel teammates AI bots squadmates map attack regroup follow', image: 'warcamp/march.webp',
    related: ['tactical', 'fireteams', 'rally'],
  },
  {
    id: 'fireteams', section: 'squad', title: 'Organise squads & fireteams',
    intro: 'Open Squads from deployment or the command post to move teammates, assign a leader or split up your squad.',
    steps: [
      'Select a squad or create one with New Squad. Give it a name and pick its purpose.',
      'Open a populated squad. Use the menu beside a soldier to move them into your new squad. Select Lead to appoint the leader.',
      'Select Team A or Team B beside a soldier to switch their fireteam. Squads of five or more split automatically.',
      'Back in play, open [KeyM]. Right-click an objective and choose Fireteam A or B to direct just that group.',
    ],
    tip: `A squad has room for ${MAX_SQUAD_SIZE} soldiers. The star marks the leader, even when another soldier has the Squad Leader class.`,
    tags: 'roster change squad management split transfer teammate AI bots rename', image: 'warcamp/campaign.webp',
    related: ['orders', 'tactical', 'class-leader'],
  },
  {
    id: 'spotting', section: 'squad', title: 'Spot & mark the map',
    intro: 'A mark shares a contact or a location with the team for a short time.',
    steps: [
      'Point at a contact or at the ground. Press [KeyY], click the middle mouse button or tap ••• → Spot.',
      'As Scout or Squad Leader, select the field optic and hold Aim to see the distance. Use [KeyR] or Zoom for 2×, 4× or 6×.',
      'Click with the optic to report a sighting. Open [KeyM] to check it alongside friendly positions and vehicles.',
    ],
    tip: 'Try the Scout in Hidden Supplies. The Training drill under Roles lets you practise reporting on range targets.',
    tags: 'binoculars ping spotting zoom scout recon optic rangefinder minimap', image: 'fields/frostwatch.jpg',
    related: ['class-scout', 'class-leader', 'orders'],
  },
  {
    id: 'tactical', section: 'squad', title: 'Tactical pause & switching',
    intro: 'Freeze a battle after deployment to plan routes or take control of another soldier. Your current soldier stays in the field.',
    steps: [
      'Press [Backquote] or choose Tactical Pause from the pause menu. Pick a squad on the left, then select an objective on the map.',
      'Turn on Queue to add more destinations. Resume to set the route in motion.',
      'To switch soldiers instead, choose Play beside a living ally in the selected squad.',
    ],
    tip: 'If Play is missing, check the battle’s switching rules. Some battles restrict transfers to your squad or disable them entirely.',
    tags: 'take control switch soldier possession swap unit ally AI planning route strategy', image: 'warcamp/dispatch.webp',
    related: ['command', 'orders', 'rally'],
  },
  {
    id: 'command', section: 'squad', title: 'Command post & favour',
    intro: 'Take command to direct the whole team. You leave the field and return to deployment when you finish.',
    steps: [
      'Choose Take Command during deployment, press [KeyO] during play or tap ••• → Command Post. Wait five seconds after taking damage.',
      'Select a squad or vehicle, then an objective. Right-click the map for more orders, including building or restocking an outpost.',
      'Spend favour in Woodland dispatch. Muster speeds up reinforcements. Courier delivers supplies to a friendly outpost after eight seconds.',
      'Request an Ambulance, Tow or Engineer for a stranded unit. Check the button for a missing crew, low favour or a cooldown.',
    ],
    tip: 'Connected observation towers and spawn shelters above half health earn favour faster. They also unlock the Airship view.',
    tags: 'commander support favor dispatch logistics truck orders map reserves relay lookout balloon scout flight', image: 'warcamp/dispatch.webp',
    related: ['tactical', 'observation', 'restocking'],
  },
  {
    id: 'observation', section: 'squad', title: 'Lookouts & scout flights',
    intro: 'Open the command post to see a location from above and leave a mark for the team.',
    steps: [
      'Centre the map on your destination. Pick Balloon or Scout flight to spend favour on an aerial view.',
      'Choose Live and drag to look around, or use Chart to view the map. Choose Mark to share the centre point.',
      'Choose Map to return. To observe for free, build an observation tower by an outpost and choose Lookout.',
    ],
    tip: 'Airship needs a linked observation tower or spawn shelter. Keep the structure above half health and its outpost intact.',
    tags: 'watch command video zoom camera relay aerial map mark balloon lookout', image: 'fleet/airship.webp',
    related: ['command', 'defenses', 'spotting'],
  },
  {
    id: 'rally', section: 'squad', title: 'Place a rally point',
    intro: 'A rally gives your squad a temporary spawn in battles with respawns enabled.',
    steps: [
      'On foot, bring a living squadmate within 20 m. Find open space with no enemies within 40 m.',
      'Press [Period] or tap ••• → Rally Point. Placing a new one replaces your previous rally.',
      `Choose Squad rally point on deployment. It has ${RALLY_USES} uses, or ${Math.round(RALLY_USES * 1.5)} if a Squad Leader placed it.`,
    ],
    tip: `Enemies within 25 m block the spawn. At 9 m they remove it. Wait ${RALLY_COOLDOWN} seconds after placement to set another.`,
    tags: 'spawn respawn deployment rally lost blocked cooldown squad reinforcement', image: 'fields/valley.jpg',
    related: ['outposts', 'orders', 'class-leader'],
  },
  {
    id: 'outposts', section: 'squad', title: 'Build a forward camp',
    intro: `Any class can build a team spawn called an outpost or OP. Start in a battle with supply trucks. Each team can have ${FOB_MAX} camps.`,
    steps: [
      `Drive a Mule carrying at least ${FOB_COST} supplies to a site ${CAMP.hq} m or more from HQ and ${CAMP.spacing} m from other friendly camps.`,
      `Stop, exit and stay within ${CAMP.truck} m of the truck. Face flat, dry ground with no enemies within ${CAMP.enemy} m.`,
      'Press [KeyB] for the preview. Move until the outline is clear, then left-click to place or right-click to cancel. On touch, tap Build → Place.',
    ],
    tip: 'On a controller, use D-pad down for Build, RT to place and LT to go back. Try Training → Logistics → Forward camps & defenses.',
    tags: 'construction placement logistics supplies building base fob tent op spawn truck', image: 'fleet/truck.webp',
    related: ['defenses', 'restocking', 'rally'],
  },
  {
    id: 'defenses', section: 'squad', title: 'Build camp defenses',
    intro: `Stand within ${BUILD.radius} m of a friendly outpost and open Build with [KeyB]. Face away from the tent to make room.`,
    steps: [
      'Use the wheel or a number key to choose a plan. Try [Digit1] for a sandbag wall. Use [KeyR] to rotate and left-click to place.',
      'On touch, tap a plan, Rotate and Place. On a controller, cycle with D-pad left or right, rotate with X and place with RT.',
      'Stay within 7 m to help build. An Engineer speeds up work and repairs nearby structures.',
      'Close Build, face a structure and hold [KeyU], Take Down or RB to recover part of its cost.',
    ],
    tip: `The Ward turret on [Digit8] costs ${STRUCTS.turret.cost} supplies. It guards ${WARD.range} m at half health or better. Each pulse uses one ammo from the OP or its crates.`,
    tags: 'fortify fortification walls construction dismantle rotate refund barrier turret station shelter tower ward', image: 'fields/trenchline.jpg',
    related: ['outposts', 'restocking', 'class-engineer'],
  },
  {
    id: 'restocking', section: 'squad', title: 'Restock an outpost',
    intro: `Each deployment spends ${FOB_SPAWN_COST} construction supplies. Ammo is a separate stock used for resupply and the Ward turret.`,
    steps: [
      `Refill a supply truck at HQ. Stop within ${CAMP.delivery} m of the outpost. As driver, press [KeyB] or use ••• → Unload.`,
      'On foot near the camp, open Build and press [KeyF], tap Unload or press RB to transfer the truck’s cargo.',
      'Stand on foot within 8 m of the tent to refill your own pack. If the truck is busy, request a Courier from the command post.',
    ],
    tip: 'A stocked outpost still blocks deployment if enemies are within 30 m. If spawn waves are enabled, check the deployment timer too.',
    tags: 'logistics stalled spawn waves blocked ammo fob truck unload supplies delivery shortage', image: 'fleet/truck.webp',
    related: ['outposts', 'command', 'pack'],
  },
  {
    id: 'driving', section: 'vehicles', title: 'Drive a vehicle',
    intro: 'Look around HQ for vehicles. Try the Lynx rover for four seats or the Dart ATV for two.',
    steps: [
      'Walk up to a friendly vehicle and press [KeyE], tap Use or press Y to board. Check that your role says Driver.',
      'Use [KeyW] and [KeyS] to drive, [KeyA] and [KeyD] to steer, and [Space] to brake. On a controller, steer with the left stick and brake with A.',
      'Use [KeyH] for the horn and [KeyI] for ground vehicle lights. Stop, press [KeyL] to let passengers out and [KeyE] to exit.',
    ],
    tip: 'Try Training → Vehicles → Driving. Return to your HQ for fuel, repairs and replenishment.',
    tags: 'car truck enter exit drive rider reverse lights engine brakes', image: 'fleet/rover.webp',
    related: ['seats', 'parking', 'recovery'],
  },
  {
    id: 'seats', section: 'vehicles', title: 'Switch seats & cameras',
    intro: 'Give Follow me before boarding so your squadmates can join the crew.',
    steps: [
      'Stop before leaving the driver seat unless a crewmate can take over. Press [KeyX], tap the next role or press RB to switch.',
      'Use [KeyC], Camera or B to switch between chase and seat views. Cycle roles again to return to the driver seat.',
      'In a gunner role, use the mouse and left click, drag Fire on touch or use the right stick and RT on a controller.',
    ],
    tip: 'Warden, Bastion and Heron drivers share controls with an empty gunner seat. Try Ride with your squad in Training to visit the Mule’s rear bench.',
    tags: 'vehicle crew passenger gunner camera turret ride sidecar APC tank seats switch driver', image: 'fleet/apc.webp',
    related: ['driving', 'aircrew', 'orders'],
  },
  {
    id: 'parking', section: 'vehicles', title: 'Park, push or request a stop',
    intro: 'The same button has three uses depending on your position.',
    steps: [
      'As driver, stop and press [Digit0] to park. Press again to restart the engine. On touch, use ••• → Park.',
      'As passenger, press [Digit0] or choose Request stop for a six-second stop on land. Drivers on assignment cannot stop.',
      'On foot, stand at the front or back of an empty friendly Lynx, Dart or Pipit. Press [Digit0] or tap Push with a clear, level path ahead.',
    ],
    tip: 'If a vehicle is waiting for recovery, leave it for the Bison. Push works only on unassigned light vehicles.',
    tags: 'stuck engine off parked AI stop push land passenger', image: 'fleet/atv.webp',
    related: ['driving', 'recovery'],
  },
  {
    id: 'recovery', section: 'vehicles', title: 'Bison recovery & repairs',
    intro: 'The Bison can tow empty friendly ground vehicles. Check the map for a recovery request.',
    steps: [
      'In a damaged vehicle, press [KeyR] when Request recovery appears. Exit and clear the passenger seats.',
      'As the Bison driver, brake within 13 m of the empty vehicle. Press [KeyR] or use ••• → Tow to attach.',
      'Stay stopped to restore hull, then press [KeyR] again to release. Try the Bison recovery drill under Training → Vehicles.',
    ],
    tip: 'An Engineer can patch a hull to 75%. A Vehicle Specialist, a repair station or your HQ can finish the job.',
    tags: 'tow request vehicle repairs recovery broken hull mechanic bison truck', image: 'fleet/recovery.webp',
    related: ['class-crewman', 'command', 'parking'],
  },
  {
    id: 'aircrew', section: 'vehicles', title: 'Fly & change aircrew',
    intro: 'Try Helicopter or Kestrel aircrew in Training. The Swift biplane keeps gliding, while the Cloudberry airship can hover.',
    steps: [
      'Press [Space] to climb and [ControlLeft] to descend. On touch, use Up and Down. On a controller, use A and LB.',
      'Use [KeyW] to move forward and [KeyA] or [KeyD] to turn. When flying solo, climb above 3.5 m and release the altitude controls to change seats.',
      'Cycle with [KeyX]. The Kestrel and Cloudberry have left and right crew positions. The Swift has a rear position.',
      'Cycle back to Pilot to steer and descend gently. Land before using [KeyE] to exit.',
    ],
    tip: 'On the Kestrel and Swift, the missile action belongs to the pilot. Each Kestrel door position has a separate supply.',
    tags: 'aircraft helicopter airship fly flying plane biplane landing pilot aircrew seats', image: 'fleet/heli.webp',
    related: ['seats', 'driving', 'transport'],
  },
  {
    id: 'transport', section: 'vehicles', title: 'Boats, ferries & trains',
    intro: 'Find a guided trip for each transport under Training → Vehicles.',
    steps: [
      'On Storm Coast, steer the Heron patrol boat with [KeyA] and [KeyD]. Allow extra room to turn and slow down before the beach.',
      'Drive the Otter ferry out of the river and up the bank. It changes from floating to wheels automatically.',
      'Hold [KeyW] or push forward in the Ironwood Express. The rails steer the train. The first shipment earns five tickets.',
      'For the Pipit motorcycle, drive with the stick or [KeyW] and [KeyS]. Switch seats to ride in the sidecar.',
    ],
    tags: 'transport water boat ferry train rail ticket delivery motorcycle sidecar amphibian', image: 'fleet/boat.webp',
    related: ['driving', 'seats', 'aircrew'],
  },
  {
    id: 'personal-mech', section: 'vehicles', title: 'Call your personal mech',
    intro: `Choose a frame, paint, crest and cockpit toy at the Warcamp Mech Foundry. Earn ${MECH_COST} score in a regular battle with vehicles.`,
    steps: [
      'Stand on foot and face open ground with clear sky. Press [Enter], tap Call mech or hold LT and press Y.',
      'Stay on foot within 12 m of the landing site to board automatically. If the landing is blocked, find another clearing and call again.',
      'Press [KeyF] for the frame ability and [KeyC] for the camera. On a controller use RB and B. On touch, tap your frame’s Recon, Boost, Guard or Repair button.',
    ],
    tip: 'Only one successful drop per battle. Skirmish, Skyfall and training do not offer personal drops.',
    tags: 'summon airdrop beacon walker vehicle pilot ' + Object.values(MECH_FRAMES).map(f => f.name + ' ' + f.ability).join(' '),
    image: 'fields/blackhammer.jpg', related: ['driving', 'match-shop'],
  },
];
