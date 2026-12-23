import * as THREE from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, tri, quad, shade, type V3 } from './Sculpt';
import { FOX, KIT, BODY, withCharacter, type CharacterId } from './Fox';
import { CHARACTERS } from './Species';
import { finish } from './Finish';
import { wristSeal } from './Seal';
import { CUT } from './Limbs';

/** One merged mesh per hand. The view model puts its wrist at the origin
 * and aims +Z towards the elbow. All offsets below stay in that frame. */
const cache = new Map<string, THREE.BufferGeometry>();
const gold=0xf4b44c, bronze=0xb07536, linen=0xffe8c2, iron=0x49414a;
const oxblood=0x963537;

export function characterViewArm(id: CharacterId, side: 1 | -1) {
  return withCharacter(id, id === 'fox' ? null : CHARACTERS[id].look, () => foxViewArm(side));
}

export function foxViewArm(side: 1 | -1) {
  const id=BODY.id, key='fp:' + id + side;
  const old=cache.get(key);
  if (old) return old;
  const a=new GeoAcc();
  const [flare,wrist,paw]=CUT[id].glove;
  // Preserve the reach of the grip while varying forearm and paw independently.
  const base=.024+wrist*.41, top=.022+flare*.51;
  bracer(a,id,side,base,top);
  glove(a,id,side,base,.029+paw*.37);
  const mesh=a.build().setAttribute('finish',finish(a,key));
  cache.set(key,mesh);
  return mesh;
}

/** Recessed leather throat, turned bindings and independent elbow fold.
 * The stitched panels follow the discrete facets of the underlying shell. */
