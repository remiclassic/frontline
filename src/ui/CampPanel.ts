import { BUILD, FOB_COST, FOB_MAX_SUPPLY, FOB_SPAWN_COST, STRUCT_IDS, STRUCTS, type StructKind } from '../config';
import { keyName } from '../core/Bindings';
import type { Game } from '../Game';
import type { FieldConstruction } from '../player/FieldConstruction';
import { CAMP } from '../sim/BuildSites';
import type { Match } from '../sim/Match';

// Small line drawings keep the same silhouettes as the field models.
const paths: Record<StructKind | 'camp', string> = {
  camp: 'M2 20 12 4l10 16H2Zm6 0 4-9 4 9M12 5V1l7 2-7 2',
  wall: 'M2 7h20v12H2zM2 13h20M9 7v6m6 0v6',
  barrier: 'M2 20h20l-2-6V5H4v9l-2 6Zm2-6h16M9 5v9m6-9v9',
  crate: 'M3 6h18v13H3zM3 10h18m-14 0v9m10-9v9M10 6V4h4v2',
  medstation: 'M3 8h18v12H3zM9 8V5h6v3m-3 3v6m-3-3h6',
  tower: 'M2 7 12 2l10 5H2Zm3 1v5h14V8M7 13 5 22m12-9 2 9M7 14l11 7m-1-7L6 21',
  repair: 'M21 7a6 6 0 0 1-8 6l-7 8-3-3 8-7a6 6 0 0 1 6-8l-4 4 4 4 4-4Z',
  shelter: 'M2 11 12 3l10 8M5 9v11h14V9M10 20v-6h4v6',
  turret: 'M12 2 8 8l4 5 4-5-4-6ZM4 7l2 7 6 2 6-2 2-7M9 16l-3 5h12l-3-5',
};
const icon = (id: keyof typeof paths) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"><path d="${paths[id]}"/></svg>`;
const shortName: Partial<Record<StructKind, string>> = {
  barrier: 'Barrier', tower: 'Lookout tower', repair: 'Repair station', medstation: 'Medical tent'
};

/** Keep prompt tokens intact for touch (it builds contextual actions from them). */
export function fieldKeys(text: string, g: Game) {
  const pad: Record<string,string> = { B: '↓', R: 'X', E: 'Y', F: 'RB', U: 'RB', Space: 'A', LMB: 'RT', 1: 'D-pad ▶', 8: 'D-pad ◀',
    X: 'RB', C: 'B', Ctrl: 'LB', 0: 'D-pad ◀', L: 'D-pad ▶' };
  return text.replace(/\[(B|R|E|F|U|Space|LMB|1|8|X|C|Ctrl|0|L)\]/g, (_, code: string) => {
    if (g.input.padActive) return '[' + pad[code] + ']';
    if (code === 'Ctrl') return '[' + keyName(g.settings.data.binds.ControlLeft ?? 'Ctrl') + ']';
    const id = code === 'Space' || code === 'LMB' ? code : (/\d/.test(code) ? 'Digit' : 'Key') + code;
    return '[' + keyName(g.settings.data.binds[id] ?? id) + ']';
  });
}

