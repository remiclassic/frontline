import { afterEach, expect, it, vi } from 'vitest';
import { Box3, type Mesh, PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Game } from '../src/Game';
import { buildingBenefit, freshWorks } from '../src/core/Economy';
import { freshFrontier } from '../src/core/FrontierLedger';
import { firstCamp, projects, works } from '../src/core/Hearth';
import { newHunter } from '../src/core/Hunts';
import { BuildingPreview } from '../src/warcamp/BuildingPreview';
import { buildGuilds } from '../src/warcamp/GuildWorks';
import type { Homecoming } from '../src/warcamp/Homecoming';
import type { WorksView } from '../src/warcamp/WorksView';

afterEach(()=>vi.unstubAllGlobals());

function stage(){
  const camera=new PerspectiveCamera(68,16/9),data=firstCamp(),hunt=newHunter();
  const guild=hunt.works=freshWorks(),frontier=hunt.frontier=freshFrontier();
  guild.owned.push('rack');
  guild.vehicle='rack';
  guild.buildings.barracks=2;
  Object.assign(hunt.records.thornback,{attempts:1,wins:1,best:72});
  frontier.studies.razorbug={encounters:1,kills:1,regions:['forest']};
  frontier.trophy='razorbug';
  const setItem=vi.fn(),sync=vi.fn(),refresh=vi.fn();
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(hunt),setItem});
  const game={camp:{hearth:{data}},gr:{camera},terrain:{heightAt:()=>4}} as unknown as Game;
  const preview=new BuildingPreview(game,{refresh} as unknown as WorksView,{sync} as unknown as Homecoming);
  return {preview,data,guild,camera,setItem,sync,refresh,terrain:game.terrain};
}

it('compares guild tiers without changing the coach, company or purchased levels',()=>{
  const {preview,guild,setItem,refresh,sync}=stage();
  expect(preview.begin('barracks',false)).toBe(true);
  expect(preview.panel()).toContain('data-camp="showtier:2" aria-pressed="true"');
  preview.choose(0);
  expect(refresh.mock.lastCall![0].buildings.barracks).toBe(0);
  preview.close();
  expect(refresh.mock.lastCall![0]).toEqual({buildings:guild.buildings,vehicle:'rack'});
  preview.begin('smith',false);
  expect(preview.panel()).toContain(buildingBenefit('smith',1));
  preview.choose(2);
  expect(preview.panel()).toContain(buildingBenefit('smith',2));
  preview.close();
  expect(refresh.mock.lastCall![0].buildings.smith).toBe(0);
  expect(setItem).not.toHaveBeenCalled();
  expect(sync).not.toHaveBeenCalled();
});

it('keeps lodge trophies and restores the company when leaving a crown preview',()=>{
  const {preview,data,sync,refresh,setItem}=stage();
  for(const id of projects){
    preview.begin(id,true);
    preview.choose(2);
    expect(preview.panel()).toContain(works[id].gains[1]);
    expect(sync.mock.lastCall![0].levels[id]).toBe(2);
    expect(sync.mock.lastCall!.slice(1)).toEqual([['thornback'],'razorbug']);
    expect(data.levels[id]).toBe(0);
    preview.close();
    expect(sync.mock.lastCall).toEqual([data,['thornback'],'razorbug']);
  }
  expect(refresh).not.toHaveBeenCalled();
  expect(setItem).not.toHaveBeenCalled();
});

it('fits guild landmarks above the controls across rotation and restores the original camera',()=>{
  const {preview,camera,guild,terrain}=stage();
  for(const id of Object.keys(guild.buildings)){
    preview.begin(id,false);
    const moving:Mesh[]=[],points=buildGuilds({[id]:2},terrain,moving).pos,p=new Vector3();
    for(const part of moving){
      part.updateMatrix();
      const attribute=part.geometry.attributes.position;
      for(let i=0;i<attribute.count;i++)p.fromBufferAttribute(attribute,i).applyMatrix4(part.matrix).toArray(points,points.length);
      part.geometry.dispose();
    }
    camera.position.set(2,3,4);
    camera.lookAt(1,5,6);
    const rotation=camera.quaternion.clone();
    for(const [width,height,top] of [[1280,720,622],[844,390,310],[390,844,670]]){
      vi.stubGlobal('innerWidth',width);
      vi.stubGlobal('innerHeight',height);
      vi.stubGlobal('document',{getElementById:()=>({getBoundingClientRect:()=>({top})})});
      preview.frame();
      camera.updateMatrixWorld();
      const bounds=new Box3();
      for(let i=0;i<points.length;i+=3)bounds.expandByPoint(p.fromArray(points,i).project(camera));
      expect.soft(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x)),id+' width '+width).toBeLessThan(1);
      expect.soft(bounds.max.y,id+' top '+width).toBeLessThan(1);
      expect.soft((1-bounds.min.y)*height/2,id+' bottom '+width).toBeLessThan(top);
    }
    preview.close();
    expect(camera.position.toArray()).toEqual([2,3,4]);
    expect(camera.quaternion.equals(rotation)).toBe(true);
    expect(camera.fov).toBe(68);
    expect(camera.view?.enabled).toBeFalsy();
  }
});
