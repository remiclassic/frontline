import type { BufferGeometry } from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';
import { fin, fine, loft, ring, tri, type Paint, type V3 } from './Sculpt';

// Use the same hammered-metal swatches as the royal outfits. The brightest
// faces of each inset are overdriven in linear colour for the bloom pass.
const gold=0xe4ad57, glint=0xffe8a3, bronze=0x925028, coal=0x191724, steel=0x383249;
const bone=0xf6e5bf, ash=0xb88c76, fire=0xff561b, heart=0xffbc44;
export const porcelain={
  fur:0xd7c3ac,furL:bone,furD:0x392c3c,white:0xffefce,whiteD:0xa68476,
  dark:coal,nose:0x19141e,iris:fire,inner:0x9e2035,
};

// Keep the silhouette and markings of each moving ear and tail. Their light
// tips take the colour of the crown, with the roots disappearing into soot.
const variants=new WeakMap<BufferGeometry,BufferGeometry>();
export function charred(source:BufferGeometry) {
  const cached=variants.get(source);
  if(cached)return cached;
  const result=source.clone(), c=result.attributes.color;
  for(let i=0;i<c.count;i++){
    const light=.47*c.getX(i)+.44*c.getY(i)+.09*c.getZ(i);
    const tip=Math.max(0,light-.28);
    c.setXYZ(i,.009+.32*light+1.05*tip,.007+.065*light+.48*tip,.018+.093*light+.12*tip);
  }
  variants.set(source,result);
  return result;
}

/** Each tine bends in the silhouette plane. Bisect the adjoining segments
 * at the joints so the angular cross-section follows the curve. */
type Knot=[x:number,y:number,z:number,r:number];
function tine(a:GeoAcc,s:number,path:Knot[],paint:number|Paint) {
  const rim=path.slice(0,-1).map(([x,y,z,r],i)=>{
    const p=path[Math.max(0,i-1)], q=path[i+1];
    const t=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const dx=r*Math.sin(t),dy=r*Math.cos(t);
    return [[s*(x-dx),y+dy,z],[s*x,y,z+r],[s*(x+dx),y-dy,z],[s*x,y,z-r]] as V3[];
  });
  const [x,y,z]=path[path.length-1];
  loft(a,rim,paint,{capStart:true,capEnd:[s*x,y,z]});
}

/** Fluted setting with a white-hot sliver at its centre, facing either
 * the portrait camera or the player looking over the shoulders. */
function jewel(a:GeoAcc,y:number,z:number,w:number,h:number,side=-1) {
  const rim=(r:number,d:number)=>ring('z',[0,y,z+side*d],w*r,h*r,4);
  loft(a,[rim(.81,-.028),rim(1,0),rim(.8,.009),rim(.61,.01)],(_,n)=>n.y>.1?glint:n.y<-.1?bronze:gold);
  const p=rim(.61,.01), c:V3=[0,y,z+.027*side];
  for(let j=0;j<4;j++){
    tri(a,c,p[j],p[(j-side+4)%4],j===1||j===2?fire:heart,2.85);
  }
}

export function crown(a:GeoAcc,y:number,stag:boolean) {
  const band=(h:number,r:number)=>ring('y',[0,y+h,0],.153*r,.16*r,16,
    {lift:(_,t)=>-.023*Math.cos(2*t)});
  loft(a,[band(-.052,.67),band(-.018,1),band(.015,1.04),band(.035,.91)],
    (_,n)=>n.y<-.3?coal:steel,{capEnd:[0,y+.043,0]});
  loft(a,[band(-.022,.995),band(-.01,1.03)],gold);
  loft(a,[band(.01,1.05),band(.019,1.04)],bronze);
  for(const s of [-1,1]){
    // The stag's own branching rack already sweeps over the temples.
    if(!stag){
      tine(a,s,[[.085,y-.015,-.067,.048],[.133,y+.021,-.049,.046],
        [.202,y+.054,-.019,.034],[.237,y+.114,.009,.022],[.23,y+.165,.018,.013],
        [.188,y+.218,.002,0]],(c,n)=>c.y>y+.154?gold:n.z<-.25?steel:coal);
      tine(a,s,[[.17,y+.053,-.02,.023],[.17,y+.112,-.033,.014],[.139,y+.165,-.059,0]],gold);
      tine(a,s,[[.222,y+.094,.001,.018],[.266,y+.11,.022,.012],[.289,y+.158,.034,0]],bronze);
      // A thin vein of molten enamel follows the front bevel.
      fin(a,[.11*s,y+.006,-.096],[.13*s,y+.035,-.098],[.21*s,y+.06,-.052],.012,fire);
    }
    for(const d of [-1,1]){
      tine(a,s,[[.023,y-.023,d*.137,.035],[.061,y+.038,d*.137,.024],
        [.09,y+.122,d*.12,0]],(_,n)=>n.y>.04?glint:gold);
      if(fine())fin(a,[.079*s,y+.009,d*.12],[.123*s,y+.002,d*.084],
        [.143*s,y+.095,d*.113],.026,bronze);
    }
  }
  for(const d of [-1,1]){
    tine(a,1,[[0,y-.035,d*.134,.041],[0,y+.069,d*.15,.028],[0,y+.163,d*.151,0]],
      (_,n)=>n.x>0?gold:bronze);
    jewel(a,y+.02,d*.181,.042,.081,d);
  }
}

