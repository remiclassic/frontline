import {describe,expect,it} from 'vitest';
import * as T from 'three/webgpu';
import {atlasUV,uvGuide} from '../src/dev/FoxAtlas';
import {portrait} from '../src/dev/FoxPortrait';
import {FoxBrush} from '../src/dev/FoxBrush';
import {heroGeometry,Speech} from '../src/dev/FoxHero';
import {tailJoint} from '../src/render/creatures/Tails';

function check(g:T.BufferGeometry){
  const uv=g.attributes.uv;
  expect(uv.count).toBe(g.attributes.position.count);
  expect(uv.array.every(x=>x>0&&x<1)).toBe(true);
}
describe('V8.6 UV atlas',()=>{
  it('keeps gutters around the double-width face and trim sheets',()=>{
    expect(atlasUV(0,1,1)).toEqual([1008/2048,1-496/2048]);
    expect(atlasUV(15,1,1)).toEqual([2032/2048,16/2048]);
  });
  it.each([1,2,3,4])('preserves baseline indices and paint through motion at G%i',level=>{
    const head=portrait('head',level,true,1,true,2,true);
    const original=portrait('head',level,true,1,true,2);
    expect(original.hasAttribute('uv')).toBe(false);
    expect(head.index!.array).toEqual(original.index!.array);
    expect(head.attributes.position.array).toEqual(original.attributes.position.array);
    check(head);
    expect(new Speech(head).update(.8).attributes.uv).toBe(head.attributes.uv);
    const tail=new FoxBrush(level,undefined,undefined,true,true,true,2,true);
    const rest=tail.mesh.attributes.uv.array.slice();
    const a=new T.Object3D(),b=new T.Object3D();
    a.position.set(...tailJoint('fox',0));b.position.set(...tailJoint('fox',1));
    a.rotation.x=.38;b.rotation.y=-.7;
    check(tail.pose(a,b));
    expect(tail.mesh.attributes.uv.array).toEqual(rest);
    expect(uvGuide([tail.mesh])).not.toMatch(/NaN|undefined/);
  });
  it('preserves painted coordinates on both sides of the toe hinge',()=>{
    const src=new T.BoxGeometry().toNonIndexed();
    src.clearGroups();src.deleteAttribute('uv');src.setAttribute('color',src.attributes.normal.clone());
    for(const toe of [true,false])check(heroGeometry(src,'boot',4,true,true,true,true,true,-.11102,toe,2,true));
  });
});
