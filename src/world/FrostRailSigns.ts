import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from 'three/webgpu';
import type { FrostWorks } from './FrostfallWorks';
import { frostPower, frostRailStops, frostUndercroft } from './Frostfall';

const jade='#175958',wine='#772d27',navy='#253d57',gold='#995623';
/** One atlas and one draw call for all enamel route diagrams. Sideways
 * signs use their own reading direction so text is correct from either
 * end of the concourse. Keep every plate above normal head clearance. */
export function railSigns({world,acc}:FrostWorks){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const canvas=sheet.getContext?.('2d');
  if(!canvas)return;
  const c=canvas,xyz:number[]=[],uv:number[]=[];
  let n=0;
  function label(text:string,tag:string,tone:string,x:number,y:number,z:number,w:number,side=0){
    const left=(n%4)*512,top=Math.floor(n/4)*96;
    n++;
    c.fillStyle=tone;c.fillRect(left,top,512,96);
    c.lineWidth=3;c.strokeStyle='#dab36d';c.strokeRect(left+4,top+4,504,88);
    c.fillStyle='#fde5b5';c.fillRect(left+13,top+13,68,70);
    c.textBaseline='middle';c.textAlign='center';c.font='bold 47px Arial';
    c.fillStyle='#2b2930';c.fillText(tag,left+47,top+51,58);
    c.fillStyle='#fff0cf';c.font='bold 39px Georgia';
    c.fillText(text.toUpperCase(),left+295,top+50,390);
    for(let j=0;j<35;j++)c.fillRect(left+(j*307+23*n)%510,top+(j*17+21*n)%94,2,1);
    const h=w*96/512,a=acc(x,z);
    a.box(x,y,z,side?.12:w+.17,h+.15,side?w+.17:.12,0x172437);
    a.box(x,y+h/2+.06,z,side?.18:w+.19,.09,side?w+.19:.18,0xd18b40);
    for(const s of side?[side]:[-1,1]){
      for(const i of [0,1,2,0,2,3]){
        const u=Number(i===1||i===2),v=Number(i>1);
        const offset=s*(u-.5)*w;
        xyz.push(x+(side?s*.083:offset),y+(v-.5)*h,z+(side?-offset:s*.083));
        uv.push((left+1+u*510)/sheet.width,1-(top+95-v*94)/sheet.height);
      }
    }
  }
  for(const [i,p] of frostRailStops.entries()){
    for(const s of [-1,1])label(p.name,i?'02':'07',i?wine:jade,0,6.09,p.z+s*7.83,5.94);
    label('Board shuttle','T',navy,10.08,6.19,p.z,3.15,-1);
    label(i?'The Undercroft':'Power hall',i?'+':'⚡',i?gold:jade,-7.68,6.26,p.z,5.38,1);
    label('North Gate','N',navy,9,6.03,p.z+(i?14:-14),3.32);
  }
  for(const x of [-9.25,9.25]){
    label('Hollow Station','02',wine,x,6.14,-72,3.26);
    label('Platform Seven','07',jade,x,6.14,-121,3.22);
  }
  for(const z of [-52,-141]){
    for(const side of [-1,1])label(side>0?'Power gallery':'Shuttle line',side>0?'W':'E',navy,-7.71*side,6.16,z,4.42,side);
  }
  label('Power relay','01',wine,frostPower.x-1.62,6.24,frostPower.z,3.97,1);
  label('Dry bunks','+',gold,frostUndercroft.x,6.13,frostUndercroft.z+7.41,3.81);
  label('Spillway','!',wine,-16.23,6.68,-36.25,3.92,1);
  label('Intake B','B',navy,-16.95,6.21,-67.5,3.56,1);
  label('Aurora Vault','A',wine,-24,6.46,-71.46,4.64);
  label('Lift','↑',navy,-19,6.13,-81.21,1.87);
  for(const z of [-100,-50,0,50,100]){
    label('The Frozen Mile','03',wine,-181.18,14.69,z,7.36,1);
    label('Outer Barricades','01',navy,-186.82,14.69,z,7.36,-1);
  }
  label('Argent Garage','P',navy,-265,12.21,89.4,6.87);
  label('Freight lift','↑',navy,-259,6.18,17.12,2.69);
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const mat=new MeshBasicMaterial({map});
  mat.addEventListener('dispose',()=>map.dispose());
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const mesh=new Mesh(geo,mat);
  mesh.name='North Gate · platform transfers';
  world.scenery.add(mesh);
}
