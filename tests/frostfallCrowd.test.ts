import { expect,it } from 'vitest';
import { crowdPose, frostCitizens, frostContacts, nearbyContact } from '../src/sim/FrostCrowd';
import { FROSTFALL } from '../src/world/Frostfall';
import { world } from './harness';
import { BatchedMesh,Group,InstancedMesh,Matrix4,PerspectiveCamera } from 'three/webgpu';
import { FrostCrowd } from '../src/render/FrostCrowd';
import type { Match } from '../src/sim/Match';

it('keeps the nine named contacts at reachable stations across shifts and save boundaries',()=>{
  expect(frostContacts).toHaveLength(9);
  expect(new Set(frostCitizens.map(p=>p.id)).size).toBe(frostCitizens.length);
  for(const district of ['outer','mile','hollow']){
    const residents=frostCitizens.filter(p=>p.district===district);
    expect(residents.length).toBeGreaterThan(20);
    expect(residents.filter(p=>p.to).length).toBeGreaterThan(5);
    expect(residents.filter(p=>p.contact)).toHaveLength(3);
    expect(new Set(residents.map(p=>p.species)).size).toBe(8);
  }
  for(const contact of frostContacts){
    const person=frostCitizens.find(q=>q.id===contact.id)!;
    for(const t of [0,49,165,278,300.1,10390]){
      const p=crowdPose(person,t);
      expect(nearbyContact(p)).toBe(contact);
      expect(nearbyContact({...p,y:p.y+4})).toBeUndefined();
      expect(nearbyContact({...p,x:p.x+3})).toBeUndefined();
    }
  }
});

it('moves continuously across turns and shift changes, and reacts to local conditions',()=>{
  for(const q of frostCitizens.filter(p=>p.to)){
    let reached=false,rested=false;
    const base=300-q.phase*49;
    let last=crowdPose(q,base-.2);
    for(let i=0;i<=1501;i++){
      const p=crowdPose(q,base+i*.2);
      if(Math.hypot(p.x-last.x,p.z-last.z)>.35)throw new Error('Discontinuous gait '+q.id);
      if(!p.pace&&p.breakTime)rested=true;
      if(Math.hypot(p.x-q.to!.x,p.z-q.to!.z)<.01)reached=true;
      last=p;
    }
    expect(reached&&rested,q.id).toBe(true);
  }
  const p=frostCitizens[0],inside=frostCitizens.find(q=>q.y===3)!;
  const event={kind:'blizzard' as const,x:0,y:8,z:0};
  expect(crowdPose(p,0,event).huddle).toBeGreaterThan(.5);
  expect(crowdPose(inside,0,event).huddle).toBe(0);
  expect(crowdPose(p,0,{...event,kind:'aurora'}).lookUp).toBeGreaterThan(0);
  expect(crowdPose(p,0,undefined,{...p,z:p.z+1}).attention).toBe(1);
});

it('keeps contact and travel routes clear of street furniture, walls, stairs and station edges',()=>{
  const {col,terrain}=world('frostfall',FROSTFALL);
  const blocked:string[]=[];
  for(const p of frostCitizens){
    const dx=(p.to?.x??p.x)-p.x,dz=(p.to?.z??p.z)-p.z,n=Math.ceil(Math.hypot(dx,dz)*4)||1;
    for(let i=0;i<=n;i++){
      const x=p.x+dx*i/n,z=p.z+dz*i/n,q={x,y:p.y,z};
      col.resolveCharacter(q,.34,q.y,1.73);
      const h=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,p.y));
      if(Math.hypot(q.x-x,q.z-z)>.02||Math.abs(h-p.y)>.15){
        blocked.push(p.id+' at '+[x,p.y,z].join(',')+' ground='+h);break;
      }
    }
  }
  expect(blocked).toEqual([]);
});

it('keeps walkers out of conversation spaces and gives each walker a clear lane',()=>{
  const close=new Set<string>();
  const span=(a:number,b:number,c:number,d:number)=>
    Math.max(0,Math.min(a,b)-Math.max(c,d),Math.min(c,d)-Math.max(a,b));
  for(let i=0;i<frostCitizens.length;i++){
    const p=frostCitizens[i];
    for(let j=0;j<i;j++){
      const c=frostCitizens[j];
      if(p.y!==c.y)continue;
      const dx=span(p.x,p.to?.x??p.x,c.x,c.to?.x??c.x);
      const dz=span(p.z,p.to?.z??p.z,c.z,c.to?.z??c.z);
      if(Math.hypot(dx,dz)<.89)close.add(p.id+' '+c.id);
    }
  }
  expect([...close]).toEqual([]);
});

it('steps around someone waiting in a pedestrian lane, without shifting other floors',()=>{
  const walker=frostCitizens.find(c=>c.to)!;
  const clock=303-walker.phase*49;
  const p=crowdPose(walker,clock),aside=crowdPose(walker,clock,undefined,p);
  expect(Math.hypot(aside.x-p.x,aside.z-p.z)).toBeGreaterThan(.7);
  const upstairs=crowdPose(walker,clock,undefined,{...p,y:p.y+4});
  expect([upstairs.x,upstairs.z]).toEqual([p.x,p.z]);
});

it('draws both the market and the arcade from a paused camera and releases the crowd',()=>{
  const root=new Group(),camera=new PerspectiveCamera(74,1.7,.1,220);
  const pos={x:0,y:8,z:115},city={clock:22};
  const m={player:{pos},frostfall:{city}} as unknown as Match;
  const people=new FrostCrowd(root,m,camera);
  const survey=(x:number,y:number,z:number,minimum:number)=>{
    camera.position.set(x,y,z);
    camera.lookAt(x,y,z-1);
    people.draw(false);
    expect(people.visible).toBeGreaterThanOrEqual(minimum);
    let instances=0,details=0;
    root.traverse(o=>{
      if(o instanceof BatchedMesh&&o.visible){
        const matrix=new Matrix4();
        for(let i=0;i<o.instanceCount;i++)if(o.getVisibleAt(i)){
          o.getMatrixAt(i,matrix);details++;
          expect(matrix.elements.every(Number.isFinite)).toBe(true);
        }
      }
      if(!(o instanceof InstancedMesh)||!o.visible)return;
      expect(o.count).toBeLessThanOrEqual(o.instanceMatrix.count);
      expect(o.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      instances+=o.count;
    });
    expect(instances).toBeGreaterThan(minimum*5);
    expect(details).toBeGreaterThan(minimum);
  };
  survey(50,9.6,-108,15);survey(-202,9.6,93,3);survey(0,9.6,126,12);
  city.clock+=1.6;people.draw(true);
  people.dispose();
  expect(root.children).toHaveLength(0);
});
