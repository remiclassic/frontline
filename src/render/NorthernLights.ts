import * as THREE from 'three/webgpu';
import { attribute, float, mix, positionGeometry, sin, smoothstep, texture, uniform,
  uv, varying, vec2, vec3 } from 'three/tsl';
import { TAU, smoothstep as ramp } from '../core/math';
import type { Region } from './Atmosphere';
import { LOOK, NOISE_TEX } from './Look';

// Low edge, upper glow and intensity. The ice fields have long bright
// curtains. In volcanic country the glow echoes the caldera.
const colours:Record<Region,[number,number,number]>={
  frost:  [0x47ffcf,0x8d77ff,1.12],
  forest: [0x6efebe,0x428eff,.8],
  meadow: [0x56fbd9,0x8575ff,.66],
  marsh:  [0x69f4ff,0xf15bff,1.06],
  sand:   [0xffb85e,0xdc5887,.53],
  cinder: [0xff755e,0xb350ff,.74],
  city:   [0x69c3ff,0x9a80fd,.48],
  sea:    [0x55fff3,0x408bff,.83],
};

/** Fold open arcs behind the clouds. Only the narrow strips of night sky
 * that contain light pay for the fine vertical strands. */
function curtains(){
  const angles:number[]=[], positions:number[]=[], coords:number[]=[], index:number[]=[];
  for(const [start,span,base,height,phase] of [
    [-.45, 2.42, .49,.38,0], [1.51,1.83,.38,.52,4.1],
    [2.77, 2.47, .54,.45,2.5], [4.61,1.68,.36,.39,1.1],
    [.08,  1.65, .75,.21,8.7], [3.5,1.6,.72,.23,6.8],
  ]){
    const steps=Math.ceil(span*84);
    for(let i=0;i<=steps;i++){
      const u=i/steps, t=start+u*span, first=positions.length/3;
      for(const v of [0,1]){
        positions.push(t,base,height);
        angles.push(phase);
        coords.push(u,v);
      }
      if(i<steps)index.push(first,first+1,first+2,first+1,first+3,first+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
  g.setAttribute('phase',new THREE.Float32BufferAttribute(angles,1));
  return g;
}

export class NorthernLights {
  private readonly clock=uniform(0);
  private readonly hem=uniform(new THREE.Color());
  private readonly crown=uniform(new THREE.Color());
  private readonly strength=uniform(0);
  readonly mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicNodeMaterial>;

  constructor(){
    const material=new THREE.MeshBasicNodeMaterial({transparent:true,blending:THREE.AdditiveBlending,
      fog:false,side:THREE.DoubleSide,forceSinglePass:true,depthWrite:false});
    const p=positionGeometry, t=this.clock, seed=attribute('phase','float');
    const u=uv().x, v=uv().y;
    const sweep=p.x.mul(3.8).add(seed).add(t.mul(.064));
    const bend=sin(p.x.mul(9).add(t.mul(.092)).add(seed));
    const fold=sin(p.x.mul(14).add(bend.mul(1.7)).sub(t.mul(.136)));
    const heading=p.x.add(fold.mul(.033)).add(sin(sweep).mul(.056)).add(v.mul(.036));
    const elevation=p.y.add(sin(sweep).mul(.135)).add(bend.mul(.074)).add(fold.mul(.027))
      .add(v.sub(.18).mul(p.z).mul(sin(sweep.mul(1.6)).mul(.24).add(.85)));
    // All vertices are outside the cloud banks but inside the sky dome.
    const r=elevation.cos().mul(2300);
    material.positionNode=vec3(heading.sin().mul(r),elevation.sin().mul(2300),heading.cos().mul(r).negate());
    const taper=smoothstep(0,.17,u).mul(smoothstep(.78,1,u).oneMinus());
    const wave=sin(sweep.mul(1.28).sub(t.mul(.17))).mul(.37).add(.63);
    const band=varying(taper.mul(wave).mul(p.z.mul(2.6)).mul(this.strength));
    const at=u.add(seed);
    const strands=texture(NOISE_TEX,vec2(at.mul(6.4).add(t.mul(.016)),v.mul(.027).add(seed)));
    const rays=strands.r.mul(.59).add(strands.g.mul(.41));
    const glow=smoothstep(0,.21,v).mul(smoothstep(.21,.98,v).oneMinus());
    const seam=smoothstep(.026,.125,v.sub(.2).abs()).oneMinus();
    const veil=glow.mul(rays).mul(.43).add(seam.mul(.17));
    material.colorNode=mix(this.hem,this.crown,smoothstep(.2,.67,v));
    material.opacityNode=band.mul(veil).mul(float(.45).add(rays));
    this.mesh=new THREE.Mesh(curtains(),material);
    this.mesh.name='Aurora';
    this.mesh.renderOrder=-6;
    this.mesh.visible=this.mesh.frustumCulled=false;
  }

  update(dt:number,eye:THREE.Vector3,area:Region,enabled:boolean,reduced:boolean){
    const [hem,crown,peak]=colours[area];
    this.strength.value=peak*ramp(.31,.97,LOOK.night.value)*LOOK.sunVis.value;
    this.mesh.visible=enabled && this.strength.value>.005;
    LOOK.polarLight.value.setHex(hem).multiplyScalar(this.mesh.visible?this.strength.value:0);
    if(!this.mesh.visible)return;
    if(!reduced)this.clock.value+=dt;
    this.hem.value.setHex(hem);
    this.crown.value.setHex(crown);
    this.mesh.position.copy(eye);
  }
}
