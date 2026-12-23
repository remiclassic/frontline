import * as T from 'three/webgpu';
import {attribute,positionLocal,sin,smoothstep,time,vec3} from 'three/tsl';
import {mulberry32} from '../core/math';
import {tri,type V3} from '../render/creatures/Sculpt';
import {LOOK} from '../render/Look';
import {GeoAcc,UNIT} from './Geo';
import {MAP,MAP_HALF,riverX} from './Layout';
import type {Terrain} from './Terrain';

import {rollFish,type RiverSpecies,type RiverCatch} from './RiverSpecies';

export interface RiverSchool {x:number;z:number;fish:(RiverCatch & {mesh:T.Mesh})[]}
function fishShape(species:RiverSpecies){
  const a=new GeoAcc();
  a.prim(UNIT.ico,0,0,0,.165,.235,.65,species.flank);
  a.prim(UNIT.ico,0,.046,-.01,.157,.159,.55,species.back);
  for(const side of [-1,1]){
    a.prim(UNIT.ico,side*.053,.025,.19,.042,.046,.046,0x152338);
    tri(a,[0,0,-.19],[0,side*.129,-.41],[0,0,-.36],species.fin);
    tri(a,[0,-.035,.087],[side*.12,-.1,-.09],[0,-.06,-.08],species.fin);
  }
  tri(a,[0,.064,.05],[0,.178,-.12],[0,.05,-.18],species.fin);
  return a.build();
}

// Bake plants and stone into short reaches. Only nearby schools need transforms.
export function riverLife(root:T.Group,terrain:Terrain){
  const random=mulberry32(MAP.terrain.seed+975);
  const clock=time.mul(LOOK.waterAnim);
  const bed=new T.MeshLambertNodeMaterial({vertexColors:true,side:T.DoubleSide});
  const sway=sin(positionLocal.z.mul(1.9).add(positionLocal.x).add(clock.mul(2))).mul(attribute('bend','float'));
  bed.positionNode=positionLocal.add(vec3(sway.mul(.35),0,sway));
  const body=new T.MeshLambertNodeMaterial({vertexColors:true,side:T.DoubleSide});
  const tail=smoothstep(.04,.41,positionLocal.z.negate());
  body.positionNode=positionLocal.add(vec3(sin(clock.mul(12).add(positionLocal.z.mul(6))).mul(tail).mul(.09),0,0));
  const spots:RiverSchool[]=[];
  const stock=mulberry32(MAP.terrain.seed+1803); 
  const shapes=new Map<RiverSpecies,T.BufferGeometry>(), reaches:Array<(eye:T.Vector3,t:number)=>void>=[];
  for(let start=-MAP_HALF;start<MAP_HALF;start+=24){
    const group=new T.Group(), a=new GeoAcc(), bend:number[]=[];
    const mid=start+12, cx=riverX(mid);
    for(let i=0;i<76;i++){
      const z=start+random()*24, d=(random()-.5)*10,x=riverX(z)+d,y=terrain.heightAt(x,z);
      if(y> -1.1)continue;
      const r=.12+random()**3*(Math.abs(d)>1.7?1.16:.38);
      a.prim(UNIT.ico,x,y+.035,z,r*1.3,r*.91,r,[0x526362,0x887662,0x526878,0xaaa07e][i%4],random(),random()*6,random());
    }
    while(bend.length<a.vertexCount)bend.push(0);
    for(let i=0;i<31;i++){
      const z=start+random()*24,x=riverX(z)+(i%2?1:-1)*(.85+random()*3.7),y=terrain.heightAt(x,z);
      if(y> -1.2)continue;
      const h=Math.min(-y*.75,.36+random()*1.05);
      for(let j=0;j<9;j++){
        const angle=random()*6.28,u=Math.cos(angle),v=Math.sin(angle),height=h*(.45+random()*.62);
        const point=(t:number,w:number):V3=>[x+u*(.1+t*.33)+v*w,y-.2+height*t,z+v*(.1+t*.33)-u*w+.21*t*t];
        const l=point(.56,-.063),r=point(.56,.063);
        tri(a,point(0,0),l,r,0x176347);
        tri(a,l,point(1,0),r,[0xaacf48,0x4ab773,0x75d298][i%3]);
        bend.push(0,.044,.044,.044,.145,.044);
      }
    }
    if(!a.vertexCount)continue;
    const geo=a.build();
    geo.setAttribute('bend',new T.Float32BufferAttribute(bend,1));
    group.add(new T.Mesh(geo,bed));
    const schools:Array<(t:number)=>void>=[];
    for(const z of [mid-6,mid+6]){
      const x=riverX(z),slope=(riverX(z+3)-riverX(z-3))/6;
      const phase=random()*6.28;
      // Reserve the entire ellipse and a margin for fins and vertical bob.
      let floor=-Infinity;
      for(let dz=-4;dz<=4;dz++)for(const dx of [-1.5,0,1.5])
        floor=Math.max(floor,terrain.heightAt(x+slope*dz+dx,z+dz));
      if(floor> -1.1)continue;
      const school:RiverSchool['fish']=[];
      spots.push({x,z,fish:school});
      for(let i=0;i<6;i++){
        const specimen=rollFish(stock);
        const species=specimen.species;
        if(!shapes.has(species))shapes.set(species,fishShape(species));
        const f=new T.Mesh(shapes.get(species),body),radius=.68+random()*.59;
        const y=Math.min(-.57,Math.max(floor+.5,-1.28-random()*1.07));
        const length=specimen.cm/73;
        const girth=length**.72;
        f.scale.set(girth,girth,length);
        school.push({...specimen,mesh:f});
        group.add(f);
        schools.push(t=>{
          const angle=phase+t*.39+i*.29,c=Math.cos(angle),s=Math.sin(angle);
          f.position.set(x+radius*c+slope*3*s,y+.12*Math.sin(angle*3),z+3*s);
          f.rotation.y=Math.atan2(-radius*s+slope*3*c,3*c);
        });
      }
    }
    root.add(group);
    group.visible=false;
    reaches.push((eye,t)=>{
      group.visible=eye.y<5 && Math.abs(eye.z-mid)<40 && Math.abs(eye.x-cx)<38;
      if(group.visible)for(const move of schools)move(t);
    });
  }
  return {spots,update(eye:T.Vector3,t:number){for(const update of reaches)update(eye,t)}};

}
