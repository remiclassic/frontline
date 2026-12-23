import { Euler, InstancedMesh, Matrix4 } from 'three/webgpu';
import { worldMat } from '../render/Look';
import { loft, plate, ring, transformSince, type V3 } from '../render/creatures/Sculpt';
import { MAT_METAL } from './Colliders';
import { GeoAcc, UNIT } from './Geo';
import type { FrostWorks } from './FrostfallWorks';
import { Finish, finish, snowBank } from './FrostfallStreetArt';

const rubber=0x222936,iron=0x435366,glass=0x526f82,steel=0x8195a1,snow=0xe2edf7;
const amber=0xf5ac44,red=0xa82f24,cream=0xfce3a5,signs=[-1,1];
// Pressed steel body panels with bevelled corners. Forward is -Z.
function panel(y:number,w:number,d:number,z=0):V3[]{
  const c=.16;
  return [[-w+c,y,z-d],[w-c,y,z-d],[w,y,z-d+c],[w,y,z+d-c],
    [w-c,y,z+d],[-w+c,y,z+d],[-w,y,z+d-c],[-w,y,z-d+c]];
}

export function strandedVehicle(kind:number,roofSnow=true) {
  const a=new GeoAcc(),bus=kind===2,van=kind===1;
  const body=[0x993c36,0xd7c7a4,0x30797b,0xb58b3d][kind];
  const w=bus?1.28:van?1.06:.96,d=bus?5.34:van?2.82:2.36,h=bus?3.21:van?2.36:1.51;
  const belt=bus?1.44:van?1.19:.96;
  loft(a,[panel(.22,w-.13,d-.15),panel(.45,w,d),panel(belt,w,d)],body,{capStart:true,capEnd:true});
  const rear=bus?0:van?.38:.44,depth=d-rear,roof=depth-(bus?.11:van?.21:.43);
  loft(a,[panel(belt,w-.02,depth,rear),panel(h-.1,w-.12,roof,rear)],(_,n)=>n.z<-.5?glass:rubber);
  loft(a,[panel(h-.1,w-.12,roof,rear),panel(h,w-.11,roof,rear),panel(h+.08,w-.2,roof-.15,rear)],body,{capEnd:true});
  // Windswept snow slumps over the roof and collects on the bonnet.
  if(roofSnow)loft(a,[panel(h-.014,w-.1,roof,rear),panel(h+.15,w-.19,roof-.13,rear),
    ring('y',[.06,h+.23,rear],w*.73,roof*.78,8,{jitter:.18,seed:kind,lift:i=>.075*Math.sin(i)})],snow,{capEnd:true});
  if(!bus&&roofSnow)a.prim(UNIT.ico,-.26,belt-.02,-d+.43,1.48,.37,1.04,snow);
  for(const s of signs) {
    a.box(0,.43,s*d,w*2+.04,.2,.14,iron);
    a.box(0,.63,s*(d+.03),.56,.22,.08,cream);
    if(!bus)a.box(s*w,belt-.16,0,.05,.086,d*1.87,steel);
    // Mirror stalks, weather seals and defrosting vents are shared across
    // every instance. Wreck-specific details are in the street atlas.
    const pivot=rear-roof+.31;
    a.box(s*w,belt+.12,pivot,.39,.056,.058,rubber);
    a.box(s*(w+.19),belt+.17,pivot,.22,bus?.44:.17,.09,iron);
    a.box(s*(w+.19),belt+.17,pivot+.049,.17,bus?.37:.13,.019,steel);
    a.box(s*(w-.09),h-.093,rear,.09,.092,1.92*roof,iron);
    if(bus)for(let j=0;j<5;j++)a.box(s*(w+.035),.68+j*.063,d-.73,.04,.03,.75,rubber);
    const cols=bus?8:van?4:3;
    for(let j=0;j<=cols;j++){
      const z=rear+roof*.97*(1-2*j/cols);
      a.box(s*(w-.055),(belt+h-.07)/2,z,.105,h-belt,.112,body,0,0,s*.096/(h-belt));
      if(j<cols)a.box(s*(w-.006),belt-.08,z-roof/cols,.065,.05,.34,steel);
    }
    for(const t of signs){
      const z=(d-(bus?1.71:.86))*t,r=bus?.53:.37;
      a.prim(UNIT.cyl16,s*(w-.14),r,z,2*r,.38,2*r,rubber,0,0,Math.PI/2);
      a.prim(UNIT.cyl,s*(w+.06),r,z,1.2*r,.07,1.2*r,steel,0,0,Math.PI/2);
      a.prim(UNIT.cyl6,s*(w+.1),r,z,.52*r,.09,.52*r,iron,0,0,Math.PI/2);
      a.box(s*(w-.33),belt-.2,t*(d+.024),.34,.19,.077,t>0?red:cream);
      a.box(s*(w-.56),belt-.2,t*(d+.02),.092,.18,.067,amber);
    }
    if(van){
      a.box(s*w,1.63,.86,.07,1.19,2.8,body);
      a.box(s*(w+.05),1.63,.86,.08,.31,.95,red);
      a.box(s*(w+.05),1.63,.86,.08,.95,.31,red);
    }
  }
  a.box(0,belt-.13,-d-.05,.76,.18,.06,rubber);
  if(bus){
    a.box(0,h-.43,-d+.04,1.88,.34,.1,rubber);
    for(let i=-1;i<2;i++)a.box(i*.51,h-.43,-d-.016,.34,.054,.06,amber);
    a.box(0,1.06,0,2.59,.31,10.5,cream);
    a.box(0,(belt+h)/2,-d+.025,.08,h-belt,.15,rubber);
    for(const t of signs){
      a.box(t*.52,belt+.35,-d-.035,.02,.85,.031,steel,0,0,t*.57);
      a.box(t*.83,belt+.57,-d-.046,.092,.65,.055,rubber,0,0,t*.57);
      a.prim(UNIT.cone4,t*.87,h-.17,-d+.085,.095,.63,.106,snow,Math.PI);
    }
    a.box(0,h+.42,.51,1.84,.44,2.34,iron);
    for(let i=0;i<6;i++)a.box(0,h+.66,i*.3-.29,1.57,.072,.13,steel);
  } else if(!kind) {
    a.box(0,h+.39,.77,1.32,.44,1.13,0x8f613a);
    for(const s of signs)a.box(.38*s,h+.39,.77,.092,.48,1.16,rubber);
  }
  return {geometry:a.build(),w,d,h};
}