function bracer(a:GeoAcc,id:CharacterId,side:number,base:number,top:number) {
  const {leather}=CUT[id];
  const heavy=id==='badger'||id==='beaver', workshop=id==='otter'||id==='beaver';
  const cuff=id==='rabbit'?0xeacb9f:id==='badger'?0x845132:id==='beaver'?iron:id==='owl'?0x7b5635:leather;
  const sleeve=id==='owl'?0xb4855e:id==='squirrel'?0x995632:id==='fox'?0x673727:KIT.crimson;
  const radius=(z:number)=>base+(top-base)*Math.max(0,Math.min(1,(z-.029)/.231));
  const tube=(z:number,extra=0,angle=0)=>ring('z',[0,0,z],radius(z)+extra,(radius(z)+extra)*.923,10,
    {lift:(_,t)=>angle*Math.cos(t+.62*side)});
  const edging=(z:number,w:number,color:number,h=.005,angle=0)=>{
    loft(a,[tube(z,-.001,angle),tube(z+.004,h,angle),tube(z+w-.004,h,angle),tube(z+w,-.001,angle)],
      (_,n)=>n.z>.65?shade(color,1.18):n.z<-.55?shade(color,.64):color);
  };
  const length=workshop?.265:id==='squirrel'?.25:id==='rabbit'?.32:.36;
  loft(a,[tube(.029),tube(.26),tube(Math.max(.27,length))],(_,n)=>n.y<-.4?shade(cuff,.65):cuff,{capStart:true});
  const fold=(z:number,r:number,crease:number)=>ring('z',[side*Math.max(0,z-.53)*.10,-Math.max(0,z-.54)*.18,z],r,r*.956,10,
    {lift:(_,t)=>crease*Math.cos(t+side*.84),shape:(k,t)=>1+.044*Math.sin(3*t+side)});
  loft(a,[fold(length-.018,top*.93,.008),fold(length+.032,top*(workshop?1.34:1.17),.018),
    fold(length+.072,top*1.02,.012),fold(length+.104,top*1.28,-.016),
    fold(.54,top*1.19,.007),fold(.83,top*1.5,.015)],
    (_,n)=>n.z<-.39?shade(sleeve,.67):n.z>.46?shade(sleeve,1.13):sleeve,{capEnd:true});
  // A pitched shield over the extensors. Raised crest down the centre, a
  // turned return at the sides and a short brass lip at the leading point.
  const shell=(z:number,w:number,col:number,h:number)=>{
    const row=(start:number,k:number,lift:number):V3[]=>[-1,-.66,0,.66,1].map(t=>{
      const Z=start+w*k*Math.abs(t);
      return [radius(Z)*.82*t,radius(Z)*(.939-.5*t*t)+lift,Z];
    });
    const layers=[row(z,.29,0),row(z+.009,.29,h),row(z+.021,.29,h),row(z+w,.18,h*.69),row(z+w+.006,.18,-.004)];
    for(let i=1;i<layers.length;i++) for(let j=0;j<4;j++){
      const p=layers[i-1],q=layers[i];
      quad(a,p[j],q[j],q[j+1],p[j+1],i===2?gold:i===1||i===4?bronze:j===0||j===3?shade(col,.8):col);
    }
    for(const j of [0,4]){
      // Return the edges of the shield to the arm instead of leaving a
      // free-floating sheet above the leather.
      const inner = ([x,y,z]:V3):V3=>[x*.76,y*.62,z];
      for(let i=1;i<layers.length;i++){
        const p=layers[i-1][j],q=layers[i][j];
        if(j) quad(a,p,q,inner(q),inner(p),leather);
        else quad(a,p,inner(p),inner(q),q,leather);
      }
    }
  };
  switch(id){
    case 'fox':
      edging(.031,.044,KIT.crimson,.006);
      edging(.069,.013,gold,.008);
      shell(.086,.18,KIT.crimsonD,.008);
      wristSeal(a,id,radius(.19)*.94+.008,.19,.034,KIT.crimsonD);
      edging(.301,.041,leather,.007,-.012); edging(.33,.014,gold,.009,-.012);
      break;
    case 'badger':
      edging(.034,.056,KIT.crimsonD,.01);
      for(const z of [.204,.129,.064]) shell(z,.095,z>.17?KIT.crimsonD:cuff,.014);
      edging(.321,.032,bronze,.009);
      break;
    case 'rabbit':
      for(let j=0;j<6;j++) edging(.03+.04*j,.05,j%2?linen:0xe8c594,.004+.001*(j%2),.018);
      edging(.128,.077,oxblood,.01,-.011);
      wristSeal(a,id,radius(.166)*.93+.01,.166,.034,KIT.crimsonD);
      edging(.30,.023,oxblood,.007);
      break;
    case 'otter':
      edging(.037,.04,bronze,.005);
      edging(.084,.073,KIT.crimsonD,.008);
      wristSeal(a,id,radius(.12)*.93+.008,.12,.036,KIT.crimsonD);
      edging(.203,.022,bronze,.004,.013); edging(.245,.025,leather,.009);
      break;
    case 'stag':
      edging(.038,.046,0x93552c,.008);
      shell(.086,.205,KIT.crimson,.012);
      shell(.06,.052,leather,.013);
      edging(.331,.021,gold,.006);
      break;
    case 'owl':
      edging(.037,.058,bronze,.005); edging(.103,.103,KIT.crimsonD,.004);
      edging(.283,.057,KIT.crimson,.008,.02);
      break;
    case 'squirrel':
      edging(.037,.065,KIT.crimson,.006,.015);
      edging(.115,.058,KIT.crimsonD,.006,-.016);
      wristSeal(a,id,radius(.144)*.94+.006,.144,.031,KIT.crimsonD);
      edging(.213,.036,bronze,.004);
      break;
    case 'beaver':
      edging(.031,.051,bronze,.009); edging(.089,.029,leather,.007);
      shell(.112,.125,iron,.013);
      wristSeal(a,id,radius(.19)*.94+.013,.19,.04,KIT.crimsonD);
      edging(.243,.025,KIT.crimson,.009);
      break;
  }
  if(id==='stag' || id==='fox'){
    // Pairs of fine, cast veins strengthen the central ridge.
    const at=(t:number,z:number):V3=>[t*radius(z),radius(z)*(.949-.52*Math.abs(t))+(id==='stag'?.012:.008),z];
    const metal=id==='stag'?0xa95a1d:bronze;
    for (const s of [-1,1]) for (const z of (id==='stag'?[.156,.188,.22]:[.241])){
      const p=at(0,z),q=at(s*.4,z+.024),m=at(s*.28,z+.028),u=at(0,z+.009);
      if(s<0) quad(a,p,q,m,u,metal); else quad(a,p,u,m,q,metal);
    }
  }
  if(heavy||id==='stag'||id==='fox'){
    for(const s of [-1,1])for(const z of (heavy?[.115,.187,.255]:[.144,.252])){
      if(id==='beaver'&&z===.187) continue;
      const r=radius(z), x=s*r*.48, y=r*.852+.01;
      loft(a,[ring('y',[x,y-.012,z],.005,.005,6),ring('y',[x,y+.003,z],.005,.005,6)],bronze,{capEnd:[x,y+.006,z]});
    }
  }
}

