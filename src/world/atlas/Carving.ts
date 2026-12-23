import {LatheGeometry,Vector2} from 'three/webgpu';
import {UNIT,type GeoAcc} from '../Geo';

// The profile is in shaft radii. Reuse its indexed surface across the
// colonnades. GeoAcc copies the vertices into the local visibility batch.
const profile=[[0,0],[1.46,0],[1.46,.18],[1.18,.28],[1.38,.37],[1.33,.52],
  [1.09,.65],[1,.81],[.94,1.44],[.79,7.32],[.84,7.68],[.98,7.82],[.96,8],
  [.8,8.11],[.87,8.32],[1.12,8.76],[1.44,8.91],[1.48,9.14],[1.21,9.28],
  [1.54,9.44],[1.54,9.69],[0,9.69]];
const lathe=new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),36).toNonIndexed();
export function carvedColumn(g:GeoAcc,x:number,y:number,z:number,r:number,h:number,stone:number,trim:number){
  g.prim(lathe,x,y,z,r,h/9.69,r,stone,0,0,0,0);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8,u=Math.sin(t),v=Math.cos(t);
    g.prim(UNIT.cyl6,x+r*.865*u,y+h*.428,z+r*.865*v,r*.17,h*.673,r*.17,i%4?stone:trim,-.14*r/h,t);
    g.prim(UNIT.ico,x+r*1.06*u,y+h*.888,z+r*1.06*v,r*.43,h*.112,r*.44,i%2?trim:stone,.57,t);
  }
  for(const [k,w] of [[.045,2.82],[.077,2.33],[.814,2.05],[.942,3.03]])
    g.prim(UNIT.cyl16,x,y+h*k,z,r*w,h*.014,r*w,trim);
}

export function sunDisc(g:GeoAcc,x:number,y:number,z:number,r:number,metal:number,enamel:number){
  for(const [d,w,c] of [[0,2,metal],[.04,1.85,enamel],[.09,1.11,metal],[.14,.98,enamel]])
    g.prim(UNIT.cyl16,x-d*r,y,z,w*r,.15*r,w*r,c,0,0,Math.PI/2);
  for(let j=0;j<24;j++){
    const t=Math.PI*j/12;
    g.prim(UNIT.ico1,x-.12*r,y+.72*r*Math.sin(t),z+.72*r*Math.cos(t),.11*r,.13*r,.43*r,metal,-t);
    if(!(j%2))g.prim(UNIT.ico,x-.23*r,y+.3*r*Math.sin(t),z+.3*r*Math.cos(t),.14*r,.11*r,.45*r,metal,-t);
  }
  g.prim(UNIT.ico1,x-.24*r,y,z,.26*r,.31*r,.31*r,metal);
}
