import { expect, test, vi } from 'vitest';
import { Scene } from 'three/webgpu';
import { world } from './harness';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { CampProps, DIG_SITE, POT_SITE } from '../src/warcamp/CampProps';
import { gatheringAt } from '../src/warcamp/GatherSites';
import type { Walker } from '../src/warcamp/Walker';
import type { Game } from '../src/Game';

test('the pot and cache are walkable, separate from gathering, and respond in sequence',()=>{
  const {terrain,col}=world('warcamp',CAMP_MAP);
  for(const {x,z} of [POT_SITE,DIG_SITE]){
    expect(col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4)).toBe(false);
    expect(gatheringAt(x,z)).toBeUndefined();
  }
  const scene=new Scene(),audio={glass:vi.fn(),smash:vi.fn()};
  const game={terrain,col,gr:{scene},audio} as unknown as Game;
  const w={...POT_SITE,y:terrain.heightAt(POT_SITE.x,POT_SITE.z),yaw:-Math.PI/2,pitch:0} as Walker;
  const props=new CampProps(game,w);
  props.tick(0,'pot',false);
  expect(props.action()).toBeUndefined();
  props.tick(0,'pot');
  expect(props.interact()).toBe('pickup');
  expect(props.interact()).toBe('throw');
  expect(props.action()).toBeUndefined();
  for(let i=0;i<90;i++) props.tick(1/60,'pot');
  expect(audio.glass).toHaveBeenCalledOnce();
  w.x+=1;
  expect(props.interact()).toBe('key');
  props.tick(0,'dig');
  expect(props.action()).toBeUndefined();
  Object.assign(w,DIG_SITE,{y:terrain.heightAt(DIG_SITE.x,DIG_SITE.z)});
  expect(props.interact()).toBe('dig');
  props.tick(.2,'done');
  expect(props.action()).toBeUndefined();
  props.dispose();
  expect(scene.children).toHaveLength(0);
});

