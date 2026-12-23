import {expect,it} from 'vitest';
import {Vector3} from 'three/webgpu';
import {blankBook,validBook} from '../src/living/FieldBook';
import {fitTack,StagPace} from '../src/living/StagPace';
import {Suspension} from '../src/sim/Suspension';
import {StagRig} from '../src/living/StagRig';
import {loadHunter,saveHunter} from '../src/core/Hunts';

it('round-trips ownership in the hunter save and rejects stale tack writes',()=>{
 let data:string|null=null;
 const store={getItem:()=>data,setItem:(_:string,value:string)=>{data=value;}};
 const old=loadHunter(store),next=structuredClone(old);
 next.fieldBook={...blankBook(),found:[7],mount:{name:'Bramble',dye:1,charm:7}};
 expect(saveHunter(next,old,store)).toBe(true);
 expect(loadHunter(store).fieldBook).toEqual(next.fieldBook);
 const stale=structuredClone(next);
 stale.fieldBook!.mount!.dye=2;
 expect(saveHunter(stale,old,store)).toBe(false);
 expect(loadHunter(store).fieldBook?.mount?.dye).toBe(1);
});

it('keeps older journals valid and requires ownership and earned charms',()=>{
 const b=blankBook();
 expect(validBook(b)).toBe(true);
 expect(fitTack(b,'n2')).toBe(false);
 b.mount={name:'Tinstride',dye:0};
 expect(fitTack(b,'n2')).toBe(true);
 expect(fitTack(b,'d3')).toBe(true);
 expect(fitTack(b,'c5')).toBe(false);
 for(const a of ['d-1','n10','c1x','nconstructor','d9'])expect(fitTack(b,a)).toBe(false);
 b.found.push(5);
 expect(fitTack(b,'c5')).toBe(true);
 const copy=JSON.parse(JSON.stringify(b));
 expect(validBook(copy)).toBe(true);
 expect(copy.mount).toEqual({name:'Kettle',dye:3,charm:5});
 expect(fitTack(copy,'c5')).toBe(true);
 expect(copy.mount.charm).toBeUndefined();
 for(const bad of [{charm:6},{name:'<img>'},{dye:5},{dye:.1}])
  expect(validBook({...b,mount:{...b.mount,...bad}})).toBe(false);
});
it('limits speed around town and requires rest after sustained sprinting',()=>{
 const pace=new StagPace();
 for(let n=0;n<144;n++)pace.step(1/60,pace.speed,true,true);
 expect(pace.speed).toBeCloseTo(2.7);
 expect(pace.stamina).toBe(1);
 for(let n=0;n<90;n++)pace.step(1/60,pace.speed,false,false);
 expect(pace.gait).toBe('Trot');
 for(let n=0;n<120;n++)pace.step(1/60,pace.speed,true,false);
 expect(pace.gait).toBe('Sprint');
 for(let n=0;n<442;n++)pace.step(1/60,pace.speed,true,false);
 expect(pace.tired).toBe(true);
 expect(pace.gait).toBe('Trot');
 for(let n=0;n<315;n++)pace.step(1/60,0,false,false);
 expect(pace.stamina).toBe(1);
 expect(pace.tired).toBe(false);
});
it('fits the vehicle suspension to all four hoof contacts',()=>{
 const s=new Suspension('tinstride');
 const v={pos:new Vector3(),type:'tinstride' as const,yaw:0,speed:0,pitch:0,roll:0,steer:0,passengers:0,driver:null,tow:null};
 s.step(v,.016,(x,z)=>.21*x-.1*z,-1);
 expect(s.contacts).toHaveLength(4);
 expect(v.roll).toBeCloseTo(Math.atan(.21));
 expect(v.pitch).toBeCloseTo(Math.atan(.1));
});
it('batches the stag by joint and releases each piece including tack',()=>{
 const m=new StagRig({name:'Bramble',dye:1,charm:1});
 let count=0;
 m.root.traverse((o:any)=>o.geometry?.addEventListener('dispose',()=>count++));
 m.pose(2,new Float64Array(4),1,.02,.2,16);
 m.dispose();
 expect(count).toBe(11);
});
