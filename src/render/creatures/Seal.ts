import type { GeoAcc } from '../../world/Geo';
import { loft, ring, tri, quad, type V3 } from './Sculpt';
import type { CharacterId } from './Fox';

const gold=0xf4b44c, bronze=0xb07536, linen=0xffe8c2, ink=0x261c22;

/** Raised brass setting with enamel inlays matching the collar pins.
 * Rivet wears a brass dial, Acorn a compass, Timber an eight-tooth cog. */
export function wristSeal(a: GeoAcc,id: CharacterId,y:number,z:number,r:number,ground:number) {
  const medic=id==='rabbit', dial=id==='otter', cog=id==='beaver';
  const enamel=medic?linen:dial?0x203c51:cog?ink:ground;
  const rim=(h:number,k:number)=>ring('y',[0,y+h*r/.034,z],r*k,r*k,12);
  loft(a,[rim(-.014,.94),rim(.002,1),rim(.006,.84)],(_,n)=>n.y>.5?gold:bronze);
  loft(a,[rim(.006,.84),rim(.0065,.81)],enamel,{capEnd:true});
  const point=(x:number,u:number,h=.008):V3=>[x*r,y+h*r/.034,z-u*r];
  const polar=(t:number,k:number)=>point(Math.sin(t)*k,Math.cos(t)*k);
  if(id==='fox'){
    quad(a,point(-.04,-.6),point(.04,-.6),point(.04,.49),point(-.04,.49),gold);
    for(const s of [-1,1]) for(const u of [-.38,.04]){
      const tip=point(s*.56,u+.39), edge=point(s*.19,u+.32), root=point(s*.32,u+.07);
      quad(a,point(0,u),s<0?edge:root,tip,s<0?root:edge,gold);
    }
    quad(a,point(0,.27),point(.15,.49),point(0,.69),point(-.15,.49),gold);
    return;
  }
  const n=cog?8:dial?12:4;
  for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n;
    if(cog||dial){
      const k=cog ? .16 : .046;
      quad(a,polar(t+k,.74),polar(t-k,.74),polar(t-k,cog?.35:.54),polar(t+k,cog?.35:.54),gold);
    } else {
      const w=medic ? .52 : .28;
      quad(a,polar(t+w,.42),polar(t,.74),polar(t-w,.42),point(0,0),medic?0x41723e:gold);
    }
  }
  if(dial){
    tri(a,point(-.09,-.21),point(.12,-.11),point(.29,.6),linen);
    tri(a,point(.09,.02),point(-.11,.06),point(-.28,-.5),0xde5037);
  }
  if(cog) loft(a,[rim(.008,.48),rim(.0085,.24)],gold);
}
