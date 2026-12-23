// One orthographic camera spans Ascendant, including western Valen.
// At home, ten chart pixels east or eight south equal one terrain unit.
export type Point = { x:number; y:number };
export type Size = { width:number; height:number };
export type Pose = { x:number; y:number; z:number; yaw:number; elevation:number; zoom:number };
export const homeAngle=Math.atan2(4,3);
export const bounds={x:83.6,y:0,z:58.81,width:169,height:95.5,maxZoom:420};
export function home():Pose{
  const {x,y,z}=bounds;
  return {x,y,z,zoom:1,yaw:0,elevation:homeAngle};
}
export function scale(size:Size){
  return Math.min(size.width/bounds.width,size.height/bounds.height);
}
// These are camera bookmarks, in the same coordinates as every other region.
export function valenView(size:Size):Pose{
  const zoom=Math.min(size.width/33.5,size.height/26.8)/scale(size);
  return {x:64.6,y:1.45,z:45.9,yaw:0,elevation:.9,zoom};
}
export function limit(pose:Pose){
  const b=bounds;
  pose.zoom=Math.max(1,Math.min(b.maxZoom,pose.zoom));
  pose.elevation=Math.max(.28,Math.min(1.48,pose.elevation));
  pose.x=Math.min(b.x+b.width*.5,Math.max(b.x-b.width*.5,pose.x));
  pose.z=Math.min(b.z+b.height*.625,Math.max(b.z-b.height*.625,pose.z));
}

/** Move between two screen positions in the camera's actual ground plane.
 * The right vector changes with yaw and depth compresses with elevation. */
export function pan(pose:Pose, dx:number, dy:number,pixelsPerUnit:number){
  const x=dx/pixelsPerUnit,z=dy/(pixelsPerUnit*Math.sin(pose.elevation));
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  pose.x+=c*x+s*z;
  pose.z+=c*z-s*x;
}

export function zoomAt(size:Size,pose:Pose,factor:number,from:Point,to=from){
  const before=pose.zoom;
  pose.zoom*=factor;
  limit(pose);
  pan(pose,(from.x-size.width/2)/before-(to.x-size.width/2)/pose.zoom,
    (from.y-size.height/2)/before-(to.y-size.height/2)/pose.zoom,scale(size));
  limit(pose);
}
