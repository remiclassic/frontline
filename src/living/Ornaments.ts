import * as T from 'three/webgpu';
import {GeoAcc,UNIT,sharedMat} from '../world/Geo';
import {ring,loft,shade} from '../render/creatures/Sculpt';
import {keepsakes,type Socket} from './FieldBook';
import {livingEnabled} from './Traits';
import {loadHunter} from '../core/Hunts';

const gold=0xf8ba53,edge=0xffdf99,oak=0xa45627,ink=0x463039,steel=0xbfdada;
const enamel=[0x137c79,0xc24335,0x5c66ae,0x368651,0x984177,0x265487];
export function carving(id:number){
 const a=new GeoAcc(),name=keepsakes[id][1],dye=enamel[id%6],tau=2*Math.PI;
 const bead=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,r=0)=>
   a.prim(UNIT.ico1,x,y,z,w,h,d,color,0,0,r);
 const face=(r:number,z:number,c:number)=>a.prim(UNIT.cyl16,0,-.068,z,r,.008,r,c,Math.PI/2);
 for(let i=0;i<12;i++){
   const u=i*tau/12;a.box(.011*Math.sin(u),-.011+.011*Math.cos(u),0,.007,.007,.006,i<4?edge:gold,0,0,-u);
 }
 if(name==='coin'||name==='medal'||name==='gear'||name==='rotor'){
   face(.088,0,oak);face(.083,.004,gold);face(.07,.008,name==='coin'?0xd57c29:dye);
   const count=name==='rotor'?4:name==='gear'?12:name==='medal'?5:8;
   for(let i=0;i<count;i++){
     const u=i*tau/count;
     if(name==='gear')a.box(.045*Math.sin(u),-.068+.045*Math.cos(u),0,.012,.015,.012,gold,0,0,-u);
     a.box(.021*Math.sin(u),-.068+.021*Math.cos(u),.013,.006,name==='coin'?.009:.023,.005,edge,0,0,-u);
   }
   face(.023,.015,gold);face(.014,.02,dye);
 }else if(name==='hare'||name==='bird'){
   bead(0,-.078,0,.061,.061,.04,oak);bead(.012,-.052,.004,.048,.043,.04,0xcf7838);
   bead(.021,-.05,.023,.008,.009,.006,ink);bead(0,-.082,.018,.038,.04,.011,dye,.4);
   if(name==='hare'){
     for(const s of [-1,1])bead(.007+s*.012,-.03,0,.013,.048,.014,s===1?oak:gold,-s*.23);
     bead(-.03,-.088,.005,.02,.019,.02,edge);
   }else{
     bead(-.032,-.084,.005,.02,.06,.013,dye,.96);
     a.prim(UNIT.cone,.041,-.053,.006,.019,.026,.018,gold,0,0,-1.57);
   }
 }else if(name==='feather'||name==='flower'){
   const flower=name==='flower',n=flower?9:14;
   for(let i=0;i<n;i++){
     const u=i*tau/n,s=i%2?1:-1;
     bead(flower?.026*Math.sin(u):s*.012,flower?-.065+.026*Math.cos(u):-.04-i*.0046,0,
       flower?.021:.011,flower?.046:.035,.011,i%3?dye:gold,flower?-u:s*.72);
   }
   if(flower)bead(0,-.065,.009,.029,.031,.015,edge);
   else a.box(0,-.069,.005,.005,.102,.006,edge);
 }else if(name==='blade'||name==='spoon'){
   a.box(0,-.05,0,.012,.064,.01,oak);a.box(0,-.058,0,.016,.048,.013,gold);
   if(name==='blade'){
     a.box(0,-.049,0,.059,.009,.016,dye);
     a.prim(UNIT.cone4,0,-.089,0,.026,.081,.015,steel,Math.PI);
   }else bead(0,-.094,.002,.039,.053,.017,steel);
 }else{
   const bell=name==='bell',tooth=name==='tooth';
   const profile=bell?[[.022,.009],[.034,.021],[.068,.03],[.082,.041],[.09,.042]]:
     tooth?[[.021,.017],[.044,.024],[.076,.016],[.105,.007],[.12,.001]]:
     [[.021,.008],[.039,.032],[.064,.038],[.111,.002]];
   loft(a,profile.map(([h,r])=>ring('y',[tooth?h*h*1.65:0,-h,0],r,r*.83,bell?14:7)),
    (p,n)=>shade(bell?gold:tooth?0xffe7c1:dye,.94+.31*n.x),{capStart:true,capEnd:true});
   if(bell)bead(0,-.095,0,.023,.023,.023,oak);
   a.prim(UNIT.cyl,0,-.032,0,tooth?.049:.036,.011,tooth?.047:.036,gold);
 }
 // A different stamped notch pattern for each piece, even within one family.
 for(let i=0;i<5;i++)if((id+1)&(1<<i))bead((i-2)*.005,-.024,.013,.004,.005,.004,edge);
 return a.build();
}
export function ornament(id:number,scale=1,material:T.Material=sharedMat){
 const m=new T.Mesh(carving(id),material);m.name=keepsakes[id][0];m.scale.setScalar(scale);return m;
}
export function worn(slot:Socket){
 return livingEnabled()?loadHunter().fieldBook?.display[slot]:undefined;
}

// Project the existing carved mesh for the journal without opening a second GPU context.
const proofs=new Map<number,string>();
export function keepsakeProof(id:number){
 const cached=proofs.get(id);if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=240;
 const ctx=canvas.getContext('2d');if(!ctx)return '';
 const geo=carving(id).rotateY(-.38).rotateX(.16).center();
 geo.computeBoundingSphere();
 const scale=105/(geo.boundingSphere!.radius||1),pos=geo.getAttribute('position'),color=geo.getAttribute('color');
 const faces:{z:number,paint:string,p:T.Vector3[]}[]=[];
 for(let n=0;n<(geo.index?.count??pos.count);n+=3){
   const vertices=[n,n+1,n+2].map(v=>geo.index?.getX(v)??v);
   const p=vertices.map(v=>new T.Vector3().fromBufferAttribute(pos,v));
   const normal=new T.Triangle(...p).getNormal(new T.Vector3());
   const light=.62+.45*Math.max(0,-.42*normal.x+.69*normal.y+.58*normal.z);
   const paint=new T.Color().fromBufferAttribute(color,vertices[0]).multiplyScalar(light).getStyle();
   faces.push({p,paint,z:p[0].z+p[1].z+p[2].z});
 }
 geo.dispose();ctx.translate(120,120);
 for(const {p,paint} of faces.sort((a,b)=>a.z-b.z)){
   ctx.beginPath();for(const v of p)ctx.lineTo(v.x*scale,-v.y*scale);
   ctx.closePath();ctx.lineWidth=.65;ctx.strokeStyle=ctx.fillStyle=paint;ctx.fill();ctx.stroke();
 }
 const src=canvas.toDataURL();proofs.set(id,src);return src;
}
