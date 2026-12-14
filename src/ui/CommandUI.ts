import { WatchView } from './WatchView';
import type { Station } from '../sim/Watch';
import { MAP_HALF } from '../world/Layout';
import type { Game } from '../Game';
import type { Match, Mark } from '../sim/Match';
import { compState, COMP_NAME, type Vehicle } from '../sim/Vehicle';
import type { CmdOrder } from '../sim/Commander';
import { POST_SPEEDS } from '../sim/FieldCommand';
import './fieldCommand.css';
import { abilityIcon } from './AbilityIcons';
import './dispatch.css';
import { panelHeading } from './PanelHeading';
import { BUILD, FOB_HP, FOB_MAX_SUPPLY, CLASSES, TEAMS, SQUAD_KINDS, MAX_SQUADS, MODES, type SquadKind } from '../config';
import { AI_STATE_NAMES } from '../sim/AI';
import { MapView, FILTER_NAMES, LEGEND, MARK_GLYPH, COL, type MapHit } from './MapView';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
function setHTML(el: HTMLElement, v: string) { if ((el as any)._h !== v) { (el as any)._h = v; el.innerHTML = v; } }
const fmt = (s: number) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const STATE_NAME: Record<CmdOrder['state'], string> = { sent: 'Sent', acknowledged: 'Acknowledged', complete: 'Complete', expired: 'Expired', cancelled: 'Cancelled', failed: 'Failed' };

/** Readiness is a preview only. Commander checks the target and spends favour on press. */
function dispatchPanel(m: Match) {
  const team=m.player.team, cmd=m.commanders[team], soldiers=m.teams[team];
  const favour=Math.floor(cmd.favour), remaining=Math.max(0,Math.ceil(cmd.readyAt-m.time));
  const down=soldiers.filter(s=>s.state==='down').length;
  const helping=soldiers.filter(s=>s.ai && m.tasks.jobs.has(s)).length;
  const button=(kind:Parameters<typeof cmd.requestSupport>[0], icon:string, name:string,
      cost:number, reason:string, ready:string, id?:number, stock='')=>{
    const blocked=m.over?'Match ended':remaining?'Recharging · '+remaining+'s':
      favour<cost?'Need '+(cost-favour)+' more favour':reason;
    return `<button data-cmd="${kind}" ${id===undefined?'':'data-v="'+id+'"'} ${blocked?'disabled':''}>
      ${abilityIcon(icon)}<strong>${esc(name)}</strong><b aria-label="${cost} favour">${cost}</b>
      <small>${esc(blocked || ready)}${stock?' · '+esc(stock):''}</small></button>`;
  };
  // Muster accelerates the whole team, including a fallen player. Soldiers
  // already due within two seconds and permanent losses are unaffected.
  const eligible=soldiers.filter(s=>s.state==='dead' && s.spawnCount>0 && Number.isFinite(s.respawnT) && s.respawnT>2).length;
  const muster=!m.battle.respawn?'Respawns off':m.tickets[team]<=0?'No tickets left':!eligible?'No waiting reserves':'';
  const camps=m.fobs.filter(f=>f.team===team && f.hp>0);
  const couriers=camps.map(f=>{
    const reason=cmd.deliveryPending(f.x,f.z)?'Truck assigned':f.supplies>=FOB_MAX_SUPPLY && f.ammo>=BUILD.fobAmmo?'Stock full':'';
    const stock=Math.floor(f.supplies)+' build · '+Math.floor(f.ammo)+' stock';
    return button('courier','supply','Courier · '+m.gridRef(f.x,f.z),40,reason,'Resupply in 8s',f.id,stock);
  }).join('');
  return `<section class="dispatch" aria-label="Commander support">
    <h3>Woodland dispatch</h3>
    <div class="dispatch-budget"><strong>${favour} / 100 favour</strong>
      <span>${m.over?'Match ended':remaining?'Cooldown · '+remaining+'s':'Ready'}</span></div>
    <div class="dispatch-meter"><i style="width:${favour}%"></i></div>
    <div class="dispatch-stats">${cmd.relayCount} ${cmd.relayCount===1?'relay':'relays'} · ${down} down · ${helping} helping</div>
    <div class="dispatch-grid">
      ${button('muster','rally','Muster',30,muster,eligible+(eligible===1?' reserve':' reserves')+' in 2s')}
      ${button('medical','medkit','Ambulance',25,cmd.supportStatus('medical'),'Send medical crew')}
      ${button('recovery','seat','Tow',25,cmd.supportStatus('recovery'),'Recover a vehicle')}
      ${button('engineering','repair','Engineer',25,cmd.supportStatus('engineering'),'Repair a vehicle')}
      ${couriers || button('courier','supply','Courier',40,'Needs a friendly outpost','')}
    </div>
    ${cmd.parcel?'<div class="row">Courier arrives in '+Math.max(0,Math.ceil(cmd.parcel.due-m.time))+' s</div>':''}
  </section>`;
}

