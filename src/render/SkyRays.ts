import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, float, length, max, mix, normalize, positionGeometry,
  positionWorld, sin, smoothstep, uniform, varying, vec3, vertexColor } from 'three/tsl';
import { TAU, hash2 } from '../core/math';
import { GeoAcc } from '../world/Geo';
import { mapSize } from '../world/Layout';
import type { MapDef } from '../world/MapDef';
import { LOOK } from './Look';
import { skyRay } from './SkyRayArt';

/** One shoal travelling through the gap between the ridges and sky islands.
 * Local +X is forward. Offsets are in adult body lengths. */
const family = [
  [0,0,0,1], [-2.1,.35,-1.34,.55], [-3.25,-.31,.96,.39],
];

export class SkyRays {
  readonly mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicNodeMaterial>;
  readonly flyby:SkyRays["mesh"];
  private readonly clock=uniform(0);
  private readonly start:number;
  private readonly parallax:number;

  constructor(map:MapDef) {
    this.parallax=Math.min(1,410/mapSize(map));
    this.start=map.id==='valley'?1.04:map.id==='frost'?2.54:map.id==='warcamp'?-.18:
      map.id==='dreadmarsh'?.97:TAU*hash2(57,38,map.terrain.seed);
    const a=new GeoAcc(), offsets:number[]=[];
    for(const pose of family){
      const first=a.vertexCount;
      skyRay(a);
      for(let i=first;i<a.vertexCount;i++)offsets.push(...pose);
    }
    const g=a.build();
    g.setAttribute('shoal',new THREE.Float32BufferAttribute(offsets,4));
    // Include the followers and their full wing strokes in CPU culling.
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(-1.6,0,0),3.75);
    const m=new THREE.MeshBasicNodeMaterial({fog:false});
    const pose=attribute('shoal','vec4'), size=pose.w, p=positionGeometry;
    const beat=this.clock.mul(size.mul(-.44).add(1.48)).add(pose.x.mul(2.1));
    // A travelling wave rotates each wing away from the shoulder. The
    // trailing edge lags the front, then the tail streams through the turn.
    const span=max(p.z.abs().sub(.28),0);
    const flex=sin(beat.sub(span.mul(.92)).add(p.x.mul(.66))).mul(.47);
    const tail=smoothstep(.74,2.72,p.x.negate());
    const wave=beat.mul(1.51).add(p.x.mul(2.45));
    const fin=vec3(p.x,p.y.add(span.mul(flex.sin())),p.z.add(p.z.sign().mul(span).mul(flex.cos().sub(1))));
    const stream=vec3(0,wave.sin().mul(.19),wave.cos().mul(.29)).mul(tail);
    const lift=sin(beat.mul(.55)).mul(.17);
    const weave=sin(beat.mul(.21)).mul(size.oneMinus()).mul(.72);
    m.positionNode=fin.add(stream).mul(size).add(pose.xyz).add(vec3(0,lift,weave));

    const colour=vertexColor().rgb;
    const gem=smoothstep(1.2,1.65,max(max(colour.r,colour.g),colour.b));
    const pulse=sin(beat.add(p.x.mul(4.3))).mul(.19).add(.89);
    const view=positionWorld.sub(cameraPosition);
    const halo=dot(normalize(view),LOOK.sunDir).max(0).pow(9).mul(LOOK.sunVis);
    const distance=smoothstep(260,810,length(view));
    const fog=mix(distance.mul(.37).add(.14),float(.98),smoothstep(.17,.87,LOOK.fogHeight).oneMinus());
    const air=mix(LOOK.mid,LOOK.fogCol,.17).add(LOOK.sunCol.mul(halo).mul(.5));
    const surface=colour.mul(LOOK.night.mul(-.57).add(.71));
    const glow=colour.mul(pulse).mul(LOOK.night.mul(.6).add(.92));
    const lit=mix(surface,glow,gem);
    m.colorNode=varying(mix(lit,air,fog).add(LOOK.lightning.mul(.46)));
    this.mesh=new THREE.Mesh(g,m);
    this.mesh.name='Migrating sky rays';
    this.mesh.renderOrder=7;
    this.mesh.scale.setScalar(29);
    this.mesh.visible=false;

    // Share the geometry and wing animation, but let the passing family
    // keep its own course while the distant family continues its orbit.
    const pass=new THREE.MeshBasicNodeMaterial({fog:false,alphaHash:true});
    pass.positionNode=m.positionNode;
    pass.colorNode=m.colorNode;
    pass.opacityNode=LOOK.crossing;
    this.flyby=new THREE.Mesh(g,pass);
    this.flyby.name='Sky ray flyby';
    this.flyby.renderOrder=7;
    this.flyby.scale.setScalar(39);
    this.flyby.visible=false;
  }

  update(dt:number,eye:THREE.Vector3,enabled:boolean){
    // Hide opaque silhouettes in dense fog but keep the migration in sync
    // when the view clears.
    this.mesh.visible=enabled && LOOK.fogHeight.value>.25;
    this.flyby.visible=this.mesh.visible && LOOK.crossing.value>0;
    if(!enabled)return;
    const t=this.clock.value+=dt, a=this.start+t*.035;
    const r=436+Math.sin(t*.061)*43;
    const height=231+Math.sin(t*.103)*29+Math.sin(a*3)*12;
    const drift=1-this.parallax;
    this.mesh.position.set(eye.x*drift+Math.sin(a)*r,eye.y*drift+height,eye.z*drift-Math.cos(a)*r);
    this.mesh.rotation.set(-.34+.29*Math.sin(t*.31),-a+.16*Math.cos(t*.061),.16*Math.cos(t*.103),'YXZ');
    if(this.flyby.visible){
      const p=this.flyby.position, f=LOOK.flight.value;
      p.set(f.x,f.y,f.z);
      this.flyby.rotation.set(this.mesh.rotation.x,f.w,this.mesh.rotation.z,'YXZ');
      const sun=LOOK.sunDir.value, reach=(p.y-LOOK.fogBase.value)/Math.max(.42,sun.y);
      LOOK.rayShadow.value.set(p.x-sun.x*reach,p.z-sun.z*reach,
        Math.cos(f.w),-Math.sin(f.w));
    }
  }

  dispose(){
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.flyby.material.dispose();
  }
}
