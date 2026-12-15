import { Euler, Mesh, Quaternion, Vector3, type Group } from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import { fin, loft, ring, shade, type V3 } from './creatures/Sculpt';
import type { Vehicle } from '../sim/Vehicle';
import type { RidePose } from './RideMotion';
import { mountRay, type VehicleMount } from '../sim/Mounts';

const iron = 0x383639, bronze = 0x996237, brass = 0xe7ad58, dark = 0x201e23;
const forward = Math.PI / 2;

/** Three carved prow ornaments. Keep the existing local pivots and lengths
 * for the coach models, and bake all of the enamel into the moving mesh. */
export function coachFigurehead(style:'stag'|'gull'|'fox',paint:number,accent:number){
  const stag=style==='stag',gull=style==='gull';
  const length=stag?4.75:gull?1.6:2.9, w=stag?.17:gull?.076:.12;
  const a=new GeoAcc(), ivory=0xffe3a8;
  const rows=[[0,.83],[.08,1.31],[.29,1.22],[.42,.85],[.46,.63],[.81,.61],[.86,.96],[.97,1],[1,.83]];
  loft(a,rows.map(([t,r])=>ring('z',[0,0,-length*t],w*r,w*r,8,{rot:Math.PI/8})),
    (p,n)=>shade(-p.z<length*.42?paint:-p.z>length*.81?dark:iron,n.y>.48?1.16:n.y<-.25?.75:1),
    {capStart:true,capEnd:true});
  for(const [z,r,c] of [[.08,1.36,bronze],[.285,1.27,brass],[.4,.95,accent],[.866,1.02,brass],[.97,1.03,bronze]])
    a.prim(UNIT.cyl,0,0,-length*z,r*w*2,w*.43,r*w*2,c,forward);
  for(const s of [-1,1]){
    // Split antlers, swept gull wings and pointed ears read at chase distance.
    const leaf=(u:number,v:number,h:number,k:number,c:number)=>{
      const tip:V3=[s*w*(gull?2.7:1.63),h*w,-length*v];
      fin(a,[s*w,u*w,-length*.31],[s*w,(u-.96)*w,-length*.24],tip,.55*w,c);
      fin(a,[s*w*1.32,(u-.18)*w,-length*.29],[s*w*1.33,(u-.63)*w,-length*.266],
        [s*w*(gull?2.55:1.58),h*w*.94,-length*k],w*.17,ivory);
    };
    leaf(.59,.094,stag?1.98:gull?.79:1.47,.119,brass);
    if(stag)leaf(.92,.177,2.19,.194,accent);
    if(gull)leaf(-.03,.126,-.49,.148,accent);
    a.prim(UNIT.ico,s*w*1.21,-w*.09,-length*.227,w*.53,w*1.18,w*1.91,bronze);
    a.prim(UNIT.ico,s*w*1.47,-w*.09,-length*.227,w*.31,w*.71,w*1.37,accent);
    fin(a,[s*w*.94,w*.51,-length*.87],[s*w*.94,-w*.51,-length*.87],
      [s*w*.68,0,-length*.72],w*.29,brass);
  }
  return a.build();
}

/** Bronze shroud, enamel cheeks and a recessed face to read at chase distance. */
function swivel(length: number, paint: number, accent: number) {
  const a = new GeoAcc();
  a.prim(UNIT.cyl,0,0,-length/2,.101,length,.101,iron,forward)
    .box(0,.015,-.152,.207,.183,.366,paint)
    .box(0,.109,-.15,.228,.036,.28,brass)
    .prim(UNIT.cyl,0,0,-.428,.171,.3,.171,bronze,forward);
  for (const z of [-.33,-.45,-.57]) {
    a.prim(UNIT.cyl,0,0,z,.203,.044,.203,brass,forward);
  }
  for (const s of [-1,1]) {
    a.box(s*.11,.013,-.163,.038,.122,.213,iron)
      .box(s*.135,.013,-.163,.019,.079,.079,accent,Math.PI/4)
      .prim(UNIT.cyl,s*.12,0,0,.119,.051,.119,brass,0,0,forward);
    fin(a,[s*.108,.074,-.236],[s*.089,-.036,-.298],[s*.163,.118,-.42],.035,brass);
    fin(a,[s*.127,.066,-.261],[s*.106,-.008,-.288],[s*.163,.118,-.42],.023,accent);
    a.prim(UNIT.ico,s*.147,.013,-.163,.022,.059,.061,0xffda82);
    a.box(s*.05,0,-.732,.018,.027,.316,paint);
  }
  a.prim(UNIT.cyl,0,0,-length+.105,.153,.181,.153,iron,forward)
    .prim(UNIT.cyl,0,0,-length+.052,.181,.059,.181,brass,forward)
    .prim(UNIT.cyl,0,0,-length+.006,.119,.012,.119,dark,forward);
  return a.build();
}