export function campPanel(g: Game, m: Match, b: FieldConstruction, escape: (s: string) => string) {
  const p = m.player, pad = !g.touch && g.input.padActive;
  const key = (id: string) => escape(keyName(g.settings.data.binds[id] ?? id));
  const header = (ref: string) => `<header>${icon('camp')}Forward camp <small>${ref}</small></header>`;
  const step = g.drill?.drill.id === 'outposts' && g.drill.drill.steps.find(st => !g.drill?.has(st.flag));
  const action = (token: string) => g.touch ? '' : ' ' + escape(fieldKeys(token, g));
  const task = step && ({ enterTruck: 'Enter and exit the supply truck', fob: 'Place the camp', supply: 'Unload the truck',
    campWall: 'Step sideways and place a wall' + action('[1]'), campWard: 'Finish a Ward turret' + action('[8]') } as Record<string,string>)[step.flag];
  const objective = task ? `<p class="camp-task">Training · ${task}</p>` : '';
  const respawn = m.battle.respawn || m.opts.training;
  if (b.kind === 'camp') {
    const desc = respawn ? `Your team can spawn here for ${FOB_SPAWN_COST} supplies each. ` : '';
    return header('NEW OP') + objective +
      `<p>${desc}Restock at the tent and build defenses within ${BUILD.radius} m.</p>
      <div class="camp-stock"><span><b>${FOB_COST}</b> to establish</span><span><b>${Math.floor(b.truck?.cargo ?? 0)}</b> in truck</span></div>
      <p>Stay within ${CAMP.truck} m of the truck. Turn or walk until the outline is solid.</p>
      <footer>${b.err ? 'Site blocked' : 'Ready to place'} · ${g.touch ? 'Back' : pad ? 'LT' : 'Right click'} to cancel</footer>`;
  }
  const site = b.site!;
  const d = Math.hypot(site.x - p.pos.x, site.z - p.pos.z), count = m.structCount(site);
  const available = Math.floor(site.supplies), def = b.kind && STRUCTS[b.kind];
  const after = available - (def?.cost ?? 0);
  const low = respawn && after >= 0 && after < FOB_SPAWN_COST;
  const ward = m.built.find(st => st.kind === 'turret' && st.team === p.team && m.buildSite(st.team, st.x, st.z) === site);
  const rows = STRUCT_IDS.map((id, i) => {
    const item = STRUCTS[id], n = m.structCount(site, id);
    const limit = n >= item.limit || count >= BUILD.max;
    const label = g.touch || pad ? '' : `<kbd>${key('Digit' + (i + 1))}</kbd>`;
    const state = id === 'turret' && ward ? m.wardStatus(ward) :
      limit ? 'Limit' : available < item.cost ? 'Short ' + (item.cost - available) : n + '/' + item.limit;
    return `<div data-k="Digit${i + 1}" class="camp-item${b.kind === id ? ' sel' : ''}${limit || available < item.cost ? ' no' : ''}">
      ${icon(id)}<b>${shortName[id] ?? item.name}</b>${label}
      <small><strong>${item.cost}</strong> · ${state}</small></div>`;
  }).join('');
  const truck = b.truck;
  const load = truck && Math.floor(Math.min(truck.cargo, FOB_MAX_SUPPLY - site.supplies));
  const ammo = truck && Math.floor(Math.min(truck.ammoCargo, BUILD.fobAmmo - site.ammo));
  const unload = !truck ? '' : d > CAMP.delivery ? `Move within ${CAMP.delivery} m to unload` :
    Math.abs(truck.speed) >= 1 ? 'Stop truck to unload' : `${g.touch ? '' : '<kbd>' + (pad ? 'RB' : key('KeyF')) + '</kbd>'}Unload · +${load} supplies · +${ammo} ammo`;
  const last = b.last;
  let details = def ? `<b>${def.name} · ${def.cost} supplies</b> ${def.desc}` :
    `Build within ${BUILD.radius} m. Stay near a frame to speed up work. Engineers build fastest.`;
  if (!def && last) {
    const progress = Math.floor(last.progress * 100);
    details = `<b>${last.label} · ${last.done ? last.kind === 'turret' ? m.wardStatus(last) : 'Complete' : progress + '%'}</b> ` +
      (last.done ? STRUCTS[last.kind].desc : 'Stay within 7 m to help.' + `<progress max="100" value="${progress}"></progress>`);
  }
  const status = !respawn ? 'Resupply at the tent' : m.enemyNear(p.team, site.x, site.z, 30) ? 'Spawn contested' :
    available < FOB_SPAWN_COST ? 'Resupply to deploy' : `${FOB_SPAWN_COST} supplies per spawn`;
  const hint = low ? 'Keep ' + FOB_SPAWN_COST + ' supplies to deploy' : def && b.err ?
    (g.touch ? 'Rotate or go back' : pad ? 'X Rotate · LT Back' : key('KeyR') + ' Rotate · Right click back') :
    !truck && (available < STRUCTS.repair.cost || ward && m.wardStatus(ward) === 'Needs ammo') ?
      'Bring a loaded truck within ' + CAMP.delivery + ' m' : status;
  return header(`OP · ${m.gridRef(site.x, site.z)}`) + objective +
    `<div class="camp-stock"><span><b>${available}</b> supplies</span><span><b>${Math.floor(site.ammo)}</b> ammo</span><span>${count}/${BUILD.max} built</span></div>
    ${unload ? '<div data-k="KeyF" class="camp-unload">' + unload + '</div>' : ''}
    <section>${rows}</section><p class="camp-details">${details}</p>
    <footer class="${low ? 'warn' : ''}">${hint} · ${Math.round(d)}/${BUILD.radius} m</footer>`;
}
