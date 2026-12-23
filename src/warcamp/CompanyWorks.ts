import * as THREE from 'three/webgpu';
import type { Project } from '../core/Hearth';
import { fin, loft, ring, transformSince } from '../render/creatures/Sculpt';
import { standard } from '../world/CampDetails';
import { UNIT, type GeoAcc } from '../world/Geo';
import type { Terrain } from '../world/Terrain';
import { site } from './Places';

const sides=[-1,1];
const wood=0x592d22, cedar=0x9f552c, stone=0xc1a685, red=0xa1232d, teal=0x216c68;
const gilt=0xf4b043, ivory=0xffe6ab, slate=0x284a58, glass=new THREE.Color(2.85,1.49,.32);

/** The main cable runs from one finial to the other. Space pennants along
 * the curve, preserving a clear view of the sign under the lowest point. */
export function festoon(a:GeoAcc,x:number,y:number,z:number,yaw:number,span:number,tier:number){
  const c=Math.cos(yaw),s=Math.sin(yaw),count=Math.round(span*1.54);
  for(let j=0;j<count;j++){
    const t=(j+.5)/count-.5, h=y+1.8*t*t-.45;
    const u=x+c*span*t,v=z-s*span*t;
    const cloth=j%2?gilt:tier>1?teal:red;
    a.box(u,h,v,span/count+.05,.035,.039,wood,0,yaw,Math.atan(3.6*t/span));
    a.box(u,h-.14,v,.315,.296,.041,cloth,0,yaw);
    a.box(u,h-.282,v,.221,.221,.039,cloth,0,yaw,Math.PI/4);
    if(tier>1||j%3===0)a.prim(UNIT.ico,u,h-.161,v,.135,.184,.101,tier>1?glass:ivory,0,yaw);
  }
}

// Open lantern with an overhanging copper roof and a raised gilt bead.
function lantern(a:GeoAcc,x:number,y:number,z:number,r:number){
  const section=(h:number,d:number)=>ring('y',[x,y+h*r,z],r*d,r*d,8);
  loft(a,[section(0,.73),section(.22,.99)],slate,{capStart:true});
  a.prim(UNIT.cyl,x,y+r*.91,z,1.965*r,1.22*r,1.965*r,glass);
  for(const t of sides)for(const s of sides)
    a.box(x+t*r*.706,y+r*.89,z+s*r*.706,.159*r,1.55*r,.159*r,wood);
  for(const h of [.21,1.55])a.prim(UNIT.cyl,x,y+h*r,z,2.19*r,.173*r,2.19*r,gilt);
  loft(a,[section(1.63,1.48),section(2.23,.66),section(2.97,.21)],teal,{capStart:true,capEnd:true});
  a.prim(UNIT.ico,x,y+r*3.13,z,.52*r,.672*r,.52*r,gilt);
}

