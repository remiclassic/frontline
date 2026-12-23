import { describe, expect, it } from 'vitest';
import { fieldBattle } from '../src/core/Battlefields';
import { MODES } from '../src/config';
import { MAPS } from '../src/world/maps';
import { site } from '../src/warcamp/Places';
import { campRail, campSection, warTable } from '../src/warcamp/WarTable';
import { hud } from '../src/warcamp/Guide';
import { emoteWheel } from '../src/warcamp/EmoteWheel';
import { SOCIAL_EMOTES } from '../src/warcamp/Emotes';
import { marchBrief, marchRole } from '../src/warcamp/MarchBrief';

const battle = fieldBattle('twinfang');
const pages = [0,1,2].map(i => warTable(battle,i,false));
const cards = (html:string) => [...html.matchAll(/class="wt-card" data-camp="([^"]+)"/g)].map(m => m[1]);

describe('Grand War Table', () => {
  it('offers one featured assault with three starting roles and a way back to the full table',()=>{
    expect(marchRole('engineer')).toBe('leader');
    const html=marchBrief(marchRole('medic'));
    expect(html.match(/data-camp="march-role:/g)).toHaveLength(3);
    expect(html).toContain('data-camp="march-role:medic" aria-pressed="true"');
    expect(html.match(/data-camp="march-play"/g)).toHaveLength(1);
    expect(html).toContain('data-camp="all-modes"');
    expect(html).toContain('data-camp="close"');
  });
  it('offers the current main and emotes on arrival, on foot and on touch screens',()=>{
    const table=warTable(battle,0,false,0,undefined,'engineer');
    expect(table).toContain('Rivet');
    expect(table).toContain('Change main');
    for(const html of [table,hud(false),hud(true)]){
      expect(html).toContain('data-camp="barracks"');
      expect(html).toContain('data-camp="emotes"');
    }
    const wheel=emoteWheel('dance','fox-flourish',{Digit1:'KeyU'},'keyboard',false);
    expect(wheel).toContain('<kbd>U</kbd>Wave');
    expect(wheel).toContain('data-camp="emote:idle">Stop');
    expect(wheel.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect([...wheel.matchAll(/class="wc-pose" data-camp="emote:(\w+)"/g)].map(m=>m[1])).toEqual(SOCIAL_EMOTES.map(e=>e.id));
    const touch=emoteWheel('idle','fox-flourish',{},'touch',true);
    expect(touch).not.toContain('<kbd>');
    expect(touch).toContain('data-camp="back">Back');
    expect(touch).toContain('Brush Flourish');
  });
  it('keeps one equipped signature in the shared hub and allows a playing signature to stop',()=>{
    const wheel=emoteWheel('rabbit-heart','rabbit-heart',{Digit9:'KeyJ'},'keyboard',false);
    expect(wheel.match(/data-camp="celebrate"/g)).toHaveLength(1);
    expect(wheel).toContain('class="wc-wheel-signature" data-camp="celebrate" aria-pressed="true"');
    expect(wheel).toContain('<kbd>J</kbd>');
    expect(wheel).toContain('Heart Hop');
    expect(wheel).toContain('data-camp="emote:idle">Stop');
    expect(wheel).toContain('data-camp="emote:celebrate"');
    const classic=emoteWheel('idle','wave',{},'pad',false);
    expect(classic).toContain('Royal wave');
    expect(classic).toContain('<kbd>X</kbd>');
    expect(classic).toContain('data-camp="back">Close');
  });
  it('uses the station dialogue, the live recommendation and the existing one-step play action', () => {
    const station = site('command');
    const low = fieldBattle('blackhammer',undefined,true);
    for(const match of [battle,low]) {
      const page = warTable(match,0,false);
      for(const label of [station.name,station.host,station.line])expect(page).toContain(label);
      expect(page).toContain(`${MAPS[match.map].name} · ${MODES[match.mode].name} · ${match.teamSize} v ${match.teamSize}`);
      expect(page.match(/data-camp="play"/g)).toHaveLength(1);
      expect(page).toContain('data-camp="march-menu"');
    }
  });

  it('keeps Grand Campaign featured and persistent story progress available on every page', () => {
    expect(pages[0]).toContain('Grand Campaign');
    expect(warTable(battle,0,false,0,'Continue ch. 06 · 5/16')).toContain('Continue ch. 06 · 5/16');
    expect(cards(pages[0])).toEqual(['mode:skyfall','modal:iron','modal:frontier','hunts:contracts',
      'mode:siege','mode:conquest','modal:realm','modal:battle']);
    for(const page of pages) {
      expect(page).toContain('class="wt-campaign" data-camp="modal:story"');
      expect(page).toContain('Explore camp');
      expect(page).toContain('data-camp="quick"');
      expect(page).toContain('data-camp="close"');
      expect(page).not.toContain('class="wt-rail"');
    }
    expect(warTable(battle,0,true)).toContain('Back (Esc)');
  });

  it('keeps a single set of seven destinations outside the replaceable panel', () => {
    const links = [...campRail().matchAll(/data-camp="nav:([^"]+)"[^>]*>.*?<\/svg>([^<]+)<\/button>/gs)];
    expect(links.map(m => [m[1], m[2]])).toEqual([
      ['hub','Hub'], ['board','Missions'], ['play','Play'], ['hearth','Company'],
      ['market','Inventory'], ['tailor','Customize'], ['map','Map'],
    ]);
    for (const touch of [false,true]) {
      const html = hud(touch);
      expect(html.match(/id="wc-rail"/g)).toHaveLength(1);
      expect(html).toMatch(/id="wc-shade"[^>]+role="dialog"[^>]*>\s*<nav .*?<\/nav>\s*<section id="wc-panel"/s);
    }
  });

  it('selects one destination for each carousel page, camp section and its detail screens', () => {
    expect([0,1,2].map(i => campSection('command',i))).toEqual(['play','play','play']);
    expect(campSection('quick')).toBe('hub');
    for (const id of ['board','hearth','market','tailor','map']) expect(campSection(id,1)).toBe(id);
    for (const id of ['companion','projects','archive']) expect(campSection(id,0)).toBe('hearth');
    for (const id of ['armory','barracks']) expect(campSection(id,0)).toBe('tailor');
    expect(campSection('talk',0)).toBeUndefined();
    expect(campSection('rangebook',0)).toBeUndefined();
  });

  it('wraps the three page controls and preserves the remaining war table routes', () => {
    const all = pages.flatMap(cards);
    expect(new Set(all).size).toBe(24);
    for(const action of ['modal:browse','modal:ops','modal:scen','modal:training','editor','social','modal:lists'])expect(all).toContain(action);
    pages.forEach((page,i) => {
      for(const tab of ['Featured','Play options','Around camp'])expect(page).toContain('>'+tab+'</button>');
      expect(page).toMatch(new RegExp(`class="wt-tab" data-camp="table:${i}"[^>]*aria-current="page"`));
      expect(page).toContain(`data-camp="table:${(i+2)%3}" aria-label="Previous page"`);
      expect(page).toContain(`data-camp="table:${(i+1)%3}" aria-label="Next page"`);
    });
  });
});
