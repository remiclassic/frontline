import {expect,test,vi} from 'vitest';
import * as T from 'three/webgpu';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {ArsenalVault,VAULT_RACKS,VAULT_SITE} from '../src/warcamp/ArsenalVault';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';
import {gatheringAt} from '../src/warcamp/GatherSites';

test('yard entrance, six reachable racks, lift and outside travel preserve the active actor',()=>{
  const {terrain,col}=world('warcamp',CAMP_MAP);
  const scene=new T.Scene();
  const g={terrain,gr:{scene,camera:new T.PerspectiveCamera()},settings:{data:{reducedMotion:false}},audio:{door:vi.fn()}} as unknown as Game;
  const {x,z}=VAULT_SITE,y=terrain.heightAt(x,z);
  expect(col.resolveCircle({x,z},.39,y,1.76,.4)).toBe(false);
  expect(gatheringAt(x,z)).toBeUndefined();
  const w={x,z,y,actor:{root:new T.Group()},teleport(x:number,z:number,yaw:number){
    w.leaveKeep?.();Object.assign(w,{x,z,yaw,y:w.keep?.floor(x,z,w.y)??terrain.heightAt(x,z)});
  }} as unknown as Walker;
  const vault=new ArsenalVault(g,w);
  expect(vault.near()).toBe(true);
  vault.enter();
  expect(vault.interior?.scene).toBe(w.actor.root.parent);
  expect(vault.action()).toBeUndefined();
  for(const [id,p] of Object.entries(VAULT_RACKS)){
    w.keep!.move(w,p.x-w.x,p.z-w.z);
    expect(vault.action()).toBe(id);
    expect(w.y).toBe(-24);
  }
  w.actor.root.removeFromParent();
  w.actor.root=new T.Group();
  vault.tick(.1,true);
  expect(w.actor.root.parent).toBe(vault.scene);
  vault.leave();
  expect(w.actor.root.parent).toBe(scene);
  expect(vault.near()).toBe(true);
  vault.enter();
  w.teleport(0,0,0);
  expect(w.keep).toBeUndefined();
  expect(vault.interior).toBeUndefined();
  vault.dispose();
  expect(scene.children).toEqual([w.actor.root]);
});
