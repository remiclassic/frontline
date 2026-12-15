import { describe, expect, it } from 'vitest';
import { BlackwakeRun, validWakeSave, validWakeTransition, type WakeOptions, type WakeActor, type WakeFixture,
  type WakeInput, type WakeSave, type WakeZoneId } from '../src/sim/Blackwake';
import { DungeonFloor, bearing, offset, range, type FloorPoint } from '../src/sim/DungeonFloor';
import { angleDiff, clamp, distToSegment } from '../src/core/math';

const wait:WakeInput={x:0,z:0,attack:false,dodge:false,skill:false,use:false};
const dt=1/30;
const crown:Record<WakeActor['kind'],number>={
  hero:1.7,ally:1.7,watch:2.02,hound:1.31,warden:2.3,caller:2.16,ferryman:3.14,choir:2.67,undertow:3.12,diver:3.17
};

/** A recorded-style driver with only frame inputs. Route planning uses the
 * room map and visible tells. No spawns, checkpoint injection, health edits,
 * teleports, direct damage calls or aim/dodge assists. */
class Expedition {
  readonly r:BlackwakeRun;
  private yaw=0;
  private pitch=0;
  private observed:WakeSave;
  private floor:DungeonFloor<WakeFixture>;
  private ticks=0;
  private next?:FloorPoint;
  private destination?:FloorPoint;
  readonly visited=new Set<WakeZoneId>(['coast']);
  constructor(options:Omit<WakeOptions,'assist'>){
    const r=this.r=new BlackwakeRun({...options,assist:false});
    this.floor=new DungeonFloor(r.width,r.depth,r.fixtures);
    this.observed=r.snapshot();
  }
  private describe(){
    const r=this.r;
    return JSON.stringify([this.ticks,r.zone,r.hero,r.objective,r.prompt,r.message,r.boss,r.ammo,r.reserve]);
  }
  private movement(goal:FloorPoint){
    const h=this.r.hero;
    if(!this.next||this.destination!==goal||this.ticks%8===0||range(h,this.next)<.24){
      this.next=this.floor.waypoint(h,goal);
      this.destination=goal;
    }
    return bearing(h,this.next);
  }
  step(goal?:FloorPoint,use=false,stationary=false){
    this.ticks++;
    const r=this.r,h=r.hero;
    if(r.dead)throw Error('Party fell '+this.describe());
    const targets=r.foes.filter(f=>f.hp>0&&(!f.armor||f.kind==='warden')&&f.invulnerable===0
      &&this.floor.clear(h,f)).sort((a,b)=>range(h,a)-range(h,b));
    const f=targets[0];
    const input={...wait,use,yaw:this.yaw,pitch:this.pitch};
    if(f){
      const turn=angleDiff(this.yaw,bearing(h,f)+Math.PI);
      this.yaw+=clamp(turn,-.23,.23);
      const aim=Math.atan2(f.y+crown[f.kind]-r.eyeHeight,range(h,f));
      this.pitch+=clamp(aim-this.pitch,-.12,.12);
      input.yaw=this.yaw;input.pitch=this.pitch;
      input.attack=Math.abs(turn)<.1&&Math.abs(aim-this.pitch)<.035;
      input.ads=input.attack;
      input.melee=range(h,f)<1.9&&!r.meleeCd;
    }
    input.skill=h.hp<h.max*.65||!!f&&range(h,f)<5;
    // Hold a line with the nearest unbroken column until the charge
    // commits. Return towards the dry centre between the final surges.
    if(r.zone==='gatehouse'&&r.boss?.armor){
      goal=r.fixtures.filter(p=>p.kind==='pillar'&&!p.active)
        .sort((a,b)=>range(a,h)-range(b,h))[0];
    }
    if(r.zone==='well'&&Math.abs(h.x)>4)goal={x:0,z:4};
    let dir=goal&&!stationary?this.movement(goal):undefined;
    if(!stationary){
      for(const z of r.zones){
        if(z.kind==='heal'||z.delay-z.age<=0||z.delay-z.age>.32)continue;
        const end=offset(z,z.yaw,z.len);
        if(distToSegment(h.x,h.z,z.x,z.z,end.x,end.z)>z.r+.25)continue;
        if(z.kind==='wave'&&z.source?.kind!=='watch'){input.jump=true;continue}
        if(z.delay-z.age>.18)continue;
        input.dodge=true;
        dir=z.len?z.yaw+Math.PI/2:bearing(z,h);
        if(this.floor.cast(h,dir,4,h.r).distance<3)dir+=Math.PI;
      }
    }
    if(dir!==undefined){
      input.x=Math.sin(dir);input.z=Math.cos(dir);
      input.sprint=!input.attack;
    }
    const rev=r.revision,zone=r.zone;
    r.step(dt,input);
    if(rev!==r.revision){
      const next=r.snapshot();
      expect(validWakeSave(next),this.describe()).toBe(true);
      expect(validWakeTransition(this.observed,next),JSON.stringify([this.observed,next])).toBe(true);
      this.observed=next;
      if(zone!==r.zone){
        this.floor=new DungeonFloor(r.width,r.depth,r.fixtures);
        this.visited.add(r.zone);
        this.destination=undefined;this.yaw=this.pitch=0;
      }
    }
  }
  until(condition:()=>boolean,seconds:number,goal?:FloorPoint){
    for(let i=0;i<seconds/dt&&!condition();i++)this.step(goal);
    if(!condition())throw Error('Timeout '+this.describe());
  }
  interact(kind:WakeFixture['kind'],filter:(f:WakeFixture)=>boolean=()=>true){
    const target=this.r.fixtures.find(f=>f.kind===kind&&filter(f));
    if(!target)throw Error('Missing '+kind+' at '+this.describe());
    this.until(()=>range(this.r.hero,target)<3.10&&!!this.r.prompt,26,target);
    this.step(undefined,true,true);this.step();
  }
  door(to:WakeZoneId){
    this.interact('portal',f=>f.to===to&&f.active);
    expect(this.r.zone,this.describe()).toBe(to);
  }
  ascend(){
    this.interact('cargo');
    this.interact('lever');
    const p={x:0,z:-18};
    this.until(()=>this.r.objective==='Enter Blackwake',35,p);
    this.interact('gate');
    expect(this.r.zone).toBe('gatehouse');
    this.until(()=>this.r.zone==='canal',95);
    this.door('works');
    this.interact('key');
    this.door('canal');
    this.door('chapel');
    this.interact('cage');
    this.until(()=>this.r.zone==='sanctum',65);
  }
}

