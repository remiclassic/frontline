import { describe, expect, test } from 'vitest';
import { InstancedMesh, Matrix4, Scene, Vector3 } from 'three/webgpu';
import type { Match } from '../src/sim/Match';
import type { Animal } from '../src/sim/Valley';
import { ValleyView } from '../src/render/ValleyView';

function setup(){
  const make=(id:number,x:number)=>({
    id, pos:new Vector3(x,0,-3), hp:60,maxHp:60, speed:0, yaw:0, phase:'graze',progress:0,
    hurtAt:-Infinity,diedAt:-Infinity,stuck:0,leader:false,cave:false,
  } as Animal);
  const boar=make(1,0),leader=make(2,8),den=make(3,15);
  leader.leader=true;den.cave=true;
  const scene=new Scene();
  const valley={
    caves:[den],herd:[boar,leader,den],leaders:[leader],
    trees:new Map(),rocks:[new Vector3(0,0,-15)],fallen:[],bogs:[],
  };
  const m={time:1,hunt:{valley,pos:new Vector3(),yaw:0},player:{pos:new Vector3()},
    terrain:{heightAt:(x:number,z:number)=>.12*x+.03*z}} as Match;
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
