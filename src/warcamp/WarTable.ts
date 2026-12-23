import type { Captain } from '../core/Captain';
import { MODES, type BattleConfig, type ClassId } from '../config';
import { classPortrait } from '../ui/Portraits';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import { emoteButton } from './EmoteWheel';
import { warIcon as icon } from '../ui/WarTableIcons';
import { MAPS } from '../world/maps';
import { site } from './Places';
import { coin } from './Shop';
import { hollowMark } from '../ui/HollowMark';

type Card = [action: string, symbol: string, label: string, detail: string];

const pages: { name: string, tab: string, cards: Card[] }[] = [
  {
    name: 'Featured battles',
    tab: 'Featured',
    cards: [
      ['mode:skyfall', 'skyfall', 'Skyfall', '4 v 4 · Choose a drop'],
      ['modal:iron', 'iron', 'Iron Colossus', 'Escort or defend'],
      ['modal:frontier', 'frontier', 'Wild Frontiers', 'Resource Wars'],
      ['hunts:contracts', 'hunts', 'Beast Hunts', 'PvE · Hunting contracts'],
      ['mode:siege', 'siege', 'Castle Siege', 'Kingsfall Citadel'],
      ['mode:conquest', 'conquest', 'Conquest', 'Ironwood Valley'],
      ['modal:realm', 'campaign', 'Grand Campaign', 'Territories & castles'],
      ['modal:battle', 'custom', 'Custom Battle', 'All modes, maps & rules'],
    ],
  },
  {
    name: 'More ways to play',
    tab: 'Play options',
    cards: [
      ['modal:browse', 'map', 'Browse', 'Search & favourites'],
      ['modal:lists', 'library', 'Playlists', 'Battle rotations'],
      ['modal:ops', 'missions', 'Campaigns', 'Missions & operations'],
      ['modal:scen', 'campaign', 'Scenarios', 'Play or share missions'],
      ['modal:training', 'shield', 'Training', 'Guided drills'],
      ['training', 'training', 'Practice', 'Training grounds'],
      ['motor', 'iron', 'Motor Pool', 'Vehicles & courses'],
      ['editor', 'custom', 'Map Editor', 'Build a battlefield'],
    ],
  },
  {
    name: 'Around camp',
    tab: 'Around camp',
    cards: [
      ['barracks', 'company', 'Characters', 'Change your main'],
      ['armory', 'play', 'Armory', 'Kits & equipment'],
      ['works:craft', 'custom', 'Crafting', 'Recipes & professions'],
      ['works:gather', 'frontier', 'Gathering', 'Find resources'],
      ['social', 'missions', 'Camp Residents', 'Find someone'],
      ['hall', 'trophy', 'Hall of Champions', 'Service record'],
      ['tavern', 'hub', 'The Copper Acorn', 'Poker, piano & brawls'],
      ['gym', 'training', 'Gilded Gains Gym', 'Train with Anaflow'],
    ],
  },
];

export function tableOptions(){return pages.slice(0,2).flatMap(p=>p.cards)}

function card([action, symbol, label, detail]: Card) {
  return `<button class="wt-card" data-camp="${action}">${icon(symbol)}
    <span><b>${label}</b><small>${detail}</small></span></button>`;
}

const sections = [
  ['hub', 'hub', 'Hub'],
  ['board', 'missions', 'Missions'],
  ['play', 'play', 'Play'],
  ['hearth', 'company', 'Company'],
  ['market', 'inventory', 'Inventory'],
  ['tailor', 'customize', 'Customize'],
  ['map', 'map', 'Map'],
] as const;

/** These links stay mounted while the panel beside them scrolls or changes. */
export function campRail() {
  return `<nav class="wt-rail" id="wc-rail" aria-label="Warcamp" hidden>${sections.map(([id, symbol, label]) =>
    `<button data-camp="nav:${id}" aria-controls="wc-panel">${icon(symbol)}${label}</button>`
  ).join('')}</nav>`;
}

export function campSection(page: string,tablePage=0) {
  switch (page) {
    case 'command': return 'play';
    case 'quick': return 'hub';
    case 'march': return 'play';
    case 'talk': case 'rangebook': return undefined;
    case 'buildview': case 'companion': case 'projects': case 'archive': return 'hearth';
    case 'celebrations': case 'barracks': case 'armory': case 'stitches': case 'rumour': return 'tailor';
    case 'workshop': case 'bench': case 'shop': return 'market';
    case 'fire': case 'social': return 'hearth';
    case 'moonbook': case 'ironseal': case 'hall': return 'board';
    case 'training': case 'motor': case 'lodge': case 'mechs': return 'play';
    case 'discoveries': return 'map';
    default: return sections.find(([id]) => id === page)?.[0] ?? 'hub';
  }
}