/** A civilian rescue flight clipped the roofline over Bellflower House.
 * The buckled cabin rests on its port side, with a luggage trail under
 * the blades. Shape the shell around the slanted, broken cockpit. */
function rescue({acc,col,nav,world,random}:FrostWorks) {
  const x=-95,z=-173,yaw=.22,a=acc(x,z),first=a.vertexCount;
  const orange=0xc35327,white=0xc7cbc5,black=0x161d27;
  const fuselage=[
    [-3.7,.08,.44,.46],[-3.34,.01,1.03,.97],[-2.23,.04,1.45,1.36],
    [-1.4,.08,1.57,1.53],[1.57,.13,1.56,1.53],[2.8,.33,.95,1.06],
    [3.4,.58,.62,.69],[7.96,1.22,.22,.3],
  ];
  loft(a,fuselage.map(([v,h,w,d])=>ring('z',[0,h,v],w,d,12)),
    (p,n)=>p.z< -1.5 && p.y>0 && n.y<.89 ? n.z<-.44?glass:black :
      p.y<-.68?iron:p.z>2.7||p.y>.56?orange:white,{capStart:true,capEnd:true});
  a.box(0,.74,-2.92,.105,.12,2.38,white,-.5);
  a.box(0,.48,2.87,4.28,.18,.58,orange);
  a.box(0,.61,2.87,4.29,.11,.59,snow);
  for(const s of signs){
    a.box(s*1.52,.19,.1,.09,1.07,2.74,iron);
    a.box(s*1.57,.44,.1,.08,.83,2.37,black);
    a.box(s*1.62,.44,.13,.05,.87,.15,white);
    a.box(s*1.57,-.36,.16,.09,.4,2.97,orange);
    a.box(s*1.65,-.29,1.14,.08,.09,.37,black);
    a.box(s*1.63,.44,-.54,.07,.61,.21,orange);
    a.box(s*1.63,.44,-.54,.07,.21,.62,orange);
    a.prim(UNIT.cyl,s*.69,1.54,.31,.79,2.69,.79,iron,Math.PI/2);
    a.prim(UNIT.cyl,s*.69,1.54,1.71,.56,.42,.56,rubber,Math.PI/2);
    a.box(s*1.26,-1.47,.14,.19,.21,4.91,rubber);
    for(const t of signs)a.box(s*1.22,-1.21,t*1.43,.13,.78,.13,iron,0,0,s*.53);
  }
  plate(a,[[0,1.1,7.65],[0,3.32,8.42],[0,3.26,9.18],[0,.5,8.37],[0,.43,7.95]],
    [1,0,0],.18,orange);
  // Rescue bands follow the narrowing boom.
  for(const v of [5.06,5.77]){
    const band=[v,v+.38].map(z=>{
      const t=(z-3.4)/4.56;
      return ring('z',[0,.58+.64*t,z],.644-.4*t,.71-.39*t,12);
    });
    loft(a,band,snow);
  }
  a.box(0,2.74,8.65,.23,.25,.64,snow);
  a.box(0,2.74,8.65,.23,.64,.25,snow);
  a.prim(UNIT.ico,0,3.34,8.84,.28,.32,.28,red);
  a.prim(UNIT.ico,.23,1.58,-.44,1.66,.51,2.83,snow,-.12,0,-.29);
  a.prim(UNIT.cyl,0,2.08,.07,.34,1.3,.34,iron);
  a.prim(UNIT.cyl,0,2.61,.07,.81,.35,.81,rubber);
  a.prim(UNIT.cyl,-.28,1.58,8.32,.37,.68,.37,iron,0,0,Math.PI/2);
  for(const s of signs){
    a.box(-.62,1.58,8.32,.12,2.75,.19,iron,s*.72);
    a.box(-.62,1.58+s*.94,8.32+.82,.14,.37,.21,amber,s*.72);
  }
  for(let j=0;j<4;j++){
    const angle=j*1.57+.45,len=[5.22,2.37,4.61,1.1][j],u=Math.sin(angle),v=Math.cos(angle);
    a.box(u*len/2,2.66,v*len/2,.4,.1,len,iron,0,angle);
    a.box(u*(len-.17),2.72,v*(len-.17),.42,.06,.27,amber,0,angle);
  }
  transformSince(a,first,new Matrix4().makeRotationFromEuler(new Euler(-.063,yaw,.62,'YXZ')).setPosition(x,9.53,z));
  col.addBox(x,z,1.6,3.24,yaw,8,11.18,MAT_METAL);
  nav.blockRect(x,z,1.6,3.24,yaw,false);
  const tx=x+Math.sin(yaw)*5.54,tz=z+Math.cos(yaw)*5.54;
  col.addBox(tx,tz,.53,2.37,yaw,10.15,11.37,MAT_METAL);
  snowBank(a,x-.74,8.04,z+1,3.62,6.44,1.17,yaw);
  a.prim(UNIT.ico,x,8.02,z-2,6.73,.046,13.66,rubber,0,yaw);
  world.smokers.push({x:x-1.12,y:11.34,z:z+.51,kind:'chimney'});
  for(let i=0;i<31;i++){
    const u=x+random()*5-2.6,v=z-11+random()*7.39;
    if(i%7===0) {
      a.box(u,8.17,v,.86,.34,.66,i%3?red:amber);
      for(const s of signs)a.box(u+s*.25,8.18,v,.064,.36,.67,iron);
    }else a.prim(UNIT.ico,u,8.07,v,.26+random()*.74,.13+random()*.34,.68,
      [iron,orange,black,steel][i%4],0,i*.66);
  }
}

