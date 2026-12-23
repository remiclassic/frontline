import { expect,it } from 'vitest';
import { ShotMotion } from '../src/render/viewmodel/ShotMotion';

it('delays pistol lift behind the initial shove and lets the hands settle',()=>{
  const shot=new ShotMotion();
  shot.fire();
  const sample=(age:number)=>shot.sample('pistol',age,.036*Math.exp(-17*age),1,1,1);
  sample(0);
  const {back,lift}=shot;
  sample(.02);
  expect(shot.back).toBeLessThan(back);
  expect(shot.lift).toBeGreaterThan(lift);
  sample(.13);
  expect(shot.back).toBeLessThan(0);
  sample(1);
  for(const value of [shot.back,shot.lift,shot.drift,shot.roll])expect(value).toBeCloseTo(0,6);
});

it('changes direction between shots and distinguishes stock travel from muzzle flip',()=>{
  const shot=new ShotMotion();
  shot.fire();
  shot.sample('smg',.02,.03,1,1,1);
  const {back,lift,drift}=shot;
  shot.sample('shotgun',.02,.03,1,1,1);
  expect(shot.back).toBeGreaterThan(back);
  shot.sample('pistol',.02,.03,1,1,1);
  expect(shot.lift).toBeGreaterThan(lift*2);
  shot.fire();
  shot.sample('smg',.02,.03,1,1,1);
  expect(shot.drift*drift).toBeLessThan(0);
});
