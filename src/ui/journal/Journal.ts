import { fishingJournal } from './FishingJournal';
import type { Game } from '../../Game';
import './journal.css';
import { DRILLS } from '../../core/Training';
import { panelHeading } from '../PanelHeading';
import { warIcon, warIconGradient } from '../WarTableIcons';
import { binding, byId, chapters, keyToken, topics, type JournalTopic } from './Topics';
import { bookmarkKey, clips, controlMatches, journalSearch, readBookmarks } from './Index';

type Chapter = JournalTopic['section'] | 'saved' | 'current';
const escapeText = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const bookmark = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M5 3h14v18l-7-5-7 5z"/></svg>';
const lens = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
const icon = (name: string) => warIcon(name, 'journal-gold');
const drillFor: Record<string, string> = {
  movement: 'movement', 'combat-movement': 'movement', jumping: 'movement', traversal: 'river', objectives: 'capture', pack: 'fieldpack',
  orders: 'squad', rally: 'rally', spotting: 'recon', healing: 'casualty', evacuation: 'haven',
  outposts: 'outposts', defenses: 'outposts', restocking: 'outposts', driving: 'driving', aircrew: 'aircrew',
  seats: 'riders', transport: 'boat', recovery: 'ride-recovery', 'class-medic': 'medic', 'class-engineer': 'engineer',
  'class-support': 'logistics', 'class-scout': 'recon', 'class-crewman': 'crew', 'class-marksman': 'marksman',
};
const destinations: Record<string, [string, string]> = {
  'first-battle': ['training', 'Open Training'], training: ['training', 'Open Training'],
  keyboard: ['keys', 'Change key bindings'], camera: ['settings', 'Open Settings'],
  gamepad: ['settings', 'Open Settings'], touch: ['settings', 'Open Settings'],
  comfort: ['settings', 'Open Settings'], performance: ['settings', 'Open Settings'], sound: ['settings', 'Open Settings'],
  backups: ['about', 'About & saves'], 'custom-battle': ['battle', 'Custom Battle'],
  story: ['story', 'Story Mode'], operations: ['ops', 'Campaigns'], scenarios: ['scen', 'Scenarios'],
  career: ['stats', 'Service Record'],
};

function currentTopics(game: Game) {
  const m = game.match;
  if (!m || game.state === 'menu') return [];
  const first = m.opts.training ? 'training' : m.hunt ? 'hunts' : m.frontier ? 'frontier'
    : m.zombies ? 'mode-zombies' : 'mode-' + m.battle.mode;
  const ids = [
    first, game.storyField && 'story', m.player.vehicle && 'seats',
    'class-' + (game.state === 'deploy' ? game.choice.cls : m.player.cls),
    game.touch ? 'touch' : game.input.padActive ? 'gamepad' : 'keyboard',
    'objectives', 'combat-movement', 'deployment', 'healing', 'orders', 'abilities', 'pack',
  ];
  return ids.map(id => id && byId.get(id)).filter((t): t is JournalTopic => !!t);
}

function artwork(topic: JournalTopic) {
  const image = topic.image ?? chapters[topic.section][2];
  const cutout = /^(portraits|fleet)\//.test(image);
  return `<img class="${cutout ? 'fj-cutout' : ''}" src="./${image}" alt="" draggable="false">`;
}