// The ironwork stays within the original fire pit. The raised canopy
// leaves the flames, four seats and the approach from the plaza open.
function hearth(a:GeoAcc,grand:boolean){
  const rim=(h:number,r:number)=>ring('y',[0,h,0],r,r,12);
  loft(a,[rim(.16,.97),rim(.36,.992),rim(.48,.827),rim(.48,.707),rim(.29,.61)],slate);
  loft(a,[rim(.205,.985),rim(.289,1.002)],gilt);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6,s=Math.sin(t),c=Math.cos(t);
    a.box(.942*s,.424,.942*c,.18,.18,.084,gilt,0,t,.785);
    if(grand){
      const h=i%2?3.416:3.809;
      fin(a,[.947*Math.sin(t-.24),3.016,.947*Math.cos(t-.24)],
        [.947*Math.sin(t+.24),3.016,.947*Math.cos(t+.24)],[1.11*s,h,1.11*c],.123,gilt);
      if(i%2===0)a.prim(UNIT.ico,1.11*s,h,1.11*c,.183,.251,.183,glass);
    }
  }
  for(const s of sides)for(const t of sides){
    const x=.584*s,z=.584*t, h=grand?2.54:1.18;
    a.box(x,h*.5+.16,z,.117,h-.32,.117,wood);
    for(const y of [.56,h-.16])a.prim(UNIT.cyl,x,y,z,.219,.11,.219,gilt);
    if(!grand)lantern(a,x,h-.07,z,.183);
    // Follow the four diagonal benches in Settlement.plaza.
    const yaw=s*t*Math.PI/4;
    a.box(2.69*s,.52,2.69*t,2.138,.048,.491,grand?red:teal,0,yaw);
    for(const q of sides)a.box(2.69*s+q*.61,.545,2.69*t-q*.61*s*t,.082,.018,.483,gilt,0,yaw);
  }
  if(!grand)return;
  loft(a,[rim(2.42,1.298),rim(2.55,1.298),rim(2.956,.834),rim(3.53,.621)],teal,{capStart:true,capEnd:true});
  for(const [h,r] of [[2.414,1.31],[3.021,.989]])a.prim(UNIT.cyl16,0,h,0,2*r,.117,2*r,gilt);
  for(let i=0;i<6;i++){
    const t=i*Math.PI/3;
    a.prim(UNIT.ico,.99*Math.sin(t),3.152,.99*Math.cos(t),.154,.218,.154,red);
  }
  lantern(a,0,3.51,0,.469);
}

// Braced balconies grow from the lodges' outer jambs. All low parts stay
// against the original posts, outside the guild crests and the door.
function balcony(a:GeoAcc,x:number,y:number,w:number){
  a.box(x,y*.5,-.941,.285,y,.261,cedar);
  for(const h of [.78,1.96])a.box(x,h,-.934,.325,.103,.301,gilt);
  for(const s of sides)a.box(x+s*.122,y-.454,-.353,.119,1.446,.152,wood,.845);
  a.box(x,y,-.072,w,.22,1.794,wood);
  a.box(x,y+.116,-.072,w+.062,.064,1.853,gilt);
}

function barracks(a:GeoAcc,tier:number){
  const grand=tier>1;
  for(const s of sides){
    const x=s*4.714,top=grand?6.61:5.225;
    balcony(a,x,3.07,1.775);
    a.box(x,(top+3.2)/2,-.048,1.503,top-3.2,1.526,stone);
    for(const t of sides)a.box(x+t*.667,(top+3.2)/2,.704,.153,top-3.2,.153,cedar);
    standard(a,x,4.632,.842,0,.996,red);
    if(grand){
      a.box(x,4.818,-.041,1.613,.178,1.62,wood);
      for(const t of sides){
        a.box(x+t*.28,5.689,.718,.421,1.119,.121,slate);
        a.box(x+t*.28,5.716,.783,.275,.841,.043,glass);
      }
    }
    a.box(x,top,-.035,1.846,.27,1.848,wood);
    a.box(x,top+.138,-.035,1.866,.067,1.868,gilt);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(i||j)a.box(x+i*.709,top+.404,j*.706-.035,.39,.487,.39,stone);
    }
    a.box(x,top+.765,0,.112,1.688,.113,wood);
    a.prim(UNIT.ico,x,top+1.642,0,.228,.349,.228,gilt);
    if(grand){
      fin(a,[x,top+1.518,0],[x,top+.79,0],[x+s*1.662,top+1.079,.17],.049,red);
      a.box(x+s*.148,top+1.156,.036,.083,.592,.036,gilt);
    }
    a.box(x,6.126,.589,.088,.095,1.237,cedar);
  }
  festoon(a,0,6.126,1.153,0,9.428,tier);
}

