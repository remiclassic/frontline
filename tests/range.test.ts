import {afterEach,expect,it,vi} from 'vitest';
import {PerspectiveCamera,Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import {arsenal} from '../src/core/Arsenal';
import {Practice} from '../src/warcamp/Practice';
import {RangeBook,bonuses,relayLeg,type Stance} from '../src/warcamp/RangeBook';
import type {Walker} from '../src/warcamp/Walker';

let practice:Practice;
function setup(){
  const saves=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>saves.get(k)??null,setItem:(k:string,v:string)=>saves.set(k,v)});
  vi.stubGlobal('document',{body:{append(){}},createElement:()=>({
    style:{},dataset:{},classList:{contains:()=>false},querySelectorAll:()=>[],append(){},remove(){}
  })});
  const camera=new PerspectiveCamera();
  camera.position.set(-42,5.62,-7);
  const input={buttons:[false,false,false],btnPressed:[false]};
  const audio={switchWeapon(){},hit(){},shot(){},play(){},award(){}};
  const game={terrain:{heightAt:()=>4},col:{groundTop:()=>4},gr:{scene:new Scene(),camera},settings:{data:{reducedMotion:false}},audio,input,choice:{cls:'leader'}} as unknown as Game;
  const walker={x:-42,z:-7,item:'optic',first:false,rangePose:'standing' as Stance,rangeZoom:1,
    poseFirst(first:boolean){this.first=first;},teleport(){}};
  practice=new Practice(game,walker as unknown as Walker);
  const tag=()=>{
    input.btnPressed[0]=true;
    const status=practice.tick(.2);
    input.btnPressed[0]=false;
    return status;
  };
  return {walker,saves,tag,camera};
}
afterEach(()=>{practice?.dispose();vi.unstubAllGlobals()});

it('covers the entire collection, auto-swaps, persists stamps and restores the camp view',()=>{
  const {walker,tag,saves}=setup();
  practice.start('tour');
  const seen=new Set<string>();
  let status='';
  for(let i=0;i<98;i++){
    seen.add(walker.item);
    status=tag();
  }
  expect(status).toContain('98 / 98 complete');
  expect(seen).toEqual(new Set(arsenal.map(a=>a.id)));
  expect(new RangeBook().stamps).toEqual(seen);
  expect(saves.has('frontline.kit.v1.leader')).toBe(false);
  practice.stop();
  expect(walker.item).toBe('optic');
  expect(walker.first).toBe(false);
});

it('requires the correct crowned disc and pose on every relay leg',()=>{
  const {walker,tag,camera}=setup();
  practice.start('relay');
  tag();
  expect(tag()).toContain('crowned disc');
  let result='';
  for(let i=1;i<13;i++){
    const {item,stance}=relayLeg(i);
    expect(walker.item).toBe(item.id);
    const disc=practice['discs'][practice['marked']].face;
    camera.lookAt(disc.position.x,disc.position.y+4,disc.position.z+disc.scale.x*.2);
    if(i===1){
      expect(tag()).toContain('Switch to Wall mount');
      camera.lookAt(disc.position.x,disc.position.y+4,disc.position.z+disc.scale.x*.2);
    }
    if(walker.rangePose!==stance)practice.key(stance==='wall'||stance==='standing'&&walker.rangePose==='wall'?'KeyB':'KeyZ');
    expect(walker.rangePose).toBe(stance);
    result=tag();
  }
  expect(result).toContain('Personal best');
  expect(new RangeBook().relay).toBeGreaterThan(0);
});
it('lets players borrow gear without spending supplies or altering a kit',()=>{
  const {walker,tag,saves}=setup();
  practice.start('free','timber');
  expect(tag()).toContain('15 pts');
  practice.borrow('ironfang');
  practice.key('KeyB');
  expect(walker.rangePose).toBe('wall');
  expect(practice['wall'].visible).toBe(true);
  practice.key('KeyZ');
  expect(walker.rangePose).toBe('prone');
  expect(practice['wall'].visible).toBe(false);
  practice.key('KeyL');practice.key('KeyL');
  expect(practice['discs'][0].face.position.z).toBe(-30);
  practice.borrow('frostfang');
  practice.key('KeyF');
  practice.tick(120);
  expect(walker.rangeZoom).toBeGreaterThan(1);
  practice.stop();
  expect(walker.rangeZoom).toBe(1);
  expect(walker.rangePose).toBe('standing');
  expect([...saves.keys()]).toEqual(['frontline.range.v1']);
  expect(bonuses('prone',false,true)).toBe(25);
  expect(bonuses('wall',true,false)).toBe(30);
});
it('ends and retries target rush and keeps the previous record',()=>{
  const {tag}=setup();
  practice.start('range');
  expect(tag()).toContain('15 pts');
  expect(practice.tick(30)).toContain('Personal best');
  practice.key('KeyR');
  expect(practice.tick(.1)).toContain('0 pts');
  expect(practice.panel()).toContain('Best 15 pts');
});


it('Keep saves melee separately and preserves it and the specialist tool when changing primary or hunt gear',()=>{
  const {saves}=setup();
  const key='frontline.kit.v1.leader';
  saves.set(key,JSON.stringify('quartermaster'));
  practice.start('free','timber');
  expect(JSON.parse(saves.get(key)!)).toBe('quartermaster');
  practice.key('KeyK');
  expect(JSON.parse(saves.get(key)!)).toBe('quartermaster.carbine.ammo..timber');
  practice.borrow('silverclaw');
  practice.key('KeyK');
  expect(JSON.parse(saves.get(key)!)).toBe('quartermaster.carbine.ammo..timber');
  practice.borrow('ironfang');
  practice.key('KeyK');
  practice.borrow('stormwing');
  practice.key('KeyK');
  expect(JSON.parse(saves.get(key)!)).toBe('quartermaster.ironfang.ammo.stormwing.timber');
});