/** One journal session. No simulation listeners, animations or videos outlive the modal. */
export function mountJournal(box: HTMLElement, game: Game) {
  const opener = document.activeElement;
  const binds = game.settings.data.binds;
  const touchCopy=(text:string)=>text
    .replace('Frontline is single-player.', 'Quick Play starts a solo battle.')
    .replace('Open the map with [KeyM] or tap the mini-map','Tap the mini-map')
    .replace('Press [KeyM] or tap the mini-map','Tap the mini-map')
    .replace('Open the tactical map with [KeyM] or the mini-map. Zoom with the wheel','Tap the mini-map. Zoom in')
    .replace('Open Quick access with [KeyQ] for shortcuts or Map with [KeyM]', 'Open Menu for shortcuts or tap the compass')
    .replace(/\[KeyM\]/g,'Map');
  const prose = (text: string) => escapeText(game.touch&&selected?.id!=='keyboard'?touchCopy(text):text).replace(keyToken, (_, fixed, key) =>
    '<kbd>' + escapeText(binding(key, fixed, binds)) + '</kbd>');
  const search = journalSearch(binds);
  const current = currentTopics(game);
  const sections = Object.keys(chapters) as Chapter[];
  if (current.length) sections.unshift('current');
  sections.push('saved');
  const name = (id: Chapter) => id === 'current' ? 'This battle' : id === 'saved' ? 'Bookmarks' : chapters[id][0];
  const emblem = (id: Chapter) => id === 'saved' ? bookmark : icon(id === 'current' ? 'training' : chapters[id][1]);
  let section: Chapter = sections[0];
  let saved = new Set<string>();
  try { saved = readBookmarks(localStorage.getItem(bookmarkKey)); } catch { /* In-memory only. */ }
  let results: JournalTopic[] = [];
  let selected: JournalTopic | undefined;
  const trail: { section: Chapter; query: string; topic: JournalTopic; scroll: number }[] = [];
  let autoplay = !game.settings.data.reducedMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact = matchMedia('(max-width: 559px), (max-width: 680px) and (orientation: portrait)');
  const events = new AbortController();
  const { signal } = events;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => box.querySelector<T>(selector)!;

  const filter = `<span class="fj-filter">${lens}<input type="search" aria-label="Search all journal topics"
    placeholder="Search all topics…" maxlength="100" autocomplete="off" spellcheck="false">
    <button data-fj="clear" aria-label="Clear search" hidden>${warIcon('close')}</button></span>`;
  box.innerHTML = panelHeading('journal', 'Field Journal', filter) + `
    <div class="fj-body">
      <svg width="0" height="0" aria-hidden="true" style="position:absolute">${warIconGradient('journal-gold')}</svg>
      <nav class="fj-chapters" aria-label="Chapters">
        <div class="fj-label">Chapters</div>
        ${sections.map(id => `<button data-chapter="${id}">${emblem(id)}${name(id)}${id === 'saved' ? '<small></small>' : ''}</button>`).join('')}
      </nav>
      <section class="fj-index" aria-label="Topics">
        <select aria-label="Chapter">${sections.map(id => `<option value="${id}">${name(id)}</option>`).join('')}</select>
        <div class="fj-count" role="status"></div>
        <div class="fj-list"></div>
      </section>
      <article class="fj-reader" aria-labelledby="fj-title" tabindex="0"></article>
    </div>`;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Field Journal');
  const body = find('.fj-body'), list = find('.fj-list'), reader = find('.fj-reader');
  const input = find<HTMLInputElement>('.fj-filter input'), select = find<HTMLSelectElement>('.fj-index select');
  const hasQuery = () => !!input.value.trim();
  const activeRow = () => list.querySelector<HTMLButtonElement>('[aria-current]');
  const showIndex = () => {
    reader.querySelector('video')?.pause();
    body.classList.remove('fj-reading');
    activeRow()?.focus({preventScroll:true});
    activeRow()?.scrollIntoView({block:'nearest'});
  };

  function actions(t: JournalTopic) {
    const dest = destinations[t.id];
    const drill = game.state === 'menu' && DRILLS.find(d => d.id === drillFor[t.id]);
    const link = dest && (game.state === 'menu' || ['keys','settings'].includes(dest[0]))
      ? `<button class="btn primary" data-act="${dest[0]}">${icon(dest[0] === 'settings' ? 'settings' : 'right')}${dest[1]}</button>`
      : drill ? `<button class="btn primary" data-act="drill" data-v="${drill.id}">${icon('training')}Practise · ${escapeText(drill.title)}</button>` : '';
    const related = t.related?.map(id => `<button data-related="${id}">${escapeText(byId.get(id)!.title)} ${icon('right')}</button>`).join('');
    return link + (related ? `<div class="fj-related"><div class="fj-label">See also</div>${related}</div>` : '');
  }

  function updateBookmark() {
    find('[data-chapter=saved] small').textContent = String(saved.size);
    const button = reader.querySelector<HTMLButtonElement>('[data-fj=save]');
    if (!button || !selected) return;
    const marked = saved.has(selected.id);
    button.setAttribute('aria-pressed', String(marked));
    button.title = marked ? 'Remove bookmark' : 'Bookmark this topic';
    button.setAttribute('aria-label', button.title);
  }

  function renderArticle(t: JournalTopic) {
    reader.querySelector('video')?.pause();
    const clip = clips[t.id];
    const matches = hasQuery() && t.controls ? controlMatches(t, input.value, binds) : [];
    const rows = t.controls && [...matches, ...t.controls.filter(row => !matches.includes(row))];
    const table = rows ? `<dl class="fj-controls">${rows.map(([label, value], index) =>
      `<div${index < matches.length ? ' class="fj-match"' : ''}><dt>${escapeText(label)}</dt><dd>${prose(value)}</dd></div>`).join('')}</dl>` : '';
    const media = clip ? `<video muted loop playsinline preload="none" aria-label="${clip[1]}" src="./journal/${clip[0]}.mp4"></video>
      <button class="fj-video" data-fj="clip"></button>` : '';
    const parent = trail.at(-1);
    reader.innerHTML = `<button class="fj-back${parent ? ' fj-parent' : ''}" data-fj="back">${icon('back')} ${parent ? escapeText(parent.topic.title) : hasQuery() ? 'Search results' : name(section)}</button>
      <div class="fj-art${clip ? ' fj-demo' : ''}">${artwork(t)}${media}
        <button data-fj="save">${bookmark}</button>
      </div>
      <div class="fj-copy">
        <h3 id="fj-title">${escapeText(t.title)}</h3>
        <p class="fj-intro">${prose(t.intro)}</p>
        ${t.id==='fishing-journal'?fishingJournal():''}
        <ol>${t.steps.map(step => `<li>${prose(step)}</li>`).join('')}</ol>
        ${table}
        ${t.tip ? `<aside><b>Field tip</b>${prose(t.tip)}</aside>` : ''}
        ${actions(t)}
      </div>`;
    reader.scrollTop = 0;
    updateBookmark();
    const video = reader.querySelector('video');
    if (video) {
      const button = find('.fj-video');
      const label = () => {
        button.innerHTML = video.paused ? icon('quick') + 'Play demo' : '<span aria-hidden="true">Ⅱ</span> Pause';
      };
      video.onplaying = () => { video.classList.add('fj-playing'); label(); };
      video.onpause = label;
      video.onerror = () => { video.remove(); button.remove(); };
      label();
      if (autoplay && reader.clientWidth) void video.play().catch(label);
    }
  }

  function choose(t: JournalTopic, open = false) {
    selected = t;
    body.classList.toggle('fj-reading', open);
    activeRow()?.removeAttribute('aria-current');
    list.querySelector(`[data-topic="${t.id}"]`)?.setAttribute('aria-current', 'page');
    renderArticle(t);
    if (open) {
      activeRow()?.scrollIntoView({block:'nearest'});
      reader.focus({preventScroll:true});
    }
  }

  function refresh(target?: JournalTopic) {
    const query = hasQuery();
    body.classList.remove('fj-reading');
    body.classList.toggle('fj-searching', query);
    find('[data-fj=clear]').hidden = !input.value;
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-chapter]')) {
      b.setAttribute('aria-pressed', String(!query && b.dataset.chapter === section));
    }
    select.value = section;
    results = query ? search(input.value) : section === 'current' ? current
      : section === 'saved' ? [...saved].map(id => byId.get(id)!) : topics.filter(t => t.section === section);
    find('.fj-count').innerHTML = `<span>${query ? 'Search results' : name(section)}</span><small>${results.length} ${results.length === 1 ? 'topic' : 'topics'}</small>`;
    list.scrollTop = 0;
    list.innerHTML = results.map(t => `<button data-topic="${t.id}"><span class="fj-thumbnail">${artwork(t)}${clips[t.id] ? '<i title="Video demo">'+icon('quick')+'</i>' : ''}</span>
      <span>${escapeText(t.title)}${query || section === 'saved' ? `<small>${name(t.section)}</small>` : ''}</span>${icon('right')}</button>`).join('');
    if (results.length) {
      choose(target ?? results[0], !!target);
    } else {
      selected = undefined;
      reader.querySelector('video')?.pause();
      reader.innerHTML = '<div class="fj-blank">'+icon('campaign')+'<h3 id="fj-title">'+(query ? 'No matching pages' : 'No bookmarks yet')+'</h3></div>';
      list.innerHTML = `<div class="fj-empty">${query ? 'No topics found. Try a shorter search like “jump” or “mech”.'
        : 'Choose the ribbon on a topic to keep it here.'}
        <button class="ghost" data-fj="reset">${query ? 'Clear search' : 'Browse topics'}</button></div>`;
    }
    updateBookmark();
  }

  function go(id: Chapter, target?: JournalTopic) {
    if (!target) trail.length = 0;
    input.value = '';
    section = id;
    refresh(target);
  }

  function toggleBookmark() {
    if (!selected) return;
    if (saved.has(selected.id)) saved.delete(selected.id);
    else saved.add(selected.id);
    if (section === 'saved' && !hasQuery()) {
      refresh();
      (activeRow() ?? find('[data-fj=reset]')).focus();
    } else updateBookmark();
    try { localStorage.setItem(bookmarkKey, JSON.stringify([...saved])); }
    catch { find('.fj-count').textContent = 'Storage unavailable · saved for this visit'; }
  }

  function previous() {
    const entry = trail.pop();
    if (!entry) return showIndex();
    section = entry.section;
    input.value = entry.query;
    refresh(entry.topic);
    reader.scrollTop = entry.scroll;
  }

  box.addEventListener('click', e => {
    const button = (e.target as HTMLElement).closest('button');
    if (!button || button.dataset.act) return;
    const {chapter, topic, related, fj} = button.dataset;
    game.audio.uiClick();
    if (chapter) go(chapter as Chapter);
    if (topic) {
      trail.length = 0;
      choose(byId.get(topic)!, true);
    }
    if (related && selected) {
      trail.push({ section, query:input.value, topic:selected, scroll:reader.scrollTop });
      const t = byId.get(related)!;
      go(t.section, t);
    }
    if (fj === 'back') previous();
    if (fj === 'clear' || fj === 'reset') {
      go(fj === 'reset' && !hasQuery() ? 'start' : section);
      input.focus();
    }
    if (fj === 'save') toggleBookmark();
    if (fj === 'clip') {
      const video = find<HTMLVideoElement>('video');
      autoplay = video.paused;
      if (autoplay) void video.play().catch(() => { button.textContent = 'Replay'; });
      else video.pause();
    }
  }, {signal});
  input.oninput = () => { trail.length = 0; refresh(); };
  select.onchange = () => go(select.value as Chapter);
  compact.addEventListener('change', () => {
    const video = reader.querySelector('video');
    if (!video) return;
    if (!reader.clientWidth) video.pause();
    else if (autoplay) void video.play().catch(() => {});
  }, {signal});
  function focusable() {
    return [...box.querySelectorAll<HTMLElement>('button,input,select,[tabindex="0"]')].filter(el => el.offsetWidth);
  }
  function back() {
    if (trail.length || compact.matches && body.classList.contains('fj-reading')) previous();
    else if (hasQuery()) { go(section); input.focus(); }
    else game.ui.closeModal();
  }
  box.addEventListener('keydown', event => {
    // Keep typing, arrows and the Space key out of the camp and match handlers.
    event.stopPropagation();
    if (event.isComposing) return;
    const key = event.key;
    if (key === 'Tab') {
      const items = focusable(), index = items.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey ? index === 0 : index === items.length - 1) {
        event.preventDefault();
        items[event.shiftKey ? items.length - 1 : 0].focus();
      }
    } else if (key === 'Escape' || key === 'F1') {
      event.preventDefault();
      if (!event.repeat) key === 'F1' ? game.ui.closeModal() : back();
    } else if (event.target === input && (key === 'Enter' || key === 'ArrowDown') && results.length) {
      event.preventDefault();
      if (key === 'Enter') { trail.length = 0; choose(results[0], true); }
      else list.querySelector('button')?.focus();
    } else if (list.contains(event.target as Node) && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      const index = [...list.children].indexOf(event.target as Element);
      const next = list.children[index + (key === 'ArrowDown' ? 1 : -1)];
      if (next instanceof HTMLElement) next.focus();
      else if (key === 'ArrowUp') input.focus();
    } else if (event.target !== input && key === '/') {
      event.preventDefault();
      input.focus();
    }
  }, {signal});
  refresh();
  (game.touch ? find('[data-act=close]') : input).focus({preventScroll:true});
  return {
    key(code: string) {
      if (code === 'Escape' || code === 'KeyC') back();
      else if (code === 'F1') game.ui.closeModal();
      else if (game.input.padActive) {
        const items = focusable(), index = items.indexOf(document.activeElement as HTMLElement);
        if (code === 'Space' || code === 'KeyE') items[index]?.click();
        if (['KeyW','KeyA','KeyS','KeyD'].includes(code)) {
          const step = code === 'KeyW' || code === 'KeyA' ? -1 : 1;
          items[(index + step + items.length) % items.length]?.focus();
        }
      }
    },
    dispose() {
      events.abort();
      reader.querySelector('video')?.pause();
      box.replaceChildren();
      for (const attr of ['role','aria-modal','aria-label']) box.removeAttribute(attr);
      if (opener instanceof HTMLElement && opener.offsetWidth) opener.focus({preventScroll:true});
    },
  };
}