function pager(page: number) {
  const arrow = (side: string, label: string, step: number) =>
    `<button class="wt-arrow" data-camp="table:${(page + step + pages.length) % pages.length}" aria-label="${label} page">${icon(side)}</button>`;
  return `<div class="wt-pager" role="group" aria-label="War table pages">
    ${arrow('left', 'Previous', -1)}
    <div>${pages.map(({name,tab}, i) =>
      `<button class="wt-tab" data-camp="table:${i}" title="${name}"${i === page ? ' aria-current="page"' : ''}>${tab}</button>`
    ).join('')}</div>
    ${arrow('right', 'Next', 1)}
  </div>`;
}

/** Quick Play keeps its rotation. The main action returns to the featured battle. */
export function warTable(battle: BattleConfig, page: number, back: boolean, laurels=0, storyLabel='Start · 0/16 chapters', cls:ClassId='leader', questLabel='Last Boat at Six',captain?:Captain) {
  const station = site('command');
  const detail = `${MAPS[battle.map].name} · ${MODES[battle.mode].name} · ${battle.teamSize} v ${battle.teamSize}`;
  return `<div class="wt-layout">
    <div class="wt-intro">
      <div class="wt-rowan"></div>
      <h2 id="wc-title">${station.name}</h2>
      <p><strong>${station.host}</strong>  -  ${station.line}</p>
    </div>
    <div class="wt-board">
      <div class="wt-feature">
        <button class="wt-quick" data-camp="play">${icon('quick')}
          <span><b>Quick Play</b><small>${detail}</small></span>
        </button>
        <button class="wt-night" data-camp="modal:zombies">${hollowMark}
          <span><b>Zombie Survival</b><small>Hollow Night</small></span>
        </button>
      </div>
      <div class="wt-grid" role="group" aria-label="${pages[page].name}">
        ${pages[page].cards.map(card).join('')}
      </div>
      ${pager(page)}
    </div>
    <div class="wt-extras">
      <button class="wt-campaign" data-camp="modal:story">
        <span><b>Story Mode</b><small data-story-label>${storyLabel}</small></span>${icon('right')}
      </button>
      <button class="wt-quay" data-camp="blackwake"><span><b>Quests</b><small>${questLabel}</small></span></button>
      <button class="wt-frost" data-camp="modal:frostfall">
        <span><b>Frostfall</b><small>City extraction</small></span>
      </button>
      <button class="wt-arena" data-camp="arena">${icon('play')}
        <span><b>Sword Arena</b><small>5 v 5 · Fight or watch</small></span>
      </button>
    </div>
  </div>
  <div class="wt-tools">
    <button data-camp="live" title="Shared Warcamp, parties and live matches" style="color:#92f5dc">● Live</button>
    <button data-camp="locker:inventory" title="Field locker · Inventory, loadouts &amp; workshop (L)">${icon('inventory')}Locker</button>
    <button data-camp="homes" title="The Golden Fox Inn & Residences">${icon('hub')}Housing</button>
    <button data-camp="shop" title="Armour Shop · ${laurels.toLocaleString()} Laurels">${icon('shop')}Shop<span>${coin}${laurels.toLocaleString()}</span></button>
    <button data-camp="mechs" title="Mech Foundry · Customize & play mech battles">${icon('iron')}Mechs</button>
    <button data-camp="modal:journal" aria-label="Field Journal" title="Field Journal · How to play">${icon('campaign')}<span>Journal</span></button>
    <button data-camp="quick" aria-label="Quick access" title="Quick access">${icon('custom')}</button>
    <button data-camp="${back ? 'back' : 'close'}" title="${back ? 'Back' : 'Explore camp'} (Esc)">${icon(back ? 'back' : 'close')}${back ? 'Back' : 'Explore camp'}</button>
  </div>
  <div class="wt-character">
    <button data-camp="world-map" aria-label="World map" title="World map · Ascendant (Shift+M)">${icon('map')}<span>World map</span></button>
    <button data-camp="barracks">${classPortrait(cls,'ci',captain)}<span><b>${captain?.name??characterLabel(CLASS_CHARACTER[cls]).name}</b><small>Change main</small></span>${icon('right')}</button>
    ${emoteButton()}
  </div>
  <button class="wt-play" data-camp="march-menu" aria-label="Play Titan’s Reach" title="Titan’s Reach · Breakthrough">
    ${icon('laurel')}${icon('play')}<span>Play</span>${icon('right')}${icon('laurel')}
  </button>`;
}

