import { ACTIONS, keyName } from '../../core/Bindings';
import { campGuides } from './CampGuides';
import { fieldGuides } from './FieldGuides';
import { modeGuides } from './ModeGuides';

export const chapters = {
  start: ['Getting started', 'missions', 'warcamp/valley.webp'],
  controls: ['Controls', 'custom', 'warcamp/ledger.webp'],
  camp: ['Warcamp', 'home', 'warcamp/march.webp'],
  craft: ['Crafting & gear', 'inventory', 'warcamp/supplies.webp'],
  soldier: ['Classes & skills', 'shield', 'warcamp/dispatch.webp'],
  squad: ['Squad & support', 'company', 'warcamp/campaign.webp'],
  vehicles: ['Vehicles & mechs', 'iron', 'shots/vehicle.jpg'],
  modes: ['Battle modes', 'play', 'fields/valley.jpg'],
  campaign: ['Adventures', 'map', 'warcamp/scroll.webp'],
  help: ['Settings & saves', 'settings', 'warcamp/ledger.webp'],
} as const;

export interface JournalTopic {
  id: string;
  section: keyof typeof chapters;
  title: string;
  intro: string;
  steps: string[];
  tip?: string;
  tags?: string;
  image?: string;
  related?: string[];
  controls?: [string, string][];
}

const startingGuides: JournalTopic[] = [
  {
    id: 'first-battle', section: 'start', title: 'Your first battle',
    intro: 'Frontline is single-player. Your squad and opponents are controlled by AI.',
    steps: [
      'In the Warcamp, choose Deploy to open the War Table. Select Quick Play to go straight into a recommended match.',
      'Read the goal under the timer. Open the map with [KeyM] or tap the mini-map to find your squad and the nearest objective.',
      'In a match with flags, move inside the objective and watch the capture bar. Stay until the flag changes sides, then check the map for your next goal.',
    ],
    tip: 'Want a quieter start? Open Training and choose Movement in the Drill yard. You can repeat any drill.',
    tags: 'beginner basics tutorial help quick start new player getting started how to play win offline single player bots multiplayer online join friends co op invite',
    related: ['training', 'objectives', 'deployment'],
  },
  {
    id: 'training', section: 'start', title: 'Learn in Training', image: 'training/grounds.webp',
    intro: 'Practise individual skills in guided drills and earn medals as you go.',
    steps: [
      'At the War Table, open Play options → Training. Pick a landmark or search the drills by name.',
      'Select a drill, then choose Start drill. Follow the checklist on screen. On a keyboard, [!Home] takes you to the drill area.',
      'Use [!PageDown] for the next drill or [!PageUp] for the previous one. Pause and choose Return to training map to change areas.',
    ],
    tip: 'Practice in Quick access takes you to the Warcamp range. Choose All guided drills there to see the training map.',
    tags: 'tutorial practice practise learn medals honours honors basics drill yard role skills',
    related: ['movement', 'jumping', 'orders'],
  },
  {
    id: 'objectives', section: 'start', title: 'Read the battlefield', image: 'fields/oakheart.jpg',
    intro: 'The goal under the timer tells you what counts in this mode. Use it to decide where to go.',
    steps: [
      'Open the tactical map with [KeyM] or the mini-map. Zoom with the wheel and drag to look around. Pick an objective to send your squad there.',
      'In capture modes, stand inside the marked area. If progress stalls, check for opponents in the zone or a required flag earlier in the chain.',
      'Watch the ticket totals at the top. In Conquest, holding more flags drains the other side’s tickets. A revive can save a ticket.',
    ],
    tip: 'Amber diamonds mark optional tasks. Finish one for extra score or keep working on the main goal.',
    tags: 'hud objective icon marker minimap scoring flags capture hold win scoreboard tickets goal',
    related: ['mode-conquest', 'orders', 'spotting'],
  },
  {
    id: 'deployment', section: 'start', title: 'Choose a spawn point', image: 'fields/ironwood.jpg',
    intro: 'The deployment map lets you choose a class, a kit and a place to join the battle.',
    steps: [
      'Choose a faction before the match starts. Select an available class and open Kit to review its equipment.',
      'Select a spawn point from the list or map. Choose a rally near your squad, a forward camp or headquarters.',
      'Wait for the deployment timer, then choose Deploy. If a forward camp is blocked or short of supplies, try headquarters.',
    ],
    tip: 'Quick Play deploys you automatically. Choose Custom Battle if you want to set up the match first.',
    tags: 'spawn respawn dead died downed revive cannot deploy locked disabled hq wave change team faction unlock classes',
    related: ['kits', 'rally', 'outposts'],
  },
  {
    id: 'find-camp', section: 'start', title: 'Explore the Warcamp', image: 'warcamp/march.webp',
    intro: 'Golden Crown is your home between battles. You can walk the streets or jump straight to a station.',
    steps: [
      'Choose Explore camp at the War Table. Click the scene to look around and use [KeyW] [KeyA] [KeyS] [KeyD] to walk. On touch, drag the stick and swipe to look.',
      'Walk up to a resident or workbench and press [KeyE] or tap Use. Follow the prompt that appears as you approach.',
      'Open Quick access with [KeyQ] for shortcuts or Map with [KeyM] to track a destination. Select Deploy to return to the War Table.',
    ],
    tags: 'warcamp hub village market town locations find shortcuts npc shop talk use station',
    related: ['camp-map', 'residents', 'gathering'],
  },
  {
    id: 'career', section: 'start', title: 'Earn XP & rank up', image: 'warcamp/ledger.webp',
    intro: 'Your Service Record tracks career rank, class experience and daily challenges.',
    steps: [
      'Open Quick access → Progression → Challenges & service record. In the classic menu, choose Service Record.',
      'Pick a daily challenge and play a battle that fits it. Capturing objectives, supplying your team and reviving allies all help your score.',
      'Finish the match and check Results for XP and Laurels. Look under Class experience to see how close each character is to the next mastery level.',
    ],
    tip: 'Career matches count towards daily challenges. Training has its own medal case.',
    tags: 'progression progress level up rank experience xp coins daily rewards challenge achievements statistics stats history medals money career records',
    related: ['armour-shop', 'characters', 'training'],
  },
];

