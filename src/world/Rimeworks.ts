import { Color } from 'three/webgpu';
import { MAT_METAL, type ColliderWorld } from './Colliders';
import { UNIT } from './Geo';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const ink=0x203149, iron=0x405773, slate=0x63829f, silver=0xa9c1d0, snow=0xe8f4ff;
const indigo=0x305389, teal=0x157e8b, red=0xbf4935, amber=0xffad27, rust=0xb55819;
const lamp=new Color(2.9,1.3,.28), ice=new Color(.28,1.52,2.2);
const signs=[-1,1];

/** Frozen dry dock. The northern cargo walk spans an open lower lane.
 * The south side is a switchback through stacks of refrigerated freight. */
export function buildRimeworks(site:Omit<WonderSite,'vista'>, col:ColliderWorld, nav:NavGrid) {
  const floor=site.h(0,0);

  // In a local frame the front is +Z. Heights are measured off the quay.
  function frame(x:number,z:number,yaw=0) {
    const a=site.acc(x,z), c=Math.cos(yaw), s=Math.sin(yaw);
    return (u:number,y:number,v:number,w:number,h:number,d:number,tint:number|Color,roll=0)=>
      a.box(x+c*u+s*v,floor+y,z-s*u+c*v,w,h,d,tint,0,yaw,roll);
  }
  function solid(x:number,z:number,w:number,d:number,top:number,bottom=0,yaw=0) {
    col.addBox(x,z,w/2,d/2,yaw,floor+bottom,floor+top,MAT_METAL);
    if(bottom===0)nav.blockRect(x,z,w/2,d/2,yaw);
  }
  const box=frame(0,0);
  function drum(x:number,z:number,y:number,diameter:number,h:number,tint:number|Color) {
    site.acc(x,z).prim(UNIT.cyl16,x,floor+y,z,diameter,h,diameter,tint);
  }

  // Each stack has one collision volume. The recessed doors, tie rods and
  // side ribs sit inside the corner posts so the edges stay true at eye level.
  function freight(x:number,z:number,length:number,across:boolean,...layers:number[]) {
    const yaw=across?Math.PI/2:0, f=frame(x,z,yaw), half=length/2;
    solid(x,z,length,3.6,3.1*layers.length,0,yaw);
    layers.forEach((tint,i)=>{
      const y=i*3.1+1.55;
      f(0,y,0,length-.22,2.94,3.36,tint);
      for(const k of signs) {
        f(0,y+1.43*k,0,length,.24,3.6,iron);
        f(k*(half-.1),y,0,.19,2.9,3.55,ink);
        for(const j of signs) {
          f(k*(half-.02),y,j*.79,.07,2.48,1.48,tint);
          f(k*half,y,j*.49,.1,2.5,.09,silver);
          f(k*half,y-.56,j*.75,.12,.105,.65,ink);
          f(k*(half-.24),y+1.26*j,0,.43,.2,3.63,amber);
        }
        for(let j=1;j<length;j++) {
          if(Math.abs(j-half)<1.6)continue;
          f(j-half,y,k*1.71,.16,2.69,.16,tint);
        }
        // The outer stacks keep their broad colour bands. The lower
        // refrigerated boxes have guarded vents at the crane end.
        if(i===0 && Math.abs(x)<=22){
          const u=half-1.389;
          f(u,y+.103,k*1.769,1.644,1.583,.08,ink);
          for(let j=-2;j<=2;j++)f(u,y+.103+j*.261,k*1.821,1.344,.124,.093,slate);
          f(u,y-.828,k*1.781,1.43,.154,.066,amber);
        }
        // White three-point icefield crest, visible from both directions.
        f(0,y,k*1.7,2.26,1.62,.08,ink);
        for(const j of [-1,0,1])f(.56*j,y,k*1.75,.32,1.27,.04,snow,j*.46);
      }
    });
    f(0,layers.length*3.1,0,length-.15,.09,3.47,snow);
  }

  function condenser(x:number,z:number,h:number) {
    col.addCyl(x,z,1.78,floor,floor+h,MAT_METAL);
    nav.blockRect(x,z,1.78,1.78,0);
    drum(x,z,h*.5,3.36,h-.04,silver);
    for(const k of signs) {
      drum(x,z,h*.5+k*(h*.5-.13),3.56,.26,iron);
      drum(x,z,h*.5+k*(h*.5-.35),3.42,.14,amber);
    }
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      const f=frame(x,z,a);
      f(0,h*.5,1.64,.32,h-.53,.22,ink);
      f(0,h*.5,1.76,.14,h*.4,.04,ice);
    }
    drum(x,z,h,3.21,.14,snow);
  }

  for(const side of signs) {
    // Break the long centre sightline while leaving the airship landing
    // rows at (35, ±5) and (31, ±13) open. Stacks are lower on the inside.
    freight(22*side,0,11.6,true,side<0?teal:indigo);
    freight(41.25*side,0,7.6,true,indigo,slate);
    freight(41.25*side,-20,8,true,red,iron);
    freight(36*side,30,12,false,teal,silver);
    freight(26*side,-30,11.6,false,silver);
    freight(22*side,18,11.6,true,indigo,red,amber);
    freight(10*side,12,8,false,red);
    freight(10*side,30,12,false,slate,teal);
    condenser(6*side,-6,2.62);
    condenser(18*side,-10,2.55);
    condenser(10*side,6,1.23);
    condenser(30*side,-22,2.55);
    condenser(14*side,22,2.55);
  }
  freight(0,22,11.6,false,teal,silver);

  // Recessed tram rails, amber clearance hashes and the loading circle.
  for(const k of signs) {
    for(const z of [-1.45,1.45]) {
      box(k*35,.009,z,64,.025,.29,iron);
      box(k*35,.024,z,64,.02,.11,silver);
    }
    for(let i=0;i<7;i++) {
      const x=k*(26.5+i*2);
      for(const j of signs)box(x,.015,j*4.15,1.26,.04,.22,amber);
    }
    for(const z of [-14,14])for(const j of signs) {
      const x=k*(27+(z>0?3:0));
      site.acc(x,z).box(x,floor+.022,z+j*.58,.31,.05,1.58,amber,0,k*j*.56);
    }
  }
  drum(0,0,-.09,9,.24,ink);
  drum(0,0,.056,8.5,.035,slate);
  for(let i=0;i<32;i++)frame(0,0,i*Math.PI/16)(0,.084,4,.61,.026,.4,i%4?snow:amber);

  // A real underpass, with a pair of 3.6 m stair runs. Only the piers and
  // steps close the ground grid. Gaps in the parapet lead back to the flag.
  const deck=frame(0,-14);
  solid(0,-14,32,4,3.6,3);
  // The tread plates finish at the walkable height. Recess the structural
  // steel so the airborne camera sees only one surface at that depth.
  deck(0,3.26,0,32,.52,4,iron);
  for(let i=-15;i<=15;i+=2)deck(i,3.56,0,1.94,.08,3.8,slate);
  for(const j of signs){
    deck(0,3.56,j*1.95,32,.08,.1,iron);
    deck(0,3.26,j*2,32,.29,.08,amber);
  }
  for(const k of signs) {
    solid(14*k,-14,4,4,3);
    deck(14*k,1.5,0,4,3,4,indigo);
    for(const j of signs) {
      deck(k*14,1.48,j*2,2.9,2.31,.12,ink);
      deck(k*14,2.37,j*2.09,2.41,.11,.1,lamp);
      solid(8*k,-14+j*1.85,11,.3,4.56,3.6);
      deck(k*8,4,j*1.85,11,.8,.3,iron);
      deck(k*8,4.48,j*1.85,11,.16,.34,amber);
      for(let i=0;i<5;i++){
        const x=k*(3.6+i*2.2);
        deck(x,4,j*1.85,1.98,.54,.32,slate);
        deck(x,4,j*2.017,1.753,.384,.052,ink);
        for(const u of [-.495,0,.495])deck(x+u,4,j*2.056,.193,.417,.055,amber,-k*.55);
      }
    }
    for(let i=0;i<12;i++) {
      const x=k*(25.6-(i+.5)*.8), top=.3*(i+1);
      solid(x,-14,.8,4,top);
      deck(x,(top-.1)/2,0,.8,top-.1,4,iron);
      deck(x,top-.05,0,.8,.1,4,slate);
      deck(x+k*.32,top,0,.14,.08,3.96,amber);
    }
  }

  // Cable-stayed dock crane. Its long boom points from the cold store
  // straight to the hoist, so the route is readable from either airship.
  const crane=frame(0,-24);
  solid(0,-24,7.5,7.5,9);
  crane(0,4.5,0,7.5,9,7.5,indigo);
  for(const k of signs) {
    crane(0,6.65,k*3.75,7.54,2,.14,ink);
    for(let j=-2;j<=2;j++)crane(j*1.36,6.65,k*3.83,1.2,1.54,.08,j===0?lamp:teal);
    crane(k*3.76,3.9,0,.12,6.9,5.8,iron);
    for(let j=-2;j<=2;j++)crane(k*3.86,4+j,0,.2,.55,5,slate);
  }
  drum(0,-24,9.41,7.8,.82,ink);
  drum(0,-24,9.91,7.35,.3,amber);
  col.addCyl(0,-24,3.9,floor+9,floor+10,MAT_METAL);
  solid(0,-24,5,5,21,10);
  crane(0,15.5,0,4.92,11,4.9,rust);
  crane(0,17,0,6,3,6,ink);
  crane(0,17,0,6.1,1.82,6.1,teal);
  for (let i=0;i<4;i++) {
    const side=frame(0,-24,i*Math.PI/2);
    for(let j=-2;j<=2;j++){
      side(1.13*j,17,3.08,1.02,1.47,.13,j===1?lamp:indigo);
      side(1.13*j,17.08,3.18,1.09,.1,.08,silver);
    }
    for(const k of signs) {
      side(2.83*k,16.31,2.91,.36,8.48,.54,ink);
      side(2.83*k,20.51,3.21,.42,.94,.14,amber);
      side(k*1.22,12.79,2.51,.29,5.59,.17,iron,k*.52);
    }
    side(0,18.42,3.17,6.42,.29,.57,snow);
    side(0,15.49,3.14,6.42,.24,.48,amber);
    side(0,15.81,3.244,6.29,.22,.284,slate);
    side(0,13.134,2.511,2.49,1.058,.17,ink);
    for(const k of signs)side(.694*k,13.134,2.641,.679,.23,.126,amber,-k*.571);
    side(0,13.356,2.662,.36,.36,.143,ice,.785);
  }
  crane(0,21,0,6.5,1,6.5,amber);
  crane(0,22,-7,5.7,5,6,iron);
  solid(0,-31,5.7,6,24.5,19.5);
  // Boom spans z = -34 .. 8. Support cables and lattice braces share a
  // local plane, with each diagonal specified by its two endpoints.
  for(const side of signs) {
    const arm=frame(side*1.8,0,-Math.PI/2);
    const brace=(z:number,y:number,end:number,top:number,t:number,color:number)=>
      arm((z+end)/2,(y+top)/2,0,Math.hypot(end-z,top-y),t,t,color,Math.atan2(top-y,end-z));
    for(const y of [21.6,24.3])arm(-13,y,0,42,.6,.58,amber);
    for(let j=0;j<14;j++)brace(3*j-34,j%2?24.3:21.6,3*j-31,j%2?21.6:24.3,.37,rust);
    for(const k of signs)brace(-24+3*k,24,-24,33,.6,amber);
    for(const z of [-33,-11,6])brace(-24,33,z,24.6,.15,ink);
    arm(0,18.4,0,.14,5.8,.14,ink);
    arm(0,21,0,3.4,.87,.91,red);
    // The cable runs through a pair of exposed flanged sheaves.
    for(const end of signs) {
      const x=side*2.229, z=end*1.074;
      site.acc(0,0).prim(UNIT.cyl,x,floor+20.957,z,1.169,.269,1.169,ink,0,0,Math.PI/2)
        .prim(UNIT.cyl,x+side*.142,floor+20.957,z,.93,.167,.93,amber,0,0,Math.PI/2)
        .prim(UNIT.cyl,x+side*.272,floor+20.957,z,.399,.162,.399,iron,0,0,Math.PI/2);
      brace(z,20.646,0,19.488,.144,silver);
    }
    arm(0,16.186,0,.428,1.406,.42,iron);
    for(const h of [15.974,16.659])arm(0,h,0,.579,.186,.583,amber);
  }
  for(let z=-34;z<=8;z+=3)box(0,21.6,z,3.6,.54,.45,rust);
  solid(0,-13,4.16,42,24.6,21.3);
  box(0,33,-24,4.5,.54,1,red);
  box(0,33.6,-24,.6,.7,.6,lamp);
  // An octagonal brass shipping cradle holds the blue crystal above the flag.
  col.addCyl(0,0,2.65,floor+10,floor+15.75,MAT_METAL);
  site.acc(0,0).prim(UNIT.ico,0,floor+12.9,0,5.35,7,5.35,ice,.16,.4,.24);
  for(let i=0;i<8;i++) {
    const f=frame(0,0,i*Math.PI/4);
    f(0,12.87,2.43,.21,5,.25,iron);
    f(0,12.87,2.58,.13,1.6,.09,amber);
    for (const s of signs) {
      f(.57*s,14.1,2.49,.17,2.01,.26,amber,-s*.57);
      f(.57*s,11.63,2.49,.17,2.01,.26,amber,s*.57);
      f(0,12.87+s*1.22,2.6,.38,.38,.17,silver,.785);
    }
    f(0,12.87,2.68,.68,.68,.2,ink,.785);
    f(0,12.87,2.79,.36,.36,.12,ice,.785);
  }
  for(const y of [10.4,15.35]) {
    drum(0,0,y,5.3,.78,iron);
    drum(0,0,y,5.4,.34,amber);
    for(let i=0;i<16;i++) {
      const f=frame(0,0,(i+.5)*Math.PI/8);
      f(0,y,2.653,.328,.57,.126,ink);
      f(0,y,2.743,.177,.191,.075,silver,.785);
    }
  }
  for(let i=0;i<24;i++) {
    const t=i*Math.PI/12,h=.43+.86*Math.sin(19*i)**2;
    site.acc(0,0).prim(UNIT.cone,2.43*Math.sin(t),floor+10.11-h/2,2.43*Math.cos(t),.25,h,.28,
      i%3?0xafe6ff:0x7ac4f8,Math.PI,t);
  }

  // Modular dry-dock walls with ribbed doors, lit transoms and snow caps.
  function quay(x:number,z:number,yaw:number,bays:number) {
    const f=frame(x,z,yaw), length=bays*12;
    solid(x,z,length,2.5,5.8,0,yaw);
    f(0,2.9,0,length,5.8,2.45,slate);
    f(0,5.8,0,length,.24,2.66,snow);
    f(0,.52,0,length,1.04,2.6,iron);
    for(let i=0;i<bays;i++) {
      const u=(i+.5)*12-length/2;
      f(u-5.61,2.8,1.24,.67,5.6,.35,silver);
      if(i%3===1) {
        f(u,2.32,1.3,7.7,4.64,.22,ink);
        for(let j=0;j<6;j++)f(u,.36+j*.69,1.45,7.1,.63,.12,iron);
        for(const k of signs)f(u+k*3.77,1.26,1.45,.24,2.52,.12,amber);
        f(u,4.39,1.44,3.1,.15,.12,lamp);
      } else {
        f(u,3.96,1.26,10.3,1.4,.14,ink);
        for(let j=-3;j<=3;j++)f(u+j*1.39,3.96,1.35,1.25,1.05,.06,j===i%4?lamp:teal);
      }
    }
  }
  for(const k of signs) {
    quay(0,-42*k,k===1?0:Math.PI,12);
    quay(-72*k,0,k*Math.PI/2,7);
    for(const j of signs) {
      const x=54*k,z=33*j;
      solid(x,z,20,15.5,11);
      // Stop the walls at the underside of the snow cap, not just below
      // its upper face. A centimetre disappears at airship distances.
      const wallHeight=11-.28;
      box(x,wallHeight/2,z,20,wallHeight,15.5,iron);
      box(x,8.81,z,20.2,2.7,15.7,ink);
      box(x,11-.14,z,20.4,.28,15.94,snow);
      for(let i=-4;i<=4;i++)box(x+i*2.11,8.9,z-j*7.9,1.86,1.91,.1,i%3?teal:lamp);
      for(const end of signs) {
        const px=x+end*4, h=end===j?13:8;
        drum(px,z,11+h/2,4.4,h,silver);
        for(const y of [h-4,h-2])drum(px,z,11+y,4.5,1.18,red);
        drum(px,z,11+h,4.9,.53,ink);
        col.addCyl(px,z,2.4,floor+11,floor+11+h,MAT_METAL);
        if(h===13)site.smoke(px,floor+11+h,z,'steam');
      }
    }

    // Beyond the quay, a pair of covered railheads receive the ice cores.
    // Keep the low sheds beneath the airship run, tall plant off to one side.
    const shed=frame(84*k,-4*k,-k*Math.PI/2);
    shed(0,6,0,58,13,21,iron);
    shed(0,13,0,59,1.2,22,snow);
    shed(0,9.8,10.5,58,4.2,.6,ink);
    for(let i=-7;i<=7;i++) {
      shed(3.8*i,9.8,10.9,3.43,2.9,.3,i%5?teal:lamp);
      if(i%2)shed(3.8*i,7,11.2,.65,13,1.12,silver);
    }
    for(const j of signs) {
      const x=84*k,z=40*k*j,h=j===1?31:20;
      drum(x,z,h/2,16,h,silver);
      for(const y of [h*.41,h-6,h-.4])drum(x,z,y,17,1.28,indigo);
      drum(x,z,h-4,16.5,2.7,red);
      site.acc(x,z).prim(UNIT.dome,x,floor+h,z,16,11,16,snow);
      for(let i=0;i<12;i++) {
        const rib=frame(x,z,i*Math.PI/6);
        rib(0,h*.46,8,.6,h*.92,.86,iron);
        rib(0,h-2,8,.32,2,.94,lamp);
      }
      drum(x,z,h+6,4.5,3,ink);
      drum(x,z,h+8,1.4,2,lamp);
    }

    // Railed quay crane, complete with cabin, cable stays and a travelling
    // hook. It frames the horizon behind the yard from both approaches.
    const port=frame(40*k,55*k,k===1?0:Math.PI);
    for(const side of signs) {
      const u=side*24;
      port(u,16,0,4,33,5,rust);
      port(u,16,2.6,1.7,33,.4,amber);
      port(u,16,-2.6,1.7,33,.4,amber);
      port(u,7,0,8,14,9,indigo);
      port(u,29,0,8,5,8,ink);
      port(u,29,0,8.16,2.7,8.16,teal);
      port(u,39,0,2,18,2,amber);
      port(u,48,0,1,.9,1,lamp);
      for(const end of signs)port(u+end*11.5,42,0,25.95,.23,.23,ink,-end*.48);
      port(0,34+side*2,0,96,.96,4.5,amber);
      for(let i=0;i<24;i++)port(i*4-46,34,side*2,5.66,.55,.56,rust,i%2?.785:-.785);
      port(-8+side*1.72,24,0,.2,16,.2,ink);
    }
    port(-8,31,0,8,2,6,red);
    port(-8,16,0,9,1.6,4,amber);
    port(-8,13,0,8.4,4.4,3.9,indigo);
    for(let i=-4;i<=4;i++)port(-8+i*.91,13,0,.32,4.4,4.04,slate);
    // Insulated transfer lines on the opposite bank.
    for(let i=0;i<3;i++) {
      const x=-29*k,z=k*(47+3*i),y=10+i*1.8;
      site.acc(x,z).prim(UNIT.cyl,x,floor+y,z,2.5,86,2.5,i===1?teal:silver,0,0,Math.PI/2);
      for(let j=-3;j<=3;j++) {
        site.acc(x,z).prim(UNIT.cyl,x+j*13,floor+y,z,2.85,.8,2.85,iron,0,0,Math.PI/2);
        box(x+j*13,(y-1)/2,z,1.5,y-1,1.9,iron);
      }
    }
  }
}
