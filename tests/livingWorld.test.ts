import { afterEach, expect, test } from 'vitest';
import { CelStyle, DEFAULT_CEL_PRESET, celStyle } from '../src/render/CelPresets';
import { isV5Colour, isV5Depth, usesInkMask } from '../src/render/InkDepthProfile';
import { lab, living, tuning, isV7 } from '../src/render/LivingWorld';
import { SceneryBatch } from '../src/render/SceneryBatch';
import { streetTags } from '../src/render/StreetDetail';
import { FootShadows } from '../src/render/FootShadows';

const setup = (style: CelStyle, reduced=false) =>
  living.configure(style, tuning(isV7(style) ? style : 'ink-v7'), 'high', reduced, false);
afterEach(()=>setup('ink-v6'));

test('the release baseline and all experimental profiles use the coverage compositor',()=>{
  expect(DEFAULT_CEL_PRESET).toBe('ink-v7');
  expect(lab).toBe(false);
  for(const name of ['ink-v6','ink-v7','ink-v7-living','ink-v7-polish','ink-v7-mobile']) {
    const style=celStyle(name)!;
    expect(style).toBe(name);
    expect(usesInkMask(style) && isV5Depth(style) && isV5Colour(style)).toBe(true);
  }
});

test('returning to baseline clears all V7 light and motion overrides',()=>{
  setup('ink-v7');
  living.update(.1,1);
  expect(living.windAt(1,3)).not.toBe(living.windAt(13,3));
  setup('ink-v6');
  expect([living.enabled.value,living.aa.value,living.detail.value,living.particles,living.cape,
    living.windAt(1,3),living.fadeRange.value,living.activity,living.secondary]).toEqual(Array(9).fill(0));
  expect([living.contact.value,living.ao.value,living.rim.value]).toEqual([1,1,1]);
});

test('reduced motion and polish only do not advance procedural movement',()=>{
  for (const style of ['ink-v7','ink-v7-polish'] as const) {
    setup(style,style==='ink-v7');
    const start=living.clock.value;
    living.update(1/30,1.4);
    expect(living.clock.value).toBe(start);
    expect(living.aa.value).toBeGreaterThan(0);
    expect(living.particles+living.secondary+living.activity+living.cape).toBe(0);
  }
});

test('mobile caps and finite lab imports protect the render budget',()=>{
  const s=tuning('ink-v7',{aa:Infinity,range:900,particles:50,contact:-1,banners:0});
  expect(s.aa).toBe(1.45);
  expect(s.contact).toBe(0);
  living.configure('ink-v7',s,'low',false,true);
  expect(living.range.value).toBe(22);
  expect(living.particles).toBeLessThan(.2);
  expect(living.rim.value).toBe(0);
  expect(living.banners.value).toBe(0);
});

test('isolating the ambient layers leaves other controls and profile defaults intact',()=>{
  const off=tuning('ink-v7',{wind:0, proximity:0, activity:0, particles:0, ao:0});
  living.configure('ink-v7',off,'high',false,false);
  living.update(.1,1.4);
  expect([living.windAt(2,4),living.proximity,living.activity,living.particles,living.ao.value]).toEqual([0,0,0,0,0]);
  expect(living.aa.value).toBeGreaterThan(0);
  expect(living.detail.value).toBeGreaterThan(0);
  setup('ink-v7');
  expect(living.windAt(2,4)).toBeGreaterThan(0);
  expect(living.proximity).toBeGreaterThan(0);
  expect(living.ao.value).toBe(1);
});

test('wheel contacts respect remaining space in the shared foot shadow pool',()=>{
  const shadows=new FootShadows(1);
  try {
    const capacity=shadows.mesh.instanceMatrix.count;
    shadows.wheel(0,0,0,0,0);
    shadows.finish();
    expect(shadows.mesh.visible).toBe(false);
    shadows.mesh.count=capacity-1;
    shadows.wheel(1,2,3,0,1);
    shadows.wheel(4,5,6,0,1);
    shadows.finish();
    expect(shadows.mesh.visible).toBe(true);
    expect(shadows.mesh.count).toBe(capacity);
    expect(shadows.mesh.instanceMatrix.array[capacity*16-4]).toBe(1);
  } finally { shadows.dispose(); }
});

test('LOD reordering retains the per-vertex animation and paver weights',()=>{
  const a=new SceneryBatch(), labels:number[]=[];
  for(let i=0;i<40;i++){
    const begin=a.vertexCount;
    const side = i%2 ? .15 : 2;
    a.box(i*5,0,0,side,side,side,0xffffff);
    for(let j=begin;j<a.vertexCount;j++)labels[j]=i;
  }
  streetTags.set(a,labels);
  const geo=a.build(), {position,streetDetail}=geo.attributes;
  expect(streetDetail.count).toBe(position.count);
  for(let i=0;i<position.count;i++)expect(streetDetail.getX(i)).toBe(Math.round(position.getX(i)/5)||0);
  geo.dispose();
});
