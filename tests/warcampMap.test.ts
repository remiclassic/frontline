import { describe, expect, it } from 'vitest';
import { campMap } from '../src/warcamp/Guide';
import { PLACES, site } from '../src/warcamp/Places';
import { mapPosition, survey } from '../src/warcamp/CampMap';
import { CAMP_MAP } from '../src/warcamp/Settlement';

describe('Warcamp survey', () => {
  it('projects the settlement roads and station pins onto one north-up plan', () => {
    const html=campMap(0,27,0,'command');
    for(const road of CAMP_MAP.roads) expect(html).toContain('M'+road.map(p=>p.join(' ')).join('L'));
    for(const p of PLACES){
      expect(html).toContain(`style="${mapPosition(p.x,p.z)}"`);
      expect(html).toContain(`aria-label="${p.name}"`);
    }
    expect(mapPosition(0,0)).toBe('left:50%;top:50%');
    expect(mapPosition(55,-37)).toBe('left:100%;top:0%');
    expect(html).toContain('Grand War Table · 53 m');
  });

  it('pairs the selected pin and directory row with the same travel actions', () => {
    for(const p of PLACES){
      const html=campMap(p.x,p.z,p.yaw,p.id);
      expect(html.split(`data-camp="pin:${p.id}" class="sel" aria-pressed="true"`)).toHaveLength(3);
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
      expect(html).toContain(`data-camp="track:${p.id}"`);
      expect(html).toContain(`data-camp="go:${p.id}"`);
      expect(html).toContain('class="at-station"');
    }
  });

  it('keeps stations legible and indicates the player at the edge beyond camp', () => {
    const map=survey(116,-40,0,site('lodge'));
    expect(map.offMap).toBe(true);
    expect(map.player).toContain(mapPosition(51,-40/(116/51)));
    expect(campMap(116,-40,0,'unknown')).toContain('data-camp="go:command"');
  });
});
