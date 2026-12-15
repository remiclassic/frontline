import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from 'three/webgpu';
import { frostBuildings, frostWalks } from './Frostfall';
import { frostVenues } from './FrostfallAddresses';
import type { FrostWorks } from './FrostfallWorks';

const ink=0x293746, silver=0xb5c4cb, gold=0xf0ab47;
const paint={home:'#7a4036',clinic:'#236460',depot:'#654531',shop:'#32556e',lab:'#285051',relay:'#93391f'};

/** Frostfall's old enamel signs still match the addresses on the map.
 * One atlas, one draw, with mirrored placement (never mirrored lettering)
 * over the two entrances of each block. */
export function frostSigns({world,acc}:FrostWorks){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=80*Math.ceil((frostBuildings.length*2+26)/4)+300;
  const c=sheet.getContext('2d');
  if(!c)return;
  const positions:number[]=[],uv:number[]=[];
  let count=0;
  const board=(text:string,number:string,colour:string,x:number,y:number,z:number,w:number,offset=0,side=false)=>{
    const left=count%4*512,top=Math.floor(count++/4)*80;
    const enamel=c.createLinearGradient(left,top,left,top+80);
    enamel.addColorStop(0,'#18232f');enamel.addColorStop(.19,colour);
    enamel.addColorStop(.68,colour);enamel.addColorStop(1,'#16202d');
    c.fillStyle=enamel;c.fillRect(left,top,512,80);
    c.strokeStyle='#ebca95';c.lineWidth=2;c.strokeRect(left+5,top+5,502,70);
    c.strokeStyle='#a9895d';c.lineWidth=1;c.strokeRect(left+9,top+9,494,62);
    c.fillStyle='#e8b573';c.fillRect(left+12,top+12,59,56);
    c.fillStyle='#273446';c.textAlign='center';c.textBaseline='middle';
    c.font='900 36px Arial, sans-serif';
    c.fillText(number,left+41,top+42,50);
    c.fillStyle='#fff3d6';
    c.font='bold 42px Georgia, serif';
    c.fillText(text.toUpperCase(),left+288,top+42,398);
    for(let i=0;i<55;i++){
      c.fillStyle=i%2?'#25252352':'#f8f3de43';
      c.fillRect(left+((i*73+count*51)%501),top+((i*37+count*7)%76),1+(i%4),1);
    }
    const height=w*.156;
    for(const sign of [-1,1]){
      const zz=z+offset*sign;
      if(offset || sign===1){
        const a=acc(x,zz);
        a.box(x,y,zz,side?.17:w+.21,height+.15,side?w+.21:.17,ink);
        a.box(x,y+height*.5+.1,zz,side?.31:w+.28,.12,side?w+.28:.31,silver);
        for(const end of [-1,1])a.box(x+(side?0:end*w*.47),y,zz+(side?end*w*.47:0),.12,height+.17,.12,gold);
      }
      for(const i of [0,1,2,0,2,3]){
        const u=Number(i===1||i===2),v=Number(i>1);
        if(side)positions.push(x+sign*.1,y+(v-.5)*height,zz-sign*(u-.5)*w);
        else positions.push(x+sign*(u-.5)*w,y+(v-.5)*height,zz+sign*.1);
        uv.push((left+1+u*510)/sheet.width,1-(top+79-v*78)/sheet.height);
      }
    }
  };
  frostBuildings.forEach((b,i)=>{
    const walk=frostWalks.some(w=>w.floor===1&&(w.a===b||w.b===b));
    board(b.name,String(i+1).padStart(2,'0'),paint[b.kind],b.x+(walk?5.13:0),11.93,b.z,walk?4.86:5.75,b.d/2+.59);
    // Recognisable street-level trade signs at destinations. Other
    // titles hang inside, between the vestibule and the first stair.
    const q=frostVenues[b.id],a=acc(b.x,b.z);
    if(['cinema','ward','dispatch','vault','arcade','hs-hotel'].includes(b.id)||b.id.startsWith('fm-')){
      board(q.role,'◆',paint[b.kind],b.x,10.535,b.z,4.58,b.d/2+1.926);
    }else{
      const z=b.z+b.d/2-3.57;
      board(q.role,'◆',paint[b.kind],b.x,11.12,z,4.26);
      for(const s of [-1,1])a.box(b.x+s*1.71,11.59,z,.063,.41,.061,silver);
    }
  });
  for(const z of [-84,84])board('Service line','↓','#116766',0,12.49,z,6.67,.49);
  board('Lantern Yard','01','#7b3d28',0,16.17,105.56,8.46);
  const arch=acc(0,105.56);
  for(const s of [-1,1]){
    arch.box(s*5.42,15.19,105.56,3.51,.24,.16,ink,0,0,-s*.69);
  }
  board('Convoy stop','E','#166053',100,13.89,109,6.32,.87);
  board('Checkpoint','W','#78342c',-100,13.89,107,6.32,.87);
  board('Platform Seven','07','#116766',0,6.59,27,5.44);
  board('Service exit','↑','#116766',0,6.59,-30,5.44);
  board('Hollow Streets','02','#78342c',0,14,-98,12);
  board('Market ramp','↓','#116766',0,12,-105,9.87);
  board('Bell ramp','↓','#116766',0,12,-235,9.87);
  board('Hollow Station','02','#116766',0,6.6,-150,5.44);
  board('Ashwater Pump','P','#654531',0,6.6,-201,5.44);
  board('Last Bell','N','#78342c',100,14.25,-264,9,2.48);
  board('Soup kitchen','01','#78342c',-13.5,14.56,111.86,6.1);
  board('Dispensary','+','#35524a',13.5,14.56,111.86,6.1);
  board('Mara · Tailor','M','#782d32',-8.18,10.66,118,4.52,0,true);
  board('Kit · Mechanic','K','#225449',8.18,10.66,118,4.52,0,true);
  for(const s of [-1,1])for(const j of [-1,1])acc(0,118).box(s*8.18,11.33,118+j*1.91,.067,.64,.067,gold);
  board('Roe · The Stove','R','#78342c',-4.5,11.06,125.34,5.28);
  board('Noticeboard','!','#723e29',6.72,9.52,106.16,3.07);
  for(const b of frostBuildings.filter(b=>b.id==='aid'||b.id==='hs-refuge')){
    const hospital=b.id==='aid';
    board(hospital?'Triage':'Shelter','+',hospital?'#873723':'#386454',b.x,10.99,b.z-4.14,3.98);
    for(const s of [-1,1])acc(b.x,b.z).box(b.x+s*1.52,11.49,b.z-4.14,.08,.53,.08,ink);
  }
  for(const z of [-30,27,-150,-201])for(const s of [-1,1])
    acc(0,z).box(s*2.35,7.31,z,.092,.72,.092,ink);
  // The warm side of the yard holds the only surviving local newspapers.
  // Print the notices into the same atlas as the enamel signs.
  for(const s of [-1,1]){
    const left=s<0?0:410,top=sheet.height-300;
    c.save();c.translate(left,top);
    c.fillStyle='#513229';c.fillRect(0,0,400,296);
    c.strokeStyle='#bb8857';c.lineWidth=5;c.strokeRect(5,5,390,286);
    c.fillStyle=s<0?'#873932':'#235956';c.fillRect(11,11,378,47);
    c.font='bold 27px Georgia, serif';c.textAlign='center';c.fillStyle='#ffdfa9';
    c.fillText(s<0?'LAST DEPARTURES':'LANTERN POST',200,37);
    for(let i=0;i<3;i++){
      c.save();c.translate(77+122*i,79);c.rotate((i-1.5)*.069);
      c.fillStyle='#351f18';c.fillRect(-49,0,116,186);
      c.fillStyle=['#c6b7a2','#efdeb8','#bc9f72'][i];c.fillRect(-54,-3,114,184);
      c.fillStyle='#442f28';c.font='bold 16px Georgia, serif';
      c.fillText((s<0?['NORTH','CLOSED','MISSING']:['REPAIRS','FINCH','SUPPLIES'])[i],3,18);
      c.fillStyle='#8e3225';c.beginPath();c.arc(1,1,5,0,Math.PI*2);c.fill();
      if(i===2&&s<0){
        c.fillStyle='#473b35';c.fillRect(-42,33,90,80);
        c.fillStyle='#b5ab95';c.beginPath();c.ellipse(4,78,28,24,0,0,Math.PI*2);c.fill();
        for(const sign of [-1,1]){
          c.beginPath();c.ellipse(3+sign*14,57,9,18,sign*.2,0,Math.PI*2);c.fill();
        }
        c.fillRect(-25,104,58,9);
      }else{
        c.fillRect(-42,33,86,3);
        if(i===1){
          c.fillRect(-5,42,16,56);c.fillRect(-25,62,56,16);
        }else for(let j=0;j<5;j++)c.fillRect(-42,46+j*13,71+7*(j%3),5);
      }
      c.fillStyle='#695b4d';
      for(let j=0;j<5;j++)c.fillRect(-42,121+j*11,81-7*(j%3),4);
      c.restore();
    }
    c.restore();
    for(const i of [0,1,2,0,2,3]){
      const u=Number(i===1||i===2),v=Number(i>1);
      positions.push(s*6.72+(u-.5)*3.12,11.03+(v-.5)*2.37,106.05);
      uv.push((left+1+u*398)/sheet.width,1-(top+295-v*294)/sheet.height);
    }
  }
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const mat=new MeshBasicMaterial({map});
  mat.addEventListener('dispose',()=>map.dispose());
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const mesh=new Mesh(g,mat);
  mesh.name='Frostfall · enamel signs';
  world.scenery.add(mesh);
}
