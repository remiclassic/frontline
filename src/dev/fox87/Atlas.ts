import * as T from 'three/webgpu';
import {atlasUV} from '../FoxAtlas';

export const maps={
  pigment:new URL('./pigment.png',import.meta.url).href,
  normal:new URL('./normal.png',import.meta.url).href,
  occlusion:new URL('./occlusion.png',import.meta.url).href,
  roughness:new URL('./roughness.png',import.meta.url).href,
  mask:new URL('./mask.png',import.meta.url).href,
};
export type Channel=keyof typeof maps;
export const tiers=[
  ['Inspection',4,2048],['Local player',3,2048],['Nearby NPC',2,1024],
  ['Multiplayer',2,512],['Crowd study',1,512],['Mobile study',1,256]
] as const;

export function resizeChannel(t:T.Texture,side:number){
  const full=t.userData.master as HTMLImageElement|undefined;
  if(!full)return;
  const old=t.image as HTMLImageElement|HTMLCanvasElement;
  if(side===full.naturalWidth)t.image=full;
  else{
    const c=document.createElement('canvas');c.width=c.height=side;
    const ctx=c.getContext('2d')!;
    ctx.imageSmoothingQuality='high';ctx.drawImage(full,0,0,side,side);
    t.image=c;
  }
  if(old&&old.width!==side)t.dispose();
  t.needsUpdate=true;
}
export const quietPaint=new URL('../Fox88.svg',import.meta.url).href;
// Neutral tangent, unoccluded surface, and broad material zones. Keep the
// same import/export channels without carrying over the etched 8.7 relief.
export function source88(k:Channel,balance=false){
  if(balance&&k==='pigment')return new URL('../Fox89.svg',import.meta.url).href;
  if(k==='pigment')return quietPaint;
  if(k==='mask')return maps.mask;
  const c=document.createElement('canvas');c.width=c.height=2048;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle=k==='normal'?'#8080ff':k==='occlusion'?'white':'#cccccc';
  ctx.fillRect(0,0,2048,2048);
  if(k==='roughness'){
    ctx.fillStyle='#646464';ctx.fillRect(1536,0,512,1024);
    ctx.fillStyle='#989898';ctx.fillRect(1024,1024,1024,512);ctx.fillRect(0,1536,1536,512);
  }
  return c.toDataURL();
}
export function loadChannel(k:Channel,side:()=>number,quiet=false,balance=false){
  const t=new T.TextureLoader().load(quiet?source88(k,balance):maps[k],ready=>{
    ready.userData.master=ready.image;
    resizeChannel(ready,side());
  });
  t.name=(balance?'Fox 89 ':quiet?'Fox 88 ':'Fox 87 ')+k;t.anisotropy=4;
  if(k==='pigment')t.colorSpace=T.SRGBColorSpace;
  return t;
}
// Remap once on cached bind geometry, never from posed positions.
// Leave existing V86 face, tail, scarf and bespoke garment grids continuous.
export function islands(g:T.BufferGeometry,part:string){
  const a=g.attributes.uv;
  if(!a)return;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)*2048,y=(1-a.getY(i))*2048;
    const tile=Math.floor(x/512)+4*Math.floor(y/512);
    const u=(x%512-16)/480,v=(y%512-16)/480;
    if(tile===12){
      const slot=part==='glove'?1:part==='leg'||part==='knee'?2:part==='body'?3:0;
      a.setXY(i,...atlasUV(12,(slot%2)*.52+.48*u,Math.floor(slot/2)*.52+.48*v));
    }
    if(tile===7)a.setXY(i,...atlasUV(7,u,(part==='body'?0:.53)+v*.47));

  }
}

