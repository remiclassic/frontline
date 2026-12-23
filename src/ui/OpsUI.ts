import type { Game } from '../Game';
import { panelHeading } from './PanelHeading';
import { warIcon } from './WarTableIcons';
import { LEGENDS } from '../core/Legends';
import { noteRecent } from '../core/Library';
import type { Match } from '../sim/Match';
import { TEAMS, MODES, MODE_IDS, CLASS_IDS, CLASSES, SQUAD_KINDS, DIFFICULTY, type SquadKind } from '../config';
import { BATTLEGROUPS, BATTLEGROUP_IDS, bgLabel } from '../sim/Battlegroups';
import { FACTIONS, insigniaSvg, factionPair } from '../sim/Factions';
import { mapPreview } from './MapPreview';
import { MAP_IDS, MAPS } from '../world/maps';
import { loadCustomMaps } from '../world/MapStore';
import { layersFor, scenarioPreview } from '../world/Layers';
import { validateScenario, blankScenario, checkAgainstMap, goalText, GOAL_NAMES, EVENT_NAMES, type Scenario, type GoalKind, type EventKind } from '../sim/Scenario';
import { EXAMPLE_SCENARIOS, OPERATIONS, opProgress, resetOp, missionScenario, loadScenarios, saveScenarios, type OpProgress, type Operation } from '../core/Operations';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const VEH = ['rover', 'apc', 'truck', 'atv', 'medic', 'tank', 'heli', 'boat'];
const WEATHERS = ['clear', 'overcast', 'fog', 'rain'];
const TIMES = ['morning', 'afternoon', 'sunset', 'night'];
/** Side names follow the factions of the battle being set up or played. */
const SIDE = { get 0() { return `${TEAMS[0].name} (west)`; }, get 1() { return `${TEAMS[1].name} (east)`; } } as unknown as string[];
const opt = (list: readonly string[], cur: string, names?: (v: string) => string) => list.map((v) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(names ? names(v) : v)}</option>`).join('');

/**
 * Operations (connected missions with carry-over) and the scenario library and editor. Buttons carry data-op;
 * fields carry data-f with a path into the scenario being edited (e.g. "tickets.1", "squads.0.2.kind").
 */
export class OpsUI {
  private opSel = '';
  /** Open the campaigns screen on one campaign. */
  openOp(id: string) { this.opSel = id; this.game.ui.openModal('ops'); }
  private draft: Scenario | null = null;
  private draftIdx = -1; // index in the saved list, -1 = not saved yet
  private msg = '';
  /** the last operation mission played, for the results screen */
  last: { op: string; mission: number; p: OpProgress } | null = null;

  constructor(private game: Game, private root: HTMLElement) {
    root.addEventListener('click', (e) => { const el = (e.target as HTMLElement).closest('[data-op]') as HTMLElement | null; if (el) { e.preventDefault(); this.act(el.dataset.op!, el); } });
    root.addEventListener('change', (e) => { const el = e.target as HTMLInputElement; if (el.dataset && el.dataset.f) this.field(el); });
  }

  private get box() { return document.getElementById('modalBox')!; }
  private head(t: string) { return panelHeading(this.box.dataset.page ?? 'ops',t); }
  private show() { document.getElementById('modal')!.classList.add('show'); }

  // ------------------------------------------------------------ operations
  renderOps() {
    this.box.scrollTop=0;
    const sel = OPERATIONS.find((o) => o.id === this.opSel);
    if (!sel) {
      const card = (o: Operation) => {
        const p = opProgress(o.id), won = p.history.filter((h) => h.outcome === 'win').length;
        const state = p.done ? `COMPLETE · ${won} of ${p.history.length} won` : p.history.length ? `IN PROGRESS · mission ${p.history.length + 1}` : 'NOT STARTED';
        const sides = o.player && o.enemy ? `<div class="opfac">${insigniaSvg(FACTIONS[o.player], 18)}<b style="color:${FACTIONS[o.player].css}">${FACTIONS[o.player].short}</b><small>v</small>${insigniaSvg(FACTIONS[o.enemy], 18)}<b style="color:${FACTIONS[o.enemy].css}">${FACTIONS[o.enemy].short}</b><small>${o.side ? 'from the east' : 'from the west'}</small></div>` : '';
        const maps = [...new Set(o.missions.map((m) => MAPS[m.scenario.map]?.name ?? m.scenario.map))].join(' · ');
        const field=(o.missions[p.cur]??o.missions[0]).scenario.map;
        const view=MAP_IDS.includes(field)?`<img class="op-view" loading="lazy" src="./fields/${field}.jpg" alt="">`:'';
        return `<button class="opcard ${o.campaign ? 'camp' : ''}" data-op="opsel" data-v="${o.id}" ${o.player ? `style="--fc:${FACTIONS[o.player].css}"` : ''}>${view}${sides}<b>${esc(o.name)}</b><i>${esc(o.desc)}</i><small>${o.missions.length} missions · ${esc(maps)}</small><span>${state}</span></button>`;
      };
      const camps = OPERATIONS.filter((o) => o.campaign), ops = OPERATIONS.filter((o) => !o.campaign&&!LEGENDS.includes(o));
      this.box.innerHTML = this.head('Campaigns') + `<button class="realm-link" data-act="realm">${warIcon('siege')}<span><b>Grand Campaign</b><small>Nine regions · Three castles</small></span>${warIcon('right')}</button>` + `<p class="bdesc">Connected battles played offline. How each battle ends decides the next: win and you press on, lose and you fight to recover. A quarter of the tickets you have left (up to 100) and 100 construction supplies for every win carry into the next mission. Progress is saved on this device.</p>`
        + `<h3>LEGENDARY OPERATIONS</h3><div class="opgrid">${LEGENDS.map(card).join('')}</div>`
        + `<h3>CAMPAIGNS <small>six missions each · four or five played per run</small></h3><div class="opgrid">${camps.map(card).join('')}</div>`
        + `<h3 style="margin-top:14px">SHORT OPERATIONS</h3><div class="opgrid">${ops.map(card).join('')}</div>`;
      return this.show();
    }
    const p = opProgress(sel.id);
    const reached = new Set(p.history.map((h) => h.mission));
    const label = (n: number) => (n < 0 ? 'end' : `${n + 1}`);
    const rows = sel.missions.map((ms, i) => {
      const h = p.history.find((q) => q.mission === i), cur = !p.done && p.cur === i;
      const state = h ? (h.outcome === 'win' ? 'WON' : h.outcome === 'draw' ? 'DRAWN' : 'LOST') : cur ? 'NEXT' : reached.has(i) ? '' : p.done ? 'NOT PLAYED' : 'NOT REACHED';
      const sc = ms.scenario, mapName = MAPS[sc.map]?.name ?? sc.map, pt = sc.playerTeam;
      const stars = sc.rating ? `<span class="stars" title="Difficulty ${sc.rating} of 5">${'●'.repeat(sc.rating)}${'○'.repeat(5 - sc.rating)}</span>` : '';
      const branch = ms.win === ms.loss ? `then ${label(ms.win)}` : `win → ${label(ms.win)} · loss → ${label(ms.loss)}`;
      const goals = sc.goals.filter((g) => g.team === pt).map((g) => `${g.optional ? '<em class="optg">optional</em> ' : ''}${esc(goalText(g))}`).join(' · ');
      return `<div class="opmis ${cur ? 'cur' : ''} ${h ? 'done' : ''}"><div><b>${i + 1}. ${esc(ms.title)}</b> <em>${state}</em> ${stars}<i>${esc(ms.brief)}</i><small>${esc(mapName)} · ${MODES[sc.mode].name} · ${sc.minutes} min · ${esc(BATTLEGROUPS[sc.battlegroups[pt]].name)} vs ${esc(BATTLEGROUPS[sc.battlegroups[1 - pt]].name)} · <span class="branch">${branch}</span></small>${cur || h ? `<small class="goals">${goals}</small>` : ''}${cur && sc.briefing ? `<p class="brief">${esc(sc.briefing)}</p>` : ''}${h ? `<small>Score ${h.score} · ${h.kills} kills · ${h.tickets} tickets left · ${esc(h.reason)}</small>` : ''}</div>${cur ? `<button class="btn primary" data-op="opplay">PLAY</button>` : ''}</div>`;
    }).join('');
    const sum = p.done ? this.summary(sel.id) : `<p class="bdesc">Carried into the next mission: <b>+${p.reserves}</b> tickets, <b>+${p.supplies}</b> construction supplies.</p>`;
    const head = sel.player && sel.enemy ? `<div class="opfac big">${insigniaSvg(FACTIONS[sel.player], 26)}<b style="color:${FACTIONS[sel.player].css}">${esc(FACTIONS[sel.player].name)}</b><small>against</small>${insigniaSvg(FACTIONS[sel.enemy], 26)}<b style="color:${FACTIONS[sel.enemy].css}">${esc(FACTIONS[sel.enemy].name)}</b></div>` : '';
    this.box.innerHTML = this.head(esc(sel.name)) + head + `<p class="bdesc">${esc(sel.desc)}</p>${sum}<div class="opmissions">${rows}</div>`
      + `<div class="acts" style="margin-top:12px"><button class="btn" data-op="opback">ALL CAMPAIGNS</button>${p.history.length ? `<button class="btn" data-op="opreset">START OVER</button>` : ''}</div>`;
    this.show();
    // The chooser can be several screens long. Bring the next playable card
    // into view even when the selected operation was last in the list.
    this.box.querySelector<HTMLElement>('.opmis.cur')?.scrollIntoView({block:'center'});
  }

  /** The end-of-campaign debrief: a verdict, the totals, and one line per battle fought. */
  private summary(id: string) {
    const op = OPERATIONS.find((o) => o.id === id)!, p = opProgress(id), won = p.history.filter((h) => h.outcome === 'win').length;
    const score = p.history.reduce((a, h) => a + h.score, 0), kills = p.history.reduce((a, h) => a + h.kills, 0);
    const finale = p.history.some((h) => h.mission === op.missions.length - 1 && h.outcome === 'win');
    const verdict = won === p.history.length ? 'A complete success' : finale ? 'A success, at a cost' : won > p.history.length / 2 ? 'Mixed results' : won ? 'A hard-fought failure' : 'The operation failed';
    const lines = p.history.map((h) => `<tr class="${h.outcome}"><td>${h.mission + 1}. ${esc(h.title)}</td><td>${h.outcome === 'win' ? 'Won' : h.outcome === 'draw' ? 'Drawn' : 'Lost'}</td><td>${h.score}</td><td>${h.kills}</td><td>${h.tickets}</td><td>${h.goals ? `${h.goals[0]}/${h.goals[1]}${h.optional && h.optional[1] ? ` · +${h.optional[0]}/${h.optional[1]}` : ''}` : '–'}</td></tr>`).join('');
    return `<div class="opsum"><b>${op.campaign ? 'CAMPAIGN' : 'OPERATION'} COMPLETE · ${verdict.toUpperCase()}</b><span>${won} of ${p.history.length} battles won · total score ${score} · ${kills} kills</span><table class="debrief"><tr><th>Battle</th><th>Result</th><th>Score</th><th>Kills</th><th>Tickets left</th><th>Goals</th></tr>${lines}</table></div>`;
  }

  /** Extra block for the results screen after an operation mission. */
  resultsBlock(m: Match) {
    if (!this.last || this.game.scenario === null) return '';
    const op = OPERATIONS.find((o) => o.id === this.last!.op);
    if (!op) return '';
    const p = this.last.p;
    const goals = m.scenario ? m.scenario.goalLines(m.player.team) : [];
    return `<div class="opres"><b>${esc(op.name.toUpperCase())} · ${esc(op.missions[this.last.mission].title.toUpperCase())}</b>${goals.length ? `<span>${goals.map(esc).join(' · ')}</span>` : ''}`
      + (p.done ? this.summary(op.id) : `<span>Next: <b>${esc(op.missions[p.cur].title)}</b> · carrying +${p.reserves} tickets and +${p.supplies} supplies</span>`)
      + `<div class="acts">${p.done ? '' : `<button class="btn primary" data-op="opnext">NEXT MISSION</button>`}<button class="btn" data-op="opview">OPERATION</button></div></div>`;
  }

  private playMission() {
    const op = OPERATIONS.find((o) => o.id === this.opSel);
    if (!op) return;
    const p = opProgress(op.id);
    if (p.done) return;
    const g = this.game;
    if (op.campaign) noteRecent('campaign:' + op.id);
    g.ui.closeModal();
    g.startScenario(missionScenario(op, p), { op: op.id, mission: p.cur });
  }

  // ------------------------------------------------------------ scenario library and editor
  private maps() {
    const out: { id: string; name: string }[] = MAP_IDS.map(id => ({ id, name: MAPS[id].name }));
    for (const [id, d] of Object.entries(loadCustomMaps())) out.push({ id: 'custom:' + id, name: d.name + ' (yours)' });
    return out;
  }

  renderScen() {
    const saved = loadScenarios();
    if (!this.draft) {
      this.box.innerHTML = this.head('Scenarios') + `<p class="bdesc">A scenario sets the battlefield, the forces on each side, mission goals, timed events, reinforcement waves and how each side wins. Scenarios are plain data: an imported file is checked field by field and never runs code.</p>`
        + `<h3>YOUR SCENARIOS</h3>${saved.length ? `<div class="sclist">${saved.map((s, i) => this.scRow(s, 'mine', i)).join('')}</div>` : '<p class="bdesc">None yet. Start from a blank scenario or copy an example.</p>'}`
        + `<h3 style="margin-top:12px">EXAMPLES</h3><div class="sclist">${EXAMPLE_SCENARIOS.map((s, i) => this.scRow(s, 'ex', i)).join('')}</div>`
        + `<div class="acts" style="margin-top:12px"><button class="btn primary" data-op="scnew">NEW SCENARIO</button><button class="btn" data-op="scimport">IMPORT FILE</button><button class="btn" data-op="scpaste">PASTE JSON</button><button class="btn" data-act="packages">PACKAGES</button></div>`
        + (this.msg ? `<p class="scmsg">${esc(this.msg)}</p>` : '');
      return this.show();
    }
    const s = this.draft, md = this.game.resolveMap(s.map);
    const objIds = (md?.objectives ?? []).map((o) => o.id);
    const layers = md ? layersFor(md) : [];
    const f = (path: string, v: string | number, attrs = '') => `<input data-f="${path}" value="${esc(String(v))}" ${attrs}>`;
    const sel = (path: string, list: readonly string[], cur: string, names?: (v: string) => string) => `<select data-f="${path}">${opt(list, cur, names)}</select>`;
    const side = (t: number) => `<span class="sct${t}">${SIDE[t]}</span>`;
    const squads = [0, 1].map((t) => `<div class="scside"><h4>${side(t)} — SQUADS</h4>${s.squads[t].map((q, k) => `<div class="scrow">${f(`squads.${t}.${k}.name`, q.name ?? '', 'placeholder="name" maxlength="16" style="width:90px"')}${sel(`squads.${t}.${k}.kind`, Object.keys(SQUAD_KINDS), q.kind, (v) => SQUAD_KINDS[v as SquadKind].name)}${f(`squads.${t}.${k}.roles`, q.roles.join(', '), 'style="flex:1" title="Roles, comma separated: ' + CLASS_IDS.join(', ') + '"')}<select data-f="squads.${t}.${k}.wave"><option value="-1">at the start</option>${s.waves.map((w, i) => `<option value="${i}" ${q.wave === i ? 'selected' : ''}>wave ${i + 1} (${w.at}s)</option>`).join('')}</select><button class="ghost" data-op="del" data-v="squads.${t}.${k}">✕</button></div>`).join('') || '<p class="bdesc">Usual squads for the battle size.</p>'}<button class="ghost" data-op="add" data-v="squad.${t}">+ SQUAD</button></div>`).join('');
    const goals = s.goals.map((gl, i) => `<div class="scrow">${sel(`goals.${i}.team`, ['0', '1'], String(gl.team), (v) => SIDE[+v])}${sel(`goals.${i}.kind`, Object.keys(GOAL_NAMES), gl.kind, (v) => GOAL_NAMES[v as GoalKind])}${gl.kind === 'capture' || gl.kind === 'hold' ? sel(`goals.${i}.obj`, objIds, gl.obj ?? '', (v) => v + ' · ' + (md?.objectives.find((o) => o.id === v)?.name ?? '')) : ''}${gl.kind === 'hold' || gl.kind === 'survive' ? f(`goals.${i}.seconds`, gl.seconds ?? 120, 'type="number" min="10" style="width:70px" title="seconds"') + 's' : ''}${gl.kind === 'destroy' || gl.kind === 'eliminate' ? f(`goals.${i}.count`, gl.count ?? 3, 'type="number" min="1" style="width:60px"') : ''}${f(`goals.${i}.text`, gl.text ?? '', 'placeholder="briefing text (optional)" style="flex:1"')}<button class="ghost" data-op="del" data-v="goals.${i}">✕</button></div>`).join('');
    const events = s.events.map((e, i) => `<div class="scrow">${f(`events.${i}.at`, e.at, 'type="number" min="0" style="width:64px" title="seconds from the start"')}s ${sel(`events.${i}.kind`, Object.keys(EVENT_NAMES), e.kind, (v) => EVENT_NAMES[v as EventKind])}${e.kind === 'weather' ? sel(`events.${i}.weather`, WEATHERS, e.weather ?? 'rain') : sel(`events.${i}.team`, ['0', '1'], String(e.team ?? 0), (v) => SIDE[+v])}${e.kind === 'tickets' || e.kind === 'supplies' ? f(`events.${i}.amount`, e.amount ?? 50, 'type="number" style="width:64px"') : ''}${f(`events.${i}.text`, e.text ?? '', 'placeholder="radio message" style="flex:1"')}<button class="ghost" data-op="del" data-v="events.${i}">✕</button></div>`).join('');
    const waves = s.waves.map((w, i) => `<div class="scrow">Wave ${i + 1} at ${f(`waves.${i}.at`, w.at, 'type="number" min="0" style="width:64px"')}s for ${sel(`waves.${i}.team`, ['0', '1'], String(w.team), (v) => SIDE[+v])} +${f(`waves.${i}.tickets`, w.tickets, 'type="number" min="0" style="width:60px"')} tickets ${f(`waves.${i}.text`, w.text ?? '', 'placeholder="radio message" style="flex:1"')}<button class="ghost" data-op="del" data-v="waves.${i}">✕</button></div>`).join('');
    const victory = s.victory.map((v, i) => `<div class="scrow">${sel(`victory.${i}.team`, ['0', '1'], String(v.team), (q) => SIDE[+q])} wins ${sel(`victory.${i}.when`, ['goals', 'tickets', 'time'], v.when, (q) => ({ goals: 'when all of its goals are complete', tickets: 'when the enemy runs out of tickets', time: 'if it holds out until time runs out' }[q]!))}<button class="ghost" data-op="del" data-v="victory.${i}">✕</button></div>`).join('');
    const vehOn = s.vehicles;
    const check = validateScenario(s), mapIssues = md ? checkAgainstMap(s, objIds) : ['The battlefield is not available on this device.'];
    const problems = [...check.errors, ...mapIssues, ...check.warnings];
    this.box.innerHTML = this.head(this.draftIdx >= 0 ? 'Edit Scenario' : 'New Scenario')
      + `<div class="scgrid">
        <label>Name ${f('name', s.name, 'maxlength="48"')}</label>
        <label>Battlefield ${sel('map', this.maps().map((m) => m.id), s.map, (v) => this.maps().find((m) => m.id === v)?.name ?? v)}</label>
        <label>Layer <select data-f="layer"><option value="">Standard</option>${layers.filter((l) => l.id !== 'standard').map((l) => `<option value="${l.id}" ${s.layer === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        <label>Mode ${sel('mode', MODE_IDS.filter((x) => x !== 'sandbox' && x !== 'survival' && x !== 'skyfall' && (s.map==='titans-reach' || (x!=='breakthrough' && x!=='duel'))), s.mode, (v) => MODES[v as keyof typeof MODES].name)}</label>
        <label>Player side ${sel('playerTeam', ['0', '1'], String(s.playerTeam), (v) => SIDE[+v])}</label>
        <label>Minutes ${f('minutes', s.minutes, 'type="number" min="2" max="60"')}</label>
        <label>Difficulty ${sel('difficulty', ['casual', 'normal', 'veteran'], s.difficulty, (v) => DIFFICULTY[v as keyof typeof DIFFICULTY].name)}</label>
        <label>Weather ${sel('weather', WEATHERS, s.weather)}</label>
        <label>Time ${sel('time', TIMES, s.time)}</label>
        <label>Team size (no squads listed) ${f('teamSize', s.teamSize, 'type="number" min="2" max="50"')}</label>
        ${[0, 1].map((t) => `<label>${side(t)} battlegroup ${sel(`battlegroups.${t}`, BATTLEGROUP_IDS, s.battlegroups[t], (v) => bgLabel(v))}</label><label>${side(t)} tickets ${f(`tickets.${t}`, s.tickets[t], 'type="number" min="1" max="2000"')}</label><label>${side(t)} extra supplies ${f(`supplies.${t}`, s.supplies[t], 'type="number" min="0" max="1000"')}</label>`).join('')}
      </div>
      <label class="scwide">Briefing <textarea data-f="desc" rows="2" maxlength="400">${esc(s.desc)}</textarea></label>
      <h3>VEHICLES</h3><div class="scrow"><label><input type="checkbox" data-f="vehall" ${vehOn === null ? 'checked' : ''}> Whatever the battlefield and battlegroups provide</label>${vehOn === null ? '' : VEH.map((v) => `<label><input type="checkbox" data-f="veh.${v}" ${vehOn.includes(v as never) ? 'checked' : ''}> ${v}</label>`).join('')}</div>
      <h3>FORCES</h3>${squads}
      <h3>GOALS</h3>${goals}<button class="ghost" data-op="add" data-v="goal">+ GOAL</button>
      <h3>TIMED EVENTS</h3>${events}<button class="ghost" data-op="add" data-v="event">+ EVENT</button>
      <h3>REINFORCEMENT WAVES</h3>${waves}<button class="ghost" data-op="add" data-v="wave">+ WAVE</button>
      <h3>VICTORY</h3>${victory}<button class="ghost" data-op="add" data-v="victory">+ CONDITION</button>
      <div class="scprob ${problems.length ? '' : 'ok'}">${problems.length ? problems.map((p) => `<span>${esc(p)}</span>`).join('') : 'No problems found.'}</div>
      <div class="acts"><button class="btn primary" data-op="scplay">PLAYTEST</button><button class="btn" data-op="scsave">SAVE</button><button class="btn" data-op="scdup">DUPLICATE</button><button class="btn" data-op="scexport">EXPORT</button>${this.draftIdx >= 0 ? '<button class="btn" data-op="scdel">DELETE</button>' : ''}<button class="btn" data-op="scclose">BACK TO LIST</button></div>`
      + (this.msg ? `<p class="scmsg">${esc(this.msg)}</p>` : '');
    this.show();
  }

  private scImgs = new Map<string, string>();
  /** A scenario's preview: drawn at once without terrain, then again once the terrain picture has loaded. */
  scImg(s: Scenario) {
    const md = this.game.resolveMap(s.map);
    if (!md) return '';
    const key = s.map + '|' + JSON.stringify([s.layer, s.mode, s.playerTeam, s.factions, s.goals, s.owners]);
    let u = this.scImgs.get(key);
    if (!u) {
      const id = 'sk' + this.scImgs.size, img = new Image();
      u = scenarioPreview(null, md, s); this.scImgs.set(key, u);
      img.onload = () => { const done = scenarioPreview(img, md, s); this.scImgs.set(key, done); document.querySelectorAll<HTMLImageElement>(`img[data-sk="${id}"]`).forEach((i) => { i.src = done; }); };
      img.src = mapPreview(md, md.id==='custom' ? 'custom:'+md.name : md.id, 132, false);
      this.scIds.set(key, id);
    }
    return `<img class="scprev" alt="" src="${u}" data-sk="${this.scIds.get(key)}">`;
  }
  private scIds = new Map<string, string>();

  private scRow(s: Scenario, kind: 'mine' | 'ex', i: number) {
    const mapName = this.game.resolveMap(s.map)?.name ?? s.map + ' (missing)';
    const f = factionPair(s.factions), pt = s.playerTeam;
    const stars = s.rating ? `<span class="stars" title="Difficulty ${s.rating} of 5">${'●'.repeat(s.rating)}${'○'.repeat(5 - s.rating)}</span>` : '';
    const sides = `<span class="scfac">${insigniaSvg(FACTIONS[f[pt]], 14)}${FACTIONS[f[pt]].short} v ${insigniaSvg(FACTIONS[f[1 - pt]], 14)}${FACTIONS[f[1 - pt]].short}</span>`;
    const req = s.goals.filter((g) => g.team === pt && !g.optional).length, opts = s.goals.filter((g) => g.team === pt && g.optional).length;
    return `<div class="scitem">${this.scImg(s)}<div><b>${esc(s.name)}</b> ${stars}<i>${sides} · ${esc(mapName)} · ${MODES[s.mode].name} · ${s.minutes} min · ${req ? `${req} goal${req === 1 ? '' : 's'}` : 'tickets decide'}${opts ? ` + ${opts} optional` : ''}</i>${s.desc ? `<small>${esc(s.desc)}</small>` : ''}</div><button class="btn primary" data-op="scrun" data-k="${kind}" data-v="${i}">PLAY</button><button class="btn" data-op="${kind === 'mine' ? 'scedit' : 'sccopy'}" data-v="${i}">${kind === 'mine' ? 'EDIT' : 'COPY'}</button></div>`;
  }

  private set(path: string, v: unknown) {
    const parts = path.split('.'); let o: any = this.draft;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = v;
  }
  private get(path: string) { return path.split('.').reduce((o: any, k) => (o == null ? undefined : o[k]), this.draft); }

  private field(el: HTMLInputElement) {
    if (!this.draft) return;
    const path = el.dataset.f!, s = this.draft;
    let rerender = false;
    if (path === 'vehall') { s.vehicles = el.checked ? null : ['rover', 'apc', 'truck', 'medic']; rerender = true; }
    else if (path.startsWith('veh.')) { const v = path.slice(4) as never; s.vehicles = (s.vehicles ?? []).filter((q) => q !== v); if (el.checked) s.vehicles.push(v); }
    else if (path.endsWith('.roles')) this.set(path, el.value.split(/[,\s]+/).map((r) => r.trim().toLowerCase()).filter((r) => (CLASS_IDS as readonly string[]).includes(r)));
    else if (path.endsWith('.wave')) { const n = Number(el.value); this.set(path, n >= 0 ? n : undefined); }
    else {
      const cur = this.get(path);
      const num = typeof cur === 'number' || /^(playerTeam|.*\.team|minutes|teamSize|tickets\.\d|supplies\.\d|.*\.(at|amount|seconds|count|tickets))$/.test(path);
      this.set(path, num ? Number(el.value) || 0 : el.value);
      rerender = path === 'map' || path.endsWith('.kind') || path === 'mode';
      if (path === 'map') s.layer = '';
    }
    if (rerender) this.renderScen(); else this.refreshProblems();
  }
  private refreshProblems() {
    const el = this.box.querySelector('.scprob'); if (!el || !this.draft) return;
    const md = this.game.resolveMap(this.draft.map), check = validateScenario(this.draft);
    const problems = [...check.errors, ...(md ? checkAgainstMap(this.draft, md.objectives.map((o) => o.id)) : ['The battlefield is not available on this device.']), ...check.warnings];
    el.className = 'scprob' + (problems.length ? '' : ' ok');
    el.innerHTML = problems.length ? problems.map((p) => `<span>${esc(p)}</span>`).join('') : 'No problems found.';
  }

  /** Clean the draft through the same validation used for imports. */
  private clean(): Scenario | null {
    const r = validateScenario(this.draft);
    if (!r.sc) { this.msg = r.errors.join(' '); this.renderScen(); return null; }
    return r.sc;
  }

  private download(sc: Scenario) {
    const blob = new Blob([JSON.stringify(sc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${sc.id || 'scenario'}.frontline-scenario.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  private importText(t: string) {
    let raw: unknown;
    try { raw = JSON.parse(t); } catch { this.msg = 'That is not valid JSON.'; return this.renderScen(); }
    const r = validateScenario(raw);
    if (!r.sc) { this.msg = 'Could not import: ' + r.errors.join(' '); return this.renderScen(); }
    const list = loadScenarios(); list.push(r.sc); saveScenarios(list);
    this.draft = r.sc; this.draftIdx = list.length - 1;
    this.msg = `Imported "${r.sc.name}".` + (r.warnings.length ? ' ' + r.warnings.join(' ') : '');
    this.renderScen();
  }

  act(op: string, el: HTMLElement) {
    const g = this.game, v = el.dataset.v ?? '';
    switch (op) {
      case 'opsel': this.opSel = v; this.renderOps(); break;
      case 'opback': this.opSel = ''; this.renderOps(); break;
      case 'opreset': resetOp(this.opSel); this.renderOps(); break;
      case 'opplay': this.playMission(); break;
      case 'opnext': if (this.last) { this.opSel = this.last.op; this.playMission(); } break;
      case 'opview': if (this.last) { this.opSel = this.last.op; (g.ui as any).modalKind = 'ops'; this.renderOps(); } break;
      case 'scnew': this.draft = blankScenario(); this.draftIdx = -1; this.msg = ''; this.renderScen(); break;
      case 'sccopy': { const s = JSON.parse(JSON.stringify(EXAMPLE_SCENARIOS[+v])) as Scenario; s.name = (s.name + ' (copy)').slice(0, 48); s.id = s.id + '-copy'; this.draft = s; this.draftIdx = -1; this.msg = 'Copied. Save it to keep it.'; this.renderScen(); break; }
      case 'scedit': this.draft = loadScenarios()[+v] ?? null; this.draftIdx = this.draft ? +v : -1; this.msg = ''; this.renderScen(); break;
      case 'scclose': this.draft = null; this.msg = ''; this.renderScen(); break;
      case 'scrun': { const s = el.dataset.k === 'ex' ? EXAMPLE_SCENARIOS[+v] : loadScenarios()[+v]; if (s) { noteRecent(el.dataset.k === 'ex' ? `scenario:${s.id}:` : `mine:${s.id}:${v}`); g.ui.closeModal(); g.startScenario(s); } break; }
      case 'scplay': { const s = this.clean(); if (s) { g.ui.closeModal(); g.startScenario(s); } break; }
      case 'scsave': case 'scdup': {
        const s = this.clean(); if (!s) break;
        const list = loadScenarios();
        if (!s.id || s.id === 'scenario') s.id = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'scenario';
        if (op === 'scdup') { const c = { ...JSON.parse(JSON.stringify(s)), name: (s.name + ' (copy)').slice(0, 48), id: (s.id + '-copy').slice(0, 32) }; list.push(c); this.draft = c; this.draftIdx = list.length - 1; this.msg = 'Duplicated and saved.'; }
        else if (this.draftIdx >= 0 && this.draftIdx < list.length) { list[this.draftIdx] = s; this.draft = s; this.msg = 'Saved.'; }
        else { list.push(s); this.draft = s; this.draftIdx = list.length - 1; this.msg = 'Saved.'; }
        this.msg = saveScenarios(list) ? this.msg : 'Could not save: browser storage is full or unavailable.';
        this.renderScen(); break;
      }
      case 'scdel': { const list = loadScenarios(); if (this.draftIdx >= 0) list.splice(this.draftIdx, 1); saveScenarios(list); this.draft = null; this.draftIdx = -1; this.msg = 'Deleted.'; this.renderScen(); break; }
      case 'scexport': { const s = this.clean(); if (s) this.download(s); break; }
      case 'scimport': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = () => { const f = inp.files?.[0]; if (f && f.size < 512 * 1024) void f.text().then((t) => this.importText(t)); else if (f) { this.msg = 'That file is too large to be a scenario.'; this.renderScen(); } }; inp.click(); break; }
      case 'scpaste': { const t = window.prompt('Paste a scenario (JSON):'); if (t) this.importText(t.slice(0, 512 * 1024)); break; }
      case 'add': {
        const s = this.draft!; const [what, t] = v.split('.');
        if (what === 'squad') s.squads[+t].push({ kind: 'infantry', roles: ['leader', 'rifleman', 'medic', 'rifleman'] });
        else if (what === 'goal') s.goals.push({ team: s.playerTeam, kind: 'capture', obj: this.game.resolveMap(s.map)?.objectives[0]?.id ?? 'A' });
        else if (what === 'event') s.events.push({ at: 60, kind: 'message', team: s.playerTeam, text: '' });
        else if (what === 'wave') s.waves.push({ at: 180, team: (1 - s.playerTeam) as 0 | 1, tickets: 40 });
        else if (what === 'victory') s.victory.push({ team: s.playerTeam, when: 'goals' });
        this.renderScen(); break;
      }
      case 'del': {
        const parts = v.split('.'), idx = Number(parts.pop()), arr = this.get(parts.join('.')) as unknown[];
        arr.splice(idx, 1);
        if (parts[0] === 'waves') for (const side of this.draft!.squads) for (const q of side) if (q.wave !== undefined) { if (q.wave === idx) delete q.wave; else if (q.wave > idx) q.wave--; }
        this.renderScen(); break;
      }
    }
  }
}

export const CLASS_HINT = CLASS_IDS.map((c) => `${c} (${CLASSES[c].name})`).join(', ');
