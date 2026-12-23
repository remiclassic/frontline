import type {Vector3} from 'three/webgpu';

// The throat opens into a pool following the bend of the existing river.
export function grottoSection(z:number){
  const bend=Math.min(1,Math.max(0,(-z-146)/16));
  const room=Math.min(1,Math.max(0,(-z-148)/9));
  return {x:121-4*bend,r:2.8+3.8*room+Math.max(0,z+142)*.32,h:4.5+5*room};
}
export function grottoFloor(x:number,z:number){
  if(z>-155||z< -171||Math.abs(x-117)>9)return -Infinity;
  return Math.min(1.15,(-z-160)*.32);
}
export function grottoLimit(p:{x:number;z:number},oldX:number,oldZ:number){
  if(p.z>=-137)return;
  if(oldX<108||oldX>134){
    p.z=Math.max(-145,p.z);
    if(p.x>=108&&p.x<=134)p.x=oldX;
    return;
  }
  p.z=Math.max(-168,p.z);
  const {x,r}=grottoSection(p.z);
  if(oldZ>=-137&&Math.abs(p.x-x)>r){p.z=-137;return;}
  p.x=Math.min(x+r,Math.max(x-r,p.x));
  if(p.z< -164){
    if(p.x<112.86)p.x=112.86;
    if(p.x>121.13&&p.z< -164.9)p.x=121.13;
  }
}
export function grottoCamera(origin:Vector3,dir:Vector3,reach:number){
  if(origin.z> -131||origin.x<108||origin.x>134)return reach;
  for(let t=.12;t<reach;t+=.12){
    const z=origin.z+dir.z*t;
    if(z> -137)continue;
    const {x,r,h}=grottoSection(z);
    if(z< -168.6||Math.abs(origin.x+t*dir.x-x)>r+.28||origin.y+t*dir.y>h-.8)return t-.12;
  }
  return reach;
}
