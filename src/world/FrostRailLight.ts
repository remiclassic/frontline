import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three/webgpu';
import type { V3 } from '../render/creatures/Sculpt';
import { frostRailStops, frostUndercroft } from './Frostfall';
import { railLayer, railZone, type RailZone } from './FrostRailLayer';
import type { FrostWorks } from './FrostfallWorks';

/** Radial pools baked onto the station floor and wall faces. Three
 * rings of vertex falloff preserve the wet edges of the paving without
 * requiring lights, additional shadow maps or full-screen passes. */
class Spill {
  position:number[]=[];
  tint:number[]=[];
  indices:number[]=[];
  private disk(p:V3,u:V3,v:V3,intensity:number){
    const base=this.position.length/3,sides=10;
    const add=(x:number,y:number,k:number)=>{
      for(let i=0;i<3;i++)this.position.push(p[i]+u[i]*x+v[i]*y);
      const l=Math.abs(intensity)*k;
      if(intensity>0)this.tint.push(l,l*.42,l*.111);
      else this.tint.push(l*.085,l*.45,l);
    };
    add(0,0,1);
    for(let j=0;j<3;j++){
      const r=[.18,.49,1][j],k=[.67,.22,0][j];
      for(let i=0;i<sides;i++){
        const t=i*2*Math.PI/sides;
        add(r*Math.cos(t),r*Math.sin(t),k);
        const a=base+1+j*sides+i,b=base+1+j*sides+(i+1)%sides;
        if(j)this.indices.push(a-sides,a,b,b,b-sides,a-sides);
        else this.indices.push(base,a,b);
      }
    }
  }
  floor(x:number,y:number,z:number,rx:number,rz:number,light:number){
    this.disk([x,y,z],[rx,0,0],[0,0,-rz],light);
  }
  wall(x:number,y:number,z:number,light:number){
    this.disk([x,y,z],[0,0,-1.76],[0,1.49,0],light);
  }
  build(){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.position,3));
    geo.setAttribute('color',new Float32BufferAttribute(this.tint,3));
    geo.setIndex(this.indices);
    const mat=new MeshBasicMaterial({vertexColors:true,transparent:true,blending:AdditiveBlending,
      depthWrite:false,toneMapped:false,fog:false});
    geo.addEventListener('dispose',()=>mat.dispose());
    const mesh=new Mesh(geo,mat);
    mesh.name='North Gate · lamplight';
    return mesh;
  }
}

export function railLight(city:FrostWorks){
  const layers=new Map<RailZone,Spill>();
  function at(key:RailZone){
    let b=layers.get(key);
    if(!b)layers.set(key,b=new Spill());
    return b;
  }
  for(const {z} of frostRailStops){
    const g=at(railZone(z));
    for(const s of [-1,1]){
      g.floor(8.99,3.101,z+6*s,1.79,3.56,.163);
      g.floor(8.99,3.101,z+6*s,.24,1.88,.091);
      g.floor(8.92,3.101,z+15.48*s,1.51,3.53,.137);
      g.wall(7.541,5.8,z+15.48*s,.29);
      for(const t of [-1,1])g.floor(3.33*t,3.155,z+5.46*s,1.08,2.76,.17);
    }
  }
  for(let z=-190;z<=50;z+=20){
    if(frostRailStops.some(s=>Math.abs(z-s.z)<20))continue;
    const g=at(railZone(z));
    g.floor(9.09,3.101,z,1.63,3.43,.104);
    if(z>=-130&&z<=-60)g.wall(7.537,5.8,z,.27);
  }
  const {x,z}=frostUndercroft;
  const shelter=at('north');
  for(const t of [-1,1])shelter.floor(x,3.15,z+t*5.33,2.43,1.48,.241);
  shelter.wall(-17.41,4.47,z,.31);
  shelter.floor(-15.04,3.151,z,1.87,2.41,.26);
  const garage=at('garage');
  for(const s of [-1,1])for(const i of [0,1,2,4]){
    const z=15+10.91*i,x=-265+3.19*s;
    garage.floor(x,3.052,z,3.63,5.02,i===1?-.139:.19);
    garage.floor(x,3.052,z,.35,2.83,i===1?-.077:.128);
  }
  for(const [key,spill] of layers)railLayer(city,key).add(spill.build());
}
