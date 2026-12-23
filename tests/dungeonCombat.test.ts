import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { angleDiff, clamp, mulberry32 } from '../src/core/math';
import { newProfile } from '../src/loot/Store';
import { DungeonPlayer } from '../src/player/DungeonPlayer';
import type { WakeInput } from '../src/sim/Blackwake';
import { Expedition } from './blackwakeDriver';
import { setActiveMap } from '../src/world/Layout';
import { CAMP_MAP } from '../src/warcamp/Settlement';

beforeEach(()=>{
  setActiveMap(CAMP_MAP);
  vi.stubGlobal('window',new EventTarget());
  vi.stubGlobal('document',new EventTarget());
  vi.spyOn(Math,'random').mockImplementation(mulberry32(4701));
});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks()});

/** Convert the same room route and dodge decisions into stick coordinates,
 * mouse deltas and key presses. The match owns motion, kit and hit tests. */
class NativeExpedition extends Expedition {
  readonly camera=new PerspectiveCamera(78,16/9,.03,800);
  readonly settings=new Settings();
  readonly input=new Input({} as HTMLElement);
  readonly player:DungeonPlayer;
  reloads=0;
  dodges=0;
  hits=0;
  support=0;
  constructor(difficulty:'normal'|'veteran',cls:'rifleman'|'marksman',thirdPerson:boolean,touch=false,berth:'mole'|'alongside'|'beacon'='alongside'){
    super({difficulty,cls,medic:false,route:berth==='mole'?undefined:berth,first:'porter'});
    this.input.fakeLock=!touch;
    this.input.touchLock=this.input.touchMode=touch;
    this.settings.data.touchAutoAbilities=false;
    this.settings.data.thirdPerson=thirdPerson;
    this.player=new DungeonPlayer(this.r,this.input,this.settings,this.camera,newProfile('dungeon'));
  }
  protected override play(action:WakeInput,dt:number){
    const {input,player,settings,r}=this,{pc,match}=player,p=match.player;
    const key=(k:string,pressed?:boolean)=>pressed?input.press(k):input.release(k);
    const yaw=action.yaw??0,pitch=action.pitch??0;
    const sens=.0021*settings.data.sens/(1+pc.ads*(p.slot.def.zoom-1));
    input.addLook(-clamp(angleDiff(pc.yaw,yaw),-.23,.23)/sens,-clamp(pitch-pc.pitch,-.12,.12)/sens);
    const x=Math.cos(yaw),z=Math.sin(yaw);
    input.moveX=x*action.x-z*action.z;
    input.moveY=-z*action.x-x*action.z;
    key('KeyE',action.use);
    key('Digit2',!r.reserve&&!r.ammo);
    key('Digit1',r.reserve+r.ammo>0&&p.cur!==0);
    key('KeyR',!p.slot.ammo||p.slot.ammo<p.slot.def.mag*.5&&!action.attack);
    key('Space',action.jump);
    key('ShiftLeft',action.sprint);
    if(action.dodge)input.queueDodge(input.moveX,input.moveY);
    const sight=!!action.ads;
    input.setButton(2,input.touchMode?sight!==pc.aimOn&&!input.buttons[2]:sight);
    input.setButton(0,action.attack&&(p.slot.def.auto||!input.buttons[0]));
    const hp=r.hero.hp+r.shield,oldZone=r.zone,before=p.reloadT,ally=r.allyStats;
    player.step(dt);
    this.camera.updateMatrixWorld();
    input.endFrame();
    if(before===0&&p.reloadT>0)this.reloads++;
    if(p.gait.dodge>.1)this.dodges++;
    if(oldZone===r.zone&&r.hero.hp+r.shield<hp-1)this.hits++;
    if(oldZone!==r.zone)this.support+=ally.damage;
  }
}

for(const difficulty of ['normal','veteran'] as const){
  for(const berth of ['mole','alongside','beacon'] as const)
  it('cannot idle through the coastal alarm · '+difficulty+' '+berth,()=>{
    const test=new NativeExpedition(difficulty,'rifleman',false,false,berth);
    try{
      const {r,player}=test;
      expect(r.signalTime).toBe(difficulty==='veteran'?8:11);
      for(let i=0;i<30*40&&!r.dead;i++)player.step(1/30);
      expect(r.shotId).toBe(0);
      expect(r.allyStats.damage).toBeGreaterThan(0);
      expect(r.dead).toBe(true);
    }finally{test.player.dispose()}
  });
  it('punishes ignoring the landing patrol · '+difficulty,()=>{
    const test=new NativeExpedition(difficulty,'rifleman',false);
    try{
      const {r,player}=test;
      for(let i=0;i<30*14&&!r.dead;i++)player.step(1/30);
      expect(r.hero.hp).toBeLessThan(r.hero.max);
      expect(r.allyStats.damage).toBeGreaterThan(0);
      if(difficulty==='veteran')expect(r.dead).toBe(true);
    }finally{test.player.dispose()}
  });
  for(const [cls,touch] of [['rifleman',false],['marksman',false],['rifleman',true]] as const)
  it('clears Blackwake with the match controller, no guide · '+difficulty+' '+cls+(touch?' touch':''),()=>{
    const test=new NativeExpedition(difficulty,cls,difficulty==='veteran',touch);
    try{
      test.ascend();
      test.interact('seal');
      test.until(()=>test.r.fixtures.some(f=>f.to==='well'&&f.active),40,{x:0,z:-17});
      test.door('well');
      test.until(()=>test.r.finished,100);
      expect(test.player.match.player.kills).toBeGreaterThan(8);
      expect(test.anchors.size).toBe(4);
      expect(test.reloads).toBeGreaterThan(0);
      expect(test.dodges).toBeGreaterThan(0);
      expect(test.support).toBeGreaterThan(200);
      expect(test.hits).toBeGreaterThan(0);
    }finally{test.player.dispose()}
  },25000);
}
