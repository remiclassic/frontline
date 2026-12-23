import { describe, expect, it } from 'vitest';
import { Career, DAILY_XP } from '../src/core/Career';
import { freshWorks } from '../src/core/Economy';
import { COMPANY, firstCamp } from '../src/core/Hearth';
import { newHunter } from '../src/core/Hunts';
import { inventory, missionBoard } from '../src/warcamp/CampSections';
import { Conversations, vendor } from '../src/warcamp/Conversations';
import { household } from '../src/warcamp/Household';

describe('Warcamp sections',()=>{
  it('follows each courier stop and only offers the reward after delivery',()=>{
    const post=new Conversations();
    for(const [index,place] of ['gate','market','motor','gate'].entries()){
      const board=missionBoard(post.dispatch,false,[]);
      expect(board).toContain(`data-camp="track:${place}"`);
      expect(board).toContain(`${index+1} / 4`);
      expect(board).not.toContain('data-camp="delivery"');
      post.begin(vendor(place));
      post.respond('post');
    }
    expect(missionBoard(post.dispatch,false,[])).toContain('data-camp="delivery"');
    expect(missionBoard(post.dispatch,true,[])).not.toContain('data-camp="delivery"');
  });

  it('shows the current daily objectives, progress and service record',()=>{
    const daily=new Career().dailies();
    daily[0].done=true;
    daily[0].prog=daily[0].goal;
    daily[1].prog=daily[1].goal/2;
    const board=missionBoard(undefined,true,daily);
    for(const q of daily)expect(board).toContain(q.text);
    expect(board).toContain('Complete');
    expect(board).toContain('width:50%');
    expect(board).toContain('+'+DAILY_XP+' XP');
    expect(board).toContain('data-camp="modal:stats"');
  });

  it('previews the largest known stacks and applies warehouse upgrades without changing storage',()=>{
    const hunter=newHunter();
    expect(inventory(hunter)).toContain('Gather supplies');
    hunter.works=freshWorks();
    hunter.works.buildings.warehouse=1;
    hunter.inventory={Timber:6,Stone:5,Fish:11,Copper:1,Hardwood:3,Unknown:4000};
    const before=structuredClone(hunter);
    const html=inventory(hunter);
    expect(html).toContain('75 per stack');
    expect(html).toContain('26 materials');
    expect(html.indexOf('Fish')).toBeLessThan(html.indexOf('Timber'));
    expect(html).not.toContain('Copper');
    expect(html).not.toContain('Unknown');
    for(const action of ['works:pack','works:gather','works:craft','modal:custom','hunts:forge'])
      expect(html).toContain(`data-camp="${action}"`);
    expect(hunter).toEqual(before);
  });

  it('summarizes recruitment and bond for the active roster',()=>{
    const camp=firstCamp();
    camp.active=[1];
    camp.members[1].recruited=true;
    camp.members[1].bond=25;
    const html=household(camp,true);
    expect(html).toContain(`1 / ${COMPANY.length} recruited`);
    expect(html).toContain('Bond 25 of 100');
    expect(html.indexOf('member:1')).toBeLessThan(html.indexOf('member:0'));
  });
});
