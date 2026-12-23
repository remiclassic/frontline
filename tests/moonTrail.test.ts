import {test,expect} from 'vitest';
import {Scene} from 'three/webgpu';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {MoonTrail,LANTERN_SITE,MOON_SITE} from '../src/warcamp/MoonTrail';
import {gatheringAt} from '../src/warcamp/GatherSites';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';

test('the lantern and willow are reachable and the player can catch up after a reload',()=>{
  const {terrain,col}=world('warcamp',CAMP_MAP);
  for(const {x,z} of [LANTERN_SITE,MOON_SITE]){
    for(const dz of [0,1.4]){
      expect(col.resolveCircle({x,z:z+dz},.39,terrain.heightAt(x,z+dz),1.76,.4)).toBe(false);
      expect(gatheringAt(x,z+dz)).toBeUndefined();
    }
  }
  const scene=new Scene();
  const game={terrain,gr:{scene},settings:{data:{reducedMotion:false}}} as unknown as Game;
  const w={...LANTERN_SITE,y:terrain.heightAt(LANTERN_SITE.x,LANTERN_SITE.z)} as Walker;
  const trail=new MoonTrail(game,w);
  trail.tick(0,'hidden',false);
  expect(trail.action()).toBeUndefined();
  trail.tick(0,'hidden',true);
  expect(trail.action()).toBe('read');
  trail.tick(.1,'read',true);
  expect(trail.action()).toBe('follow');
  trail.tick(.1,'followed',true);
  expect(trail.action()).toBeUndefined();
  for(let i=0;i<90;i++)trail.tick(1/30,'followed',true);
  expect(trail.guidePosition.z-w.z).toBeCloseTo(3.43,1);
  for(let i=0;i<320;i++){
    w.z+=.1;
    trail.tick(1/30,'followed',true);
    const {x,z}=trail.guidePosition;
    expect(z).toBeGreaterThanOrEqual(w.z);
    expect(col.resolveCircle({x,z},.15,terrain.heightAt(x,z)+1.7,.25,.05),'guide at '+x+', '+z).toBe(false);
  }
  trail.dispose();
  Object.assign(w,MOON_SITE,{y:terrain.heightAt(MOON_SITE.x,MOON_SITE.z)});
  const resume=new MoonTrail(game,w);
  game.settings.data.reducedMotion=true;
  resume.tick(0,'followed',true);
  expect(resume.action()).toBe('meet');
  resume.tick(0,'found',true);
  expect(resume.action()).toBeUndefined();
  Object.assign(w,LANTERN_SITE,{y:terrain.heightAt(LANTERN_SITE.x,LANTERN_SITE.z)});
  expect(resume.action()).toBe('recall');
  resume.dispose();
  expect(scene.children).toHaveLength(0);
});