const controlGuides: JournalTopic[] = [
  {
    id: 'keyboard', section: 'controls', title: 'Keyboard & mouse', image: 'fields/blackhammer.jpg',
    intro: 'These bindings reflect your current settings. Some actions change when you enter a vehicle or open a menu.',
    steps: ['To change a key, open Settings → Change key bindings. Pick an action and press the new key. Press [!Escape] to cancel.'],
    controls: [
      ['Look', 'Mouse'], ['Fire', 'Left mouse'], ['Aim', 'Right mouse'], ['Spot', 'Middle mouse'],
      ['Pause', '[!Escape]'], ['Field Journal', '[!F1]'],
      ...ACTIONS.map(([key, action]): [string, string] => [action, '['+key+']']),
    ],
    tip: 'You can also dodge by double-tapping a movement key. Assigning a key that is already in use swaps the two bindings. Reset all keys restores the defaults.',
    tags: 'controls shortcuts buttons inputs remap rebind keybind keybindings keys mouse sensitivity pc',
    related: ['combat-movement', 'camera', 'gamepad', 'touch'],
  },
  {
    id: 'gamepad', section: 'controls', title: 'Controller layout', image: 'fields/valley.jpg',
    intro: 'Press a button on your controller to switch to gamepad input. These labels follow the Xbox layout.',
    steps: ['Adjust Controller look speed in Settings. Flick the left stick twice in the same direction to dodge.'],
    controls: [
      ['Move · look', 'Left · right stick'], ['Sprint · prone', 'L3 · R3'], ['Jump · crouch', 'A · B'],
      ['Slide', 'Sprint, then B'], ['Dive', 'At speed, hold L3 and tap LB'],
      ['Roll', 'Double flick from crouch or slide'], ['Landing roll', 'Tap B before landing from a drop'],
      ['Slide jump · dodge jump', 'A during a slide or late in a dodge'],
      ['Interact · reload', 'Y · X'], ['Aim · fire', 'LT · RT'], ['Grenade · assist', 'LB · RB'],
      ['Holster / draw', 'View + X'],
      ['Lean', 'LT + D-pad left / right'], ['Change equipment', 'D-pad left / right'],
      ['Orders · build', 'D-pad up · down'], ['Tactical map', 'Tap View'], ['Field pack', 'View + D-pad down'],
      ['Abilities', 'View + A / B'], ['Signature', 'LT + D-pad up'], ['Switch view', 'Hold L3 + click R3'],
      ['Pause', 'Start'],
    ],
    related: ['combat-movement', 'seats', 'abilities', 'camera'], tags: 'gamepad pad xbox controller joystick buttons sticks',
  },
  {
    id: 'touch', section: 'controls', title: 'Touch controls', image: 'fields/medcoast.jpg',
    intro: 'Hold your device sideways for battles. Keep your left thumb on the stick and use the free space on the right to look around.',
    steps: ['Push the stick all the way to sprint. Use the prompt near an object to interact. Open ••• to find more actions.'],
    controls: [
      ['Look', 'Swipe right side'], ['Aim', 'Tap Aim'], ['Fire while looking', 'Drag Fire'],
      ['Jump · vault', 'Tap Jump'], ['Double jump', 'Tap Jump in midair'], ['Dodge', 'Stick + Dodge'],
      ['Slide · dive', 'Sprint, then tap Slide or Dive'], ['Roll', 'Steer and tap Roll from crouch or slide'],
      ['Slide jump · dodge jump', 'Tap Jump during a slide or late in a dodge'],
      ['Landing roll', 'Tap Crouch before landing from a drop'],
      ['Crouch · crawl', 'Crouch · Prone'], ['Lean', 'Hold Lean L / R'], ['Reload', 'Tap Reload'],
      ['Squad orders', 'Hold Orders and slide'], ['Map', 'Tap mini-map'], ['Field pack', '••• → Pack'],
      ['Holster / draw', '••• → Holster · Tap Draw'],
      ['Forward camp', 'Build → Place'], ['Change seat', 'Tap next role'], ['Perspective', 'Tap View'], ['Pause', 'Tap Ⅱ'],
    ],
    tip: 'Adjust Touch look speed in Settings if your view moves too far with one swipe.',
    tags: 'mobile phone tablet ipad touchscreen touch controls rotate landscape',
    related: ['combat-movement', 'movement', 'abilities', 'camera'],
  },
  {
    id: 'camera', section: 'controls', title: 'Camera & perspective', image: 'warcamp/dispatch.webp',
    intro: 'Switch between first and third person while moving, or change the view from a vehicle seat.',
    steps: [
      'Press [KeyV], tap View or hold the left stick down and click the right stick to switch perspective on foot.',
      'Hold the right mouse button or LT to aim down the sights. Under Settings → Controls, turn on Toggle aim for a single press or Aim over shoulder to keep your third-person view with unscoped guns.',
      'In third person, use [BracketRight] to swap shoulders. In a vehicle use [KeyC], Camera or the B button to switch views.',
      'In Settings, adjust Field of view for the scene, then Third-person distance and follow smoothing for the chase camera.',
    ],
    tags: 'perspective pov shoulder camera fov zoom distance view sensitivity invert aim sights ads',
    related: ['comfort', 'keyboard', 'seats'],
  },
  {
    id: 'photo', section: 'controls', title: 'Take a photo', image: 'fields/bellgarden.jpg',
    intro: 'Capture a scene in battle or set up a portrait in the Warcamp.',
    steps: [
      'During a battle, pause and choose Photo Mode. Drag to look around. Use the arrows or movement keys, with [KeyQ] to go down and [KeyE] to rise.',
      'Use Self to show or hide your character. Adjust Zoom and Light, choose Save PNG, then Back to return to pause.',
      'In camp, choose Quick access → Photo mode. Set the time and weather. Select Hide HUD, take a device screenshot, then tap or press [!F2] to restore the interface.',
    ],
    tags: 'photo mode screenshot picture free camera hide hud weather daylight night png capture portrait',
    related: ['camera', 'replays'],
  },
];

