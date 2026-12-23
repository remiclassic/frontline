import {expect,test} from 'vitest';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {campDetails,type Frame} from '../src/world/CampDetails';
import {GeoAcc} from '../src/world/Geo';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {site,BUILDING_OFFSET} from '../src/warcamp/Places';
import {routines} from '../src/warcamp/Residents';
import {infirmaryCamera} from '../src/warcamp/InfirmaryCamera';
import {buildGuilds} from '../src/warcamp/GuildWorks';
import {world} from './harness';

test('Sage keeps the medical post, role and routine',()=>{
  const q=routines().find(q=>q.person.name==='Sage');
  expect(q?.person.place).toBe('infirmary');
  expect(q?.cls).toBe('medic');
  expect(q?.stops).toEqual([[-12.55,-20.65,Math.PI+.32,8,'study']]);
});

test('the pavilion has one indexed district with four nested detail levels and a passable treatment aisle',()=>{
  const {builder,col,terrain}=world('warcamp',CAMP_MAP);
  const obj=builder.scenery.getObjectByName('Infirmary') as Mesh;
  const g=obj.geometry;
  const {ranges,skyline}=g.userData;
  expect(g.index?.count).toBe(ranges[2]);
  expect(builder.districts).toContain(g);
  expect([skyline,...ranges].every((v,i,list)=>v%3===0&&v>(list[i-1]??0))).toBe(true);
  for(const attr of Object.values(g.attributes))expect(attr.count).toBe(g.attributes.position.count);
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent;
  const clear=(x:number,d:number)=>!col.resolveCircle({x:p.x+x,z:z+d},.39,terrain.heightAt(p.x+x,z+d),1.76,.4);
  for(let i=-19;i<=69;i++)expect(clear(0,i/10)).toBe(true);
  expect(clear(.94,-1.24)).toBe(true);
  expect(clear(-.94,-1.24)).toBe(true);
  // Probe each solid part of the retained original, including the furniture.
  const close=(a:number,b:number)=>Math.abs(a-b)<1e-6;
  const base=terrain.heightAt(p.x,z);
  const box:Frame['box']=(x,y,d,width,h,depth,_color,solid,mat)=>{
    if(!solid)return;
    expect(col.all.some(c=>c.kind===0&&c.mat===mat&&c.s===0&&
      close(c.x,p.x+x)&&close(c.z,z+d)&&close(c.hx,width/2)&&close(c.hz,depth/2)&&
      close(c.y0,base+y)&&close(c.y1,base+y+h)), 'original box at '+[x,y,d]).toBe(true);
    if(y+h>.4)expect(clear(x,d)).toBe(false);
  };
  campDetails({y0:0,box,groundedBox:box,w:(x,d)=>[x,d],beam(){},banner(){},cyl(){},prism(){}},
    new GeoAcc(),0,'medic',0xffefd7,0x972f24);
});

test('the sculpted entrance leaves both edges of the original aisle clear',()=>{
  const {builder,terrain}=world('warcamp',CAMP_MAP);
  const mesh=builder.scenery.getObjectByName('Infirmary') as Mesh;
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,base=terrain.heightAt(p.x,z);
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,2.6);
  for(const side of [-1,1]){
    for(const h of [.21,.6,1.12,1.61,1.93]){
      ray.ray.origin.set(p.x+side*1.035,base+h,z+5);
      expect(ray.intersectObject(mesh,false)).toHaveLength(0);
    }
    ray.ray.origin.set(p.x+side*1.67,base+1.12,z+5);
    expect(ray.intersectObject(mesh,false).length).toBeGreaterThan(0);
  }
});

