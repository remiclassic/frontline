import { afterEach, describe, expect, it, vi } from 'vitest';
import * as T from 'three/webgpu';
import type { Game } from '../src/Game';
import type { Walker } from '../src/warcamp/Walker';
import { DEFAULT_MECH, MECH_COST } from '../src/core/Mechs';
import { fieldBattle } from '../src/core/Battlefields';
import { BAY, TRACK } from '../src/warcamp/Foundry';
import { FoundryView, trialPose } from '../src/warcamp/FoundryView';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { campMap, nearest } from '../src/warcamp/Guide';
import { site } from '../src/warcamp/Places';
import { campSection, warTable } from '../src/warcamp/WarTable';
import { world } from './harness';

function stage() {
  const camera=new T.PerspectiveCamera(72,16/9),scene=new T.Scene();
  const g={gr:{scene,camera},mech:{...DEFAULT_MECH},terrain:{heightAt:()=>4},audio:{play:vi.fn()},
    ui:{modalOpen:false},settings:{data:{binds:{Enter:'KeyN'},reducedMotion:false}}} as unknown as Game;
  return {g,camera,scene,view:new FoundryView(g)};
}
afterEach(()=>vi.unstubAllGlobals());

describe('Warcamp Mech Foundry',()=>{
  it('links the live foundry from every table page and the headquarters map',()=>{
    for(let page=0;page<3;page++)expect(warTable(fieldBattle('ironwood'),page,false)).toContain('data-camp="mechs"');
    expect(campSection('mechs',0)).toBe('play');
    const {view}=stage(),panel=view.panel();
    for(const action of ['modal:mech','modal:mechBattles','track:mechs','go:mechs','lens:0','lens:1','lens:2']){
      expect(panel).toContain(`data-camp="${action}"`);
    }
    expect(panel).toContain(String(MECH_COST));
    expect(panel).toContain('press <strong>N</strong>');
    expect(campMap(0,0,0,'mechs')).toContain('data-camp="go:mechs"');
  });

  it('leaves both viewing aprons walkable and blocks entry under the hoist and test lane',()=>{
    const {col}=world('warcamp',CAMP_MAP);
    const p=site('mechs');
    for(const [x,z] of [[p.x,p.z],[BAY.x,-20],[TRACK.x,-17]]){
      expect(nearest(x,z)).toBe(p);
      expect(col.resolveCircle({x,z},.34,4,1.76,.4)).toBe(false);
    }
    for(const {x,z} of [BAY,TRACK])expect(col.resolveCircle({x,z},.34,4,1.76,.4)).toBe(true);
    const road=CAMP_MAP.roads.find(path=>path[0][0]===31)!;
    for(let i=1;i<road.length&&road[i][0]<100;i++){
      const [x0,z0]=road[i-1],[x1,z1]=road[i];
      const steps=Math.ceil(Math.hypot(x1-x0,z1-z0)*4);
      for(let j=0;j<=steps;j++){
        const x=x0+(x1-x0)*j/steps,z=z0+(z1-z0)*j/steps;
        expect(col.resolveCircle({x,z},.39,4,1.76,.4),`East bridge path at ${x}, ${z}`).toBe(false);
      }
    }
  });

  it('walks end to end without sliding through the turn or snapping across the loop boundary',()=>{
    const dt=1/60;
    let a=trialPose(0);
    for(let i=1;i<=600;i++){
      const b=trialPose(i*dt);
      expect(Math.abs(b.z-TRACK.z)).toBeLessThanOrEqual(TRACK.travel+1e-6);
      expect(Math.abs(Math.sin(a.yaw)-Math.sin(b.yaw))).toBeLessThan(.06);
      if(Math.abs(b.z-a.z)>.0001)expect(Math.abs((b.z-a.z)/dt+a.speed*Math.cos(a.yaw))).toBeLessThan(.04);
      a=b;
    }
    expect(a).toEqual(trialPose(0));
    expect(trialPose(4).z).toBeCloseTo(TRACK.z+TRACK.travel);
    expect(trialPose(9).z).toBeCloseTo(TRACK.z-TRACK.travel);
  });

  it('builds only in sight, seats the hull, updates equipped parts and releases both walkers',()=>{
    const {g,view,scene,camera}=stage();
    view.tick(.05);
    expect(scene.children).toHaveLength(0);
    camera.position.set(39,6,-12);
    camera.lookAt(BAY.x,8,BAY.z);
    view.tick(.05);
    const yard=scene.getObjectByName('Mech Foundry')!;
    const first=yard.getObjectByName('Mech · assault')!,body=first.getObjectByName('Carriage')!;
    const y=body.position.y;
    const spare=yard.getObjectByName('Mech · scout')!,z=spare.position.z;
    for(let i=0;i<74;i++)view.tick(.05);
    expect(y-body.position.y).toBeGreaterThan(.9);
    expect(spare.position.z).not.toBeCloseTo(z);
    expect(g.audio.play).toHaveBeenCalledWith('clack','amb',...Array(7).fill(expect.any(Number)));
    g.mech.frame='siege';
    view.tick(.05);
    expect(first.parent).toBeNull();
    expect(yard.getObjectByName('Mech · siege')?.position.x).toBe(BAY.x);
    camera.lookAt(39,6,27);
    view.tick(.05);
    expect(yard.visible).toBe(false);
    view.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('sends the personal frame to stride trials and releases the camera on close',()=>{
    vi.stubGlobal('innerWidth',1280);
    vi.stubGlobal('innerHeight',720);
    vi.stubGlobal('matchMedia',()=>({matches:false}));
    const {g,view,scene,camera}=stage();
    const label={textContent:''},w={visible:true,tick:vi.fn()} as unknown as Walker;
    const panel={querySelectorAll:()=>[],querySelector:()=>label,
      getBoundingClientRect:()=>({right:512,top:12})} as unknown as HTMLElement;
    view.choose(2,panel,w);
    view.tick(.05);
    expect(w.visible).toBe(false);
    expect(camera.view?.enabled).toBe(true);
    expect(scene.getObjectByName('Mech · assault')?.position.x).toBe(TRACK.x);
    expect(label.textContent).toContain('pass');
    g.gr.previewLayer={} as NonNullable<typeof g.gr.previewLayer>;
    view.tick(.05);
    expect(scene.getObjectByName('Mech Foundry')?.visible).toBe(false);
    g.gr.previewLayer=undefined;
    view.tick(.05);
    expect(scene.getObjectByName('Mech Foundry')?.visible).toBe(true);
    view.close(w);
    expect(camera.view?.enabled).toBe(false);
    expect(w.visible).toBe(true);
    view.dispose();
  });
});
