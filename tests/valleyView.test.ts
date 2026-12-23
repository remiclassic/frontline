import { describe, expect, test, vi } from 'vitest';
import { InstancedMesh, Matrix4, Scene, Vector3 } from 'three/webgpu';
import type { Match } from '../src/sim/Match';
import type { Animal } from '../src/sim/Valley';
import { ValleyView } from '../src/render/ValleyView';
import { BeastView } from '../src/render/BeastView';
import { ThornbackSignals } from '../src/render/ThornbackSignals';
import { DirtClodView } from '../src/render/DirtClodView';
import { DirtClod } from '../src/sim/DirtClod';
import { EventBus } from '../src/core/Events';
import type { Game } from '../src/Game';

function setup(){
  const make=(id:number,x:number)=>({
    id, pos:new Vector3(x,0,-3), hp:60,maxHp:60, speed:0, yaw:0, phase:'graze',progress:0,
    hurtAt:-Infinity,diedAt:-Infinity,stuck:0,leader:false,cave:false,
  } as Animal);
  const boar=make(1,0),leader=make(2,8),den=make(3,15);
  leader.leader=true;den.cave=true;
  const scene=new Scene();
  const valley={
    caves:[den],herd:[boar,leader,den],leaders:[leader],clods:[],
    trees:new Map(),rocks:[new Vector3(0,0,-15)],fallen:[],bogs:[],
  };
  const m={time:1,ev:new EventBus(),hunt:{id:'thornback',valley,pos:new Vector3(),yaw:0,attack:'charge',
    state:'pursue',hp:3000,speed:0,armor:[1,1,1],progress:0,phase:1},player:{pos:new Vector3()},
    terrain:{heightAt:(x:number,z:number)=>.12*x+.03*z,raycast:()=>Infinity},col:{raycast:()=>false}} as Match;
  const view=new ValleyView(scene,m);
  const mesh=(name:string)=>view.root.getObjectByName(name) as InstancedMesh;
  const matrix=(name:string,i=0)=>{
    const mat=new Matrix4();
    mesh(name).getMatrixAt(i,mat);
    expect(mat.elements.every(Number.isFinite)).toBe(true);
    return mat;
  };
  return {scene,m,view,boar,leader,den,mesh,matrix};
}

