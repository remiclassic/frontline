import {expect,test,vi} from 'vitest';
import {InstancedMesh,Matrix4,Mesh,Scene,Vector3} from 'three/webgpu';
import {EventBus} from '../src/core/Events';
import type {Game} from '../src/Game';
import type {Match} from '../src/sim/Match';
import {fireRadius,type MountainSite} from '../src/sim/MountainHunt';
import {mountainMove,type MountainMinion} from '../src/sim/MountainPack';
import {MountainView} from '../src/render/MountainView';

// These are isolated mesh poses. No live game, match loop or saved profile is involved.
function rig(frost:boolean){
  const scene=new Scene(),ev=new EventBus();
  const effects={accent:vi.fn(),debris:vi.fn()};
  const settings={data:{reducedMotion:false}};
  const game={gr:{scene},settings,effects} as unknown as Game;
  const site:MountainSite={id:0,pos:new Vector3(0,0,0),active:false,hp:110,maxHp:110,changedAt:-Infinity};
  const pup=(id:number,leader:boolean)=>({
    id,pos:new Vector3(5*id,0,-4),hp:50,maxHp:50,phase:'idle',leader,progress:0,
    speed:0,yaw:0,hurtAt:-Infinity,diedAt:-Infinity,alert:false,
  } as MountainMinion);
  const small=pup(1,false),large=pup(2,true);
  const mountain={sites:[site],frost,pack:{members:[small,large]}};
  const hunt={hp:3000,deflecting:true,pos:new Vector3(0,0,-30),yaw:0,mountain};
  const heightAt=(x:number,z:number)=>.12*x-.07*z;
  const m={ev,terrain:{heightAt},hunt,time:9,player:{pos:new Vector3()}} as unknown as Match;
  const view=new MountainView(game,m),update=()=>view.update(.016);
  const mesh=(name:string)=>view.root.getObjectByName(name) as InstancedMesh;
  const matrix=(name:string,n=0)=>{
    const mat=new Matrix4();mesh(name).getMatrixAt(n,mat);
    expect(mat.elements.every(Number.isFinite)).toBe(true);
    return mat;
  };
  return {scene,m,hunt,site,effects,ev,small,large,view,update,mesh,matrix,heightAt,settings};
}

test('a frozen brazier shatters, lighting a fire boundary along the slope',()=>{
  const {scene,m,hunt,site,effects,ev,view,update,mesh,matrix,heightAt}=rig(true);
  const boundary=mesh('Heat boundary') as Mesh;
  expect(boundary.visible).toBe(false);
  expect(mesh('Brazier flames').count).toBe(0);
  expect(mesh('Mountain ward').visible).toBe(true);
  site.active=true;site.hp=0;site.changedAt=m.time;
  ev.emit('mountainSite',site);
  expect(effects.accent).toHaveBeenCalledWith('ring',0,.2,0,fireRadius,expect.any(Number),0,1,0);
  hunt.deflecting=false;
  m.time+=1;update();
  expect(mesh('Mountain ward').visible).toBe(false);
  expect(mesh('Mineral seams').count).toBe(0);
  expect(mesh('Brazier flames').count).toBe(10);
  const first=matrix('Brazier flames');
  m.time+=.17;update();
  expect(first.equals(matrix('Brazier flames'))).toBe(false);
  expect(boundary.visible).toBe(true);
  const p=boundary.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    expect(p.getY(i)).toBeCloseTo(heightAt(x,z)+.14,4);
    expect(Math.hypot(x,z)).toBeLessThanOrEqual(fireRadius+.001);
  }
  view.dispose();expect(scene.children).toHaveLength(0);
});

test('wolf leaders leap above the slope and fold their paws before landing',()=>{
  const {m,large,view,update,mesh,matrix,heightAt}=rig(true);
  expect(mesh('Pack feet').count).toBe(8);
  expect(mesh('Pack crests').count).toBe(1);
  const idle=matrix('Wolf heads',1);
  large.phase='windup';large.progress=.85;update();
  expect(matrix('Wolf heads',1).elements[13]).toBeLessThan(idle.elements[13]);
  const paw=matrix('Pack feet',4);
  expect(mesh('Pack warning').count).toBe(4);
  expect(matrix('Pack warning',3).elements[14]).toBeCloseTo(large.pos.z-mountainMove(true,true).reach);
  const ground=heightAt(large.pos.x,large.pos.z);
  large.phase='lunge';large.progress=.5;large.pos.y=ground+1.45;update();
  expect(matrix('Pack bodies',1).elements[13]-idle.elements[13]).toBeGreaterThan(.55);
  expect(matrix('Pack shadows',1).elements[13]).toBeCloseTo(ground+.06);
  expect(matrix('Pack feet',4).equals(paw)).toBe(false);
  expect(mesh('Pack warning').count).toBe(0);
  large.phase='fallen';large.diedAt=m.time;large.hp=0;
  m.time+=.92;update();
  expect(mesh('Pack glow').count).toBe(1);
  expect(mesh('Pack bodies').count).toBe(2);
  m.time+=3.2;update();
  expect(mesh('Pack bodies').count).toBe(1);
  expect(mesh('Pack feet').count).toBe(4);
  view.dispose();
});

test('rolling stones tuck in, guardians telegraph the full slam and split towers settle into rubble',()=>{
  const {m,site,small,large,view,update,mesh,matrix,settings}=rig(false);
  const fist=matrix('Stone fists'),height=matrix('Seal fragments').elements[13];
  small.phase='lunge';small.progress=.36;
  large.phase='windup';large.progress=.6;
  site.active=true;site.hp=0;site.changedAt=m.time;
  m.time+=.38;update();
  expect(matrix('Stone fists').equals(fist)).toBe(false);
  expect(mesh('Pack warning').count).toBe(16);
  expect(matrix('Pack warning').elements[14]).toBeCloseTo(large.pos.z-mountainMove(false,true).radius);
  expect(mesh('Amber hearts').count).toBe(0);
  expect(matrix('Seal fragments').elements[13]).toBeGreaterThan(height);
  m.time+=1;update();
  const rubble=matrix('Seal fragments');
  expect(rubble.elements[13]).toBeLessThan(height);
  settings.data.reducedMotion=true;
  m.time+=18;update();
  expect(matrix('Seal fragments').equals(rubble)).toBe(true);
  expect(mesh('Mineral seams').count).toBe(0);
  expect(mesh('Mountain plinths').count).toBe(1);
  view.dispose();
});
