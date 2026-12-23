import * as T from 'three/webgpu';
import { mix, float, smoothstep, vertexColor } from 'three/tsl';
import { equipmentMaterial, shimmerState } from './Surfaces';
import { DEFAULT_FOV } from './Poses';

/** Independent lens and depth buffer. All shading stays in linear space. */
export class Layer {
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(DEFAULT_FOV,1,.015,5);
  readonly shimmer=shimmerState();
  readonly equipment=equipmentMaterial(this.shimmer);
  readonly material=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.72,metalness:.065});
  readonly key=new T.DirectionalLight(0xffddac,3.3);
  readonly sky=new T.HemisphereLight(0xd5e4ff,0xa67262,1.6);
  readonly rim=new T.DirectionalLight(0xffcf92,2.2);
  constructor(){
    // Amber fittings have a tighter highlight than the dark leather.
    // Estimate the paint family from the shared linear vertex palette.
    const color=vertexColor();
    const gold=smoothstep(.18,.47,color.r.sub(color.b)).mul(smoothstep(.08,.23,color.g));
    const cloth=smoothstep(.1,.34,color.b.add(color.g));
    this.material.roughnessNode=mix(mix(float(.64),float(.91),cloth),float(.42),gold);
    this.material.metalnessNode=gold.mul(.38);
    this.key.position.set(-.75,1,.45);
    this.rim.position.set(.4,.6,-1);
    this.scene.add(this.key,this.sky,this.rim);
  }
  resize(aspect:number,fov=DEFAULT_FOV){
    const cam=this.camera;
    aspect=aspect||1;
    const degrees=T.MathUtils.clamp(fov,46,70);
    const fit=2*Math.atan(Math.tan(degrees*Math.PI/360)*Math.max(1,1.35/aspect))*180/Math.PI;
    if(cam.aspect!==aspect||cam.fov!==fit){
      cam.aspect=aspect;cam.fov=fit;cam.updateProjectionMatrix();
    }
  }
  light(key:T.DirectionalLight,sky:T.HemisphereLight){
    this.key.color.copy(key.color);this.key.intensity=.6+key.intensity*.94;
    this.sky.color.copy(sky.color);this.sky.groundColor.copy(sky.groundColor);
    this.sky.intensity=.55+sky.intensity*.92;
    this.rim.color.copy(key.color);this.rim.intensity=.4+key.intensity*.53;
  }
  render(renderer:T.WebGPURenderer,clear=false){
    const auto=renderer.autoClearColor;
    try{
      renderer.autoClearColor=clear;
      renderer.render(this.scene,this.camera);
    }finally{
      renderer.autoClearColor=auto;
    }
  }
}