describe('Thornback herd animation',()=>{
  test('a leader digs with its tusks and the warning tracks the locked terrain, not the hunter',()=>{
    const {view,scene,leader,m,matrix,mesh}=setup();
    leader.phase='scoop';leader.pos.y=m.terrain.heightAt(leader.pos.x,leader.pos.z);
    m.player.pos.set(8,0,-18);
    const shot=new DirtClod(m,leader,m.player);
    const v=m.hunt!.valley!;
    v.clods.push(shot);
    const flight=new DirtClodView(scene,m);
    const target=flight.root.getObjectByName('Clod impact zones') as import('three/webgpu').Mesh;
    const body=flight.root.getObjectByName('Thrown turf') as InstancedMesh;
    const marks=target.geometry.attributes.position;
    m.player.pos.x+=7;
    shot.advance(m,.48*shot.tell);view.update();flight.update();
    const dip=matrix('Herd heads',1);
    expect(mesh('Herd lunge warnings').count).toBe(0);
    expect(marks.getZ(0)).toBeCloseTo(shot.target.z+shot.radius);
    expect(marks.getX(0)).toBeCloseTo(shot.target.x);
    expect(marks.getY(0)).toBeCloseTo(m.terrain.heightAt(marks.getX(0),marks.getZ(0))+.135);
    shot.advance(m,.52*shot.tell);view.update();
    expect(matrix('Herd heads',1).elements[13]).toBeGreaterThan(dip.elements[13]+.65);
    shot.advance(m,.5*shot.span);flight.update();
    const mat=new Matrix4();
    body.getMatrixAt(0,mat);
    expect(new Vector3().setFromMatrixPosition(mat).distanceTo(shot.pos)).toBeLessThan(.001);
    expect(shot.pos.y).toBeGreaterThan(shot.start.y);
    v.clods.length=0;flight.update();
    expect(body.count).toBe(0);
    expect(target.visible).toBe(false);
    flight.dispose();view.dispose();expect(scene.children).toHaveLength(0);
  });

  test.each([.03,-.22,.22])('Thornback scoops and releases turf at grade %s with no phantom charge',grade=>{
    const {m,view,scene}=setup(),boss=m.hunt!;
    m.terrain.heightAt=(_,z)=>grade*z;
    const rig=new BeastView(scene,m.terrain,boss);
    m.player.pos.set(0,0,-28);
    const shot=new DirtClod(m,boss,m.player);
    boss.valley!.clods.push(shot);
    const snout=()=>rig.root.getObjectByName('Head')!.localToWorld(new Vector3(0,-.45,-2.16));
    shot.advance(m,shot.tell*.5);rig.update(.05);
    const dip=snout();
    expect(dip.distanceTo(shot.pos)).toBeLessThan(.5);
    shot.advance(m,shot.tell*.5);rig.update(.05);
    expect(snout().distanceTo(shot.start)).toBeLessThan(.5);
    expect(snout().y-dip.y).toBeGreaterThan(2);
    expect(scene.getObjectByName('Hunt signals')!.children[0].visible).toBe(false);
    rig.dispose();view.dispose();
  });

  test('the cave alarm carries to the detection edge and a throw has distinct launch and impact cues',()=>{
    const {m,view,scene,den}=setup();
    const audio={play:vi.fn(),boar:vi.fn(),emberwake:vi.fn()};
    const effects={spawn:vi.fn(),debris:vi.fn(),accent:vi.fn()};
    const pc={shake:0},data={reducedMotion:false};
    const cues=new ThornbackSignals({gr:{scene},audio,effects,pc,settings:{data}} as unknown as Game,m);
    den.pos.set(0,0,-90);
    m.ev.emit('herdPanic',den);
    expect(audio.boar).toHaveBeenCalledWith(den.pos,true,'attack');
    expect(effects.spawn).toHaveBeenCalled();
    expect(effects.accent).toHaveBeenCalledTimes(1);
    m.player.pos.set(0,0,-28);
    const clod=new DirtClod(m,m.hunt!,m.player);
    m.ev.emit('dirtWindup',clod);
    expect(audio.emberwake).not.toHaveBeenCalled();
    clod.advance(m,clod.tell);
    expect(audio.emberwake).toHaveBeenCalledWith(...clod.start.toArray());
    clod.pos.copy(clod.target);
    m.ev.emit('dirtImpact',clod);
    expect(effects.accent).toHaveBeenLastCalledWith('ring',0,clod.target.y+.14,-28,clod.radius,0xff8f35,0,1,0);
    m.ev.emit('dirtHit',{clod,target:m.player});
    expect(pc.shake).toBeGreaterThan(0);
    pc.shake=0;data.reducedMotion=true;
    m.ev.emit('dirtHit',{clod,target:m.player});
    expect(pc.shake).toBe(0);
    cues.dispose();view.dispose();expect(scene.children).toHaveLength(0);
  });
  test('telegraphs the lane, springs up and retracts the warning on attack',()=>{
    const {view,leader,mesh,matrix}=setup();
    expect(mesh('Leader crests').count).toBe(1);
    expect(mesh('Herd hooves').count).toBe(8);
    const idle=matrix('Herd heads',1);
    leader.phase='windup';leader.progress=.8;
    view.update();
    const low=matrix('Herd heads',1);
    expect(low.elements[13]).toBeLessThan(idle.elements[13]);
    expect(mesh('Herd lunge warnings').count).toBe(3);
    expect(matrix('Herd lunge warnings',2).elements[14]).toBeCloseTo(-10);
    leader.phase='lunge';leader.progress=.5;
    view.update();
    expect(matrix('Herd heads',1).elements[13]).toBeGreaterThan(low.elements[13]);
    expect(mesh('Herd lunge warnings').count).toBe(0);
    view.dispose();
  });
  test('recoils, collapses, settles on one side and clears only after sinking',()=>{
    const {view,m,boar,mesh,matrix,scene}=setup();
    const start=matrix('Herd bodies');
    boar.hurtAt=m.time;
    view.update();
    expect(matrix('Herd bodies').equals(start)).toBe(false);
    boar.phase='fallen';boar.hp=0;boar.diedAt=m.time;
    m.time+=.34;view.update();
    const dropping=matrix('Herd bodies');
    const kick=matrix('Herd hooves');
    expect(mesh('Herd eyes').count).toBe(1);
    m.time+=1;view.update();
    const down=matrix('Herd bodies');
    expect(down.elements[13]).toBeLessThan(dropping.elements[13]);
    expect(Math.abs(down.elements[5])).toBeLessThan(.08);
    expect(matrix('Herd hooves').equals(kick)).toBe(false);
    m.time+=1;view.update();
    expect(matrix('Herd bodies').equals(down)).toBe(true);
    m.time=boar.diedAt+3.8;view.update();
    expect(matrix('Herd bodies').elements[13]).toBeLessThan(0);
    m.time=boar.diedAt+4.1;view.update();
    expect(mesh('Herd bodies').count).toBe(1);
    expect(mesh('Herd hooves').count).toBe(4);
    view.dispose();expect(scene.children).toHaveLength(0);
  });
  test('sealing extinguishes the burrow and leaves permanent rubble',()=>{
    const {view,m,den,mesh,matrix}=setup();
    expect(mesh('Burrow lights').count).toBe(1);
    const start=matrix('Burrow keystones');
    den.phase='fallen';den.hp=0;den.diedAt=m.time;
    m.time+=.46;view.update();
    expect(mesh('Burrow lights').count).toBe(0);
    const mid=matrix('Burrow keystones');
    expect(mid.elements[13]).toBeLessThan(start.elements[13]);
    m.time+=1;view.update();
    const rubble=matrix('Burrow keystones');
    expect(rubble.elements[13]).toBeLessThan(mid.elements[13]);
    m.time+=70;view.update();
    expect(matrix('Burrow keystones').equals(rubble)).toBe(true);
    view.dispose();
  });
});