test('curtain skirts cover the case backs and the cot clears the wall framing',()=>{
  const {builder,terrain}=world('warcamp',CAMP_MAP);
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,y=terrain.heightAt(p.x,z);
  const mesh=builder.scenery.getObjectByName('Infirmary') as Mesh;
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,1),0,2);
  for(const s of [-1,1])for(const x of [1.65,1.78,1.93])for(const h of [.24,.39,.51]){
    ray.ray.origin.set(p.x+s*x,y+h,z+2.5);
    const hit=ray.intersectObject(mesh,false)[0];
    expect(hit?.point.z-z).toBeLessThan(3.49);
  }
  // The old central timber came up through the blanket near the foot.
  ray.ray.origin.set(p.x+2.025,y+1.1,z-.5);
  ray.far=1;
  expect(ray.intersectObject(mesh,false)).toHaveLength(0);
  ray.ray.origin.set(p.x+2.025,y+1.42,z-.26);
  ray.ray.direction.set(0,-1,0);
  const hit=ray.intersectObject(mesh,false)[0];
  expect(hit?.point.y-y).toBeGreaterThan(.58);
  expect(hit?.point.y-y).toBeLessThan(.9);
});

test('all clinic and alchemist tiers stay above the inside face of the canvas',()=>{
  const {builder,terrain}=world('warcamp',CAMP_MAP);
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,y=terrain.heightAt(p.x,z);
  const mesh=builder.scenery.getObjectByName('Infirmary') as Mesh;
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0),0,10);
  const material=new MeshBasicMaterial({side:DoubleSide});
  for(const clinic of [0,1,2])for(const alchemist of [0,1,2]){
    if(!clinic&&!alchemist)continue;
    const upgrades=new Mesh(buildGuilds({clinic,alchemist},terrain).build(),material);
    for(const s of [-1,1])for(const u of [.55,.82,1.1,1.56,1.9,2.1])for(const d of [.6,1.04,1.56,2.1,2.6]){
      ray.ray.origin.set(p.x+s*u,y+1.73,z+d);
      const roof=ray.intersectObject(mesh,false)[0];
      const hit=ray.intersectObject(upgrades,false)[0];
      expect(roof).toBeDefined();
      if(s<0?clinic:alchemist)expect(hit?.distance).toBeGreaterThanOrEqual(roof.distance-.001);
      else expect(hit).toBeUndefined();
    }
    upgrades.geometry.dispose();
  }
  material.dispose();
});

test('the chase lens clears the awning, curtains and banner without blocking the aisle',()=>{
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent;
  const terrain={heightAt:()=>4};
  const origin=new Vector3(p.x,5.62,z+1);
  const reach=(dx:number,dy:number,dz:number)=>infirmaryCamera(origin,new Vector3(dx,dy,dz).normalize(),4,terrain);
  expect(reach(0,0,1)).toBe(4);
  expect(reach(-.588,.969,3.074)).toBeLessThan(3.1);
  for(const side of [-1,1])expect(reach(1.6*side,0,2.55)).toBeLessThan(2.9);
  origin.set(p.x-3.74,5.62,z+6.1);
  expect(reach(0,0,-1)).toBeLessThan(1.4);
  origin.set(p.x+40,5.62,z+6.1);
  expect(reach(0,0,-1)).toBe(4);
});

test('walking into the exterior stops at the fabric, trim, cases and guy lines',()=>{
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent;
  function push(x:number,d:number,dx:number,dz:number,face:number){
    const pos={x:p.x+x,z:z+d};
    for(let i=0;i<48;i++){
      pos.x+=dx*.06;pos.z+=dz*.06;
      col.resolveCircle(pos,.34,terrain.heightAt(pos.x,pos.z),1.76,.4);
    }
    expect((pos.x-p.x)*dx+(pos.z-z)*dz).toBeCloseTo(face-.34,3);
  }
  push(-3.74,6,0,-1,-4.75);
  push(-3.95,2.7,0,1,4.19);
  push(0,-5,0,1,-3.63);
  for(const s of [-1,1]){
    for(const d of [-3.38,0,2.96])push(s*3.8,d,-s,0,-2.5);
    push(s*2.16,6,0,-1,s<0?-4.433:-4.48);
    push(s*1.24,5.6,0,-1,-4.061);
    push(0,3.54,s,0,1.04);
    push(s*3.11,-5.4,0,1,-4.025);
  }
});
