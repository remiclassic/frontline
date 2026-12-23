import {FoundryHall,foundryWash} from './FoundryFinish';
import * as T from 'three/webgpu';
import {UNIT} from '../world/Geo';
import {MAT_METAL,MAT_WOOD} from '../world/Colliders';
import {industrialLantern} from './IndustrialLantern';
import {transformSince} from '../render/creatures/Sculpt';
import type {Workshop,Inscribe} from './Settlement';
import {site} from './Places';
import {Architecture,finish} from './IronwildArchitecture';
import {ironwildPalette} from './IronwildKit';
import {forgeV3} from './FoundryForge';
import {hewn} from './Heroic';
import {furnishings} from './IronwildProps';
import {tenon,ferrule} from './IronwildArtisan';
import {pennon} from './IronwildCloth';
import {turned} from './Heroic';

// Keep the west footpath to the river and the driving course at x=47 clear.
export const BAY = { x:36.2, z:-24.5, floor:.34, rail:8.13 };
export const TRACK = { x:43.35, z:BAY.z, floor:.16, travel:3.2 };
const {oak,heart,iron,ink,steel,brass,gold,red}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
const amber=new T.Color(2.1,.67,.092);

export function foundry(w:Workshop,sign:Inscribe){
  const {x,z}=BAY,f=w.frame(x,z,0),y=f.y0,g=w.frame(TRACK.x,TRACK.z,0),lane=TRACK.x-x;
  const a=w.miniature?w.acc(x,z):new FoundryHall(false,true),start=a.vertexCount;
  const kit=forgeV3(a),{b,disc,rod,stone,gear,race}=kit;
  w.paths.push([39.5,-24,7.2,8]);
  // Original proxies and sign anchors remain independent of the castings.
  w.col.addBox(x,z,3.6,3.12,0,y,y+7.65,MAT_METAL);
  f.box(0,0,-3.33,7.61,8.63,.3,heart,true,MAT_WOOD);
  f.cyl(-2.52,0,-3.88,.57,10.68,iron,true);
  w.world.smokers.push({x:x-2.52,y:y+10.74,z:z-3.88,kind:'chimney'});
  for(const s of sides)for(const v of [-3.25,3.06])f.box(s*3.62,0,v,.41,8.93,.51,heart,true,MAT_WOOD);
  f.box(-2.23,.01,4,1.44,.92,.64,heart,true,MAT_WOOD);
  w.col.addBox(TRACK.x,TRACK.z,2.94,6.34,0,y,y+5.79,MAT_METAL);
  // Request the existing lettering atlas without its generic rectangular panel.
  sign(f,site('mechs').name,0,8.346,5.116,4.758,'foundry');
  sign(f,'Assembly',0,.535,3.4,1.84);
  sign(g,'Stride trials',0,.56,6.41,2.62);

  // Continuous cores support the shorter detail ranges.
  b(0,-.147,0,7.6,.344,6.66,0x544e54,0,UNIT.box,0,finish.stone);
  b(0,.128,0,5.74,.241,5.74,ink,0,UNIT.cyl16,0,finish.iron);
  b(lane,-.107,0,5.9,.361,12.8,ink);
  b(0,4.34,-3.14,7.45,8.62,.14,0x654036);
  b(0,8.338,3.352,8.77,1.217,1.287,heart,0,hewn(0,5));
  b(0,8.346,4.336,5.98,1.524,1.123,0x542c22,0,hewn(0,6));
  b(0,8.346,4.992,5.247,1.213,.39,0x321f23,0,ferrule(),0,finish.planks);
  b(0,8.171,0,7.89,.646,.578,iron,0,hewn(0,0,true));
  b(0,8.676,0,8.972,.384,8.62,heart);
  kit.foundryRoof(false);
  for(const s of sides){
    const u=3.62*s;
    for(const v of [-3.25,3.297]){
      kit.pier(u,v);
      kit.plinth(u,v,s+(v>0?5:2));
      rod(u,5.963,u*.388,8.292,v,.659,0x71392b);
    }
    b(u,8.288,0,1.128,.973,9.244,heart,0,hewn(2,7));
    b(u,.4,0,.45,.81,6.24,iron);
    b(lane+2.79*s,.079,0,.326,.53,12.8,iron,0,hewn(2,0,true));
    b(lane+2.79*s,.678,0,.212,.248,12.62,iron,0,hewn(2,0,true));
    // Keep the separately batched lanterns supported at skyline range.
    for(const t of sides){
      b(lane+s*2.79,.403,t*6.219,.31,.86,.343,heart,0,hewn(1,0,true,true));
      b(lane+s*2.79,1.548,t*6.219,.309,1.524,.377,iron,0,hewn(1,2));
    }
  }
  const skyline=a.vertexCount-start;
  if(a instanceof Architecture)a.tierSince(start,0);

  // Apron blocks, layered slew bearing and replaceable radial shoes.
  for(let i=-3;i<=3;i++)stone(i*1.07,-.129,3.14,1.065,.387,.46,i+9);
  race(2.37,2.869,16,.125,.198,[0x32303a,iron],0);
  race(2.416,2.87,16,.221,.178,[0x373442,0x494653],0);
  race(2.204,2.378,32,.265,.096,[0x95623c,0x563e31],1);
  race(.636,2.177,12,.283,.114,[0x4d4d58,0x595465,0x564f5c],0);
  b(0,.294,0,1.226,.092,1.226,iron,0,UNIT.cyl16,0,finish.steel,0);
  for(let i=0;i<16;i++){
    const k=a.vertexCount;
    if(i%2===0){
      b(0,.215,2.564,.419,.25,.583,iron,0,ferrule(),0,finish.iron,1);
      b(0,.336,2.066,.095,.008,.184,gold);
      b(0,.142,2.807,.354,.226,.117,iron,0,ferrule());
    }
    for(const t of sides)b(t*.297,.32,2.614,.141,.04,.141,0x99805d,0,UNIT.cyl6,0,finish.brass,2);
    transformSince(a,k,new T.Matrix4().makeRotationY(i*pi/8));
  }
  kit.stamp(0,.341,0,1.07);
  kit.stamp(lane,.164,5.504,1.086);
  kit.foundryRoof(true);

  // Spandrels, rail stops, roof courses and folded camp standards.
  for(const h of [8.4,9,10.35,10.62])b(-2.52,h,-3.88,1.33,.18,1.33,brass,0,UNIT.cyl);
  for(const s of sides){
    const u=s*3.62;
    for(const v of [-3.25,3.297]){
      for(const h of [1.45,3.16,6.22,8.159]){
        b(u,h,v,1.262,.631,1.328,iron,0,hewn(1,0,true));
        b(u,h-.217,v,1.284,.071,1.337,0x806344,0,UNIT.box,0,finish.brass);
        for(const t of sides)disc(u+t*.309,h+.041,v+.679,.194,.112,brass);
      }
      b(u*.682,7.147,v+.299,2.949,.331,.165,iron,s*-.81,hewn(0,0,true));
    }
    b(s*3.709,8.38,4.12,1.225,1.002,1.133,0x62372a,0,hewn(2,5));
    b(s*3.709,8.38,4.698,1.022,.866,.204,iron,0,ferrule());
    for(const t of sides)disc(s*3.709+t*.253,8.38,4.82,.216,.151,brass);
    b(s*2.588,8.346,5.042,.366,1.448,.354,iron,0,ferrule());
    for(const h of [7.818,8.874]){
      b(s*2.555,h,5.207,.419,.382,.179,brass,0,ferrule());
      disc(s*2.555,h,5.318,.157,.097,ink);
    }
    b(0,8.346+s*.529,5.13,5.016,.095,.138,brass,0,hewn(0,0,true,true));
    b(u,1.28,0,.25,.29,6.21,oak);
    for(let i=-3;i<=3;i++)b(u,.93,i*.914,.29,.66,.21,iron);
    pennon(a,kit,u,6.481,4.136,1.507);
    f.hang?.(u*.771,7.114,2.933,1.73);
    f.hang?.(u*.814,5.44,-2,1.28);
    b(s*3.26,8.16,0,.32,.53,.83,brass,0,ferrule());
    b(s*2.32,.68,3.34,2.58,.16,.16,oak);
    b(s*2.32,.252,3.34,2.58,.13,.13,heart);
    b(s*1.03,.425,3.34,.211,.85,.213,iron,0,tenon());
    b(s*1.03,.811,3.34,.237,.091,.24,brass);
  }
  disc(0,9.669,4.963,1.876,.587,ink);
  gear(0,9.669,5.221,.843,12);
  turned(a,'z',0,9.669,5.446,[[-.171,.284],[-.047,.296],[.008,.241],[.039,.166],[.139,.132]],8,0x95653a);
  b(0,BAY.rail,0,7.91,.098,.611,brass);
  kit.drive();
  kit.serviceHoist();

  // Treadle chest and angled instrument bank.
  const desk=-2.23;
  b(desk,.55,4,1.59,1.02,.76,oak,0,tenon());
  b(desk,1.046,4,1.813,.231,.926,iron,0,ferrule());
  for(const s of sides){
    b(desk+s*.702,.53,4,.214,1.097,.864,iron,0,ferrule());
    for(const h of [.18,.88])disc(desk+s*.702,h,4.426,.088,.06,gold);
  }
  for(const h of [.33,.712]){
    b(desk,h,4.39,1.12,.35,.091,heart);
    b(desk,h,4.454,.41,.062,.083,brass);
  }
  b(desk+.13,1.373,3.759,1.298,.558,.361,iron,0,ferrule(),-.21);
  for(let j=-1;j<=1;j++){
    const u=desk+.13+.389*j;
    disc(u,1.412,3.928,.332,.122,brass);
    disc(u,1.412,3.998,.253,.04,0xffda92);
    rod(u,1.411,u+.066*j,1.493,4.023,.029,ink);
    b(u,1.171,4.204,.207,.081,.406,ink);
    b(u,1.26,4.216,.051,.251,.053,steel,0,UNIT.cyl,.42*j);
    b(u,1.395,4.216+.052*j,.116,.139,.114,j?red:gold,0,tenon(),.42*j);
    b(u+.135,1.154,4.31,.065,.06,.065,amber,0,UNIT.ico);
  }
  b(desk+.12,1.149,4.132,1.342,.067,.519,0x342833,0,ferrule(),0,finish.iron);
  for(const t of sides){
    const u=desk+.128+t*.584;
    b(u,1.213,4.184,.143,.104,.143,brass,0,UNIT.cyl);
    b(u,1.284,4.184,.108,.073,.108,steel,0,UNIT.cyl6);
  }
  industrialLantern(a,-2.869,1.141,3.978,.636);

  // Pin the service drawing to the left pier. Stock stays inside the
  // existing blocked footprint, clear of the operator and the western path.
  const details=a.vertexCount;
  kit.plans();
  furnishings(a,kit).crate(-3.24,.12,2.233);
  turned(a,'z',-3.239,1.049,2.207,[[-.43,.14],[-.357,.19],[-.27,.107],[.29,.107],[.363,.17],[.427,.14]],8,steel);
  for(const v of [1.96,2.427])b(-3.24,.972,v,.52,.14,.102,brass);
  if(a instanceof Architecture)a.tierSince(details,2);
  kit.yard(lane);
  b(lane,.049,6.772,3.544,.104,.869,iron,0,ferrule(),.136);
  for(const t of sides){
    b(lane,.061-.051*t,6.772+t*.383,3.644,.094,.14,brass,0,hewn(0,0,true,true),.163);
    b(lane+1.54*t,.101,6.772,.129,.013,.751,brass,0,UNIT.box,.136);
  }

  // Thirteen pressure plates. Leave the live light strips above their sockets.
  for(let i=-6;i<=6;i++){
    const v=i*.96;
    b(lane,.102,v,2.482,.116,.923,i%2?0x414849:0x4a5157,0,UNIT.box,0,finish.steel,1);
    b(lane,.088,v,5.38,.136,.94,i%2?0x414849:0x4a5157,0,hewn(1,0,true,true),0,finish.steel,0);
    for(const s of sides){
      b(lane+s*1.8,.16,v,.55,.016,.08,0xb4a379,0,UNIT.box,0,finish.brass,1);
      b(lane+s*2.25,.164,v,.246,.017,.581,ink,0,UNIT.box,0,finish.iron,1);
      for(const t of sides)b(lane+s*2.521,.164,v+t*.321,.092,.023,.092,steel,0,UNIT.cyl6);
    }
  }
  for(const s of sides){
    b(lane+s*1.29,.164,0,.075,.018,12.39,gold,0,UNIT.box,0,finish.brass,0);
    b(lane,.57,s*6.26,5.55,.213,.187,iron);
    b(lane,.135,s*6.312,5.61,.095,.174,brass,0,UNIT.box,0,finish.brass,1);
    const u=2.79*s;
    for(let j=-3;j<=3;j++){
      const v=j*2.073,corner=Math.abs(j)===3;
      if(!corner)b(lane+u,.403,v,.31,.86,.343,heart,0,hewn(1,0,true,true),0,finish.timber,0);
      for(const h of [.226,.743])b(lane+u,h,v,.32,.191,.394,corner?brass:iron,0,hewn(1,0,true,true));
      if(!corner)continue;
      b(lane+u-s*.21,2.15,v,.762,.157,.181,oak);
      b(lane+u,1.006,v,.321,.459,.401,iron,0,hewn(1,0,true));
      b(lane+u,1.196,v,.334,.091,.418,brass);
      disc(lane+u,1.008,v+.213,.136,.097,steel);
      turned(a,'y',lane+u-s*.432,1.56,v,[[0,.228],[.08,.236],[.21,.15],[.39,.083],[.59,.073]],10,brass);
      b(lane+u,2.26,v,.418,.179,.423,brass,0,ferrule());
      b(lane+u,2.369,v,.514,.146,.529,iron,0,hewn(1,0,true));
      industrialLantern(a,lane+u,2.424,v);
    }
  }
  if(a instanceof FoundryHall)a.shadeBay(lane);
  transformSince(a,start,new T.Matrix4().makeTranslation(x,y,z));
  if(a instanceof Architecture){
    const mesh=a.mesh();
    foundryWash(mesh,BAY,y,TRACK.x);
    mesh.name='Ironwild Foundry';
    // Like the Motor Pool, write the opaque bay depth ahead of the town
    // behind it. Keep the existing detail ranges and shadow pass.
    mesh.renderOrder=-1;
    mesh.geometry.userData.skyline=skyline;
    // Account for the longer apron bounding box. Preserve the medium tier
    // at the same low-quality approach as the previous footprint.
    mesh.geometry.userData.lowDetailScale=.23;
    // The shadow pass uses the same buffer up to the structural tier.
    // Restore the camera's range even when a distant skyline is active.
    const geometry=mesh.geometry;
    let visibleCount=0;
    mesh.onBeforeShadow=()=>{
      visibleCount=geometry.drawRange.count;
      geometry.setDrawRange(0,Math.min(visibleCount,geometry.userData.ranges[0]));
    };
    mesh.onAfterShadow=()=>geometry.setDrawRange(0,visibleCount);
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