/** Displaced doors, shattered windscreens and enamel signs follow the
 * pressings of the vehicle below. Keep intact cars in the same queue. */
function weathering(city:FrostWorks,x:number,z:number,yaw:number,w:number,d:number,h:number,kind:number,index:number){
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const p=(u:number,y:number,v:number):V3=>[x+cos*u+sin*v,8+y,z-sin*u+cos*v];
  const bus=kind===2,van=kind===1,belt=bus?1.44:van?1.19:.96;
  const rear=bus?0:van?.38:.44,roof=d-rear-(bus?.11:van?.21:.43);
  if(index%3!==1){
    const far=rear-roof-.016,near=rear*2-d-.016;
    const side=index%2===0?1:-1;
    finish(city,Finish.Glass,p(side*(w-.31),h-.106,far),p(side*.04,h-.106,far),p(side*.04,belt+.009,near),p(side*(w-.23),belt+.009,near));
  }
  for(const side of signs){
    const f=side*(w+.012);
    for(let j=0;j<(bus?5:2);j++){
      const v=(d-.23)*(j*2/(bus?5:2)-1),v2=v+(d-.23)*2/(bus?5:2);
      finish(city,[Finish.Brick,Finish.Sheet,Finish.Bus,Finish.Ochre][kind],
        p(f,belt-.04,v),p(f,belt-.04,v2),p(f,.46,v2),p(f,.46,v));
    }
    if(van){
      const u=side*(w+.044);
      const a=.86-side*1.31,b=.86+side*1.31;
      finish(city,Finish.Medic,p(u,2.22,b),p(u,2.22,a),p(u,1.06,a),p(u,1.06,b));
    }
    if(bus){
      const u=side*(w+.032);
      const a=-side*1.34,b=side*1.34;
      finish(city,Finish.Transit,p(u,1.37,b),p(u,1.37,a),p(u,.51,a),p(u,.51,b));
    }
    if(!van&&side===(index%2===0?1:-1)){
      const cols=bus?8:3,j=(index+kind)%cols;
      const v=rear+roof*.97*(1-2*j/cols)-.055,v2=v-1.94*roof/cols+.11;
      const top=side*(w-.106),bottom=side*(w-.006);
      finish(city,Finish.Glass,p(top,h-.105,v),p(top,h-.105,v2),p(bottom,belt+.012,v2),p(bottom,belt+.012,v));
    }
  }
}

