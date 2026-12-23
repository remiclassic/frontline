import {expect,test} from 'vitest';
import * as T from 'three/webgpu';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {MAT_METAL,MAT_STONE,MAT_SAND,MAT_WOOD} from '../src/world/Colliders';
import {adjustDetail} from '../src/render/SceneryBatch';

for(const camp of [true,false])test((camp?'Warcamp':'Valley')+' mill preserves collision, pivot and swept sail clearance at every LOD',()=>{
  const {builder,col,terrain,nav}=camp?world('warcamp',CAMP_MAP):world('valley');
  const mesh=(name:string)=>builder.scenery.children.find(o=>o.name===name) as T.Mesh;
  const body=mesh('Ironwild windmill'),rotor=mesh('Flax sails');
  const yaw=camp?.825:-1.04,depth=camp?3.862:3.497;
  const x=rotor.position.x-depth*Math.sin(yaw),z=rotor.position.z-depth*Math.cos(yaw);
  const floor=terrain.heightAt(x,z);
  if(camp){expect(x).toBeCloseTo(-63);expect(z).toBeCloseTo(-18);}
  const proxy=col.all.find(c=>Math.hypot(c.x-x,c.z-z)<.001&&c.kind===1&&c.y1>floor+8);
  expect(proxy?.r).toBe(2.4);
  expect(proxy?.mat).toBe(camp?MAT_METAL:MAT_STONE);
  expect(proxy?.y1).toBeCloseTo(floor+(camp?8.968:9));
  expect(nav.isBlocked(x,z)).toBe(true);
  const local=(u:number,d:number)=>({x:x+u*Math.cos(yaw)+d*Math.sin(yaw),z:z-u*Math.sin(yaw)+d*Math.cos(yaw)});
  const radiusPlayer=camp?.34:.4;
  const move=(p:{x:number;z:number})=>col.resolveCircle(p,radiusPlayer,terrain.heightAt(p.x,p.z),1.76,.4);
  // Walk both edges and center of the entrance paving. Stop at the actual
  // doorway, not an imaginary circle spanning the recessed front.
  for(const u of [-.52,0,.52]){
    for(let i=0;i<=30;i++)expect(move(local(u,6.75-i*.1))).toBe(false);
    expect(move(local(u,3.48))).toBe(true);
  }
  // Continuous walking routes around the loaded mill. The old 4.5 m
  // circle passed through the cart wheels and the stacked grain.
  const route=[[0,4.5],[3.58,3.8],[4.4,2.76],[7.1,2.76],[7.1,.26],[4.65,-.2],[4.5,-3],
    [2.5,-4.5],[-2.5,-4.5],[-4.5,-3],[-6,-1.4],[-6,1.85],[-4,3.76],[-2.3,4.38],[0,4.5]];
  for(const path of [route,[...route].reverse()])for(let i=1;i<path.length;i++){
    const [u,d]=path[i-1],[U,D]=path[i];
    for(let n=0;n<=60;n++)expect(move(local(u+(U-u)*n/60,d+(D-d)*n/60)), 'lane '+i+' step '+n).toBe(false);
  }
  for(const [name,u,d,mat] of [
    ['barrel',-3.21,2.49,MAT_WOOD],['crate',2.83,2.645,MAT_WOOD],
    ['loose sack',-2.3,3.017,MAT_SAND],['stored grain',-4.92,.766,MAT_SAND],
    ['front post',-5.24,1.286,MAT_WOOD],['back post',-5.24,-.64,MAT_WOOD],
    ['cart bed',4.52,1.48,MAT_WOOD],['shafts',6.17,1.48,MAT_WOOD]
  ] as const){
    const p=local(u,d);
    expect(move({...p}),name).toBe(true);
    expect(col.all.some(c=>c.mat===mat&&Math.hypot(c.x-p.x,c.z-p.z)<.12+c.r),name).toBe(true);
  }
  // Push diagonally into the long sides. The character should slide past
  // the wheel assembly and clear the outside of the shelter in either direction.
  for(const sign of [-1,1]){
    for(const [u,d,du,dd] of [[5.12+sign*1.48,2.66,-sign*.052,-.01],[-5.77,.32+sign*1.5,.01,-sign*.052]]){
      const p=local(u,d),step=local(du,dd);
      for(let j=0;j<60;j++){
        p.x+=step.x-x;p.z+=step.z-z;
        move(p);
      }
      const dest=local(u+60*du,d+60*dd);
      const v=Math.abs(du)>Math.abs(dd)?local(1,0):local(0,1);
      const lag=Math.abs((p.x-dest.x)*(v.x-x)+(p.z-dest.z)*(v.z-z));
      // Check tangential progress, since the normal component is blocked.
      expect(lag,'slide from '+u+','+d).toBeLessThan(.32);
    }
  }
  for(let i=0;i<360;i++){
    const angle=i*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
    const at=(r:number)=>local(r*s,r*c);
    const p=at(7.2);
    for(let j=0;j<68;j++){
      p.x-=.065*Math.sin(yaw+angle);p.z-=.065*Math.cos(yaw+angle);
      move(p);
    }
    // A glancing approach slides along the front. Measure the final contact
    // against both the circular skirt and the recessed entrance plane.
    const forward=(p.x-x)*Math.sin(yaw)+(p.z-z)*Math.cos(yaw);
    expect(Math.max(Math.hypot(p.x-x,p.z-z)-3.76,forward-3.22),'approach '+i)
      .toBeGreaterThan(radiusPlayer-.01);
  }
  expect(rotor.position.y-floor).toBeCloseTo(camp?7.886:8.614);
  expect(rotor.rotation.y).toBe(yaw);
  expect(rotor.userData.spinSpeed).toBe(.264);
  expect(builder.districts).toContain(body.geometry);
  for(const m of [body,rotor]){
    const g=m.geometry;
    expect(g.index?.count).toBe(g.userData.ranges[2]);
    expect(g.userData.ranges[0]).toBeLessThan(g.userData.ranges[1]);
    expect(g.userData.ranges[1]).toBeLessThan(g.userData.ranges[2]);
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
  }
  const g=rotor.geometry,p=g.attributes.position;
  for(const [dist,level] of [[5,2],[48,1],[150,0],[5,2]]){
    adjustDetail(body.geometry,new T.Vector3(x,floor+dist,z),40);
    expect(body.geometry.userData.detailLevel).toBe(level);
    const tips=new Set<number>();
    for(let j=0;j<g.userData.ranges[level];j++){
      const i=g.index!.getX(j),u=p.getX(i),v=p.getY(i),r=Math.hypot(u,v);
      if(r>6)tips.add(Math.round(Math.atan2(v,u)*2/Math.PI)&3);
    }
    expect(tips.size).toBe(4);
  }
  // Trace through the bevel gaps toward the arch. Every ray must meet
  // opaque joinery before it reaches the plaster or the hollow interior.
  const ray=new T.Raycaster();
  const entry=local(0,3.45);
  const doorDir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  ray.far=.494;
  for(const level of [0,1,2]){
    body.geometry.setDrawRange(0,body.geometry.userData.ranges[level]);
    for(const u of [-.666,-.555,-.333,-.111,.111,.333,.555,.666]){
      for(const h of [.23,.86,1.55,1.96,2.21]){
        ray.set(new T.Vector3(entry.x+u*Math.cos(yaw),floor+h,entry.z-u*Math.sin(yaw)),doorDir);
        expect(ray.intersectObject(body,false).length,'door '+[level,u,h]).toBeGreaterThan(0);
      }
    }
  }
  // Scan across the outside post from shoulder height into the eave.
  ray.far=.36;
  for(const d of [-.64,1.286]){
    const side=local(-5.53,d);
    const across=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    for(let i=0;i<=22;i++){
      ray.set(new T.Vector3(side.x,floor+1.84+i*.02,side.z),across);
      expect(ray.intersectObject(body,false).length,'post '+[d,i]).toBeGreaterThan(0);
    }
  }
  let radius=0,back=0;
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i));
    radius=Math.max(radius,r);
    if(r>1)back=Math.min(back,p.getZ(i));
  }
  let clearance=Infinity;
  for(let j=0;j<360;j++){
    const t=j*Math.PI/180,u=radius*Math.cos(t);
    clearance=Math.min(clearance,rotor.position.y+radius*Math.sin(t)-terrain.heightAt(
      rotor.position.x+u*Math.cos(yaw),rotor.position.z-u*Math.sin(yaw)));
  }
  // Probe the plane of the sails against the world's solid scenery, including
  // tree trunks. The existing central cylinder sits behind this plane.
  const contacts=col.all.filter(c=>{
    if(c===proxy)return false;
    const dx=c.x-rotor.position.x,dz=c.z-rotor.position.z;
    const gap=Math.max(0,Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))-.27);
    const width=c.kind===1?c.r:c.hx*Math.abs(c.c*Math.sin(yaw)-c.s*Math.cos(yaw))
      +c.hz*Math.abs(c.s*Math.sin(yaw)+c.c*Math.cos(yaw));
    const vertical=Math.max(0,c.y0-rotor.position.y,rotor.position.y-c.y1);
    return gap<width&&Math.hypot(Math.max(0,Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))-c.r),vertical)<radius;
  });
  expect(contacts.map(c=>[c.x,c.z])).toEqual([]);
  expect(clearance).toBeGreaterThan(.35);
  const wall=body.geometry.attributes.position;
  // The fixed skyline range contains the building without the loose yard
  // goods. Probe the actual plinth and post vertices with a 3 cm tolerance.
  const exposed=[];
  for(let j=0;j<body.geometry.userData.ranges[0];j++){
    const i=body.geometry.index!.getX(j),h=wall.getY(i)-floor;
    if(h<.2||h>1.55)continue;
    const point={x:wall.getX(i),z:wall.getZ(i)};
    if(!col.resolveCircle(point,.03,floor,1.76,.4))exposed.push([point.x-x,h,point.z-z]);
  }
  expect(exposed.slice(0,3)).toEqual([]);
  let front=-Infinity;
  for(let i=0;i<wall.count;i++){
    const h=wall.getY(i)-floor;
    if(h<.85)continue;
    const dx=wall.getX(i)-x,dz=wall.getZ(i)-z;
    const u=dx*Math.cos(yaw)-dz*Math.sin(yaw);
    if(Math.hypot(u,wall.getY(i)-rotor.position.y)<.85)continue;
    front=Math.max(front,dx*Math.sin(yaw)+dz*Math.cos(yaw));
  }
  expect(front).toBeLessThan(depth+back);
});
