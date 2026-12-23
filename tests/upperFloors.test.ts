import { expect, test } from 'vitest';
import { InstancedMesh, Mesh, Scene } from 'three/webgpu';
import { DynProps } from '../src/render/DynProps';
import { cleanup, match, world, type World } from './harness';

// Inspect both district and skyline geometry. Looking only at registered
// building parts would miss the very triangles that got left behind.
function highest(w:World,x:number,z:number,halfW:number,halfD:number) {
  let top=-Infinity;
  w.builder.scenery.traverse(mesh=>{
    if(!(mesh instanceof Mesh) || mesh instanceof InstancedMesh || !mesh.geometry.attributes.color)return;
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++) {
      if(Math.abs(p.getX(i)-x)<=halfW && Math.abs(p.getZ(i)-z)<=halfD) top=Math.max(top,p.getY(i));
    }
  });
  return top;
}

test('Ashwick upper floors fall with the ground floor and either end releases the canal lanterns',()=>{
  const w=world('ashwick'), m=match(w,{vehicles:false,destruction:true,hazards:false});
  const view=new DynProps(new Scene(),m.dyn);
  m.ev.on('shell',b=>view.shell(b));
  m.ev.on('section',b=>view.section(b));
  try {
    for(const side of [-1,1]){
      const pair=m.dyn.shells.filter(b=>(b.x===side*46 && b.z===side*14) || (b.x===-side*50 && b.z===side*16));
      expect(pair).toHaveLength(2);
      const [house,other]=pair.sort((a,b)=>a.x-b.x);
      const top=()=>highest(w,house.x,house.z,house.w/2+1,house.d/2+1)-house.y;
      const rope=()=>highest(w,0,side*15,5,2);
      const before=top(), line=rope();
      expect(before).toBeGreaterThan(20);
      expect(line).toBeGreaterThan(10);
      m.damageSection(house.sections[0],3);
      expect(top()).toBe(before);
      expect(rope()).toBe(line);
      for(let i=0;i<3;i++)m.destruction.blast(house.x,house.y+1,house.z,2,205,m.player,false);
      expect(house.stage).toBe(3);
      view.update(.45);
      expect(top()).toBeLessThan(before);
      expect(top()).toBeGreaterThan(5);
      view.update(1);
      expect(top()).toBeLessThan(1);
      expect(rope()).toBeLessThan(5);
      expect(highest(w,other.x,other.z,6,5)-other.y).toBeGreaterThan(19);
      view.replayShells(new Uint8Array(m.dyn.shells.length));
      expect(top()).toBe(before);
      expect(rope()).toBe(line);
      view.sync();
      expect(top()).toBeLessThan(1);
      expect(rope()).toBeLessThan(5);
    }
  } finally { view.dispose(); cleanup(w,m); }
});

test('Ravenspike roof fittings and charred rafters leave with their supports and return on reset',()=>{
  const w=world('ravenspike'), dyn=w.builder.dyn;
  const view=new DynProps(new Scene(),dyn);
  try {
    for(const side of [-1,1]){
      const house=dyn.shells.find(b=>b.x===side*93 && b.z>0)!;
      const aisle=dyn.shells.find(b=>b.x===side*12 && b.z===side*9)!;
      for(const b of [house,aisle]){
        const top=()=>highest(w,b.x,b.z,4,b===house?b.w/2:5)-b.y;
        const before=top();
        expect(before,`structure at ${b.x},${b.z}`).toBeGreaterThan(7);
        dyn.setShellStage(w.col,b,3);
        view.shell(b);
        view.update(1);
        expect(top()).toBeLessThan(1);
        expect(w.builder.smokers.some(s=>s.shell===b)).toBe(true);
        dyn.reset(w.col);
        view.sync();
        expect(top()).toBe(before);
      }
    }
  } finally { view.dispose(); }
});
