import {describe, expect, it, vi} from 'vitest';
import {PerspectiveCamera} from 'three/webgpu';
import type {Game} from '../src/Game';
import {firstConquest, fitsMode} from '../src/core/Battlefields';
import {aimHelp} from '../src/core/Bindings';
import {DEFAULT_LOOK} from '../src/core/Career';
import {isCaptainEntry} from '../src/core/CaptainRoster';
import {defaults, features, proportions, species} from '../src/core/Captain';
import {captainFrame} from '../src/warcamp/CaptainFrame';
import {Turntable} from '../src/warcamp/Turntable';
import {MAPS} from '../src/world/maps';

describe('First visit to Warcamp', () => {
  it('keeps phone registration and direct activity links separate', () => {
    expect(isCaptainEntry(new URLSearchParams('mobile=1&webgl'))).toBe(true);
    expect(isCaptainEntry(new URLSearchParams('mobile=1&training'))).toBe(false);
    expect(isCaptainEntry(new URLSearchParams('camp&gpu&notouch'))).toBe(false);
  });

  it.each([false,true])('offers casual Conquest on a supported field (low = %s)', low => {
    const battle = firstConquest(low);
    expect(battle).toMatchObject({difficulty:'casual',mode:'conquest'});
    expect(fitsMode(MAPS[battle.map],battle.mode)).toBe(true);
    if(low) expect(battle.teamSize).toBeLessThanOrEqual(8);
  });

  it('teaches the active controls and the selected aim behaviour', () => {
    expect(aimHelp(false,false,false)).toContain('Hold right mouse');
    expect(aimHelp(false,false,true)).toContain('Press right mouse');
    expect(aimHelp(false,true,false)).toMatch(/Hold LT.*RT/);
    expect(aimHelp(true,false,false)).toMatch(/Tap Aim.*Fire/);
  });

  it('keeps the plinth and full-body lens fixed across all species and heights', () => {
    const base = captainFrame('fox', 1);
    for(const id of species){
      const neutral = captainFrame(id, 1);
      for(const height of features.height){
        const stature = proportions({...defaults,species:id,height}).height;
        const frame = captainFrame(id, stature);
        expect(frame).toMatchObject({floor:base.floor,width:base.width,height:base.height,scale:neutral.scale});
        expect(frame.focusY - frame.floor).toBeCloseTo((neutral.focusY - neutral.floor)*stature);
        expect(frame.focusY).toBeLessThan(frame.height/2);
      }
    }
  });

  it('preserves the rotation axis and close-up across animated coat changes', () => {
    const game={gr:{camera:new PerspectiveCamera()},settings:{data:{reducedMotion:false}}} as Game;
    vi.stubGlobal('document',{createElement:()=>({width:1,height:1})});
    const captain={...defaults,name:'Juniper'};
    let stage:Turntable|undefined;
    try{
      stage=new Turntable(game,{register:true,cls:'leader',look:DEFAULT_LOOK,captain});
      stage.zoom(true);
      stage.yaw=2.3;
      const focus=stage['focusY'], scale=stage['model'].scale.y;
      for(const coat of ['cream','copper','silver'] as const){
        stage['pose'](.05);
        stage.changeCaptain({...captain,coat},DEFAULT_LOOK);
        expect(stage['rig']!.root.position.toArray()).toEqual([0,0,0]);
        expect(stage['model'].scale.y).toBe(scale);
        expect(stage['focusY']).toBe(focus);
        expect(stage['closeup']).toBe(true);
        expect(stage.yaw).toBe(2.3);
      }
    }finally{stage?.dispose();vi.unstubAllGlobals();}
  });
});
