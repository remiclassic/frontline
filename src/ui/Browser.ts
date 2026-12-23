import type { Game } from '../Game';
import { panelHeading } from './PanelHeading';
import { DEFAULT_BATTLE, MODES, MODE_IDS, type GameMode } from '../config';
import { fieldBattle, fieldModes, selectField } from '../core/Battlefields';
import { MAPS, BATTLE_MAP_IDS, SKYFALL_MAP_IDS } from '../world/maps';
import { loadCustomMaps } from '../world/MapStore';
import { mapSize } from '../world/Layout';
import { FACTIONS, factionPair, insigniaSvg } from '../sim/Factions';
import { EXAMPLE_SCENARIOS, loadScenarios, OPERATIONS, opProgress } from '../core/Operations';
import { CAMPAIGNS } from '../core/Campaigns';
import { libraryItems, queryLibrary, pickRandom, loadFavs, toggleFav, loadRecent, noteRecent, DEFAULT_QUERY, KIND_NAMES, type LibItem, type LibQuery } from '../core/Library';
import { mapPreview } from './MapPreview';

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const KINDS: [LibQuery['kind'], string][] = [['all', 'All'], ['battlefield', 'Battlefields'], ['scenario', 'Examples'], ['mine', 'Yours'], ['campaign', 'Campaigns'], ['fav', '★ Favourites'], ['recent', 'Recent']];

/**
 * The content browser: battlefields, example scenarios, your own scenarios and campaigns in one searchable list,
 * with favourites, recently played, Quick Play and a random pick among what the filters show.
 */
export class ContentBrowser {
  q: LibQuery = { ...DEFAULT_QUERY };
  constructor(private game: Game, private root: HTMLElement, private scImg: (s: import('../sim/Scenario').Scenario) => string, private openCampaign: (id: string) => void) {
    root.addEventListener('click', (e) => { const el = (e.target as HTMLElement).closest('[data-lb]') as HTMLElement | null; if (el) { e.preventDefault(); this.act(el.dataset.lb!, el); } });
    root.addEventListener('input', (e) => { const el = e.target as HTMLInputElement; if (el.dataset?.lq) this.field(el); });
    root.addEventListener('change', (e) => { const el = e.target as HTMLInputElement; if (el.dataset?.lq) this.field(el); });
  }

  private items(): LibItem[] {
    const customs = loadCustomMaps();
    return libraryItems({
      maps: Object.fromEntries(BATTLE_MAP_IDS.map((id) => [id, { ...MAPS[id], size: mapSize(MAPS[id]) }])),
      custom: Object.fromEntries(Object.entries(customs).map(([n, d]) => [n, { ...d, size: mapSize(d) }])),
      examples: EXAMPLE_SCENARIOS, mine: loadScenarios(), campaigns: CAMPAIGNS,
      mapName: (id) => this.game.resolveMap(id)?.name ?? id,
    });
  }

