import { MODES, type BattleConfig } from '../config';
import { warIcon as icon } from '../ui/WarTableIcons';
import { MAPS } from '../world/maps';
import { site } from './Places';

type Card = [action: string, symbol: string, label: string, detail: string];

const pages: { name: string, cards: Card[] }[] = [
  {
    name: 'Featured battles',
    cards: [
      ['mode:skyfall', 'skyfall', 'Skyfall', '4 v 4 airship drop'],
      ['modal:iron', 'iron', 'Iron Colossus', 'Escort or defend'],
      ['modal:frontier', 'frontier', 'Wild Frontiers', 'Resource Wars'],
      ['hunts:contracts', 'hunts', 'Beast Hunts', 'PvE · Hunting contracts'],
      ['mode:siege', 'siege', 'Castle Siege', 'Kingsfall Citadel'],
      ['mode:conquest', 'conquest', 'Conquest', 'Ironwood Valley'],
      ['modal:realm', 'campaign', 'Campaign', 'Territories & objectives'],
      ['modal:battle', 'custom', 'Custom Battle', 'All modes, maps & rules'],
    ],
  },
  {
    name: 'More ways to play',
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
    cards: [
      ['barracks', 'company', 'Characters', 'Choose a companion'],
      ['armory', 'play', 'Armory', 'Kits & equipment'],
      ['works:craft', 'custom', 'Crafting', 'Recipes & professions'],
      ['works:gather', 'frontier', 'Gathering', 'Find resources'],
      ['social', 'missions', 'Camp Residents', 'Find someone'],
      ['hall', 'trophy', 'Hall of Champions', 'Service record'],
      ['modal:settings', 'settings', 'Settings', 'Controls & accessibility'],
      ['gate', 'campaign', 'Help', 'Orientation & manual'],
    ],
  },
];

function card([action, symbol, label, detail]: Card) {
  return `<button class="wt-card" data-camp="${action}">${icon(symbol)}
    <span><b>${label}</b><small>${detail}</small></span></button>`;
}

function rail(page: number) {
  const links = [
    [page === 0 ? 'close' : 'table:0', 'hub', 'Hub'],
    ['board', 'missions', 'Missions'],
    ['table:1', 'play', 'Play'],
    ['hearth', 'company', 'Company'],
    ['market', 'inventory', 'Inventory'],
    ['tailor', 'customize', 'Customize'],
    ['map', 'map', 'Map'],
  ];
  const current = ['hub', 'play'][page];
  return `<nav class="wt-rail" aria-label="Warcamp">${links.map(([action, symbol, label]) =>
    `<button data-camp="${action}"${symbol === current ? ' aria-current="page"' : ''}>${icon(symbol)}${label}</button>`
  ).join('')}</nav>`;
}

function pager(page: number) {
  const arrow = (side: string, label: string, step: number) =>
    `<button class="wt-arrow" data-camp="table:${(page + step + pages.length) % pages.length}" aria-label="${label} page">${icon(side)}</button>`;
  return `<div class="wt-pager" role="group" aria-label="War table pages">
    ${arrow('left', 'Previous', -1)}
    <div>${pages.map(({name}, i) =>
      `<button class="wt-dot" data-camp="table:${i}" title="${name}" aria-label="${name}"${i === page ? ' aria-current="page"' : ''}></button>`
    ).join('')}</div>
    ${arrow('right', 'Next', 1)}
  </div>`;
}

/** A page turn changes only the eight smaller cards. Both Play buttons use the same live recommendation. */
export function warTable(battle: BattleConfig, page: number, back: boolean) {
  const station = site('command');
  const detail = `${MAPS[battle.map].name} · ${MODES[battle.mode].name} · ${battle.teamSize} v ${battle.teamSize}`;
  return `<div class="wt-layout">
    ${rail(page)}
    <div class="wt-intro">
      <div class="wt-rowan"></div>
      <h2 id="wc-title">${station.name}</h2>
      <p><strong>${station.host}</strong>  -  ${station.line}</p>
    </div>
    <div class="wt-board">
      <button class="wt-quick" data-camp="play">${icon('quick')}
        <span><b>Quick Play</b><small>${detail}</small></span>
      </button>
      <div class="wt-grid" role="group" aria-label="${pages[page].name}">
        ${pages[page].cards.map(card).join('')}
      </div>
      ${pager(page)}
    </div>
    <button class="wt-campaign" data-camp="modal:realm">
      <span><b>Grand Campaign</b><small>Nine territories · Three castles</small></span>${icon('right')}
    </button>
  </div>
  <div class="wt-tools">
    <button data-camp="quick" aria-label="Quick access" title="Quick access">${icon('custom')}</button>
    <button data-camp="back" title="${back ? 'Back' : 'Explore camp'} (Esc)">${icon(back ? 'back' : 'close')}${back ? 'Back' : 'Explore camp'}</button>
  </div>
  <button class="wt-play" data-camp="play" aria-label="Play · ${detail}" title="Quick Play · ${detail}">
    ${icon('laurel')}${icon('play')}<span>Play</span>${icon('right')}${icon('laurel')}
  </button>`;
}