/** The bar of switches, the legend and the zoom buttons that go with every big map. `id` keeps the two copies apart. */
export function mapToolsHTML(id: string) {
  return `<div class="maptools" data-map="${id}">
    <div class="mt-row">${FILTER_NAMES.map(([k, n]) => `<button class="chip" data-cmd="filter" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="mt-row"><button class="chip" data-cmd="zoom" data-v="in" title="Zoom in (mouse wheel)">＋</button><button class="chip" data-cmd="zoom" data-v="out" title="Zoom out">－</button><button class="chip" data-cmd="zoom" data-v="reset" title="Whole map (double click)">⤢</button><button class="chip" data-cmd="legend">Legend</button><span class="mt-ref" id="${id}Ref"></span></div>
    <div class="legend hidden" id="${id}Legend">${LEGEND.map(([g, c, t]) => `<div><b style="color:${(COL as Record<string, string>)[c]}">${g}</b>${t}</div>`).join('')}<p>Drag to move the map when zoomed in. Right-click for actions. Enemy symbols show what your side has seen or reported: nothing else is revealed.</p></div>
  </div>`;
}

interface MenuItem { label: string; run: () => void; }

/**
 * The command post: the whole battle on one screen. It reads the same match the first-person game plays and writes
 * only through the commander's order methods and the squad methods, so there is one simulation and one set of rules.
 */
export class CommandUI {
  map: MapView;
  watch:WatchView;
  selSquad = -1;
  selVehicle: Vehicle | null = null;
  private tactical: MapView | null = null;
  private t = 0;
  private menu: MenuItem[] = [];
  private noteAt: { x: number; z: number } | null = null;
  private manage = false;
  private squadHeading = '';
  private append = false;
  private ride = false;
  private messageTime = 0;

  constructor(private game: Game, root: HTMLElement) {
    root.insertAdjacentHTML('beforeend', `
<div id="command" class="screen">
  <header class="dep-head"><div><h2 id="cmdTitle">COMMAND POST</h2><div class="mode" id="cmdMode"></div></div><div class="dep-score" id="cmdScore"></div>
    <div class="post-speed" role="group" aria-label="Battle speed">${POST_SPEEDS.map(speed =>
      `<button class="ghost" data-cmd="speed" data-v="${speed}" aria-pressed="false">${speed === 0 ? 'Pause' : speed + '×'}</button>`
    ).join('')}</div>
    <button class="ghost" data-cmd="squads">SQUADS</button>
    <button class="deploy-btn" id="postLeave" data-cmd="leave">RETURN</button></header>
  <div class="dep-body">
    <aside class="panel dep-left cmd-col">
      <div class="post-actions">
        <button class="ghost" data-cmd="queue" id="postQueue" aria-pressed="false" title="Append map destinations to this squad's route">＋ Queue</button>
        <button class="ghost" data-cmd="ride" id="postRide" aria-pressed="false" title="Choose an objective to request a pickup">Ride · 20</button>
      </div>
      <div id="cmdSquad"></div><h3>Other squads</h3><div id="cmdSquads"></div>
      <div class="post-actions"><button class="ghost" data-cmd="auto" id="cmdAuto" title="When on, the planner directs every squad you have not given an order"></button>
      <button class="ghost" data-cmd="handback" title="Drop all of your orders and let the planner run the battle">Reset orders</button></div>
    </aside>
    <div class="dep-map"><canvas id="cmdMap"></canvas>${mapToolsHTML('cmd')}<div class="map-hint" id="cmdHint"></div></div>
    <aside class="panel dep-right cmd-col"><div id="cmdRight"></div></aside>
  </div>
  <output id="postNotice" hidden aria-live="polite"></output>
</div>
<div id="postTransfer" aria-hidden="true"></div>
<div id="mapMenu" class="panel hidden"></div>`);
    this.map = new MapView($<HTMLCanvasElement>('cmdMap'), game.mapBase);
    this.watch=new WatchView(game,this.map);
    this.map.elevation = () => game.elevation();
    this.map.onContext = (h, e, right) => this.onCommandMap(h, e, right);
    // buttons act on press, not on release: these lists are redrawn while the battle runs
    // Waiting for release prevents touch clicks landing on the next screen.
    const stable=(e:MouseEvent)=>(e.target as HTMLElement).closest('[data-cmd="enter"],[data-cmd="leave"],[data-cmd="tactical"],[data-cmd="assume"],[data-cmd="spec-assume"]');
    document.addEventListener('pointerdown', e=>{if(!stable(e))this.press(e);});
    // Enter, Space and assistive activation generate click without pointerdown.
    document.addEventListener('click',e=>{
      if(stable(e)||e.detail===0 && (e.target as HTMLElement).closest('[data-cmd]')) this.press(e);
    });
    document.addEventListener('keydown', (e) => {
      const editing = (e.target as HTMLElement).id === 'noteIn';
      if (e.code === 'Escape' && (editing || !this.open)) this.closeMenu();
      if (e.code === 'Enter' && editing) this.addNote();
    });
    this.syncTools();
  }

  /** The in-field tactical map gets the same tools and its own short menu. */
  attachTactical(view: MapView) {
    this.tactical = view;
    view.elevation = () => this.game.elevation();
    view.onContext = (h, e, right) => { if (right) this.tacticalMenu(h, e); else this.closeMenu(); };
  }
  mapChanged() { this.map.base = this.game.mapBase; this.map.resetView(); this.tactical?.resetView(); }
  private get m(): Match | null { return this.game.match; }
  private get cmd() { const m = this.m!; return m.commanders[m.player.team]; }
  private viewFor(id: string) { return id === 'cmd' ? this.map : this.tactical!; }

  show(on: boolean) {
    $('command').classList.toggle('show', on);
    if (!on) { this.watch.close();this.closeMenu(); return; }
    this.t = 0; this.selVehicle = null; this.ride = this.append = false;
    $('postNotice').hidden = true;
    for (const col of document.querySelectorAll<HTMLElement>('#command .cmd-col')) col.scrollTop = 0;
    const m = this.m;
    if (m && (this.selSquad < 0 || !m.squads[m.player.team][this.selSquad])) this.selSquad = m.player.squad;
  }
  get open() { return $('command').classList.contains('show'); }
  get hasOverlay() { return !$('mapMenu').classList.contains('hidden') || !$('watchView').hidden; }
  note(text: string) {
    const el = $('postNotice');
    el.textContent = text;
    el.hidden = false;
    this.messageTime = 3;
  }
  transition() {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('postTransfer').animate([{ opacity: 0.86 }, { opacity: 0 }], {duration: 360, easing: 'ease-out'});
  }

  // ------------------------------------------------------------------ input

  private press(e: MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-cmd]');
    if (!el) { if (!(e.target as HTMLElement).closest('#mapMenu')) this.closeMenu(); return; }
    if (e.button !== 0 || (el as HTMLButtonElement).disabled) return;
    const m = this.m, g = this.game, d = el.dataset;
    g.audio.uiClick();
    switch (d.cmd) {
      case 'filter': { const k = d.k as keyof MapView['filters']; this.map.filters[k] = !this.map.filters[k]; this.syncTools(); break; }
      case 'zoom': { const v = this.viewFor(el.closest<HTMLElement>('.maptools')!.dataset.map!); if (d.v === 'reset') v.resetView(); else v.zoomAt(d.v === 'in' ? 1.5 : 1 / 1.5); break; }
      case 'legend': { const id = el.closest<HTMLElement>('.maptools')!.dataset.map!; $(id + 'Legend').classList.toggle('hidden'); break; }
      case 'menu': { const it = this.menu[Number(d.i)]; this.closeMenu(); it?.run(); break; }
      case 'note-ok': this.addNote(); break;
      case 'watch':this.watch.open(d.v as Station|'back');this.t=0;break;
      case 'leave': g.exitCommand(); break;
      case 'enter': g.enterCommand(); break;
      case 'tactical': g.enterCommand(true); break;
      case 'assume': if (m) g.assume(m.soldiers.find(s => s.id === Number(d.v)) ?? null); break;
      case 'spec-assume': g.assume(g.specTarget); break;
      case 'squads': this.manage = true; g.ui.openModal('squads'); break;
    }
    if (!m) return;
    const t = m.player.team, cmd = m.commanders[t];
    switch (d.cmd) {
      case 'speed': {
        const speed = POST_SPEEDS.find(s => s === Number(d.v));
        if (this.open && speed !== undefined && !m.over) m.control.speed = speed;
        break;
      }
      case 'queue':
        this.selVehicle = null; this.ride = false; this.append = !this.append;
        if (this.append) this.note('Choose destinations on the map in order');
        break;
      case 'ride':
        this.selVehicle = null; this.append = false; this.ride = !this.ride;
        if (this.ride) this.note('Choose a banner on the map for drop-off');
        break;
      case 'omit': cmd.queues[this.selSquad]?.splice(Number(d.v), 1); break;
      case 'next': cmd.skipToNext(this.selSquad); break;
      case 'medical':case 'recovery':case 'engineering':
      case 'courier': case 'muster': {
        const err=cmd.requestSupport(d.cmd,Number(d.v));
        if(err) {g.ui.note(err);g.audio.deny();}
        else {g.ui.note(d.cmd==='courier'?'Courier on the way':d.cmd==='muster'?'Reinforcements called':'Crew assigned');this.t=0;}
        break;
      }
      case 'auto': cmd.auto = !cmd.auto; break;
      case 'handback': cmd.handBack(); g.ui.note('The planner has the battle again'); break;
      case 'sel-squad': this.selectSquad(Number(d.v)); break;
      case 'sel-veh': { this.append = this.ride = false; const v = m.vehicles[Number(d.v)]; this.selVehicle = this.selVehicle === v ? null : v; if (this.selVehicle) this.map.focus(v.pos.x, v.pos.z, this.map.zoom); break; }
      case 'cancel': { const o = [...cmd.orders,...cmd.unitOrders].find(q => q?.id === Number(d.v)); if (o) cmd.cancel(o); break; }
      case 'show': this.map.focus(Number(d.x), Number(d.z)); break;
      // squad management (the modal)
      case 'sq-new': { const info = m.createSquad(t, '', (d.v as SquadKind) || 'infantry'); if (info) this.selSquad = info.idx; else g.ui.note(`A team can have ${MAX_SQUADS} squads at most`); this.renderManage(); break; }
      case 'sq-kind': m.setSquadKind(t, Number(d.sq), d.v as SquadKind); this.renderManage(); break;
      case 'sq-lead': { const s = m.soldiers.find((q) => q.id === Number(d.v)); if (s) m.setSquadLeader(t, s.squad, s); this.renderManage(); break; }
      case 'sq-ft': { const s = m.soldiers.find((q) => q.id === Number(d.v)); if (s) { m.setFireteam(s, s.fireteam ? 0 : 1); this.renderManage(); } break; }
      case 'sq-pick': this.selSquad = Number(d.v); this.renderManage(); break;
    }
    this.t = 0;
  }

  /** Squad management form fields: names and moving soldiers between squads. */
  change(el: HTMLElement) {
    const m = this.m;
    if (!m) return;
    const t = m.player.team, d = el.dataset;
    if (d.chg === 'sq-name') { if (!m.renameSquad(t, Number(d.sq), (el as HTMLInputElement).value)) (el as HTMLInputElement).value = m.squadName(t, Number(d.sq)); }
    else if (d.chg === 'sq-move') {
      const s = m.soldiers.find((q) => q.id === Number(d.v)), to = Number((el as HTMLSelectElement).value);
      if (s) { const err = m.moveSoldier(s, to); if (err) this.game.ui.note(err); }
      this.renderManage();
    }
  }

  private syncTools() {
    document.querySelectorAll<HTMLElement>('.maptools [data-cmd="filter"]').forEach((b) => b.classList.toggle('on', this.map.filters[b.dataset.k as keyof MapView['filters']]));
  }

  // ------------------------------------------------------------------ the map

  private selectSquad(index: number) {
    this.selSquad = index;
    this.selVehicle = null;
    this.ride = this.append = false;
    $('cmdSquad').parentElement!.scrollTop = 0;
  }

  private onCommandMap(h: MapHit, e: MouseEvent, right: boolean) {
    const m = this.m;
    if (!m) return;
    if (!right) {
      this.closeMenu();
      if (this.ride) {
        const error = this.cmd.requestRide(this.selSquad,h.obj);
        this.note(error || 'Transport dispatched · board at the pickup marker');
        if (!error) this.ride = false;
      } else if (this.append || e.shiftKey) {
        const obj = m.objectives[h.obj];
        const error = this.cmd.queueSquad(this.selSquad, obj ? obj.owner === m.player.team ? 'defend' : 'attack' : 'move', h.obj, h.x,h.z);
        if (error) this.note(error);
      } else if (h.obj >= 0) this.sendTo(h.obj);
      else if (h.squad >= 0) this.selectSquad(h.squad);
      else if (h.vehicle) this.selVehicle = this.selVehicle === h.vehicle ? null : h.vehicle;
      else if (this.game.input.touchMode) this.commandMenu(h,e);
      this.t = 0;
      return;
    }
    this.commandMenu(h, e);
  }

  /** The default action for clicking an objective: the selected vehicle drives there, otherwise the selected squad attacks or defends it. */
  private sendTo(obj: number) {
    const m = this.m!, o = m.objectives[obj], g = this.game;
    if (this.selVehicle) { const r = this.cmd.orderVehicle(this.selVehicle, obj); if (typeof r === 'string') g.ui.note(r); else { g.ui.note(`${r.unit}: ${r.text}`); this.selVehicle = null; } return; }
    if (this.selSquad < 0) { g.ui.note('Select a squad or a vehicle first'); return; }
    const r = this.cmd.orderSquad(this.selSquad, o.owner === m.player.team ? 'defend' : 'attack', obj);
    if (!r) g.ui.note('That squad has no soldiers to send');
  }

  private commandMenu(h: MapHit, e: MouseEvent) {
    const m = this.m!, t = m.player.team, cmd = this.cmd, g = this.game, items: MenuItem[] = [];
    const sq = m.squads[t][this.selSquad], ref = m.gridRef(h.x, h.z);
    const say = (r: CmdOrder | string | null, none = 'That order could not be given') => { if (!r) g.ui.note(none); else if (typeof r === 'string') g.ui.note(r); };
    if (h.squad >= 0 && h.squad !== this.selSquad) items.push({ label: `Select ${m.squadName(t, h.squad)}`, run: () => this.selectSquad(h.squad) });
    if (h.vehicle) items.push({ label: `Select ${h.vehicle.spec.name}`, run: () => { this.ride = this.append = false; this.selVehicle = h.vehicle; } });
    if (sq && m.squadMembers(t, sq.idx).length) {
      if (h.obj >= 0) { const o = m.objectives[h.obj]; items.push({ label: `${sq.name}: attack ${o.def.id}`, run: () => say(cmd.orderSquad(sq.idx, 'attack', h.obj)) }, { label: `${sq.name}: defend ${o.def.id}`, run: () => say(cmd.orderSquad(sq.idx, 'defend', h.obj)) }); }
      items.push({ label: `${sq.name}: move to ${ref}`, run: () => say(cmd.orderSquad(sq.idx, 'move', -1, h.x, h.z)) });
      const order = cmd.orders[sq.idx];
      if (order) items.push({ label: `${sq.name} · queue move to ${ref}`, run: () => {
        const error = cmd.queueSquad(sq.idx,'move',-1,h.x,h.z);
        if (error) this.note(error);
      } }, { label: `${sq.name} · cancel route`, run: () => cmd.cancel(order) });
    }
    if (this.selVehicle && h.obj >= 0) { const v = this.selVehicle; items.push({ label: `${v.spec.name}: drive to ${m.objectives[h.obj].def.id}`, run: () => { say(cmd.orderVehicle(v, h.obj)); this.selVehicle = null; } }); }
    if (m.battle.vehicles) items.push({ label: `Logistics: build an outpost at ${ref}`, run: () => say(cmd.orderLogistics('build', h.x, h.z)) });
    if (h.fob || m.fobs.some((f) => f.team === t)) items.push({ label: h.fob ? 'Logistics: restock this outpost' : 'Logistics: restock the nearest outpost', run: () => say(cmd.orderLogistics('supply', h.x, h.z)) });
    this.markItems(h, items);
    this.openMenu(items, e, ref);
  }

  private tacticalMenu(h: MapHit, e: MouseEvent) {
    const m = this.m;
    if (!m || m.player.state !== 'alive') return;
    const items: MenuItem[] = [], g = this.game, ref = m.gridRef(h.x, h.z);
    if(m.zombies) {
      this.markItems(h,items);
      return this.openMenu(items,e,ref);
    }
    const two = new Set(m.squad.map((s) => s.fireteam)).size > 1;
    if (h.obj >= 0) {
      const o = m.objectives[h.obj], kind = o.owner === m.player.team ? 'defend' : 'attack';
      items.push({ label: `Squad: ${kind} ${o.def.id}`, run: () => g.orderObjective(h.obj) });
      if (two) for (const ft of [0, 1]) items.push({ label: `Fireteam ${'AB'[ft]}: ${kind} ${o.def.id}`, run: () => { m.giveOrder(kind, o.def.x, o.def.z, h.obj, ft); g.ui.note(`Fireteam ${'AB'[ft]}: ${kind} ${o.def.name}`); } });
    }
    items.push({ label: `Squad: hold at ${ref}`, run: () => { m.giveOrder('hold', h.x, h.z); g.ui.note('Squad: hold at ' + ref); } });
    if (two) for (const ft of [0, 1]) items.push({ label: `Fireteam ${'AB'[ft]}: hold at ${ref}`, run: () => { m.giveOrder('hold', h.x, h.z, -1, ft); g.ui.note(`Fireteam ${'AB'[ft]}: hold at ${ref}`); } });
    if (two) items.push({ label: 'Both fireteams: follow me', run: () => m.giveOrder('follow') });
    this.markItems(h, items);
    this.openMenu(items, e, ref);
  }

  private markItems(h: MapHit, items: MenuItem[]) {
    const m = this.m!, t = m.player.team, by = 'You';
    items.push({ label: 'Mark this position for the team', run: () => { m.addMark(t, 'ping', h.x, m.terrain.heightAt(h.x, h.z) + 1, h.z, by, 'Marked position', 90); } });
    items.push({ label: 'Add a note here…', run: () => this.askNote(h.x, h.z) });
    if (h.mark) { const mk: Mark = h.mark; items.push({ label: `Remove ${mk.kind === 'note' ? 'note' : 'marker'}: ${mk.label}`, run: () => m.removeMark(mk) }); }
  }

  private openMenu(items: MenuItem[], e: MouseEvent, title: string) {
    this.menu = items; this.noteAt = null;
    const el = $('mapMenu');
    el.innerHTML = `<h4>${esc(title)}</h4>` + items.map((it, i) => `<button data-cmd="menu" data-i="${i}">${esc(it.label)}</button>`).join('');
    el.classList.remove('hidden');
    const w = 250, hgt = 34 + items.length * 30;
    el.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 6) + 'px';
    el.style.top = Math.max(8, Math.min(window.innerHeight - hgt - 8, e.clientY + 6)) + 'px';
  }
  closeMenu() { $('mapMenu').classList.add('hidden'); this.menu = []; this.noteAt = null; }
  private askNote(x: number, z: number) {
    const el = $('mapMenu'), left = el.style.left, top = el.style.top;
    this.noteAt = { x, z };
    el.innerHTML = `<h4>Note at ${this.m!.gridRef(x, z)}</h4><input id="noteIn" maxlength="24" placeholder="What is here?" autocomplete="off"><button data-cmd="note-ok">ADD NOTE</button>`;
    el.classList.remove('hidden'); el.style.left = left; el.style.top = top;
    setTimeout(() => $<HTMLInputElement>('noteIn')?.focus(), 0);
  }
  private addNote() {
    const m = this.m, at = this.noteAt, inp = document.getElementById('noteIn') as HTMLInputElement | null;
    if (m && at && inp) { const text = inp.value.replace(/[<>&]/g, '').trim().slice(0, 24); if (text) m.addMark(m.player.team, 'note', at.x, m.terrain.heightAt(at.x, at.z) + 1, at.z, 'You', text, 600); }
    this.closeMenu();
  }

  // ------------------------------------------------------------------ drawing

  update(dt: number) {
    const m = this.m;
    if (!m) return;
    if (!$('postNotice').hidden && (this.messageTime -= dt) <= 0) $('postNotice').hidden = true;
    const t = m.player.team;
    this.map.draw(m, { command: true, selSquad: this.selSquad, selVehicle: this.selVehicle });
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.35;
    const cmd = m.commanders[t], T = TEAMS;
    setHTML($('cmdMode'), `${MODES[m.battle.mode].name.toUpperCase()} · ${m.battle.teamSize} V ${m.battle.teamSize} · ${m.squads[t].filter((q) => m.squadMembers(t, q.idx).length).length} SQUADS`);
    setHTML($('cmdScore'), `<span class="f">${T[t].short} <b>${Math.ceil((m.frontier?.scores??m.tickets)[t])}</b></span><span class="t">${fmt(m.duration - m.time)}</span><span class="e"><b>${Math.ceil((m.frontier?.scores??m.tickets)[1 - t])}</b> ${T[1 - t].short}</span>`);
    $('cmdTitle').textContent = m.control.tactical ? 'TACTICAL MAP' : 'COMMAND POST';
    $('postLeave').textContent = m.control.tactical && m.player.state !== 'dead' ? 'RESUME' : 'DEPLOYMENT';
    const auto = $('cmdAuto'); auto.textContent = cmd.auto ? 'Auto · on' : 'Auto · off'; auto.classList.toggle('on', cmd.auto);
    const pressed = (el: HTMLElement, on: boolean) => {
      el.classList.toggle('on',on);
      el.setAttribute('aria-pressed',String(on));
    };
    for (const el of document.querySelectorAll<HTMLElement>('#command [data-cmd="speed"]')) pressed(el, Number(el.dataset.v) === m.control.speed);
    pressed($('postQueue'),this.append);
    pressed($('postRide'),this.ride);
    $('postRide').classList.toggle('hidden', !m.battle.vehicles || !m.objectives.length);
    const selected = esc(m.squadName(t,this.selSquad));
    setHTML($('cmdHint'), this.selVehicle ? `${esc(this.selVehicle.spec.name)} · click a banner to send it there` :
      this.ride ? `${selected} pickup · choose a banner for drop-off` : this.append ?
      `${selected} · click each destination to add to route` :
      `${selected} · click a banner to order · Shift-click to queue · right-click for more`);

    // squads
    const chip = (o: CmdOrder | null | undefined, plan: { obj: number; stance: string } | undefined) => o ? `<span class="ord you">${esc(o.text)} · ${STATE_NAME[o.state].toLowerCase()}${o.note ? ' · ' + esc(o.note) : ''}</span>` : plan && m.objectives[plan.obj] && m.known(m.objectives[plan.obj],t) ? `<span class="ord">planner: ${plan.stance} ${m.objectives[plan.obj].def.id}</span>` : `<span class="ord">no task</span>`;
    setHTML($('cmdSquads'), m.squads[t].filter(q => q.idx !== this.selSquad).map((q) => {
      const s = m.squadSummary(t, q.idx);
      if (!s.size) return `<button class="card sqc empty ${this.selSquad === q.idx ? 'sel' : ''}" data-cmd="sel-squad" data-v="${q.idx}"><span class="ico">${SQUAD_KINDS[q.kind].icon}</span><span><b>${esc(q.name)}</b><i>No soldiers assigned</i></span></button>`;
      return `<button class="card sqc ${this.selSquad === q.idx ? 'sel' : ''}" data-cmd="sel-squad" data-v="${q.idx}"><span class="ico">${SQUAD_KINDS[q.kind].icon}</span><span><b>${esc(q.name)}${q.idx === m.player.squad ? ' · yours' : ''}</b><i>${SQUAD_KINDS[q.kind].name} · ${s.alive}/${s.size} up${s.down ? ' · ' + s.down + ' down' : ''}</i>${chip(cmd.orders[q.idx], cmd.plan[q.idx])}</span></button>`;
    }).join(''));
    const sel = m.squads[t][this.selSquad];
    if (sel) {
      const s = m.squadSummary(t, sel.idx), o = cmd.orders[sel.idx];
      const queue = cmd.queues[sel.idx] ?? [];
      const current = o ? `<div class="post-route"><strong>1 · ${esc(o.text)}</strong>
        ${queue.map((leg,i) => `<div><span>${i+2} · ${esc(leg.text)}</span><button class="chip" data-cmd="omit" data-v="${i}" aria-label="Remove destination ${i+2}">×</button></div>`).join('')}
        <div>${queue.length ? '<button class="chip" data-cmd="next">Next leg</button>' : ''}
        <button class="chip" data-cmd="cancel" data-v="${o.id}">Cancel route</button></div></div>` : '';
      const members = m.squadMembers(t, sel.idx).map(q => {
        const reason = m.control.reason(q);
        const status = q.isPlayer && m.commanding ? 'Command post' : q.state === 'alive' ?
          q.vehicle ? (q.seat === 0 ? 'Driver' : 'Crew') + ' · ' + q.vehicle.spec.name.split(' ')[0] :
          q.bleed ? 'Wounded' : q.ai ? AI_STATE_NAMES[q.ai.state] : Math.ceil(q.hp) + ' HP' :
          q.state === 'down' ? 'Down' : !Number.isFinite(q.respawnT) ? 'Out' : 'Reserve';
        const play = q.isPlayer || m.battle.switching === 'off' || !m.player.spawnCount || q.state !== 'alive' ? '' :
          `<button class="chip" data-cmd="assume" data-v="${q.id}" ${reason ? 'disabled' : ''} title="${esc(reason || 'Play as ' + q.name)}" aria-label="Play as ${esc(q.name)}">Play</button>`;
        return `<div class="sq-row post-soldier"><span class="ci">${CLASSES[q.cls].icon}</span><span>${esc(q.name)}${q.isPlayer && q.name !== 'You' ? ' · You' : ''}
          <small>${CLASSES[q.cls].name} · ${esc(status)}</small></span>${play}</div>`;
      }).join('');
      const limit = m.battle.switching === 'off' ? 'Switching disabled' : !m.player.spawnCount ? 'Deploy before switching' :
        m.battle.switching === 'squad' ? 'Switch within your squad' : 'Play as a living ally';
      setHTML($('cmdSquad'), `<h3>${esc(sel.name)} <small>${s.alive}/${s.size} up · ${esc(s.leader)}</small></h3>
        ${current}<p class="post-limit">${limit}</p>${members || '<p>No assigned soldiers</p>'}`);
    } else setHTML($('cmdSquad'), '');

    // everything else
    const own = (o: number) => (o < 0 ? 'neutral' : o === t ? 'friend' : 'enemy');
    const objs = m.objectives.filter(o=>m.known(o,t)).map((o) => `<div class="row"><b class="${own(o.owner)}">${o.def.id}</b><span>${esc(o.def.name)}</span><i>${o.owner < 0 ? 'Neutral' : o.owner === t ? 'Ours' : 'Theirs'}${o.contested ? ' · contested' : Math.abs(o.control) > 0.02 && Math.abs(o.control) < 0.99 ? ' · changing' : ''}${o.n[t] ? ' · ' + o.n[t] + ' of ours there' : ''}</i></div>`).join('');
    const vehs = m.vehicles.map((v, i) => ({ v, i })).filter((q) => q.v.home.team === t).map(({ v, i }) => {
      const st = !v.alive ? `Destroyed · back in ${fmt(v.respawnT)}` : v.occupied ? `In the field · ${v.driver ? (v.driver.isPlayer ? 'you' : esc(v.driver.name)) : 'passengers'}` : Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) < 12 ? 'Ready at base' : 'Left empty at ' + m.gridRef(v.pos.x, v.pos.z);
      return `<button class="row veh ${this.selVehicle === v ? 'sel' : ''}" data-cmd="sel-veh" data-v="${i}" ${v.alive && v.type !== 'truck' && !(v.driver && !v.driver.ai) ? '' : 'disabled'}><b>${esc(v.spec.name)}</b><i>${st}${v.alive ? ' · ' + Math.round((v.hp / v.spec.hp) * 100) + '%' : ''}${v.type === 'truck' && v.alive ? ` · ${Math.round(v.cargo)} build, ${Math.round(v.ammoCargo)} ammo` : ''}${v.alive && v.occupied ? ' · ' + (v.passengers + (v.driver ? 1 : 0)) + '/' + v.seats.length + ' aboard' : ''}${v.alive && compState(v.mob) !== 'ok' ? ' · mobility ' + COMP_NAME[compState(v.mob)] : ''}${v.alive && compState(v.eqp) !== 'ok' ? ' · ' + (v.spec.gun ? 'weapon ' : 'equipment ') + COMP_NAME[compState(v.eqp)] : ''}</i></button>`;
    }).join('') || '<p class="dim">Vehicles are switched off for this battle.</p>';
    const fobs = m.fobs.filter((f) => f.team === t).map((f) => `<div class="row"><b class="friend">OP</b><span>${m.gridRef(f.x, f.z)}</span><i>${esc(m.supplyLabel(f).toLowerCase())} · ${Math.round(f.hp / FOB_HP * 100)}% intact</i><button class="chip" data-cmd="show" data-x="${f.x}" data-z="${f.z}">Show</button></div>`).join('') || '<p class="dim">No outposts yet. Right-click the map to send a supply truck to build one.</p>';
    const waiting = m.teams[t].filter((s) => s.state === 'dead' && !s.isPlayer && s.spawnCount > 0), next = waiting.length ? Math.min(...waiting.map((s) => s.respawnT)) : 0;
    const rein = !m.battle.respawn ? '<p class="dim">No reinforcements in this battle: every loss is final.</p>' : `<div class="row"><span>${waiting.length} soldier${waiting.length === 1 ? '' : 's'} waiting to deploy</span><i>${waiting.length ? 'next in ' + Math.max(0, Math.ceil(next)) + ' s' : 'everyone is in the field'}</i></div><div class="row"><span>${m.teams[t].filter((s) => s.state === 'down').length} down, waiting for a medic</span></div>`;
    const ev = m.points().map((p) => `<div class="row"><b class="amber">◇</b><span>${esc(p.label)}</span><i>${m.gridRef(p.x, p.z)}</i><button class="chip" data-cmd="show" data-x="${p.x}" data-z="${p.z}">Show</button></div>`).join('') || '<p class="dim">Nothing special is happening.</p>';
    const reports = m.marks.filter((q) => q.team === t && q.kind !== 'order').slice(-5).reverse().map((q) => `<div class="row"><b class="${q.kind === 'ping' || q.kind === 'note' ? 'amber' : 'enemy'}">${MARK_GLYPH[q.kind]}</b><span>${esc(q.label)}</span><i>${m.gridRef(q.x, q.z)} · ${esc(q.by)} · ${Math.max(0, Math.round(q.life - (m.time - q.t0)))} s left</i></div>`).join('') || '<p class="dim">No reports.</p>';
    const hist = cmd.history.slice(0, 12).map((o) => `<div class="row hist ${o.state}"><span><b>${esc(o.unit)}</b> ${esc(o.text)}</span><i>${fmt(o.t0)} · ${STATE_NAME[o.state]}${o.note ? ' · ' + esc(o.note) : ''}</i></div>`).join('') || '<p class="dim">You have not given any orders. Until you do, the planner runs the battle.</p>';
    const support=`${dispatchPanel(m)}
      ${[...m.tasks.jobs].filter(([s])=>s.team===t).slice(0,5).map(([s,j])=>'<div class="row"><span>'+esc(s.name)+'</span><i>'+esc(j.duty)+'</i></div>').join('')}
      ${this.watch.controls()}`;
    const active = cmd.unitOrders.map(o => `<div class="row"><span>${esc(o.unit)} · ${esc(o.text)}</span><i>${esc(o.note || STATE_NAME[o.state])}</i><button class="chip" data-cmd="cancel" data-v="${o.id}">Cancel</button></div>`).join('');
    // A changing clock or vehicle position redraws this whole column. Keep
    // keyboard focus on the same dispatch, including the chosen courier site.
    const right=$('cmdRight'), focused=right.querySelector<HTMLButtonElement>('.dispatch-grid button:focus');
    setHTML(right, `${support}${active}<h3>Objectives</h3>${objs}<h3>Vehicles</h3>${vehs}<h3>Forward camps and supply</h3>${fobs}<h3>Reinforcements</h3>${rein}<h3>Events</h3>${ev}<h3>Reports</h3>${reports}<h3>Order history</h3>${hist}`);
    if (focused && !focused.isConnected) {
      const buttons=right.querySelectorAll<HTMLButtonElement>('.dispatch-grid button:enabled');
      [...buttons].find(b=>b.dataset.cmd===focused.dataset.cmd && b.dataset.v===focused.dataset.v)?.focus({preventScroll:true});
    }
    if (this.manage && this.game.ui.modalOpen) this.renderManage(true);
  }

  /** Reference under the cursor, shown beside the zoom buttons of whichever map is open. */
  hoverRef(id: string, e: MouseEvent) { const m = this.m, v = this.viewFor(id); if (m && v) { const [x, z] = v.toWorld(e); $(id + 'Ref').textContent = Math.abs(x) <= MAP_HALF && Math.abs(z) <= MAP_HALF ? `${m.gridRef(x, z)} · ${Math.round(m.terrain.heightAt(x, z))} m` : ''; } }

  // ------------------------------------------------------------------ squad management

  /** Fill the squad management dialog. `soft` leaves it alone while a field has the keyboard. */
  renderManage(soft = false) {
    const m = this.m, box = document.getElementById('modalBox');
    if (!m || !box) return;
    if (soft && box.contains(document.activeElement) && document.activeElement !== document.body) return;
    const t = m.player.team, list = m.squads[t];
    if (!list[this.selSquad]) this.selSquad = m.player.squad;
    const sel = list[this.selSquad], mem = m.squadMembers(t, sel.idx), s = m.squadSummary(t, sel.idx);
    const opts = (cur: number) => list.map((q) => `<option value="${q.idx}" ${q.idx === cur ? 'selected' : ''}>${esc(q.name)} (${m.squadMembers(t, q.idx).length})</option>`).join('');
    // Keep SVG paint IDs stable during the live squad refresh so an unchanged
    // list can skip the DOM write, preserving its scroll and focus.
    if(!soft)this.squadHeading=panelHeading('squads','Squads');
    const html = `${this.squadHeading}
      <div class="sqm"><div class="sqm-list">${list.map((q) => `<button class="card ${q.idx === sel.idx ? 'sel' : ''}" data-cmd="sq-pick" data-v="${q.idx}"><span class="ico">${SQUAD_KINDS[q.kind].icon}</span><span><b>${esc(q.name)}${q.idx === m.player.squad ? ' · yours' : ''}</b><i>${SQUAD_KINDS[q.kind].name} · ${m.squadMembers(t, q.idx).length} soldiers</i></span></button>`).join('')}
        <button class="ghost wide" data-cmd="sq-new" ${list.length >= MAX_SQUADS ? 'disabled' : ''}>＋ NEW SQUAD</button></div>
      <div class="sqm-main"><div class="srow"><label>Name</label><input data-chg="sq-name" data-sq="${sel.idx}" maxlength="16" value="${esc(sel.name)}"></div>
        <div class="srow"><label>Purpose</label><div class="seg">${(Object.keys(SQUAD_KINDS) as SquadKind[]).map((k) => `<button data-cmd="sq-kind" data-sq="${sel.idx}" data-v="${k}" class="${sel.kind === k ? 'on' : ''}" title="${esc(SQUAD_KINDS[k].desc)}">${SQUAD_KINDS[k].name}</button>`).join('')}</div></div>
        <p class="dim">${esc(SQUAD_KINDS[sel.kind].desc)}</p>
        <h3>Soldiers <small>${mem.length} · squads of five or more split into fireteams A and B</small></h3>
        ${mem.map((q) => `<div class="sq-row man"><span class="ci">${CLASSES[q.cls].icon}</span><span>${q.isPlayer ? 'You' : esc(q.name)} <small>${CLASSES[q.cls].name}</small></span>
          <button class="chip ${sel.leader === q ? 'on' : ''}" data-cmd="sq-lead" data-v="${q.id}" title="Make this soldier the squad leader">${sel.leader === q ? '★ Leader' : 'Lead'}</button>
          <button class="chip" data-cmd="sq-ft" data-v="${q.id}" title="Switch fireteam">Team ${'AB'[q.fireteam]}</button>
          <select data-chg="sq-move" data-v="${q.id}" title="Move to another squad">${opts(sel.idx)}</select></div>`).join('') || '<p class="dim">Nobody is in this squad yet. Move soldiers here from another squad.</p>'}
        <h3>Performance</h3><div class="sq-sum"><span><b>${s.alive}/${s.size}</b>in the fight</span><span><b>${s.kills}</b>kills</span><span><b>${s.deaths}</b>losses</span><span><b>${s.captures}</b>captures</span><span><b>${s.revives}</b>revives</span><span><b>${s.score}</b>score</span></div>
      </div></div>`;
    setHTML(box, html);
  }
  closeManage() { this.manage = false; }
}