function glove(a: GeoAcc,id: CharacterId,side:number,wrist:number,width:number) {
  const {palm,leather}=CUT[id];
  const wing=id==='owl', heavy=id==='badger'||id==='beaver';
  const back=(z:number,y:number,r:number,d:number)=>ring('z',[0,y,z],r,d,8,
    {lift:(_,ang)=>.004*side*Math.sin(ang)});
  loft(a,[back(.054,0,wrist*.97,wrist*.81),back(.013,.004,width,width*.72),
    back(-.029,.004,width*1.063,width*.705),back(-.058,.001,width*.87,width*.48)],
    (_,n)=>n.y>.35?shade(palm,1.078):palm,{capEnd:[0,-.014,-.068]});
  // Three separate padded knuckles. The outside digit is shorter, with
  // the thumb opposing the first finger on the inner edge of either hand.
  for(const i of [-1,0,1]){
    const x=width*i*.616, r=width*(heavy?.344:wing?.284:.317);
    const finger=(z:number,y:number,k:number)=>ring('z',[x,y,z],r*k,r*k*1.14,7);
    const end=-.105+Math.abs(i)*.008+i*side*.005;
    loft(a,[finger(-.028,.013,1.05),finger(-.055,.014,1),finger(-.078,-.002,.94),finger(end,-.031,.78)],
      (c,n)=>c.z>-.055&&n.y>.31?shade(palm,1.16):n.y<-.2?shade(palm,.79):palm,
      {capEnd:[x,-.05,end+.002]});
    if(heavy||id==='stag'||id==='fox'){
      const pad=(z:number,y:number,k:number)=>ring('z',[x,y,z],r*k,r*k*.54,6);
      loft(a,[pad(-.021,.029,.78),pad(-.044,.031,.92),pad(-.062,.026,.6)],
        (_,n)=>n.y>.45?id==='beaver'?iron:shade(leather,1.2):leather,{capEnd:true});
    }
  }
  const thumb=(x:number,y:number,z:number,k:number)=>ring('z',[-side*x*width,y,z],k*width,k*width*1.1,7);
  loft(a,[thumb(.68,-.003,.02,.43),thumb(1,-.008,-.017,.4),thumb(1.04,-.019,-.048,.3)],
    palm,{capEnd:[-side*width*.81,-.028,-.065]});
  // A fan of folded quills overlaps the wrist seam and wraps around the
  // sides of the glove. Shorter fur locks show between the other cuffs.
  const plumage=(angle:number,length:number,z:number,r:number,half:number,light:number,dark:number)=>{
    const p=(da:number,offset:number,k:number):V3=>[Math.sin(angle+da)*r*k,Math.cos(angle+da)*r*k*.94,z-offset*length];
    const root=p(0,0,.84), ridge=p(0,.55,1.28), tip=p(.14,1,1.29);
    for(const s of [-1,1]){
      const edge=p(s*half,.47,1.04);
      const b=s>0?edge:ridge, c=s>0?ridge:edge;
      tri(a,root,b,c,dark); tri(a,tip,c,b,s>0?light:shade(light,.89));
      tri(a,root,c,b,dark); tri(a,tip,b,c,dark);
    }
  };
  if(wing){
    for(let j=-3;j<=3;j++){
      plumage(j*.47,.149-.012*Math.abs(j),.156,wrist*1.32,.36,linen,0xac7747);
      plumage(j*.46+.11,.118-.009*Math.abs(j),.247,wrist*1.54,.36,0xd4a86f,0x734628);
    }
  }else if(!heavy){
    for(let j=-2;j<=2;j++) plumage(j*.65,.048+.006*(j%2),.051,wrist,.48,j%2?FOX.furL:FOX.fur,FOX.furD);
  }
}
