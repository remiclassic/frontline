import * as T from 'three/webgpu';
import {solarArc,skyLight} from '../render/Daylight';
import {atmosphere,region} from '../render/Atmosphere';
import {WOODLAND} from '../render/creatures/Culture';
import {LOOK} from '../render/Look';
import {CAMP_MAP} from '../warcamp/Settlement';

// Alpine's clear arrival time. Mirror the valley branch of Renderer.setEnvironment
// without constructing a world, weather simulation or second renderer.
export function warcampLights(scene:T.Scene,renderer:T.WebGPURenderer){
  const sky=scene.children.find((o):o is T.HemisphereLight=>o instanceof T.HemisphereLight)!;
  const [sun,fill]=scene.children.filter((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight);
  const studio=[sky.clone(),sun.clone(),fill.clone()] as const;
  const exposure=renderer.toneMappingExposure;
  const initial={dir:LOOK.sunDir.value.clone(),vis:LOOK.sunVis.value,night:LOOK.night.value,
    fog:LOOK.fogCol.value.clone(),depth:LOOK.aerial.value,tint:LOOK.tint.value.clone(),sun:LOOK.sunCol.value.clone()};
  const arc=solarArc(17.65,true),day=skyLight(arc),look=CAMP_MAP.lighting;
  const air=atmosphere(region(CAMP_MAP,'rain'),day,'clear',look.sky);
  const dusk=arc.golden;
  air.ground.lerp(new T.Color(0xbb8b87),.68*dusk);
  air.fill.lerp(new T.Color(0xd4d4ff),.55*dusk);
  air.fog.lerp(new T.Color(0xceafd6),.56*dusk);
  let active=false;
  return (enabled:boolean)=>{
    if(active===enabled)return;
    active=enabled;
    if(!enabled){
      for(const [i,light] of [sky,sun,fill].entries()){
        light.color.copy(studio[i].color);
        light.position.copy(studio[i].position);
        light.intensity=studio[i].intensity;
      }
      sky.groundColor.copy(studio[0].groundColor);
      renderer.toneMappingExposure=exposure;
      LOOK.sunDir.value.copy(initial.dir);LOOK.sunVis.value=initial.vis;
      LOOK.night.value=initial.night;LOOK.fogCol.value.copy(initial.fog);
      LOOK.aerial.value=initial.depth;LOOK.tint.value.copy(initial.tint);LOOK.sunCol.value.copy(initial.sun);
      return;
    }
    sun.position.fromArray(arc.dir).normalize();
    sun.color.set(day.sun).multiply(new T.Color(look.sun));
    if(WOODLAND)sun.color.multiply(new T.Color(1.07,.975,.90).lerp(new T.Color(1,1,1),day.night));
    sun.intensity=day.sunI*(1-.084*dusk);
    sky.color.copy(air.fill);sky.groundColor.copy(air.ground);
    sky.intensity=day.hemiI*(1+.22*dusk)*1.29;
    fill.position.set(-sun.position.x,.6,-sun.position.z);
    fill.color.copy(air.fill).lerp(new T.Color(0x998ccd),.28).lerp(new T.Color(0x7487cf),day.night);
    fill.intensity=.68-day.night*.35+.33*dusk;
    renderer.toneMappingExposure=day.exp*look.exposure;
    LOOK.sunDir.value.copy(sun.position);LOOK.sunVis.value=1;LOOK.night.value=day.night;
    LOOK.sunCol.value.copy(sun.color).multiplyScalar(1-day.night*.46);
    LOOK.tint.value.set(0xfffbf6).lerp(new T.Color(0xdaeaff),day.night);
    LOOK.fogCol.value.copy(air.fog);LOOK.aerial.value=air.depth*(1-.23*dusk);
  };
}

// Walker's unobstructed, standing third-person pose at yaw zero.
export function chaseView(camera:T.PerspectiveCamera,distance:number,fov:number){
  const pitch=-.125;
  camera.position.set(.52,2-Math.sin(pitch)*distance,Math.cos(pitch)*distance-.046);
  camera.rotation.set(pitch,0,0,'YXZ');
  camera.fov=fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