/** Matching pair beneath the aircraft. A lit tip remains visible at low LOD. */
function pod(length: number, paint: number, accent: number) {
  const a = new GeoAcc();
  const nose = length-.23;
  a.prim(UNIT.cyl,0,0,(.42-nose)*.5,.364,nose+.42,.364,paint,forward)
    .prim(UNIT.cyl,0,0,.41,.326,.107,.326,iron,forward)
    .prim(UNIT.cyl,0,0,.47,.226,.02,.226,dark,forward)
    .prim(UNIT.cyl,0,0,-nose,.338,.076,.338,dark,forward)
    .prim(UNIT.cyl,0,0,-nose-.07,.238,.096,.238,0xffe7b0,forward)
    .prim(UNIT.cone,0,0,-length+.065,.236,.13,.236,0xe35b36,-forward);
  for (const z of [.32,-nose+.064]) a.prim(UNIT.cyl,0,0,z,.397,.098,.397,brass,forward);
  for (const s of [-1,1]) {
    a.box(s*.18,0,-.339,.043,.083,.412,accent)
      .box(s*.19,0,.234,.156,.043,.248,iron);
    // Swallowtail enamel on the paired underwing ornaments.
    for(const h of [-1,1]){
      fin(a,[s*.17,0,-.42],[s*.172,h*.093,.13],[s*.33,h*.162,.342],.043,brass);
      fin(a,[s*.195,0,-.317],[s*.207,h*.054,.137],[s*.319,h*.15,.294],.044,accent);
    }
    a.prim(UNIT.ico,s*.204,0,-.326,.038,.124,.18,brass)
      .prim(UNIT.ico,s*.223,0,-.326,.031,.072,.125,0x9ee5dd);
  }
  return a.build();
}

const angles = new Euler(0,0,0,'YXZ'), inverse = new Quaternion();
const origin = new Vector3(), direction = new Vector3();

/** All mounts inherit the vehicle's position. Cancel its tilt and suspension
 * for the aiming axis only, so the tip tracks the shot even during a bank. */
export class MountView {
  readonly pieces: Mesh[] = [];

  constructor(readonly seat: number, mount: VehicleMount, paint: number, accent: number) {
    const paired = mount.kind === 'missile';
    const geometry = (paired ? pod : swivel)(mount.length, paint, accent);
    for (const side of paired ? [-1,1] : [1]) {
      const piece = new Mesh(geometry, sharedMat);
      piece.position.set(mount.x*side, mount.y, mount.z);
      this.pieces.push(piece);
    }
  }

  sync(v: Vehicle, chassis: Group, time: number, pose: RidePose = v) {
    const mount = v.mountAt(this.seat);
    if (!mount) return;
    inverse.setFromEuler(angles.set(v.freighter ? 0 : pose.pitch, pose.yaw, v.freighter ? 0 : pose.roll))
      .multiply(chassis.quaternion).invert();
    const age = time - (v.seats[this.seat]?.lastShotT ?? -Infinity);
    const kick = mount.kind === 'gun' && age >= 0 && age < .12 ? (1-age/.12)**2 : 0;
    for (const piece of this.pieces) {
      if (mount.kind === 'missile') {
        mountRay(pose, mount, origin, direction, Math.sign(piece.position.x));
        angles.set(Math.asin(direction.y), Math.atan2(-direction.x,-direction.z), 0);
      } else {
        angles.set(mount.pitch, mount.yaw + (v.seats[this.seat] ? 0 : pose.yaw-v.yaw), 0);
        piece.position.set(mount.x, mount.y, mount.z);
      }
      piece.quaternion.setFromEuler(angles).premultiply(inverse);
      if (kick) piece.translateZ(.046*kick);
    }
  }
}