describe('Blackwake navigation and fire control',()=>{
  for(const route of ['alongside','beacon'] as const)for(const first of ['baker','porter'] as const){
    it('guides Story at 90 Hz with held Fire, Use and Pulse · '+route+' '+first,()=>{
      const run=new BlackwakeRun({route,first,assist:true,difficulty:'story',medic:false});
      let c=run.snapshot();
      const zones=new Set([run.zone]);
      for(let i=0;i<90*240&&!run.dead&&!run.finished;i++){
        const prev=run.revision,hero=run.hero;
        run.step(1/90,{...wait,attack:true,use:true,skill:true,yaw:run.aimYaw,pitch:run.aimPitch,
          origin:{x:hero.x,y:run.eyeHeight,z:hero.z}});
        if(prev!==run.revision){
          expect(validWakeTransition(c,run.snapshot())).toBe(true);
          c=run.snapshot();
          zones.add(run.zone);
        }
      }
      expect(run.finished,JSON.stringify([run.zone,run.prompt,run.hero,run.objective,run.target])).toBe(true);
      expect(zones).toEqual(new Set(['coast','gatehouse','canal','works','chapel','sanctum','well','done']));
    },15000);
  }
  it('races the tide, finds a key before the gatehouse and returns through a different waterway',()=>{
    const test=new Expedition({difficulty:'normal',cls:'medic',medic:true,route:'alongside'});
    test.interact('cargo');
    test.door('canal');
    const r=test.r;
    test.until(()=>r.prompt==='Board skiff',14,r.skiff);
    test.step(undefined,true);
    expect(r.aboard).toBe(true);
    test.until(()=>r.hero.z<0,4,{x:0,z:-8});
    test.step(undefined,true);
    expect(r.aboard).toBe(false);
    test.door('works');
    test.interact('key');
    test.interact('portal',f=>f.to==='canal'&&f.entry==='east');
    expect(r.zone).toBe('canal');
    expect(r.hero.x).toBeGreaterThan(0);
    test.door('coast');
    expect(r.snapshot().depths?.key).toBe(true);
  },15000);

  it('finds both shortcuts, wins the toll trial, solves the pumps and recovers the diver’s hoard',()=>{
    const test=new Expedition({difficulty:'normal',cls:'rifleman',medic:false,route:'alongside'});
    const r=test.r;
    test.ascend();
    test.door('spire');
    const low=r.hero.y;
    test.interact('lift');
    expect(r.hero.y-low).toBeGreaterThan(7);
    test.interact('trial');
    test.until(()=>r.trialTime<=0,60);
    expect(r.snapshot().depths?.trial).toBe(true);
    test.door('works');
    test.interact('inscription');
    test.interact('valve',f=>f.rune===1);
    expect(r.zones.some(z=>z.kind==='blast')).toBe(true);
    expect(r.fixtures.find(f=>f.to==='vault')?.active).toBe(false);
    for(const n of [3,1,2])test.interact('valve',f=>f.rune===n);
    test.door('vault');
    for(const n of [1,2,1]){
      test.interact('valve',f=>f.rune===n);
      test.until(()=>!r.boss||!!r.boss.armor,40);
    }
    expect(r.snapshot().depths?.boss).toBe(true);
    test.interact('hoard');
    expect(r.snapshot().depths?.prize).toBe(true);
    test.door('spire');
    test.door('sanctum');
    expect(r.snapshot().room).toBe(3);
    const save=r.snapshot();
    expect(validWakeTransition(save,{...save,depths:{...save.depths!,prize:false}})).toBe(false);
  },20000);

  it('rotates the tide on paid returns and keeps both East Bridge benefits distinct',()=>{
    const o={assist:false,medic:false,difficulty:'normal' as const};
    const home=new BlackwakeRun({...o,cycle:1,post:'evacuate'});
    const post=new BlackwakeRun({...o,cycle:2,post:'hold'});
    expect(home.ally.max-post.ally.max).toBe(20);
    expect(post.reserve-home.reserve).toBe(post.capacity);
    expect(home.tideCard?.name).not.toBe(post.tideCard?.name);
    expect(new BlackwakeRun({...o,cycle:4}).tideCard?.name).toBe(home.tideCard?.name);
    expect(new BlackwakeRun({...o,cycle:3,difficulty:'story'}).tideCard).toBeUndefined();
  });
  for(const difficulty of ['normal','veteran'] as const){
    for(const cycle of [1,2,3])it('clears paid return '+cycle+' · '+difficulty,()=>{
      const test=new Expedition({difficulty,cycle,post:cycle===2?'hold':'evacuate',cls:'rifleman',
        medic:false,route:'alongside',first:'porter',build:{power:1.14,shield:6,health:10,crit:.08,aid:.16}});
      test.ascend();
      test.interact('seal');
      test.until(()=>test.r.fixtures.some(f=>f.to==='well'&&f.active),40,{x:0,z:-17});
      test.door('well');
      test.until(()=>test.r.finished,75);
      expect(test.r.tideCard).toBeDefined();
    },15000);
    for(const cls of ['rifleman','marksman'] as const){
      it('clears all three bosses using only player inputs · '+difficulty+' '+cls,()=>{
        const test=new Expedition({difficulty,cls,medic:false,route:'alongside',first:'porter'});
        test.ascend();
        test.interact('seal');
        test.until(()=>test.r.fixtures.some(f=>f.to==='well'&&f.active),40,{x:0,z:-17});
        test.door('well');
        test.until(()=>test.r.finished,75);
        expect(test.r.shotId).toBeGreaterThan(20);
        expect(test.r.snapshot().depths?.key).toBe(true);
        expect(test.visited).toEqual(new Set(['coast','gatehouse','canal','works','chapel','sanctum','well','done']));
      },15000);
    }
  }
});
