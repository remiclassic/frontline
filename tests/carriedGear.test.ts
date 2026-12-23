import {test,expect,vi} from 'vitest';
import {Group,Mesh} from 'three/webgpu';
import {CarriedGear} from '../src/warcamp/CarriedGear';
import {discoveriesKey,equippedFinds} from '../src/core/CampDiscoveries';
import {arsenalIds} from '../src/core/BlackArsenal';

test('only equipped finds leave the journal, including an empty snapshot after corruption',()=>{
  let journal=JSON.stringify({
    quartermaster:{stage:'repaired',companion:true,cosmetic:true},
    moon:{stage:'found',cosmetic:true},
    arsenal:{open:true,owned:arsenalIds,equipped:['mask']},
    salvage:{owned:['kettle','fang'],equipped:['fang']}
  });
  vi.stubGlobal('localStorage',{getItem:(key:string)=>key===discoveriesKey?journal:null});
  try{
    expect(equippedFinds()).toEqual(['key','mouse','moth','fang','mask']);
    journal='invalid';
    expect(equippedFinds()).toEqual([]);
  }finally{vi.unstubAllGlobals();}
});

test('a live roster can replace animated companions and restore the original rig',()=>{
  const root=new Group(),leftShoulder=new Mesh(),rightShoulder=new Mesh();
  const headSocket=new Mesh(),beltSocket=new Group(),outerCloak=new Group();
  root.add(leftShoulder,rightShoulder,headSocket,beltSocket,outerCloak);
  const gear=new CarriedGear({leftShoulder,rightShoulder,headSocket,beltSocket,outerCloak,gearSpecies:'fox'});
  const kit=['key','mouse','anchor','fang',...arsenalIds];
  gear.set(kit);
  expect(outerCloak.visible).toBe(false);
  expect(headSocket.children).toHaveLength(1);
  expect(beltSocket.children).toHaveLength(4);
  const raven=root.getObjectByName('Black Arsenal · Recon raven')!;
  gear.set([...kit]);
  leftShoulder.position.y+=.3;
  gear.update(.2);
  expect(raven.position.y).toBeCloseTo(.42);
  expect(raven.parent).toBe(root);
  gear.set(['moth','kettle','casing']);
  gear.update(.1,true);
  expect(raven.parent).toBeNull();
  expect(root.getObjectByName('The Fortieth Moon')).toBeDefined();
  expect(outerCloak.visible).toBe(true);
  gear.set(undefined);
  gear.dispose();
  expect(root.children).toHaveLength(5);
  expect(beltSocket.children).toHaveLength(0);
  expect(headSocket.children).toHaveLength(0);
});
