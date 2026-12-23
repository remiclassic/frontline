import { warIcon } from './WarTableIcons';

const symbols:Record<string,string>={
  ops:'campaign', scen:'missions', battle:'custom', browse:'map', packages:'inventory', realm:'siege',
  kits:'inventory', pack:'inventory', lists:'library', about:'home', class:'company',
  stats:'trophy', highlights:'trophy', custom:'customize', settings:'settings',
  keys:'custom', training:'training', journal:'campaign', squads:'company',
};

/** Accept trusted markup or an already escaped title, including player-created names. */
export function panelHeading(page:string,title:string,controls='') {
  const playlists=page==='battle'?'<button class="ghost" data-act="lists">Playlists</button>':'';
  const exit=page==='pack'
    ? '<button class="ghost" data-act="pack-back">'+warIcon('back')+' Return</button>'
    : '<button class="ghost" data-act="close">'+warIcon('close')+' Close</button>';
  const icon=warIcon(symbols[page]??'shield');
  const lead=page==='battle'?'<button data-act="battle-options" aria-label="Battle settings" title="Battle settings">'+icon+'</button>':icon;
  return '<h2 class="book-heading">'+lead+
    '<span class="book-title">'+title+'</span>'+controls+playlists+exit+'</h2>';
}
