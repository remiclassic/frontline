import { PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { expect, onTestFinished, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { CraftTables, tableAt, tableSpot } from '../src/warcamp/CraftTables';
import { site } from '../src/warcamp/Places';
import { routines } from '../src/warcamp/Residents';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { world } from './harness';

const stations=['smith','tailor'] as const;
function scene() {
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const gr={scene:new Scene(),camera:new PerspectiveCamera(70,16/9)};
  const settings={data:{reducedMotion:false}};
  const before=col.count;
  const tables=new CraftTables({col,terrain,gr,settings} as unknown as Game);
  onTestFinished(()=>{
    tables.dispose();
    expect(gr.scene.children).toHaveLength(0);
    expect(col.count).toBe(before);
  });
  const bench=(id:typeof stations[number])=>gr.scene.getObjectByName(id==='smith'?'Blacksmith':'Sewing table')!.position;
  return {col,terrain,tables,settings,...gr,bench};
}

test('walk-up benches leave both shop doors, resident routes and camp roads open',()=>{
  const {col,terrain,bench}=scene();
  const open=(x:number,z:number)=>!col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4);
  for(const id of stations){
    const {x,z,yaw}=tableSpot(id);
    expect(open(x,z)).toBe(true);
    expect(open(bench(id).x,z)).toBe(false);
    expect(tableAt(x,z,yaw)).toBe(id);
    expect(tableAt(x,z,yaw+Math.PI)).toBeUndefined();
    expect(tableAt(x-3,z,yaw+Math.PI)).toBeUndefined();
    const p=site(id==='smith'?'armory':'tailor');
    expect(tableAt(p.x,p.z,p.yaw)).toBeUndefined();
    for(let i=0;i<=20;i++)expect(open(x+(p.x-x)*i/20,z+(p.z-z)*i/20)).toBe(true);
  }
  const paths=[...CAMP_MAP.roads,...routines().map(q=>q.stops)];
  for(const path of paths)for(let i=0;i<path.length;i++){
    const [x,z]=path[i],[u,v]=path[i+1]??path[i];
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*6));
    for(let k=0;k<=n;k++) {
      const px=x+(u-x)*k/n,pz=z+(v-z)*k/n;
      if(stations.some(id=>{
        const p=bench(id);
        return Math.abs(px-p.x)<1.05&&Math.abs(pz-p.z)<1.85;
      })&&!open(px,pz))throw Error('Bench intrudes at '+px+', '+pz);
    }
  }
});

test('the active surface stays outside the recipe book on desktop, landscape and portrait',()=>{
  const {tables,camera,bench}=scene();
  onTestFinished(()=>vi.unstubAllGlobals());
  for(const [width,height,right,top] of [[1366,768,500,0],[660,342,308,0],[390,844,390,320]]){
    vi.stubGlobal('innerWidth',width);
    vi.stubGlobal('innerHeight',height);
    vi.stubGlobal('document',{getElementById:()=>({getBoundingClientRect:()=>({right,top})})});
    for(const id of stations){
      tables.frame(id);
      camera.updateMatrixWorld();
      const p=bench(id);
      for(const z of [-.88,.88])for(const [x,y] of [[0,1.2],[-.39,2.07],[.48,.96]]) {
        const pt=new Vector3(p.x+x,p.y+y,p.z+z).project(camera);
        expect(Math.abs(pt.x)).toBeLessThan(1);
        expect(Math.abs(pt.y)).toBeLessThan(1);
        expect((pt.x+1)*width/2>right||(1-pt.y)*height/2<top).toBe(true);
      }
    }
  }
});

test('the hammer throws sparks at impact and a stitch travels to its chosen eyelet',()=>{
  const {tables,settings}=scene();
  const hammer=tables['hammer'],sparks=tables['sparks'],needle=tables['needle'];
  const before=hammer.rotation.x,start=needle.position.clone();
  tables.strike('smith',true);tables.tick(.15);
  expect(hammer.rotation.x).toBeLessThan(before);
  expect(sparks.visible).toBe(true);
  tables.tick(.65);
  expect(sparks.visible).toBe(false);
  expect(hammer.rotation.x).toBeCloseTo(before);
  tables.strike('tailor',true,3);tables.tick(.15);
  expect(needle.position.x).toBeLessThan(start.x);
  expect(needle.position.z).toBeGreaterThan(start.z);
  expect(needle.position.y).toBeLessThan(start.y);
  tables.tick(.5);
  expect(needle.position.y).toBeCloseTo(start.y);
  settings.data.reducedMotion=true;
  tables.strike('smith',true);tables.tick(.16);
  expect(sparks.visible).toBe(false);
});
