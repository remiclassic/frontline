import { expect,test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { BEASTS } from '../src/core/Hunts';
import { moves } from '../src/sim/BeastEncounter';
import type { Match } from '../src/sim/Match';
import { mountainCue,quakeArrival } from '../src/ui/MountainHUD';

// Read-only HUD snapshots, independent of movement, AI and the render loop.
function display(frost:boolean){
  const player={pos:new Vector3(0,0,-7),slot:{ammo:8}};
  const site={pos:new Vector3(0,0,-8),active:false,hp:100,maxHp:100};
  const mountain={
    frost,sites:[site],pack:{members:[] as unknown[]},plate:0,opening:false,warm:false,jumped:false,
    heated:(q:Vector3)=>site.active&&site.pos.distanceTo(q)<=8,
    nearest:()=>site.active?undefined:site,fire:()=>site.active?site:undefined,
  };
  const hunt={mountain,state:'roam',pos:new Vector3(),target:site.pos,yaw:0,engaged:false,
    attack:frost?'pounce':'slam',remaining:.7,progress:.3,armor:[1,1,1],deflecting:true};
  return {hunt,player,site,mountain,read:()=>mountainCue({player,hunt} as unknown as Match,Math.PI)};
}

test('contracts teach one three-step route for each distinct defense',()=>{
  expect(BEASTS.frostfang.steps).toHaveLength(3);
  expect(BEASTS.stonemaw.steps).toHaveLength(3);
  expect(BEASTS.frostfang.steps.join(' ')).toMatch(/brazier.*gold ring.*Dodge/);
  expect(BEASTS.stonemaw.steps.join(' ')).toMatch(/pillar.*Jump.*stun/);
});

test('draw the leap into the ring, leave the locked landing zone, then hit a plate',()=>{
  const {hunt,mountain,site,player,read}=display(true);
  expect(read().action).toContain('Shoot the ice');
  expect(read().goal).not.toMatch(/\d+ m/);
  hunt.engaged=true;
  expect(read().action).toContain('Shoot the ice');
  site.active=true;
  expect(read().action).toContain('gold ring');
  mountain.warm=true;
  expect(read().action).toContain('Hold');
  hunt.state='windup';
  expect(read().tone).toBe('danger');
  expect(read().goal).toContain('fire');
  player.pos.x=11;
  expect(read().tone).toBe('clear');
  mountain.opening=true;hunt.state='stagger';
  expect(read().goal).toContain('plate');
  hunt.armor[0]=0;
  expect(read().goal).toContain('weak spot');
  expect(read().left).toBeCloseTo(.7);
});

test('the warning accounts for the breath cone, warmth and a threat behind the player',()=>{
  const {hunt,mountain,player,read}=display(true);
  mountain.pack.members.push({phase:'windup',pos:new Vector3(0,0,-12),hp:1,target:player,progress:.5});
  expect(read().action).toContain('↓ Dodge');
  hunt.engaged=true;hunt.attack='frost';hunt.state='windup';
  expect(read().action).toContain('cone');
  expect(read().tone).toBe('danger');
  mountain.warm=true;
  expect(read().tone).toBe('clear');
  mountain.warm=false;player.pos.x=15;
  expect(read().tone).toBe('clear');
});

test('Stonemaw warns for a slam and times jumps to the expanding edge at each range',()=>{
  const {hunt,player,mountain,read}=display(false);
  hunt.engaged=true;
  expect(read().action).toContain('pillar');
  hunt.state='windup';
  expect(read().tone).toBe('danger');
  player.pos.z=-13;
  expect(read().tone).toBe('clear');
  hunt.attack='quake';
  expect(read().action).toMatch(/^Jump in/);
  expect(quakeArrival(13,true,0)).toBeCloseTo(quakeArrival(13,false,moves.quake.span));
  hunt.state='attack';hunt.remaining=moves.quake.span*.71;
  expect(read().tone).toBe('danger');
  player.pos.z=-7;
  expect(read().tone).toBe('jump');
  mountain.jumped=true;
  expect(read().goal).toContain('cleared');
  mountain.jumped=false;
  hunt.remaining=.1;
  expect(read().tone).toBe('clear');
});