/** A scalloped web stretched between three spurs. The knuckle sits behind
 * the shoulder joint, leaving the arm free to reach forward. */
export function wing(a:GeoAcc,s:number,edge:number) {
  const x=edge-.094;
  const at=(u:number,y:number,z:number):V3=>[s*(x+u),y,z];
  const joint=at(.117,.655,.067);
  const web=[at(0,.527,.087),at(.085,.51,.126),at(.162,.414,.156),
    at(.159,.513,.151),at(.237,.478,.158),at(.207,.561,.126),
    at(.29,.589,.12),at(.186,.631,.093),at(.214,.744,.065),at(.093,.603,.056)];
  for(let i=1;i<web.length;i++){
    tri(a,joint,web[i-1],web[i],i%2?0x581529:0x981f32);
    tri(a,joint,web[i],web[i-1],i%2?0x76172e:0xb42c37);
  }
  const ivory:Paint=(_,n)=>n.y<-.35?ash:bone;
  tine(a,s,[[x,.55,-.018,.049],[x+.106,.653,.054,.038],[x+.164,.685,.066,.021],
    [x+.214,.744,.065,0]],ivory);
  for(let i=2;i<=6;i+=2){
    const [u,h,z]=web[i];
    tine(a,s,[[x+.117,.655,.067,.024],[Math.abs(u)*.57+(x+.09)*.43,h*.58+.271,z*.57+.039,.014],
      [Math.abs(u),h,z,0]],i===4?gold:ivory);
  }
  // Overlapping obsidian lames with a gilded upper ridge.
  for(let i=0;i<(fine()?3:2);i++){
    const z=-.12+i*.051, y=.525+i*.016;
    const root=at(.006,y,z), tip=at(.181+i*.023,y+.074+i*.036,z+.04);
    fin(a,root,at(.062,y-.058,z),tip,.047,i===1?bronze:coal);
    fin(a,root,at(.024,y+.023,z),tip,.024,i===1?fire:gold);
  }
}

export function reliquary(a:GeoAcc,w:number,d:number) {
  const shell=(y:number,r:number,t:number)=>ring('y',[0,y,0],w*r+.016,d*t+.027,12);
  loft(a,[shell(.096,.87,1),shell(.218,.99,1.12),shell(.357,1,1.06),shell(.472,.94,.93)],
    (_,n)=>n.z<-.5?coal:steel,{capEnd:true});
  loft(a,[shell(.098,.89,1.02),shell(.119,.92,1.054)],bronze);
  // The lower ribs turn in under the heart, the upper pair flares past it.
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const y=.398-.064*j, span=w*(1-j*.037), offset=.034+d*(1.045+.02*j);
      const rib=(x:number,h:number,z:number,r:number)=>ring('x',[x*s*span,y+h,-offset*z],r,r*.79,6);
      loft(a,[rib(.89,-.024,.48,.017),rib(.66,.003,.817,.022),rib(.41,-.012,.976,.018)],
        (_,n)=>n.y<-.1?ash:j===3?gold:bone,{capEnd:[(.061-j*.015)*s,y-.055,-offset-.014]});
    }
    tine(a,s,[[.017,.241,-d-.064,.017],[.067,.306,-d-.071,.014],
      [.08,.37,-d-.056,.011],[.068,.428,-d-.04,0]],gold);
    // The back reads as a second, inverted ribcage. Curve each rib around
    // the shell so it remains visible even on the broadest backs.
    for(let i=0;i<3;i++){
      const y=.19+i*.074;
      const arch=(x:number,h:number,z:number,r:number)=>ring('x',[s*w*x,y+h,(d+.054)*z],r,r*.92,4);
      loft(a,[arch(.034,.02,1,.02),arch(.39,.044,.93,.016),arch(.69,.078,.77,.012)],
        (_,n)=>n.y<-.3?bronze:i===2?gold:ash,{capEnd:[s*w*.89,y+.121,d*.73]});
    }
  }
  const z=-d-.069;
  loft(a,[ring('z',[0,.316,z+.038],.093,.115,8),ring('z',[0,.316,z],.066,.09,8)],
    (_,n)=>n.z<-.86?coal:bronze,{capEnd:true});
  jewel(a,.316,z-.004,.065,.111);
  jewel(a,.305,d+.054,.048,.146,1);
}

/** Winged crown inlay on the yoke. The cloth is pleated, so every point
 * of the insignia uses a local fold rather than a flat backing plane. */
export function crest(a:GeoAcc,point:(col:number,row:number)=>V3,cols:number) {
  const mid=(cols-1)/2;
  const at=(i:number,j:number,d=.014):V3=>{
    const [x,y,z]=point(mid+i,j);
    return [x,y,z+d];
  };
  for(const s of [-1,1]){
    const draw=(p:V3,q:V3,r:V3,c:number,k=1)=>tri(a,p,s>0?q:r,s>0?r:q,c,k);
    const top=at(0,0),foot=at(0,4),ridge=at(0,2,.054),side=at(s,2,.031);
    draw(top,ridge,side,heart,2.3);
    draw(foot,side,ridge,fire,2.6);
    for(let i=0;i<2;i++){
      const wing=at(s*(2+i),2-i,.026);
      draw(side,at(s*(1+i),3-i,.029),wing,i?glint:gold);
      draw(side,wing,at(s*(2+i),1-i),i?bronze:gold);
    }
  }
}