  render() {
    const box = document.getElementById('modalBox')!, q = this.q;
    const maps: [string, string][] = [['', 'Any battlefield'], ...BATTLE_MAP_IDS.map((id) => [id, MAPS[id].name] as [string, string]), ...Object.keys(loadCustomMaps()).map((n) => ['custom:' + n, n] as [string, string])];
    const sel = (k: keyof LibQuery, opts: [string | number, string][]) => `<select data-lq="${k}">${opts.map(([v, t]) => `<option value="${esc(String(v))}" ${String(q[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    box.innerHTML = panelHeading('browse','Browse')
      + `<div class="lbtop"><button class="btn primary" data-lb="quick" title="A recommended battle, straight away">QUICK PLAY</button><button class="btn" data-lb="random" title="Play something picked at random from what the filters show">RANDOM PICK</button><button class="btn" data-act="packages" title="Share battlefields and scenarios as one file, or import a package">PACKAGES</button>`
      + `<input type="search" data-lq="text" placeholder="Search names, battlefields, factions, modes…" value="${esc(q.text)}" aria-label="Search"></div>`
      + `<div class="lbkinds">${KINDS.map(([k, t]) => `<button data-lb="kind" data-v="${k}" class="${q.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>`
      + `<div class="lbfilters">${sel('map', maps)}${sel('mode', [['', 'Any mode'], ...MODE_IDS.map((m) => [m, MODES[m].name] as [string, string])])}`
      + `${sel('maxRating', [[5, 'Any difficulty'], [2, 'Gentle (up to ●●)'], [3, 'Up to ●●●'], [4, 'Up to ●●●●']])}${sel('sort', [['name', 'Sort: name'], ['rating', 'Sort: difficulty'], ['length', 'Sort: length'], ['recent', 'Sort: recently played']])}</div>`
      + `<div id="lbList"></div>`;
    this.list();
  }

  /** Only the results: typing in the search box redraws this without losing focus. */
  private list() {
    const el = document.getElementById('lbList');
    if (!el) return;
    const favs = loadFavs(), recent = loadRecent(), res = queryLibrary(this.items(), this.q, favs, recent);
    el.innerHTML = `<p class="dim lbcount">${res.length} result${res.length === 1 ? '' : 's'}${this.q.kind === 'fav' && !res.length ? ' · mark anything with ☆ to keep it here' : ''}${this.q.kind === 'recent' && !res.length ? ' · nothing played from here yet' : ''}</p>`
      + `<div class="lbgrid">${res.map((it) => this.card(it, favs.has(it.key))).join('')}</div>`;
  }

  private card(it: LibItem, fav: boolean) {
    const g = this.game, md = g.resolveMap(it.map);
    let img = '';
    if (it.kind === 'scenario' || it.kind === 'mine') { const s = (it.kind === 'scenario' ? EXAMPLE_SCENARIOS : loadScenarios())[it.index]; if (s) img = this.scImg(s); }
    else if (md) img = `<img class="scprev" alt="" src="${SKYFALL_MAP_IDS.includes(it.map)?'./fields/'+it.map+'.jpg':mapPreview(md, it.map)}">`;
    const stars = it.rating ? `<span class="stars" title="Difficulty ${it.rating} of 5">${'●'.repeat(it.rating)}${'○'.repeat(5 - it.rating)}</span>` : '';
    const f = it.factions ? factionPair(it.factions) : null;
    const sides = f ? `${insigniaSvg(FACTIONS[f[0]], 12)}${FACTIONS[f[0]].short} v ${insigniaSvg(FACTIONS[f[1]], 12)}${FACTIONS[f[1]].short} · ` : '';
    let meta = '';
    if (it.kind === 'battlefield') meta = `${it.size} m · ${md?.objectives.length ?? 0} objectives · ${esc(md?.biome ?? '')}` +
      (md && MAPS[it.map] ? ' · '+fieldModes(md).map(mode=>MODES[mode].name).join(' / ') : '');
    else if (it.kind === 'campaign') { const op = OPERATIONS.find((o) => o.id === it.id)!, p = opProgress(it.id); meta = `${sides}${op.missions.length} missions · ${p.done ? 'complete' : p.history.length ? `mission ${p.history.length + 1} next` : 'not started'}`; }
    else meta = `${sides}${esc(md?.name ?? it.map)} · ${it.mode ? MODES[it.mode].name : ''} · ${it.minutes} min`;
    const play = it.kind === 'battlefield' ? 'SET UP' : it.kind === 'campaign' ? 'OPEN' : 'PLAY';
    return `<div class="lbcard">${img}<div class="lbtext"><div class="lbhead"><b>${esc(it.name)}</b><button class="fav ${fav ? 'on' : ''}" data-lb="fav" data-k="${esc(it.key)}" title="${fav ? 'Remove from favourites' : 'Add to favourites'}" aria-label="Favourite">${fav ? '★' : '☆'}</button></div>`
      + `<i class="lbkind">${KIND_NAMES[it.kind]} ${stars}</i><i>${meta}</i>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}</div>`
      + `<button class="btn primary" data-lb="play" data-k="${esc(it.key)}"${md || it.kind === 'campaign' ? '' : ' disabled title="This battlefield is not available here"'}>${play}</button></div>`;
  }

  private field(el: HTMLInputElement) {
    const k = el.dataset.lq as keyof LibQuery;
    (this.q as unknown as Record<string, string | number>)[k] = k === 'maxRating' ? Number(el.value) : el.value;
    this.list();
  }

  private act(op: string, el: HTMLElement) {
    const g = this.game;
    switch (op) {
      case 'kind': this.q.kind = el.dataset.v as LibQuery['kind']; this.render(); break;
      case 'fav': toggleFav(el.dataset.k!); this.list(); break;
      case 'quick': g.ui.closeModal(); g.quickPlay(); break;
      case 'random': {
        const pick = pickRandom(queryLibrary(this.items(), this.q, loadFavs(), loadRecent()).filter((it) => it.kind === 'campaign' || g.resolveMap(it.map)));
        if (!pick) { g.ui.note('Nothing matches the filters'); break; }
        this.play(pick, true);
        break;
      }
      case 'play': { const it = this.items().find((x) => x.key === el.dataset.k); if (it) this.play(it, false); break; }
    }
  }

  /** Play an item. A battlefield opens Custom Battle on it, or with a random pick goes straight into a recommended battle there. */
  play(it: LibItem, now: boolean) {
    const g = this.game;
    noteRecent(it.key);
    if (it.kind === 'campaign') { this.openCampaign(it.id); return; }
    if (it.kind === 'battlefield') {
      const md = g.resolveMap(it.map);
      if (!md) return;
      const wanted=this.q.mode as GameMode | '';
      if (now) {
        const b = MAPS[it.map] ? fieldBattle(it.map, wanted || undefined, g.settings.data.quality==='low') : {...DEFAULT_BATTLE};
        if (!MAPS[it.map]) selectField(b,it.map,md);
        b.difficulty=g.recommended().difficulty;
        g.ui.closeModal(); g.startMatch(false, false, b); return;
      }
      selectField(g.battle,it.map,md);
      if (wanted && fieldModes(md).includes(wanted)) g.battle.mode=wanted;
      g.saveBattle(); g.ui.openModal('battle'); return;
    }
    const s = (it.kind === 'scenario' ? EXAMPLE_SCENARIOS : loadScenarios())[it.index];
    if (s) { g.ui.closeModal(); g.startScenario(s); }
  }
}
