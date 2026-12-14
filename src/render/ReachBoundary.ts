import * as T from 'three/webgpu';
import type { Match } from '../sim/Match';
import { ironTarget } from '../sim/Modes';
import type { ObjectiveDef } from '../world/MapDef';
import type { Terrain } from '../world/Terrain';
import { release } from '../world/Geo';

/** The same circle used by capture logic, surveyed along its circumference.
 * A low skirt meets uneven ground. The upper edge fades out above the trim. */
export function sectorBoundary({x,z,r}:ObjectiveDef, terrain:Pick<Terrain,'heightAt'>) {
  const positions:number[]=[], colors:number[]=[], indices:number[]=[];
  const segments=320;
  function vertex(px:number,py:number,pz:number,alpha:number) {
    positions.push(px,py,pz);
    colors.push(1,1,1,alpha);
  }
  for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments, c=Math.cos(a), s=Math.sin(a);
    const px=x+c*r, pz=z+s*r, y=terrain.heightAt(px,pz);
    const tick=i%20===0;
    vertex(px,y-.15,pz,.2);
    vertex(px,y+.07,pz,.96);
    vertex(px,y+.16,pz,.94);
    vertex(px,y+(tick?1.45:.78),pz,0);
    for(let j=0;j<3;j++){
      const k=i*4+j, next=((i+1)%segments)*4+j;
      indices.push(k,next,k+1,k+1,next,next+1);
    }
  }
  // Gilt lozenges punctuate the perimeter, like the objective insignia.
  for(let i=0;i<segments;i+=20) {
    const a=i*Math.PI*2/segments, dx=Math.sin(a)*.19, dz=Math.cos(a)*.19;
    const [px,y,pz]=positions.slice(i*12+3,i*12+6), k=positions.length/3;
    vertex(px,y+.23,pz,.95);
    vertex(px+dx,y+.56,pz,.95);
    vertex(px,y+.89,pz,.95);
    vertex(px-dx,y+.56,pz,.95);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  return geometry;
}

/** Only the current sector draws. Keep the mesh in the scene for shader
 * warmup and replace the geometry only when the line advances. */
export class ReachBoundary {
  private mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  private target:number;
  constructor(scene:T.Scene,private m:Match) {
    this.target=ironTarget(m,m.player.team);
    const mat=new T.MeshBasicMaterial({color:0xffcf68,vertexColors:true,
      side:T.DoubleSide,transparent:true,depthWrite:false});
    mat.forceSinglePass=true;
    this.mesh=new T.Mesh(sectorBoundary(m.objectives[this.target].def,m.terrain),mat);
    this.mesh.name='Active sector perimeter';
    scene.add(this.mesh);
  }
  update(camera:T.Vector3, reducedMotion:boolean) {
    const m=this.m, target=ironTarget(m,m.player.team);
    const o=m.objectives[target];
    if(!o || m.over) { this.mesh.visible=false; return; }
    const distance=Math.hypot(camera.x-o.def.x,camera.z-o.def.z);
    this.mesh.visible=distance<145;
    if(!this.mesh.visible)return;
    if(target!==this.target){
      this.mesh.geometry.dispose();
      this.mesh.geometry=sectorBoundary(o.def,m.terrain);
      this.target=target;
    }
    const mat=this.mesh.material;
    mat.color.setHex(o.contested ? 0xff8653 : o.owner===m.player.team ? 0x76e4ff : 0xffcf68);
    mat.opacity=Math.min(1,(145-distance)/40)*(reducedMotion ? .9 : .9+.09*Math.sin(m.time*2.4));
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    release(this.mesh);
  }
}