const helpGuides: JournalTopic[] = [
  {
    id: 'journals', section: 'help', title: 'Find your journal pages',
    intro: 'Use the Field Journal for help. Your adventures and companions keep their own records.',
    steps: [
      'Choose the ribbon on a guide to keep it in Bookmarks. Return here with [!F1] or choose Field Journal from the pause menu.',
      'For stories and honours from your last 20 outings, open My company → Hall of keepsakes.',
      'For The Ninth Bell, open Story Mode → Journal. For regional pages, open a Grand Campaign save and select Journal.',
    ],
    tags: 'open journal book field manual help guide shortcut bookmarks favourite favorite library saved pages history keepsakes',
    related: ['story', 'realm', 'bonds'],
  },
  {
    id: 'comfort', section: 'help', title: 'Motion, colour & HUD', image: 'fields/frostwatch.jpg',
    intro: 'Use Settings → Accessibility to make the action easier to follow.',
    steps: [
      'Turn on Reduced motion to stop shake, head bob and automatic journal clips. For finer changes, adjust individual movement sliders.',
      'Choose a Colour palette for teams and markers. Increase HUD size for larger displays, or turn off Lean HUD to restore the slot strip and kill feed.',
      'Enable Captions for sounds to see directional cues. Turn on Tips while playing and choose Show all tips again to repeat first-time hints.',
    ],
    tags: 'accessibility color colour blind colourblind colorblind motion sickness disable shake hud scale font size subtitles captions hints tips reset',
    related: ['camera', 'sound', 'performance'],
  },
  {
    id: 'performance', section: 'help', title: 'Improve frame rate', image: 'fields/alpine.jpg',
    intro: 'If movement looks uneven, check the FPS display while playing a small battle.',
    steps: [
      'In Settings → Graphics, enable FPS / frame-time display. Try the Auto quality preset and set Model detail to Preset.',
      'Turn on Dynamic resolution and choose a target frame rate, or lower Render scale. Try fewer soldiers in Custom Battle if large matches still slow down.',
      'Check This browser in Settings for limited features. For a black screen, check browser hardware acceleration and reload.',
    ],
    tags: 'performance fps lag stutter slow graphics webgpu webgl resolution quality black screen crash benchmark fullscreen',
    related: ['custom-battle', 'comfort'],
  },
  {
    id: 'sound', section: 'help', title: 'Sound & captions', image: 'warcamp/pine.webp',
    intro: 'Mix music, footsteps, radio chatter and effects separately.',
    steps: [
      'Click or tap the game to enable browser audio. If the game is silent, check the browser tab and Master volume in Settings → Audio.',
      'Lower Music and Ambience to make footsteps easier to hear. Radio chatter controls voices separately from Interface sounds.',
      'Under Accessibility, enable Captions for sounds to show nearby events and their direction.',
    ],
    tags: 'music volume mute sound audio voices radio effects subtitles deaf captions',
    related: ['comfort'],
  },
  {
    id: 'backups', section: 'help', title: 'Save or transfer progress',
    intro: 'Progress lives in this browser on this device. Export a backup before clearing site data or switching browsers.',
    steps: [
      'From Quick access, choose About & saves. In the classic menu, open About & Data instead.',
      'Check Saved data on this device and select Export backup. Keep the downloaded JSON file somewhere safe.',
      'To move your progress, open the same screen in the destination browser and select Import backup. Back up that browser first because matching entries will be replaced.',
    ],
    tip: 'Private windows may discard progress when closed. Check that this site can save local data.',
    tags: 'save data backup import export download lost progress storage reset profile account delete transfer',
  },
];

export const topics = [...startingGuides, ...controlGuides, ...campGuides, ...fieldGuides, ...modeGuides, ...helpGuides];
export const byId = new Map(topics.map(t => [t.id, t]));

export const keyToken = /\[(!?)([A-Za-z0-9]+)\]/g;
export function binding(code: string, fixed: string, binds: Record<string, string>) {
  const physical = fixed || typeof binds[code] !== 'string' ? code : binds[code] || code;
  return physical === 'Escape' ? 'Esc' : keyName(physical);
}
