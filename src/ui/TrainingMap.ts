import type { Game } from '../Game';
import { CLASSES } from '../config';
import { DRILLS, type Drill, type TrainingProgress } from '../core/Training';
import { parkourTime } from '../core/Parkour';
import { bankTrainingStitches, metalName, trainingHonors, trainingSection, trainingTitles, type TrainingSection } from '../core/TrainingHonors';
import { MAPS } from '../world/maps';
import { trainingGlyph, trainingMedal, type TrainingGroup } from './TrainingMedals';
import { downloadTrainingCard } from './TrainingCard';
import { warIcon } from './WarTableIcons';
import { EMBLEM, ICON } from './Icons';
import type { TrainingGrounds } from '../render/TrainingGrounds';

const locations: Record<TrainingGroup, [number, number, string]> = {
  Basics: [48, 51, 'Drill yard'], Squad: [17, 27, 'Command camp'], Roles: [50, 23, 'The keep'],
  Medical: [81, 30, 'Infirmary'], Logistics: [41, 87, 'Supply depot'],
  Vehicles: [78, 75, 'River docks'], Tools: [16, 67, 'Workshop'],
};
const lineIcon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
  stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="${d}"/></svg>`;
const check = lineIcon('M4 12l5 5L20 6');
const lock = lineIcon('M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3');
const search = lineIcon('M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0');
const download = lineIcon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5');
function cameraTools() {
  const tool = (id:string, title:string, icon:string, label='') =>
    `<button data-view="${id}" aria-label="${title}" title="${title}">${icon}${label}</button>`;
  return `<div class="tg-camera">
    <div class="tg-nav">
      ${tool('home','Show all areas',warIcon('map'),'Overview')}
      ${tool('prev','Previous area',warIcon('left'))}
      <span></span>
      ${tool('next','Next area',warIcon('right'))}
    </div>
    <div class="tg-lens">
      ${tool('focus','Inspect selected area',search,'Inspect')}
      ${tool('rotate-left','Rotate left',lineIcon('M3 5v6h6M3 11a9 9 0 1 1 3 8'))}
      ${tool('rotate-right','Rotate right',lineIcon('M21 5v6h-6m6 0a9 9 0 1 0-3 8'))}
      ${tool('out','Zoom out',lineIcon('M5 12h14'))}
      ${tool('in','Zoom in',lineIcon('M5 12h14M12 5v14'))}
    </div>
  </div>`;
}
const compass = `<svg class="tg-compass" aria-hidden="true" viewBox="0 0 100 110" fill="none" stroke="currentColor">
  <text x="50" y="13" fill="currentColor" stroke="none" font-family="Georgia" text-anchor="middle" font-size="15">N</text>
  <circle cx="50" cy="60" r="32"/><circle cx="50" cy="60" r="29" stroke-dasharray="1 4.06"/>
  ${[0,90,180,270].map(n => `<g transform="rotate(${n} 50 60)"><path d="M50 60 43 53 50 18 57 53Z" fill="#16191c"/>
    <path d="M50 60 43 53 50 18ZM60 50 71 39 63 55Z" fill="currentColor"/></g>`).join('')}
  <circle cx="50" cy="60" r="5" fill="#2c1b18"/></svg>`;
const measure = (n: number, unit: string) => n + ' ' + unit + (n === 1 ? '' : 's');

function nextMedal(s: TrainingSection) {
  return s.next ? `${measure(s.next.at - s.earned, s.unit)} to ${metalName[s.next.tier]}` : 'Gold medal earned';
}

export function trainingRecord(progress: TrainingProgress) {
  const { featured, tier, title } = trainingHonors(progress);
  if (!featured || !tier) return '';
  return `<button class="tg-record" data-act="training-case">${trainingMedal(featured, tier, 'record')}
    <span><small>Training honors</small><strong>${title}</strong></span>Medal case ${warIcon('right')}</button>`;
}

/** Lives outside the match HUD so editor milestones can celebrate too. */
export function showTrainingReward(progress: TrainingProgress, group: TrainingGroup) {
  // The trial result already celebrates the new time. Do not award the
  // same medal a second time to someone who earned it before the trial.
  if (group==='Basics' && progress.legacyPathfinder && progress.done.has('parkour')) return;
  const s = trainingSection(progress, group);
  const award = s.milestones.find(m => m.at === s.earned);
  const crown = trainingHonors(progress).complete;
  const banner = document.createElement('div');
  banner.className = 'tg-award';
  banner.setAttribute('role', 'status');
  document.querySelector('.tg-award')?.remove();
  const heading = award ? metalName[award.tier] + ' medal' : 'Drill complete';
  banner.innerHTML = `${award ? trainingMedal(group, award.tier, 'award') : trainingGlyph(group)}
    <span><small>${group} · ${s.earned}/${s.goal} ${s.unit}s</small>
    <strong>${crown ? trainingTitles.Crown : heading}</strong>
    ${crown ? 'All seven gold medals earned' : award?.tier === 'gold' ? 'Title unlocked · ' + s.title : nextMedal(s)}</span>
    ${crown ? trainingMedal('Crown', 'gold', 'awardCrown') : ''}`;
  document.body.append(banner);
  setTimeout(() => banner.remove(), 4050);
}

function pin(s: TrainingSection) {
  const [x, y, location] = locations[s.group];
  const label = `${s.group}, ${location}, ${s.done} of ${s.total} drills complete. ${nextMedal(s)}`;
  return `<button class="tg-pin" data-zone="${s.group}" style="left:${x}%;top:${y}%" aria-label="${label}" aria-controls="tg-detail">
    <span class="tg-plaque"><span class="tg-symbol">${trainingGlyph(s.group)}</span>
      <strong>${s.group}</strong><small>${s.done}/${s.total}</small>
      <span class="tg-fill" style="width:${100*s.earned/s.goal}%"></span>
      ${s.tier ? trainingMedal(s.group, s.tier, 'pin'+s.group) : ''}
    </span></button>`;
}

function overview(s: TrainingSection) {
  const completed = s.tier === 'gold';
  return `<div class="tg-hero">
    <div class="tg-overview">
      <small>${locations[s.group][2]}</small>
      <strong>${s.group}</strong>
      <span>${s.earned} / ${s.unit==='step'?s.goal:s.total} ${s.unit}s complete</span>
      <span class="tg-prize">${completed ? check : lock} ${s.title} ${completed ? 'title earned' : 'title at Gold'}</span>
    </div>
    <button data-tg="case" class="tg-goal" aria-label="${nextMedal(s)}. View medal case">
      ${trainingMedal(s.group, s.next?.tier ?? 'gold', 'preview')}<span>${nextMedal(s)}</span>
    </button>
  </div>
  <div class="tg-track" aria-label="Medal requirements in ${s.unit}s">
    ${s.milestones.map(({tier, at}) => `<span data-metal="${tier}" class="${s.earned >= at ? 'earned' : ''}">
      <i>${s.earned >= at ? check : ''}</i>${metalName[tier]}<b>${at}</b>
      <span style="width:${100 * Math.min(1, s.earned / at)}%"></span></span>`).join('')}
  </div>`;
}

const context = (d: Drill) => [d.cls && CLASSES[d.cls].name, d.map && (MAPS[d.map]?.name ?? d.map)].filter(Boolean).join(' · ');
function drillRow(d: Drill, i: number, progress: TrainingProgress, searching: boolean) {
  const done = progress.done.has(d.id);
  const record=d.id==='parkour' ? progress.parkourBest.at(-1) : undefined;
  const extra = record ? 'Best '+parkourTime(record) : searching ? d.group : context(d);
  return `<button class="tg-drill ${done ? 'done' : ''}" data-select="${d.id}" aria-label="${d.title}${done ? ', complete' : ''}">
    <span class="tg-number">${done ? check : String(i+1).padStart(2,'0')}</span>
    <span class="tg-name">${d.title}${extra ? `<small>${extra}</small>` : ''}</span>
    <small>${measure(d.steps.length, 'step')}</small>${warIcon('right')}</button>`;
}

function editorChecklist(d: Drill, progress: TrainingProgress) {
  return `<div class="tg-editor"><p>${d.brief}</p>${d.steps.map(st => `<div>
    ${progress.seen.has(st.flag) || progress.done.has(d.id) ? check : '<i></i>'}${st.text}</div>`).join('')}</div>`;
}

function cabinet(progress: TrainingProgress) {
  const { sections, complete, featured, title } = trainingHonors(progress);
  const cards = [...sections, {
    group: 'Crown' as const, tier: complete ? 'gold' as const : null, done: progress.count,
    total: DRILLS.length, title: trainingTitles.Crown,
  }];
  return `<div class="tg-case">
    <div class="tg-case-intro"><span>${featured ? 'On your Service Record' : 'First medal'}</span>
      <strong>${featured ? title : 'Complete a drill'}</strong>
      <p>${featured ? 'Select an earned medal to pin it to your record.' : 'Finish a section to unlock its title.'}
        ${complete ? 'You earned the Crown with all seven golds.' : 'All seven golds unlock the Crown.'}</p>
    </div>
    <div class="tg-shelf">${cards.map(s => {
      const current = featured === s.group;
      const caption = s.tier ? metalName[s.tier] : 'Locked';
      const status = current ? 'Featured' : s.tier ? 'Pin medal' : s.group === 'Crown' ? 'All 7 golds' : 'View drills';
      const tally = 'unit' in s && s.unit === 'step' && !s.done ? `${s.earned}/${s.goal} steps` : `${s.done}/${s.total}`;
      return `<button class="tg-slot" data-slot="${s.group}" aria-pressed="${current}" ${s.tier ? '' : 'data-locked'}>
        <small>${s.group} · ${tally}</small>
        ${trainingMedal(s.group, s.tier ?? 'gold', 'slot'+s.group)}
        <strong>${s.tier && s.tier !== 'gold' ? s.title + ' at Gold' : s.title}</strong>
        <span data-metal="${s.tier}">${s.tier ? '' : lock}${caption} · ${status}</span></button>`;
    }).join('')}</div>
    <div class="tg-share">
      <label>Card name<input maxlength="28" type="text" spellcheck="false" autocomplete="off" placeholder="Commander"></label>
      <button class="tg-main" data-tg="download">${download} Save card as PNG</button>
      <output role="status"></output>
      <button class="tg-erase" data-tg="reset">Reset training</button>
    </div>
  </div>`;
}

/** One modal lifetime. Only the active drill list is scrollable. Switching landmarks
 * leaves the map and its focus targets in place. */
export function mountTraining(box: HTMLElement, game: Game, player: string, showCase = false, start?: TrainingGroup) {
  const progress = game.trainProg;
  let honors = trainingHonors(progress);
  let first = honors.sections.find(s => s.done < s.total);
  let group = start ?? first?.group ?? 'Basics';
  let selected: Drill | undefined;
  const root = document.createElement('div');
  root.className = 'tg-root';
  box.replaceChildren(root);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  let view: TrainingGrounds | undefined;
  let closed = false;
  function enter(zone: TrainingGroup) {
    group = zone;
    find<HTMLInputElement>('.tg-search input').value = '';
    list();
  }
  function fallback(error:unknown) {
    console.warn('Using the still training map', error);
    view?.dispose();
    view = undefined;
    const panel = root.querySelector('.tg-map');
    panel?.classList.remove('tg-ready','tg-near');
    for (const pin of root.querySelectorAll<HTMLButtonElement>('[data-zone]')) {
      const [x,y]=locations[pin.dataset.zone as TrainingGroup];
      pin.hidden=false;
      pin.style.left=x+'%';
      pin.style.top=y+'%';
    }
  }

  function launchBar() {
    const bar = find('.tg-launch');
    if (!selected) { bar.innerHTML = ''; return; }
    const done = progress.done.has(selected.id);
    const text = selected.offline ? 'Open editor' : done ? 'Replay drill' : 'Start drill';
    bar.innerHTML = `<button class="tg-main" data-act="${selected.offline ? 'editor' : 'drill'}" data-v="${selected.id}">
      ${ICON.play}<span>${text}</span><b>${selected.title}</b></button>`;
  }

  function choose(d?: Drill) {
    selected = d;
    for (const row of root.querySelectorAll<HTMLElement>('[data-select]')) {
      row.setAttribute('aria-pressed', String(row.dataset.select === d?.id));
    }
    launchBar();
  }

  function list(restore?: Drill) {
    const query = find<HTMLInputElement>('.tg-search input').value.trim().toLowerCase();
    const words = query.split(/\s+/);
    const course = honors.sections.find(s => s.group === group)!;
    const drills = query ? DRILLS.filter(d => {
      const haystack = [d.group,d.title,d.brief,context(d),locations[d.group][2]].join(' ').toLowerCase();
      return words.every(w => haystack.includes(w));
    }) : course.drills;
    find('.tg-search output').textContent = query ? measure(drills.length, 'result') : '';
    const rows = find('.tg-list');
    rows.innerHTML = drills.length ? drills.map((d,i) => drillRow(d, i, progress, !!query)
      + (d.offline ? editorChecklist(d, progress) : '')).join('') : '<p>No drills found. Try another search.</p>';
    const next = restore && drills.includes(restore) ? restore : drills.find(d => !progress.done.has(d.id)) ?? drills[0];
    if (query && next) highlight(next.group);
    else highlight(group);
    choose(next);
    rows.scrollTop = 0;
    const active = rows.querySelector<HTMLElement>('[aria-pressed=true]');
    if (active && active.offsetTop + active.offsetHeight > rows.clientHeight) rows.scrollTop = active.offsetTop - rows.clientHeight/3;
  }

  function highlight(zone: TrainingGroup) {
    view?.select(zone);
    find('.tg-nav span').textContent = zone;
    const s = honors.sections.find(s => s.group === zone)!;
    for (const node of root.querySelectorAll<HTMLElement>('[data-zone]')) {
      node.setAttribute('aria-pressed', String(node.dataset.zone === zone));
    }
    const summary = find('.tg-summary');
    if (summary.dataset.zoneName !== zone) {
      summary.dataset.zoneName = zone;
      summary.innerHTML = overview(s);
    }
  }

  function draw(inCase: boolean) {
    view?.unmount();
    root.innerHTML = `<header class="tg-head">
      <div class="tg-heading">${EMBLEM}<h2>${inCase ? 'Medal Case' : 'Training Facility'}</h2></div>
      <div class="tg-progress"><span>Drills completed</span><b>${progress.count} / ${DRILLS.length}</b>
        <div><i style="width:${100 * progress.count / DRILLS.length}%"></i></div></div>
      <button class="tg-plain" data-act="freeTrain">${warIcon('training')} Free practice</button>
      <button class="tg-plain tg-link" data-tg="${inCase ? 'map' : 'case'}">${inCase ? warIcon('map') + ' Training map' : warIcon('trophy') + ' Medal case <b>' + honors.count + '/' + honors.sections.length + '</b>'}</button>
      <button class="tg-close" data-act="close" aria-label="Close">${warIcon('close')}</button>
    </header>
    ${inCase ? cabinet(progress) : `<div class="tg-body">
      <div class="tg-map" role="group" aria-label="Training areas">
        ${compass}${honors.sections.map(pin).join('')}${cameraTools()}
      </div>
      <section id="tg-detail" aria-label="Section details">
        <div class="tg-summary" aria-live="polite"></div>
        <label class="tg-search">${search}<input type="search" aria-label="Search all drills" placeholder="Search all drills" autocomplete="off"><output aria-live="polite"></output></label>
        <div class="tg-list"></div>
        <div class="tg-launch"></div>
      </section>
    </div>`}`;
    if (inCase) {
      const input = find<HTMLInputElement>('.tg-share input');
      input.value = player;
      input.oninput = () => { player = input.value; };
      find('.tg-link').focus({preventScroll:true});
    } else {
      find<HTMLInputElement>('.tg-search input').oninput = () => list();
      list(selected);
      view?.mount(find('.tg-map'),selected?.group ?? group);
      if (!find('.tg-map').classList.contains('tg-near'))
        find('[data-zone][aria-pressed=true]').focus({preventScroll:true});
    }
  }

  root.onclick = e => {
    const el = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!el || el.dataset.act) return;
    game.audio.uiClick();
    const {zone, select, tg, slot, view: action} = el.dataset;
    if (zone) {
      enter(zone as TrainingGroup);
      view?.focus(group);
    } else if (action) {
      view?.control(action);
    } else if (select) {
      const d = DRILLS.find(d => d.id === select)!;
      highlight(d.group);
      choose(d);
    } else if (slot) {
      const medal = slot as NonNullable<TrainingProgress['featured']>;
      if (el.hasAttribute('data-locked')) {
        group = medal === 'Crown' ? first!.group : medal;
        view?.select(group);
        draw(false);
      } else {
        const scroll = find('.tg-case').scrollTop;
        progress.feature(medal);
        draw(true);
        find('.tg-case').scrollTop = scroll;
        find('[data-slot="'+slot+'"]').focus({preventScroll:true});
        game.audio.award();
      }
    } else if (tg === 'map' || tg === 'case') {
      if (selected) group = selected.group;
      draw(tg === 'case');
    } else if (tg === 'download') {
      const note = find('output');
      el.disabled = true;
      note.textContent = 'Drawing your card…';
      void downloadTrainingCard(progress, player).then(
        () => { note.textContent = 'PNG ready'; },
        () => { note.textContent = 'Could not save. Try again.'; }
      ).finally(() => { el.disabled = false; });
    } else if (tg === 'reset') {
      const share = find('.tg-share');
      share.innerHTML = `<strong>Erase all training progress, medals and titles?</strong>
        <button class="tg-plain" data-tg="case">Cancel</button>
        <button class="tg-erase" data-tg="confirm">Erase training</button>`;
      find('.tg-share [data-tg=case]').focus();
    } else if (tg === 'confirm') {
      if(!bankTrainingStitches()){
        find('.tg-share strong').textContent='Could not keep your armour rewards. Check storage before erasing training.';
        return;
      }
      progress.reset();
      honors = trainingHonors(progress);
      first = honors.sections[0];
      group = 'Basics';
      selected = undefined;
      draw(false);
      view?.control('home');
    }
  };
  draw(showCase);
  void import('../render/TrainingGrounds').then(({TrainingGrounds}) => {
    if (closed) return;
    view = new TrainingGrounds(game.gr,game.settings.data.reducedMotion,zone=>{
      game.audio.uiClick();
      enter(zone);
    });
    if (root.querySelector('.tg-map')) view.mount(find('.tg-map'),selected?.group ?? group);
  }).catch(fallback);
  return {
    frame(dt:number) {
      try { return view?.render(dt) ?? false; }
      catch(error) { fallback(error); return false; }
    },
    dispose() { closed=true; view?.dispose(); view=undefined; },
  };
}