// The river club marks its boathouse with a pair of brass fish slung
// from davits. At the second level twin harbour lights overlook the yard.
function workshop(a:GeoAcc,tier:number){
  const grand=tier>1;
  for(const s of sides){
    const x=s*4.03,top=grand?5.241:4.398;
    balcony(a,x,2.911,1.348);
    a.box(x,(top+3)/2,-.024,1.244,top-3,1.319,teal);
    for(const h of [3.218,top])a.box(x,h,-.022,1.414,.152,1.473,cedar);
    for(const t of sides)a.box(x+t*.541,(top+3)/2,.645,.126,top-3,.121,wood);
    // Hang the fish inboard, clear of the citadel wall on the left.
    const u=x-s*.438;
    a.box(u,4.149,.954,.211,.165,1.316,wood);
    a.prim(UNIT.cyl,u,4.157,1.486,.342,.243,.342,gilt,0,0,Math.PI*.5);
    a.box(u,3.892,1.488,.047,.509,.047,wood);
    a.prim(UNIT.ico1,u,3.498,1.488,.896,.482,.213,gilt);
    fin(a,[u+s*.595,3.778,1.488],[u+s*.595,3.212,1.488],[u+s*.279,3.498,1.488],.133,ivory);
    a.prim(UNIT.ico,u-s*.249,3.544,1.577,.087,.087,.074,slate);
    if(grand)a.box(x,4.742,.644,.779,.443,.078,glass);
    lantern(a,x,top+.047,-.022,grand?.679:.42);
    a.box(x,5.562,.592,.128,.145,1.245,wood);
  }
  festoon(a,0,5.562,1.157,0,8.06,tier);
}

function market(a:GeoAcc,tier:number){
  const grand=tier>1;
  for(const s of sides){
    const x=4.005*s,z=-1,h=grand?5.602:4.984,r=grand?1.242:.971;
    // Cantilever each pavilion from the outside stall post, forward of
    // the spinning mill sails and the warehouse cargo sling.
    a.box(x,3.012,-3.43,.183,1.069,.181,cedar);
    a.box(x,3.157,-2.215,.169,2.718,.175,wood,1.107);
    a.box(x,3.767,-2.215,.222,.176,2.637,cedar);
    a.box(x,4.074,z,.161,2.219,.161,wood);
    for(let i=0;i<12;i++){
      const p=(j:number):[number,number,number]=>[x+r*Math.sin(j*Math.PI/6),3.797,z-.619*Math.cos(j*Math.PI/6)];
      const c=i%2?ivory:s>0?red:teal;
      fin(a,p(i),p(i+1),[x,h,z],.06,c);
      fin(a,p(i),p(i+1),[p(i+.5)[0],3.433,p(i+.5)[2]],.059,c);
    }
    a.box(x,4.913,z+.452,.109,.109,1.024,wood);
    if(grand)lantern(a,x,h-.062,z,.301);
    else a.prim(UNIT.ico,x,5.228,z,.271,.366,.271,gilt);
    if(grand){
      a.box(x,3.494,z+.132,.062,.761,.064,gilt);
      a.box(x,3.125,z+.132,1.231,.084,.084,gilt);
      for(const t of sides){
        const u=x+t*.468;
        for(const k of sides)a.box(u+k*.083,2.903,z+.132,.029,.476,.027,wood,0,0,k*.352);
        a.prim(UNIT.cone,u,2.611,z+.132,.492,.261,.492,gilt,Math.PI);
      }
    }
  }
  festoon(a,0,4.913,-.069,0,8.01,tier);
}

export function companyWork(a:GeoAcc,id:Project,tier:number,terrain:Terrain){
  if(!tier)return;
  const p=site(id),first=a.vertexCount,z=id==='fire'?0:p.z;
  if(id==='fire'){
    hearth(a,tier>1);
    festoon(a,-2.22,3.34,0,Math.PI/2,19,tier);
  }else if(id==='barracks')barracks(a,tier);
  else if(id==='workshop')workshop(a,tier);
  else market(a,tier);
  transformSince(a,first,new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x,terrain.heightAt(p.x,z),z));
}
