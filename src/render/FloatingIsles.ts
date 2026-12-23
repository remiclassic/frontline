import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, float, length, max, mix, normalLocal, normalize,
  positionLocal, positionWorld, pow, sin, smoothstep, texture, uniform, varying,
  vec2, vec3, vertexColor } from 'three/tsl';
import { mapSize } from '../world/Layout';
import type { MapDef } from '../world/MapDef';
import { buildIsles, type IsleAnchor } from './IsleTerrain';
import { LOOK, NOISE_TEX } from './Look';

/** The islands live in the same scaled space as a distant landscape model.
 * Scale the viewer's displacement as well, so a formation has a fixed bearing
 * from each point on the map, even on the 2 km battlefields. */
export class FloatingIsles {
  private readonly clock=uniform(0);
  private readonly earth=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicNodeMaterial({fog:false}));
  private readonly falls=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicNodeMaterial({
    fog:false,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
  }));
  private parallax=1;
  private core=0;
  centers:readonly IsleAnchor[]=[];
  satellites:readonly IsleAnchor[]=[];
  get offset(){return this.earth.position}

  constructor() {
    const drift=attribute('drift','vec3');
    const beat=this.clock.mul(drift.y).add(drift.x);
    const delta=vec3(sin(beat.mul(.73)).mul(.45),sin(beat),sin(beat.mul(.5)).mul(.32)).mul(drift.z);
    this.earth.material.positionNode=positionLocal.add(delta);
    const view=positionWorld.sub(cameraPosition);
    const ray=normalize(view), dist=length(view);
    const sun=max(0,dot(ray,LOOK.sunDir));
    const backlit=pow(sun,8).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
    // Distant rock sits above the ground fog. Keep the separation between
    // the two ranges even as a cloud front washes colour out of the hills.
    const far=smoothstep(340,1330,dist);
    const low=smoothstep(.13,.49,ray.y).oneMinus();
    const depth=far.mul(.53).add(low.mul(.18)).add(.084);
    const haze=mix(depth,float(.88),LOOK.fogHeight.oneMinus().mul(.72));
    const air=mix(LOOK.mid,LOOK.fogCol,low.mul(.56)).add(LOOK.sunCol.mul(backlit).mul(.48));
    const day=LOOK.night.mul(-.83).add(1);
    const incidence=max(0,dot(normalLocal,LOOK.sunDir));
    const sky=vec3(.37,.48,.68).mul(normalLocal.y.mul(.32).add(.85)).mul(day);
    const light=LOOK.sunCol.mul(incidence).mul(LOOK.sunVis.mul(1.08).add(.26)).mul(day);
    const base=vertexColor().rgb;
    const luminous=smoothstep(1.2,1.9,max(max(base.r,base.g),base.b));
    const flicker=sin(beat.mul(2.3).add(positionLocal.y.mul(.022))).mul(.13).add(.88);
    const crystal=base.mul(flicker).mul(LOOK.night.mul(.81).add(.47));
    const stone=base.mul(sky.add(light)).add(LOOK.sunCol.mul(backlit).mul(.075));
    const lit=mix(stone,crystal.mul(LOOK.bloomWave.w.mul(1.25).add(1)),luminous);
    const rim=pow(sun,74).mul(LOOK.sunVis).mul(.24);
    this.earth.material.colorNode=varying(mix(lit,air,haze).add(LOOK.sunCol.mul(rim)).add(LOOK.lightning.mul(.56)));

    // A handful of translucent strips. The spray peels away downwind and
    // dissolves before reaching the mountains. No particle simulation.
    const flow=attribute('flow','vec3');
    const drop=flow.y, across=flow.x, veil=flow.z;
    const gust=sin(beat.mul(2.1).sub(drop.mul(4))).mul(4).add(6).mul(drop).mul(drop);
    const wind=mix(gust,sin(beat).mul(14),veil).mul(LOOK.wind);
    this.falls.material.positionNode=positionLocal.add(delta).add(vec3(wind,0,0));
    const stream=vec2(across.mul(.32),drop.mul(.24).sub(this.clock.mul(.088)));
    const cloud=vec2(across.mul(.25).sub(this.clock.mul(.009)),drop.mul(.08)).add(drift.x);
    const current=texture(NOISE_TEX,mix(stream,cloud,veil));
    const edge=across.mul(across.oneMinus());
    const fade=smoothstep(.05,.97,drop).oneMinus().mul(smoothstep(0,.22,edge));
    const sheet=fade.mul(current.r.mul(.84).add(.22)).mul(LOOK.fogHeight.mul(.65).add(.35));
    const puff=edge.mul(drop).mul(drop.oneMinus()).mul(16);
    const mist=puff.mul(puff).mul(smoothstep(.22,.9,current.r)).mul(LOOK.cover.mul(.22).add(.46));
    this.falls.material.opacityNode=mix(sheet,mist,veil);
    const water=mix(base.mul(day.mul(1.2).add(.35)),air,haze.mul(.69));
    const vapour=mix(LOOK.cloudCol,air,float(.35)).add(LOOK.lightning);
    this.falls.material.colorNode=varying(mix(water,vapour,veil));
    this.earth.name='Floating islands';
    this.falls.name='Skyfalls';
    this.earth.renderOrder=8; // behind solid scenery, ahead of billows and the sky
    this.falls.renderOrder=-2;
    this.earth.frustumCulled=this.falls.frustumCulled=false;
  }

  setMap(scene:THREE.Scene,map:MapDef) {
    // Frostfall has its own city skyline above the street haze.
    this.earth.visible=this.falls.visible=!['glacier','cairns','oathstone','longnight','cinder','amber','reedlight','lanternfleet','hollow','meridian','silt','ebbgate','ledger','frostfall','sounding','farlantern','whirlpool','understep','exchange'].includes(map.id);
    const {earth,falls,core,centers,satellites}=buildIsles(map);
    this.centers=centers;
    this.satellites=satellites;
    this.earth.geometry.dispose();
    this.falls.geometry.dispose();
    this.earth.geometry=earth;
    this.falls.geometry=falls;
    this.core=core;
    this.parallax=Math.min(1,410/mapSize(map));
    if(!this.earth.parent)scene.add(this.earth,this.falls);
  }

  update(dt:number,eye:THREE.Vector3,detail:boolean,reducedMotion:boolean) {
    if(!this.core||!this.earth.visible)return;
    if(!reducedMotion)this.clock.value+=dt;
    this.earth.position.copy(eye).multiplyScalar(1-this.parallax);
    this.falls.position.copy(this.earth.position);
    this.earth.geometry.setDrawRange(0,detail ? Infinity : this.core);
    this.falls.visible=detail;
  }
}
