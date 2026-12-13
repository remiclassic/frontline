import { describe, expect, it } from 'vitest';
import { fieldBattle } from '../src/core/Battlefields';
import { MODES } from '../src/config';
import { MAPS } from '../src/world/maps';
import { site } from '../src/warcamp/Places';
import { warTable } from '../src/warcamp/WarTable';

const battle = fieldBattle('twinfang');
const pages = [0,1,2].map(i => warTable(battle,i,false));
const cards = (html:string) => [...html.matchAll(/class="wt-card" data-camp="([^"]+)"/g)].map(m => m[1]);

describe('Grand War Table', () => {
  it('uses the station dialogue, the live recommendation and the existing one-step play action', () => {
    const station = site('command');
    const low = fieldBattle('blackhammer',undefined,true);
    for(const match of [battle,low]) {
      const page = warTable(match,0,false);
      for(const label of [station.name,station.host,station.line])expect(page).toContain(label);
      expect(page).toContain(`${MAPS[match.map].name} · ${MODES[match.mode].name} · ${match.teamSize} v ${match.teamSize}`);
      expect(page.match(/data-camp="play"/g)).toHaveLength(2);
    }
  });

  it('exposes featured modes directly and keeps the campaign banner available on every page', () => {
    expect(cards(pages[0])).toEqual(['mode:skyfall','modal:iron','modal:frontier','hunts:contracts',
      'mode:siege','mode:conquest','modal:realm','modal:battle']);
    for(const page of pages) {
      expect(page).toContain('class="wt-campaign" data-camp="modal:realm"');
      expect(page).toContain('Explore camp');
      for(const action of ['board','hearth','market','tailor','map','quick'])expect(page).toContain(`data-camp="${action}"`);
    }
    expect(warTable(battle,0,true)).toContain('Back (Esc)');
  });

  it('wraps the three page controls and preserves the remaining war table routes', () => {
    const all = pages.flatMap(cards);
    expect(new Set(all).size).toBe(24);
    for(const action of ['modal:browse','modal:ops','modal:scen','modal:training','editor','social','modal:lists'])expect(all).toContain(action);
    pages.forEach((page,i) => {
      expect(page).toContain(`data-camp="table:${(i+2)%3}" aria-label="Previous page"`);
      expect(page).toContain(`data-camp="table:${(i+1)%3}" aria-label="Next page"`);
    });
  });
});
