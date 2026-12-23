import {chestnutWashV1} from './IronwildBrushV1';
import { campPaint } from './CampPaint';
import * as T from 'three/webgpu';
import { distance, positionGeometry, smoothstep as falloff, uniform, vec3, vertexColor, texture, vec2 } from 'three/tsl';
import type { Game } from '../Game';
import { clamp, smoothstep } from '../core/math';
import { MAT_WOOD, type Collider } from '../world/Colliders';
import { release, sharedMat } from '../world/Geo';
import type { Handcraft, Trade } from './Handcraft';
import { benchSign, flameBed, forgeX, radial, smithBench, smithX, smithY, tailorBench, workGlove, workpiece } from './BenchArt';

export type CraftStation=Trade;
const stands={smith:{x:-16.64,z:-4.96},tailor:{x:-14.19,z:15.62}};
const trades=['smith','tailor'] as const;
const pinch=new T.Vector3(.113,.264,.137).applyAxisAngle(new T.Vector3(0,1,0),.62);
export function tableSpot(station:CraftStation) {
  const {x,z}=stands[station];
  // Leave a diagonal approach from the Armory's doorway past the end of the anvil.
  return {x:x+(station==='smith'?2.58:1.93),z,yaw:Math.PI/2};
}

/** The benches face east, with room to walk past to the original shop doors. */
export function tableAt(x:number,z:number,yaw:number):CraftStation|undefined {
  for(const station of trades){
    const dx=x-stands[station].x,dz=z-stands[station].z;
    if(dx>.43&&Math.abs(dz)<1.85&&Math.hypot(dx,dz)<3.25&&
      dx*Math.sin(yaw)+dz*Math.cos(yaw)>.48)return station;
  }
}

export class CraftTables {
  private finish=campPaint([.32,.24,.2]);
  private heated=sharedMat.clone();
  private warmth=uniform(1);
  private halo=radial(true);
  private tables={smith:new T.Group(),tailor:new T.Group()};
  private blocks:Collider[]=[];
  private flame=new T.Mesh(flameBed(),new T.MeshBasicMaterial({vertexColors:true}));
  private sparks=new T.InstancedMesh(new T.OctahedronGeometry(.011),new T.MeshBasicMaterial({color:0xffbe52}),35);
  private hammer=new T.Mesh(workGlove(true),this.finish);
  private needle=new T.Mesh(workGlove(false),this.finish);
  private silk=new T.InstancedMesh(new T.CylinderGeometry(.004,.004,1,6),new T.MeshBasicMaterial({color:0xffca56}),12);
  private strand=new T.Vector3();
  private up=new T.Vector3(0,1,0);
  private pose=new T.Object3D();
  private age=Infinity;
  private action:CraftStation='smith';
  private sample?:T.Mesh;
  private pending?:Handcraft;
  private precise=false;
  private index=2;
  private startX=.174;
  private startZ=-.046;
  private time=0;
  private aim=new T.Vector3();
  constructor(private game:Game) {
    const bounce=vertexColor().rgb.mul(vec3(.32,.24,.2));
    // Worktop grain follows the seven planks. Keep the moving flame and tools clear.
    const wash=chestnutWashV1(),p=positionGeometry;
    const board=falloff(.84,.89,p.y).mul(falloff(.963,.98,p.y).oneMinus());
    const grain=texture(wash,vec2(p.x.mul(.56),p.z.mul(1.62))).r.sub(.5).mul(board);
    this.heated.colorNode=(sharedMat.colorNode as T.Node<'vec3'>).mul(grain.add(1));
    this.heated.addEventListener('dispose',()=>wash.dispose());
    const glow=falloff(.12,1.23,distance(positionGeometry,vec3(forgeX,1.32,.08))).oneMinus();
    this.heated.emissiveNode=bounce.add(vertexColor().rgb.add(.018)
      .mul(vec3(1.75,.374,.043)).mul(glow).mul(this.warmth));
    for(const name of trades){
      const smith=name==='smith',root=this.tables[name];
      const {x,z}=stands[name], y=game.terrain.heightAt(x,z);
      root.position.set(x,y,z);root.rotation.y=Math.PI/2;
      root.name=smith?'Blacksmith':'Sewing table';
      const bench=new T.Mesh(smith?smithBench():tailorBench(),smith?this.heated:this.finish);
      bench.castShadow=bench.receiveShadow=true;
      const label=benchSign(smith);
      if(label)root.add(label);
      root.add(bench,radial(false));
      game.gr.scene.add(root);
      this.blocks.push(game.col.addBox(x,z,1.35,.61,root.rotation.y,y,y+1.19,MAT_WOOD));
    }
    this.flame.position.set(forgeX,1.191,.053);
    this.halo.position.set(forgeX,1.338,.266);
    this.sparks.frustumCulled=this.silk.frustumCulled=false;
    this.tables.smith.add(this.flame,this.halo,this.hammer,this.sparks);
    this.tables.tailor.add(this.needle,this.silk);
    this.tick(0);
  }
  display(job?:Handcraft){
    this.pending=undefined;
    if(this.sample){
      this.sample.removeFromParent();
      this.sample.geometry.dispose();
      release(this.sample);
      this.sample=undefined;
    }
    if(job){
      this.sample=new T.Mesh(workpiece(job),this.finish);
      this.tables[job.station].add(this.sample);
    }
  }
  strike(station:CraftStation,good:boolean,index?:number,job?:Handcraft){
    this.age=0;
    this.pending=job;
    this.action=station;
    this.precise=good;
    if(station==='tailor'&&index!==undefined){
      this.index=clamp(index,0,5);
      this.startX=this.needle.position.x-pinch.x;
      this.startZ=this.needle.position.z-pinch.z;
    }
  }