/** Four shared bodies keep the queue affordable even when crossing above
 * it. Flat collision profiles keep stranded cars climbable. */
export function hollowTraffic(city:FrostWorks){
  rescue(city);
  const {world,col,nav,acc,random}=city;
  const queues:number[][][]=[[],[],[],[]];
  for(const z of [-125,-175,-225])for(const s of signs){
    const order=s===1?[1,3,0,3]:[0,2,1];
    for(let i=0;i<order.length;i++){
      const v=z+(s===1?(i-1.5)*8:(i-1)*11);
      queues[order[i]].push([-150+s*(4.66+random()),v,random()*.42-.21+(s===1?0:Math.PI)]);
    }
  }
  queues[0].push([-55,-137,.21],[95,-134,-.38],[144,-235,2.82],[-105,-188,.3]);
  queues[1].push([-95,-113,-.35],[156,-187,2.97],[-55,-187,.15]);
  queues[2].push([-105,-221,3.36],[145,-121,.16]);
  queues[3].push([105,-213,.33],[-55,-218,-.18],[56,-188,.24]);
  const m=new Matrix4();
  queues.forEach((cars,kind)=>{
    const {geometry,w,d,h}=strandedVehicle(kind),mesh=new InstancedMesh(geometry,worldMat,cars.length);
    mesh.name='Hollow Streets · evacuation lane';
    cars.forEach(([x,z,yaw],i)=>{
      mesh.setMatrixAt(i,m.makeRotationY(yaw).setPosition(x,8,z));
      col.addBox(x,z,w,d,yaw,8,8+h+.13,MAT_METAL);
      nav.blockRect(x,z,w,d,yaw,false);
      const a=acc(x,z),u=x+Math.cos(yaw)*w,v=z-Math.sin(yaw)*w;
      snowBank(a,u,8.01,v,1.86,1.83*d,.33+random()*.48,yaw);
      a.prim(UNIT.ico,x,8.005,z,2.81*w,.057,2.27*d,iron,0,yaw);
      weathering(city,x,z,yaw,w,d,h,kind,i);
    });
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    world.scenery.add(mesh);
  });
}
