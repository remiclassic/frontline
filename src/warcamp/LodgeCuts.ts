import {BufferGeometry, Float32BufferAttribute} from 'three/webgpu';
import type {V3} from '../render/creatures/Sculpt';

// Exposed faces of a split cedar shake. The lapped root and underside sit
// against the deck. Staggered lips break the edge without one mesh per tile.
const cuts=new Map<number,BufferGeometry>();
export function shake(seed:number,side:number){
  const i=seed&3,key=i+4*side;
  const old=cuts.get(key);
  if(old)return old;
  const p:number[]=[];
  const tri=(a:V3,b:V3,c:V3)=>p.push(...a,...side>0?b:c,...side>0?c:b);
  const quad=(a:V3,b:V3,c:V3,d:V3)=>{tri(a,b,c);tri(c,d,a)};
  const x=.5-i*.013,tip=.5-i*.028;
  const A:V3=[-.5*side,.31,-.5],B:V3=[-.5*side,.29,.5];
  const C:V3=[side*(x-.063),.48,.493],D:V3=[side*(x-.042),.45,-.496];
  const E:V3=[side*x,.11,tip],F:V3=[side*.5,.18,-.487];
  const G:V3=[side*(x-.024),-.489,tip],H:V3=[side*.47,-.43,-.478];
  // A bowed crown and broken lip keep a broad highlight across the grain.
  const ridge:V3=[side*(.031-i*.019),.581+i*.019,.029*i];
  tri(A,B,ridge);tri(B,C,ridge);tri(C,D,ridge);tri(D,A,ridge);
  const nick:V3=[side*(x-.045-i*.014),.073,.146-i*.095];
  tri(D,C,nick);tri(C,E,nick);tri(D,nick,F);
  tri(F,nick,H);tri(nick,E,G);tri(nick,G,H);
  const I:V3=[-.5*side,-.27,.5],J:V3=[-.5*side,-.27,-.5];
  quad(B,I,G,C);tri(C,G,E);quad(A,D,H,J);tri(D,F,H);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.computeVertexNormals();cuts.set(key,g);return g;
}