  private embers(reduced:boolean){
    const t=this.age-.135;
    this.sparks.visible=!reduced&&this.action==='smith'&&t>0&&t<.5;
    if(!this.sparks.visible)return;
    this.sparks.count=this.precise?35:12;
    for(let i=0;i<this.sparks.count;i++) {
      const o=this.pose,dir=i*2.399,spread=(1.15+.61*Math.sin(i))*t;
      const v=2+1.35*Math.sin(i*17);
      const dy=t*(v-6*t);
      o.position.set(smithX+Math.cos(dir)*spread,smithY+dy,.092+Math.sin(dir)*spread);
      const size=Math.max(0,1-2*t)*smoothstep(-.15,0,dy);
      o.scale.set(size,3.16*size,size);
      o.rotation.set(0,-dir,Math.atan2(-spread,(v-12*t)*t),'YXZ');
      o.updateMatrix();this.sparks.setMatrixAt(i,o.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate=true;
  }

  private thread(x:number,z:number,hit:number){
    const tip=this.needle.position;
    const contact=this.sample?1.066:1.034;
    let u=x,v=contact,w=z;
    for(let i=1;i<=this.silk.count;i++){
      const a=i/this.silk.count, bow=Math.sin(a*Math.PI),o=this.pose;
      const r=x+.061*a-(.066+.051*hit)*bow;
      const y=contact+(tip.y+.117-contact)*a-.103*bow;
      const s=z+.031*bow;
      const delta=this.strand.set(r-u,y-v,s-w);
      o.position.set((r+u)/2,(y+v)/2,(s+w)/2);
      o.scale.set(1,delta.length()+.002,1);
      o.quaternion.setFromUnitVectors(this.up,delta.normalize());
      o.updateMatrix();this.silk.setMatrixAt(i-1,o.matrix);
      u=r;v=y;w=s;
    }
    this.silk.instanceMatrix.needsUpdate=true;
  }

  tick(dt:number){
    const reduced=this.game.settings.data.reducedMotion;
    this.time+=dt;this.age+=dt;
    if(this.pending&&(reduced||this.age>=.135))this.display(this.pending);
    // frame() reveals only the hand belonging to this frame's work surface.
    const sewing=this.needle.visible;
    this.hammer.visible=this.silk.visible=this.needle.visible=false;
    const t=this.time;
    this.flame.scale.y=reduced?1:1+.19*Math.sin(9*t)+.13*Math.cos(17*t);
    this.flame.rotation.z=reduced?0:.09*Math.sin(7*t);
    this.warmth.value=this.flame.scale.y;
    this.halo.scale.setScalar(.427+.108*this.flame.scale.y);
    const hit=smoothstep(0,.135,this.age)*(1-smoothstep(.155,.48,this.age));
    this.hammer.position.set(.341,smithY+.17,.752);
    this.hammer.rotation.set(reduced?.143:.263-.263*(this.action==='smith'?hit:0),.671,0,'YXZ');
    const reach=reduced?1:smoothstep(0,.112,this.age);
    const x=this.startX+((this.index%3-1)*.174-this.startX)*reach;
    const z=this.startZ+((this.index<3?-.046:.238)-this.startZ)*reach;
    this.needle.position.set(x+pinch.x,1.539-(this.action==='tailor'&&!reduced?hit:0)*.258,z+pinch.z);
    this.needle.rotation.y=.62;
    this.embers(reduced);
    if(sewing||!dt)this.thread(x,z,reduced?0:hit);
  }

  frame(station:CraftStation){
    this.hammer.visible=station==='smith';
    this.silk.visible=this.needle.visible=station==='tailor';
    const w=innerWidth,h=innerHeight;
    const rect=document.getElementById('wc-panel')?.getBoundingClientRect();
    const portrait=w<=760&&w<=h;
    const left=portrait?0:rect?.right||Math.min(455,w*.42),height=portrait?rect?.top||h*.4:h;
    const camera=this.game.gr.camera, p=this.tables[station].position;
    camera.position.set(p.x+2.18,p.y+2.44,p.z-.37);
    this.aim.set(p.x,p.y+1.206,p.z);
    camera.lookAt(this.aim);
    const span=Math.max(2.28*h/Math.max(1,height),3.403*h/Math.max(1,w-left));
    camera.fov=Math.atan(span/(2*camera.position.distanceTo(this.aim)))*360/Math.PI;
    camera.setViewOffset(w,h,-left*.5,(h-height)*.5,w,h);
  }
  dispose(){
    for(const block of this.blocks)this.game.col.remove(block);
    for(const root of Object.values(this.tables)){
      root.removeFromParent();
      root.traverse(o=>{
        if(o instanceof T.Mesh){
          o.geometry.dispose();
          if(o.material!==this.finish)o.material.dispose();
        }
      });
      release(root);
    }
    this.finish.dispose();
  }
}
