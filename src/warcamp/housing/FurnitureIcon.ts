import { GeoAcc } from '../../world/Geo';
import { drawFurniture } from './FurnitureArt';
import type { Furniture } from './FurnitureCatalog';

const glyphs:Record<string,string>={
  All:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Recent:'M3 6v5h5M3 11a9 9 0 1 1 2 7M12 6v6l4 2',
  Furniture:'M6 11V5q0-2 2-2h8q2 0 2 2v6M4 17h16v-6h-3v3H7v-3H4zM6 17v4m12-4v4M9 7h6',
  Lighting:'M10 5q-1-4 2-4t2 4M4 9l6-4h4l6 4ZM6 9l2 10h8l2-10M7 21h10m-5-9-1 3 1 1 1-1z',
  Decorations:'M3 5h18v15H3zM5 17l6-7 4 5 2-2 2 3M6 9h1',
  Plants:'M7 15h10l-2 6H9zM12 15C13 8 9 4 3 4q0 7 8 7m1 2Q13 5 21 3q0 8-9 10',
  Military:'M5 21V3q4 4 9 1l5 1v10q-3-2-6-1-6 2-8-1M12 7l-2 2 2 2 2-2z',
  Trophies:'M7 4h10q0 12-5 12T7 4m0 2H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v4m-4 1h8',
  Outdoor:'M2 13h20v3H2zm2 3v4m16-4v4M4 5h16v5H4zm3 5v3m10-3v3',
  Storage:'M3 10q0-6 6-6h6q6 0 6 6v10H3zM3 10h18M7 5v15M17 5v15M12 11v3',
  Walls:'M2 4h20v16H2zM2 10h20M2 15h20M8 4v6m8-6v6m-4 0v5m-4 0v5m8-5v5',
  Floors:'M2 13l10-7 10 7-10 7zM7 10l10 7m-10 0 10-7',
  Finishes:'M4 4h14v7H4zM18 7h3v7h-9v3m-1 0h2v5h-2z',
};
export function furnitureCategoryIcon(category:string){
  const path=Object.hasOwn(glyphs,category)?glyphs[category]:glyphs.All;
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
}

const previews=new Map<string,string>();
const size=128;
let surface:CanvasRenderingContext2D|null;
/** Render each swatch once, with no render target, extra context or network request.
 * The orthographic depth buffer avoids sorting artefacts on close-fitting wood trim.
 * This is also used in the gallery tests to check the exact geometry seen in play. */
export function projectFurniture(item:Furniture,color:number){
  const a=new GeoAcc();
  drawFurniture(a,item,color,true);
  const img=new Uint8ClampedArray(size*size*4),depth=new Float32Array(size*size).fill(-Infinity);
  const p=a.pos,n=a.nor,c=a.col;
  const tilt=item.surface==='rug'?1.19:item.surface==='wall'?.184:.435;
  const yaw=item.surface==='wall'?.253:.593;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),st=Math.sin(tilt),ct=Math.cos(tilt);
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2],d=x*sy+z*cy;
    p[i]=x*cy-z*sy;
    p[i+1]=d*st-y*ct;
    p[i+2]=d*ct+y*st;
    l=Math.min(l,p[i]);r=Math.max(r,p[i]);
    t=Math.min(t,p[i+1]);b=Math.max(b,p[i+1]);
  }
  const scale=(size-10)/Math.max(r-l,b-t);
  for(let i=0;i<p.length;i+=3){
    p[i]=(p[i]-(r+l)*.5)*scale+size*.5;
    p[i+1]=(p[i+1]-(t+b)*.5)*scale+size*.5;
  }
  for(let i=0;i<p.length;i+=9){
    const x0=p[i],y0=p[i+1],x1=p[i+3],y1=p[i+4],x2=p[i+6],y2=p[i+7];
    const dx=x1-x0,dy=y1-y0,ux=x2-x0,uy=y2-y0,det=dx*uy-ux*dy;
    if(det>-.0001)continue;
    const light=.64+.72*Math.max(0,-.4*n[i]+.73*n[i+1]+.6*n[i+2]);
    const rgb=(j:number)=>255*Math.sqrt((c[i+j]+c[i+j+3]+c[i+j+6])*(light/3));
    const red=rgb(0),green=rgb(1),blue=rgb(2);
    const left=Math.ceil(Math.min(x0,x1,x2)),right=Math.floor(Math.max(x0,x1,x2));
    const top=Math.ceil(Math.min(y0,y1,y2)),bottom=Math.floor(Math.max(y0,y1,y2));
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const k=((x-x0)*uy-(y-y0)*ux)/det,m=(dx*(y-y0)-dy*(x-x0))/det;
      if(k<0||m<0||k+m>1)continue;
      const z=p[i+2]*(1-k-m)+p[i+5]*k+p[i+8]*m,j=y*size+x;
      if(z<depth[j])continue;
      depth[j]=z;
      img[4*j]=red;img[4*j+1]=green;img[4*j+2]=blue;img[4*j+3]=255;
    }
  }
  return img;
}
export function thumbnail(item:Furniture,color:number){
  const key=item.id+color;
  const prior=previews.get(key);
  if(prior)return prior;
  if(typeof document==='undefined')return furnitureCategoryIcon(item.category);
  if(!surface){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    surface=canvas.getContext('2d',{willReadFrequently:true});
  }
  const ctx=surface;
  if(!ctx)return furnitureCategoryIcon(item.category);
  const image=ctx.createImageData(size,size);
  image.data.set(projectFurniture(item,color));
  ctx.putImageData(image,0,0);
  const icon='<svg viewBox="0 0 128 128" aria-hidden="true"><image width="128" height="128" href="'+ctx.canvas.toDataURL()+'"/></svg>';
  previews.set(key,icon);
  return icon;
}
