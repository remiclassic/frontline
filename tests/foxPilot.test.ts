import {describe,expect,it} from 'vitest';
import * as T from 'three/webgpu';
import {sculpt,METAL} from '../src/dev/FoxSculpt';
import {CEL_PRESETS,DEFAULT_CEL_PRESET} from '../src/render/CelPresets';
import {INK_PROFILES} from '../src/render/IllustratedInk';

function wedge(){
  const g=new T.BufferGeometry();
  const positions=[0,0,0,.1,0,0,0,.1,0, 0,0,0,0,.1,0,-.08,0,.06];
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(Array(6).fill([.55,.18,.04]).flat(),3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,1,1,0],2));
  g.computeVertexNormals();return g;
}
describe('Fox pilot',()=>{
  it('leaves approved profiles and the V7 default intact',()=>{
    expect(DEFAULT_CEL_PRESET).toBe('ink-v7');
    expect(CEL_PRESETS[DEFAULT_CEL_PRESET]).toMatchObject({bands:4,softness:.027,opacity:.97});
    expect(INK_PROFILES[DEFAULT_CEL_PRESET].weapon).toBe(3.8);
  });
  it('smooths co-located fur corners without welding UVs or mutating the source',()=>{
    const g=wedge(),copy=sculpt(g,'tail',false,true);
    expect(copy.attributes.normal.getX(0)).toBeGreaterThan(.1);
    expect(g.attributes.normal.getX(0)).toBe(0);
    expect(copy.attributes.uv.array).toEqual(g.attributes.uv.array);
    expect(copy.attributes.position.array).toEqual(g.attributes.position.array);
    expect(g.hasAttribute('pilotPaint')).toBe(false);
  });
  it('keeps metal hard after a dye and leaves skinning intact',()=>{
    const g=wedge();
    g.setAttribute('finish',new T.Float32BufferAttribute(Array(6).fill([-.406,1]).flat(),2));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(24),4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(Array(6).fill([1,0,0,0]).flat(),4));
    const copy=sculpt(g,'knee',true,true);
    expect(copy.attributes.pilotPaint.getX(0)).toBe(METAL);
    for(const key of ['normal','skinWeight','skinIndex'])expect(copy.attributes[key].array).toEqual(g.attributes[key].array);
  });
  it('preserves the padded jaw stream and finite attributes',()=>{
    const g=wedge();
    const p=new Float32Array(2048*3);p.set(g.attributes.position.array);
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setDrawRange(0,6);
    g.morphAttributes.position=[new T.BufferAttribute(p.slice(),3)];
    const copy=sculpt(g,'head',true,true);
    expect(copy.drawRange.count).toBe(6);
    expect(copy.morphAttributes.position[0].count).toBe(2048);
    expect(copy.attributes.normal.count).toBe(6);
    for(const attr of Object.values(copy.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
  });
  it('adds curvature only to eligible rigid pieces',()=>{
    const g=wedge(),copy=sculpt(g,'ear',true,true);
    expect(copy.attributes.position.count).toBeGreaterThan(6);
    for(const attr of Object.values(copy.attributes))expect(attr.count).toEqual(copy.attributes.position.count);
    expect(sculpt(g,'boot',true,true).attributes.position.count).toBe(6);
  });
});
