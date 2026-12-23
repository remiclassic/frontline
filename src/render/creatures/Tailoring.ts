import { keepsake } from './CaptainArt';
import { silks, type Appearance } from '../../core/Captain';
import * as THREE from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';
import type { CharacterId, FOX, KIT } from './Fox';
import type { Culture } from './Culture';
import { cosmetic, type Look } from '../../core/Career';
import { isWakeScarf } from '../../core/Quay';
import { bankCrest } from './BankCapes';
import { regaliaId, REGALIA } from '../../core/Regalia';
import { stitchStyle } from '../../core/Stitches';
import { crest as stitchCrest, hemOffset, hemThread } from './stitches/Cloak';
import { artisanChest, artisanCollar, artisanShoulder, benchCoat } from './ArtisanArmor';
import { ashFur, boneMantle, bonePlate, mantleMark } from './Dawnwoken';
import { crest as crownMark, porcelain, reliquary, wing } from './GraveSovereign';
import { fine, loft, quad, ring, shade, transformSince, tri, type V3 } from './Sculpt';

/** Spine-space tailoring. Radii (waist / lower ribs / chest / shoulder) and front-to-back
 * depths describe the wearer, independent of the rig's shoulder spread and stride.
 * Harnesses follow the same sections. All seams and hardware bake into the torso mesh. */
interface Pattern {
  width: [number,number,number,number];
  depth: [number,number,number,number];
  neck: number;
  belt: number;
  collar: number;
  spread: number;
  drop: number;
  cape: [number, number, number]; // root width, sweep, curve
}
const cuts: Record<CharacterId, Pattern> = {
  fox:      {width:[.159,.174,.215,.221], depth:[.121,.125,.145,.129], neck:.65, belt:.075, collar:.615, spread:.318, drop:.1, cape:[.153,.121,.115]},
  badger:   {width:[.199,.234,.252,.241], depth:[.146,.176,.186,.152], neck:.64, belt:.092, collar:.584, spread:.208, drop:.052, cape:[.084,.105,.04]},
  rabbit:   {width:[.144,.141,.174,.194], depth:[.111,.109,.125,.106], neck:.66, belt:.057, collar:.623, spread:.214, drop:.12, cape:[.077,.065,.027]},
  otter:    {width:[.155,.167,.198,.21],  depth:[.111,.117,.134,.119], neck:.64, belt:.069, collar:.609, spread:.197, drop:.035, cape:[.068,.055,.027]},
  stag:     {width:[.176,.189,.225,.239], depth:[.137,.146,.167,.137], neck:.72, belt:.089, collar:.609, spread:.322, drop:.073, cape:[.102,.151,.101]},
  owl:      {width:[.168,.204,.222,.199], depth:[.132,.16,.168,.133],  neck:.64, belt:.058, collar:.612, spread:.318, drop:.136, cape:[.244,.146,.137]},
  squirrel: {width:[.14,.15,.171,.186],   depth:[.105,.11,.119,.104],  neck:.65, belt:.068, collar:.635, spread:.287, drop:.055, cape:[.103,.082,.065]},
  beaver:   {width:[.205,.237,.242,.228], depth:[.166,.188,.17,.148], neck:.625,belt:.097, collar:.59,  spread:.209, drop:.047, cape:[.071,.039,.023]},
};

const burnish = 0xefa845, glint = 0xffda83, patina = 0x915326;
const hide = 0x512e22, seam = 0x36211c, welt = 0x96603a, wool = 0xe4c092, oxblood = 0x7a2730;
const blue = 0x486776, gunmetal = 0x31333b;

function at(a: GeoAcc, pos: V3, draw: () => void, yaw=0, roll=0, pitch=0) {
  const start = a.pos.length/3;
  draw();
  transformSince(a, start, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ')).setPosition(...pos));
}

function panel(a: GeoAcc, x: number, y: number, z: number, w: number, h: number, color: number) {
  quad(a,[x-w,y-h,z],[x-w,y+h,z],[x+w,y+h,z],[x+w,y-h,z],color);
}

function tack(a: GeoAcc, x: number, y: number, z: number, r = .008) {
  tri(a,[x-r,y,z],[x,y+r,z],[x+r,y,z],glint);
  tri(a,[x+r,y,z],[x,y-r,z],[x-r,y,z],burnish);
}

/** Punched brass frame with a raised tongue and a worn upper edge. */
function buckle(a: GeoAcc, x: number, y: number, z: number, w: number, h: number) {
  panel(a,x,y,z,w,h,burnish);
  if (!fine()) return;
  panel(a,x,y,z-.002,w*.72,h*.68,seam);
  panel(a,x,y+h*.92,z-.001,w,h*.08,glint);
  panel(a,x-w*.55,y,z-.003,w*.55,h*.1,burnish);
}

/** Beveled leather gusset with an overhanging pentagonal flap. The supplied origin is
 * on the garment. Local negative Z follows the front, including on back-facing packs. */
function bag(a: GeoAcc, w: number, h: number, depth: number, base: number, flap: number, twin = false) {
  const corners = (z: number, x: number, y: number): V3[] => [
    [-x,y,z],[x,y,z],[x,-y*.78,z],[x*.79,-y,z],[-x*.79,-y,z],[-x,-y*.78,z]
  ];
  const face = corners(-depth,w*.97,h);
  loft(a,[corners(.014,w*.91,h*.94),face],(c,n)=>n.y>.5?shade(flap,1.08):n.z<-.65?base:shade(base,.78),
    {capEnd:true,capStart:true});
  const z = -depth-.004;
  quad(a,[-w,.12*h,z],[-w,h,z],[w,h,z],[w,.12*h,z],flap);
  tri(a,[-w,.12*h,z],[w,.12*h,z],[0,-.21*h,z-.003],flap);
  if (!fine()) return;
  panel(a,0,h*.93,z-.002,w,h*.052,shade(flap,1.21));
  for (const x of twin ? [-w*.61,w*.61] : [0]) {
    const b = Math.min(.013,w*.17);
    panel(a,x,-.05*h,z-.005,b,h*.95,hide);
    buckle(a,x,-.17*h,z-.006,b*1.35,b*1.27);
    tack(a,x,.54*h,z-.008,b*.52);
  }
}

/** Spread-collar crests. Gold oak sprig at the commander's throat, the medic's
 * four seed leaves around a lozenge, or the scout's compass. */
function pin(a: GeoAcc, r: number, style: 'oak'|'clover'|'star', ground: number) {
  const dot = (angle: number, size: number, z: number): V3 => [r*size*Math.sin(angle),r*size*Math.cos(angle),z];
  const border = ring('z',[0,0,0],r,r,10);
  loft(a,[border,ring('z',[0,0,-.008],r*.83,r*.83,10)],(c,n)=>n.z<-.95?ground:n.y>.15?glint:burnish,{capEnd:true});
  const gold = style==='clover'?0x41723e:glint;
  if (style==='oak') {
    panel(a,0,-r*.06,-.01,.04*r,.59*r,gold);
    for (const s of [-1,1]) for (const y of [-.34,.04]) {
      const tip: V3 = [.54*r*s,(y+.4)*r,-.011];
      const edge: V3 = [.21*r*s,(y+.32)*r,-.011], root: V3 = [.32*r*s,(y+.08)*r,-.011];
      quad(a,[0,y*r,-.011],s>0?edge:root,tip,s>0?root:edge,gold);
    }
    tack(a,0,.49*r,-.012,.196*r);
  } else for (let k=0;k<4;k++) {
    const t = k*Math.PI*.5;
    const w = style==='star'?.24:.52;
    quad(a,dot(t-w,.39,-.011),dot(t,.695,-.011),dot(t+w,.39,-.011),[0,0,-.011],gold);
  }
}

function coat(a: GeoAcc, id: CharacterId, k: typeof KIT, fur: typeof FOX, p: Pattern, dye?:number) {
  const w=p.width,d=p.depth;
  const yb=.042+p.belt/2;
  const leather=id==='fox'||id==='squirrel'||id==='stag', down=id==='owl';
  const coat = dye??(leather?k.leather:down?0xc49867:k.crimson);
  const turn = (i: number, y: number) => ring('y',[0,y,0],w[i],d[i],12,{
    lift: (_i,t)=>i===3?.022*Math.cos(2*t):0,
  });
  const front = [turn(0,-.042),turn(0,yb),turn(1,.219),turn(2,.379),turn(3,.509),
    ring('y',[0,.563,0],.124,.103,12)];
  if(!fine()) front.splice(2,1);
  loft(a,front,(c,n)=>{
    if (n.z>.51||c.y<.01) return shade(coat,.73);
    if (leather && Math.abs(c.x)<.064 && c.z<0) return k.crimsonD;
    if (Math.abs(c.x)>.151) return shade(coat,.86);
    return coat;
  },{capStart:true});
  loft(a,[ring('y',[0,.515,0],.125,.105,10),
    ring('y',[0,p.neck,-.012],id==='stag'?.081:.098,.088,10)],
    (c,n)=>n.z<-.47?fur.white:n.x>.54?fur.fur:fur.furD,{capEnd:true});
  // Crossbelts are strips cut at each change of chest slope. Front depths
  // follow the ribs rather than floating straight from shoulder to hip.
  const strap = (s: number, cross: boolean, band: number, c: number, lift: number)=>{
    const path = (x: number, i: number, y: number): V3 => [
      x*s,y,-Math.sqrt(Math.max(.1,1-(x/w[i])**2))*d[i]-lift ];
    const strips = (x: number, i: number, y: number) => [
      path(x-band,i,y),path(x+band,i,y),path(x+band*.79,i,y)];
    const rows = [strips(w[0]*(cross?-.66:.59),0,yb-.01),strips(w[1]*(cross?-.22:.55),1,.219),
      strips(w[2]*(cross?.278:.54),2,.379),strips(w[3]*.6,3,.526)];
    for (let i=1;i<rows.length;i++) {
      const [l,r,b]=rows[i-1], [L,R,B]=rows[i];
      if (s>0) quad(a,l,L,R,r,c); else quad(a,l,r,R,L,c);
      if (fine()) {
        const edge = ([x,y,z]: V3): V3=>[x,y,z-.002];
        if (s>0) quad(a,edge(b),edge(B),edge(R),edge(r),welt);
        else quad(a,edge(b),edge(r),edge(R),edge(B),welt);
      }
    }
    if(fine() && id!=='stag' && cross){
      // Shallow tooling and fasteners run along the loaded edge.
      for(let i=0;i<3;i++) {
        const u=rows[i][2], v=rows[i+1][2];
        for(let j=0;j<3;j++){
          const t=.13+j*.33;
          tack(a,u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,u[2]+(v[2]-u[2])*t-.003,.0045);
        }
      }
    }
    if(fine() && !(id==='beaver' && cross)) {
      const x=w[2]*(cross?.278:.54), y=.379;
      const [cx,cy,cz]=path(x,2,y);
      at(a,[cx,cy,cz-.005],()=>buckle(a,0,0,0,band*1.17,band*.86),-s*(cross?.18:.42),cross?-s*.57:0);
    }
  };
  if (fine()) for(const y of [.143,.203,.263,.323,.383]) {
    const depth=d[0]+(d[1]-d[0])*Math.min(1,(y-yb)/(.219-yb))+(d[2]-d[1])*Math.max(0,(y-.219)/.16);
    panel(a,-.019,y,-depth-.002,.004,.031,shade(coat,.63));
    tack(a,.002,y,-depth-.004,.009);
  }
  if(id==='fox'||id==='beaver'||id==='owl') {
    for(const s of [-1,1]) strap(s,false,id==='beaver'?.031:.017,id==='owl'?hide:seam,.008);
  }
  if(id!=='fox'&&id!=='owl') {
    strap(id==='rabbit'?-1:1,true,id==='badger'||id==='beaver'?.032:.024,k.leatherD,.011);
    if (id==='stag'||id==='otter') strap(-1,true,.021,id==='otter'?welt:seam,.018);
  }
  // Waistband integrated with the lower tunic. Heavy characters have deeper
  // cuffs and a broad square keeper. The medic wears a slim oxblood sash.
  const bW=w[0]+.02, bD=d[0]+.026;
  const belt = id==='rabbit'?oxblood:id==='otter'?k.leather:hide;
  const band = (y: number, scale: number) => ring('y',[0,y,0],bW*scale,bD*scale,12);
  const bands=[band(yb-p.belt,1),band(yb,1)];
  if (fine()) {
    bands.unshift(band(yb-p.belt-.01,.954));
    bands.push(band(yb+.007,.907));
  }
  loft(a,bands,(c,n)=>n.y<-.2?seam:n.y>.38?welt:c.z>0?shade(belt,.74):belt);
  if(id==='squirrel') at(a,[0,.043,-bD-.001],()=>pin(a,.039,'star',k.crimsonD));
  else {
    const bw=p.belt*(id==='beaver'?.53:id==='otter'?.62:.57);
    const bh=p.belt*(id==='badger'?.41:.453);
    buckle(a,0,.042,-bD-.003,bw,bh);
    if(fine()&&id!=='stag'){
      for(const s of [-1,1]){
        const x=s*bw;
        const near = s>0 ? -.003 : .016, far = s>0 ? .016 : -.003;
        quad(a,[x,.042-bh,-bD+near],[x,.042+bh,-bD+near],[x,.042+bh,-bD+far],[x,.042-bh,-bD+far],patina);
      }
    }
  }
  if(fine()) for(const s of [-1,1]){
    at(a,[s*.062,.042,-bD*Math.sqrt(1-(.062/bW)**2)-.003],()=>{
      panel(a,0,0,0,.009,p.belt*.54,welt);
      tack(a,0,.016,-.002,.005);
    },-s*.29);
  }
}

/** Rolled collars and shoulder yokes. Lower rim is cut on the bias and folded under,
 * with different overlap directions for the wide mantle and narrower neck wraps. */
function shoulders(a: GeoAcc, id: CharacterId, k: typeof KIT, p: Pattern, side: Culture, look?:Look|null,silk?:Appearance['silk']) {
  const scarf=silk&&(!look||look.scarf==='standard')?[silks[silk][0],silks[silk][2]]:look&&cosmetic('scarf',look.scarf).colors;
  const plate=look&&cosmetic('shoulders',look.shoulders).colors?.[0];
  const enamel = id==='fox'||id==='stag';
  const dark = id==='otter'||id==='badger';
  const base = scarf?.[0]??(id==='rabbit'?oxblood:dark?k.crimsonD:k.crimson);
  const edge = scarf?.[1]??(id==='rabbit'?0xb84638:id==='beaver'?k.leatherL:enamel?k.gold:shade(base,1.16));
  const high = p.collar, low = Math.min(.509,high-.083);
  const radius = Math.max(p.depth[2]+.024,.162);
  const wrap = (y:number,w:number,d:number,drop:number,lean:number) => ring('y',[0,y,.004],w,d,16,{
    lift: (_i,t) => -drop*Math.max(0,Math.cos(t-.2))**4 + lean*Math.sin(t) - .012*Math.cos(3*t),
    shape: (i,t) => 1 + (i%2?.024:0) + .035*Math.sin(t*3),
  });
  const bottom = wrap(low,p.spread,radius,p.drop,-.02);
  const middle=wrap(low+.042,p.spread*.82,radius*.92,p.drop*.55,.015);
  const rows = [bottom,middle,wrap(high-.022,.138,.125,.024,.008)];
  if(fine()) rows.unshift(wrap(low-.009,p.spread*.968,radius-.004,p.drop,-.02));
  loft(a,rows,(c,n)=>n.y<-.3?shade(base,.76):n.y>.79?shade(base,1.09):base);
  // The Wake scarf's hem records the race result at both detail levels.
  const wake=look&&isWakeScarf(look.scarf);
  if (fine()||wake) {
    const width = wake ? .34 : .216;
    const trim = bottom.map(([x,y,z]):V3=>[x*1.006,y+.003,z*1.012]);
    const line = middle.map(([x,y,z],i):V3=>[x*width+trim[i][0]*(1-width),y*width+trim[i][1]*(1-width),z*width+trim[i][2]*(1-width)]);
    loft(a,[trim,line],edge);
  }
  // Flaring inner lip with an overlapping bias fold across the throat.
  loft(a,[wrap(high-.053,.165,.139,.034,-.01),wrap(high,.147,.117,.021,.013),
    wrap(high+.004,.108,.083,.019,.009)],
    (c,n)=>n.y>.7?shade(base,1.13):n.y<-.16?shade(base,.68):base);
  if(fine()) {
    // A diagonal fold crosses the yoke and rolls back into its lining.
    // Both edges interpolate on the existing wrap to follow its irregular bias.
    const fold=(fraction:number, rise:number):V3[]=>rows[2].map(([x,y,z],i)=>{
      const t=fraction+.13*Math.sin(i*Math.PI/8);
      const next=rows[3][i];
      return [(x+t*(next[0]-x))*(1+rise),y+t*(next[1]-y)+rise*.122,(z+t*(next[2]-z))*(1+rise)];
    });
    loft(a,[fold(.05,.015),fold(.27,.098)],shade(base,.65));
    if(id!=='stag') loft(a,[fold(.27,.098),fold(.61,.022)],shade(base,1.037));
  }
  const royal=regaliaId(look?.shoulders);
  const trim=look?.shoulders==='graveking'?0xe4ad57:look?.shoulders==='dawnwoken'?0x86e2cd:royal?REGALIA[royal].dyes[2]:stitchStyle(look?.shoulders)?.colors[2];
  const plated = !!plate||id==='fox'||id==='badger'||id==='stag'||id==='beaver';
  if (plated) for (const s of [-1,1]) {
    const heavy = id==='badger'||id==='beaver';
    const outer = id==='badger'?.399:heavy?.389:id==='rabbit'||id==='squirrel'?.321:.355;
    if(look?.shoulders==='graveking')wing(a,s,outer);
    else if(look?.shoulders==='dawnwoken')boneMantle(a,s,outer);
    else artisanShoulder(a,look?.shoulders,s,outer);
    const metal = plate??(id==='badger'?0x91713a:id==='beaver'?0x8c4221:id==='fox'?0x84302c:k.crimson);
    // Nested lames form a closed arch over the shoulder socket.
    const crest = (x:number, y:number, depth:number): V3[]=>[
      [s*x,y-.12,-depth*.92],[s*x,y-.053,-depth],
      [s*x,y,-.049],[s*x,y,.055],[s*x,y-.035,depth],[s*x,y-.114,depth*.92],
      [s*x,y-.144,0],
    ];
    const lames = [crest(.128,.556,.081),crest(.215,heavy?.601:.593,.139),
      crest(outer,heavy?.524:.515,heavy?.128:.113)];
    if (fine()) lames.splice(2,0,crest(outer-.049,heavy?.588:.566,.143),crest(outer-.044,heavy?.56:.54,.14));
    loft(a,lames,(c,n)=>n.y<-.4?hide:Math.abs(c.x)>outer-.043?shade(metal,.79):n.y>.64?shade(metal,1.16):metal,{capEnd:true});
    if(fine()){
      loft(a,[crest(outer-.009,heavy?.537:.528,heavy?.134:.124),crest(outer+.001,heavy?.52:.511,heavy?.13:.116)],trim??(id==='beaver'?welt:burnish));
      loft(a,[crest(outer-.056,heavy?.596:.574,.147),crest(outer-.042,heavy?.576:.554,.147)],trim??(enamel||id==='badger'?burnish:welt));
      for(const x of [.204,outer-.069]) tack(a,s*x,.483,-.143,.01);
      if (heavy) at(a,[s*(outer+.003),.446,-.018],
        ()=>pin(a,.045,id==='beaver'?'star':'oak',id==='beaver'?hide:k.crimsonD),-s*Math.PI*.5);
    }
  }
  if (!plated&&(id==='otter'||id==='rabbit')) {
    for (const s of [-1,1]) {
      const y=id==='otter'?.519:.513;
      const cuff = (y:number,r:number)=>ring('y',[s*.22,y,0],r*(id==='otter'?1.1:1),r*1.17,8,{
        lift:(_i,t)=>-.03*s*Math.sin(t)
      });
      const seamColor=id==='rabbit'?0xcca26d:0x233e65;
      loft(a,[cuff(y-.038,.094),cuff(y,.097),cuff(y+.048,.068)],(c,n)=>n.y>.5?k.crimsonL:k.crimson,{capEnd:true});
      if(fine()){
        loft(a,[cuff(y-.041,.093),cuff(y-.026,.099)],seamColor);
        if(id==='rabbit') at(a,[s*.299,y-.02,-.045],()=>pin(a,.039,'clover',0xffebc2),-s*1.13);
        else tack(a,s*.227,y-.004,-.116,.013);
      }
    }
  }
  if(id==='owl'&&look?.uniform!=='dawnwoken'&&look?.uniform!=='graveking'&&!regaliaId(look?.uniform)&&!benchCoat(look?.uniform)) {
    // Cream and chestnut flight feathers shingle outward from the front of the yoke.
    for(const s of [-1,1])for(let i=0;i<5;i+=fine()?1:2){
      const x=.04+i*.043, z=-.186+.084*(i/4)**2;
      const tip:V3=[s*(x+.026+i*.023),.242+Math.cos(i*1.5)*.033,z+.006];
      const root:V3=[s*x,.47,z+.021], ridge:V3=[s*(x+.037),.391,z-.025];
      const l:V3=[s*(x-.009),.391,z],r:V3=[s*(x+.066),.402,z];
      for (const [v,c] of [[l,0xce9a68],[r,i%2?wool:0xd7b38a]] as [V3,number][]) {
        const top=(v===l)===(s>0);
        quad(a,root,top?ridge:v,tip,top?v:ridge,c);
      }
    }
  }
  artisanCollar(a,look?.scarf,low,p.spread,radius);
  // Enamel clasp sits directly on the gathered fabric.
  const x=id==='fox'?.107:id==='rabbit'?-.067:id==='squirrel'?.09:0;
  const z=-radius*Math.sqrt(1-(x/p.spread)**2);
  const badge=look?.badge;
  if(badge==='made-charm'){
    at(a,[x,low-.019,z-.016],()=>pin(a,.068,'star',0x1e7275),-x*2,0,.24);
    loft(a,[ring('y',[x,low-.111,z-.02],.014,.014,8),ring('y',[x,low-.088,z-.02],.031,.03,8),
      ring('y',[x,low-.062,z-.02],.011,.011,8)],0xfff1e6,{capStart:true,capEnd:true});
  } else if(badge==='star'||badge==='oak'||badge==='clover'){
    at(a,[x,low-.016,z-.016],()=>pin(a,.063,badge,cosmetic('badge',badge).colors![0]),-x*2,0,.24);
  } else if(id==='fox'||id==='rabbit'||id==='squirrel') {
    at(a,[x,low-.013,z],()=>pin(a,id==='fox'?.054:.037,
        id==='fox'?'oak':id==='rabbit'?'clover':'star',id==='rabbit'?0xffedc7:k.crimsonD),-x*2,0,.24);
  }
  // Small side colour at the opposite shoulder. Keep signature fabrics intact.
  const badgeX=plated?-.217:id==='rabbit'||id==='otter'?-.204:-.107;
  const badgeZ=plated?-.143:badgeX<-.18?-.117:-radius*Math.sqrt(1-(badgeX/p.spread)**2)-.004;
  at(a,[badgeX,.47,badgeZ],()=>{
    panel(a,0,0,0,.024,.021,side.primary);
    tri(a,[-.024,-.021,0],[.024,-.021,0],[0,-.04,0],side.primary);
    if(fine()){
      tack(a,0,.003,-.002,.012);
      panel(a,0,.018,-.001,.024,.003,side.trim);
    }
  },plated?.12:.53,.06,.21);
}

/** Flared brass eyecups, blackened tubes, beveled lens rims and blue glass.
 * Local Y follows the lanyard. Tilt the objectives out to clear the belt. */
function glasses(a: GeoAcc, x: number, y: number, z: number, single: boolean, scale: number) {
  const start = a.pos.length/3;
  for(const cx of single?[0]:[-.045,.045]) {
    const end = (y:number, r:number) => ring('y',[cx,y,0],r,r,7);
    const sections = [end(-.086,.045),end(-.013,.042),end(.064,.029),end(.08,.025)];
    if(fine()) sections.splice(1,0,end(-.073,.047));
    loft(a,sections,(c,n)=>Math.abs(n.y)>.9?blue:c.y<-.073||c.y>.063?burnish:gunmetal,{capStart:true,capEnd:true});
    if(fine()){
      loft(a,[end(.013,.041),end(.026,.041)],burnish);
      tack(a,cx,.021,-.042,.007);
    }
  }
  if(!single) {
    quad(a,[-.036,0,-.022],[-.036,.034,-.022],[.036,.034,-.022],[.036,0,-.022],hide);
    if(fine()) tack(a,0,.013,-.023,.011);
  }
  const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.31,0,single?-.48:.08))
    .scale(new THREE.Vector3(scale,scale,scale)).setPosition(x,y,z);
  transformSince(a,start,matrix);
}

function rope(a: GeoAcc){
  const rows: V3[][]=[];
  for(let i=0;i<=10;i++){
    const t=i*Math.PI/5;
    rows.push(Array.from({length:4},(_,j):V3=>{
      const s=Math.sin(j*Math.PI/2);
      return [(.053+.014*s)*Math.sin(t),(.098+.014*s)*Math.cos(t),.021*Math.cos(j*Math.PI/2)];
    }));
  }
  loft(a,rows,(c,n)=>n.y>.38?0xd8a15a:n.z<-.43?0xa26933:0x744427);
  panel(a,0,.081,-.023,.017,.032,hide);
  quad(a,[-.017,.111,-.023],[-.017,.119,.063],[.017,.119,.063],[.017,.111,-.023],hide);
  tack(a,0,.074,-.025);
}

function equipment(a: GeoAcc, id: CharacterId, k: typeof KIT, p: Pattern) {
  const [w] = p.width, [d,,chest] = p.depth;
  const pocket = (s:number, c:number, half:number=.061)=>at(a,[s*w*.742,.005,-d*.736],
    ()=>bag(a,half,.068,.063,c,shade(c,1.1)),-s*.65,-s*.043);
  switch(id) {
    case 'fox':
    case 'owl': {
      const recon = id==='owl', y = recon?.193:.228;
      const z = -chest-(recon?.015:.027);
      for(const s of [-1,1]) {
        // A leather cord seats in the collar, loops around the front
        // of the instrument and retains a profile even when seen side-on.
        const lug=(x:number,y:number,z:number)=>ring('y',[x*s,y,z],.011,.009,4,{rot:Math.PI/4});
        loft(a,[lug(.049,y+.04,z-.009),lug(.083,.341,-chest-.022),
          lug(.13,.476,-.119)],hide);
        if(fine())tack(a,s*.083,.341,-chest-.031,.006);
      }
      glasses(a,0,y,z,false,recon?.77:1);
      pocket(1,recon?hide:k.leather,.066);
      pocket(-1,k.leatherD,.05);
      break;
    }
    case 'badger':
      pocket(-1,k.leather,.084);
      pocket(1,hide,.059);
      if(fine()) {
        // Lamellar side guards below the belt.
        for(const s of [-1,1]) at(a,[w*s,.011,-.034],()=>{
          const flap: [V3,V3,V3,V3]=[[-.074,.037,-.035],[.074,.037,-.035],[.066,-.149,-.059],
            [-.052,-.169,-.059]];
          quad(a,...flap,hide);
          for(const x of [-.052,.052])tack(a,x,.014,-.038);
        },-s*1.26);
      }
      break;
    case 'rabbit':
      at(a,[.111,-.033,-.133],()=>{
        bag(a,.111,.089,.074,0x542120,oxblood,true);
        at(a,[0,.018,-.083],()=>pin(a,.046,'clover',0xffebc2));
      },-.29,-.075);
      if(fine()){
        pocket(-1,welt,.067);
        for(const x of [-.162,-.111]) at(a,[x,.074,-.132],()=>{
          loft(a,[ring('y',[0,-.051,0],.023,.023,6),ring('y',[0,.049,0],.026,.026,6)],wool,{capEnd:true});
          loft(a,[ring('y',[0,.019,0],.026,.026,6),ring('y',[0,.032,0],.027,.027,6)],0xfbeac9);
        },0,x*1.74);
      }
      break;
    case 'otter':
      pocket(-1,k.leather,.068);
      at(a,[.146,-.051,-.183],()=>{
        rope(a);
        if(fine()) at(a,[.012,-.005,.018],()=>rope(a),.08,-.13);
      },-.18,-.14,-.32);
      if(fine()){
        // Open-ended steel spanner tucked into the front apron pocket.
        at(a,[-.119,.077,-.14],()=>{
          loft(a,[ring('y',[0,-.061,.001],.018,.009,4),ring('y',[0,.092,.001],.019,.009,4)],gunmetal);
          panel(a,0,.036,-.002,.011,.053,0x8a8984);
          quad(a,[-.031,.082,0],[-.03,.105,0],[.031,.105,0],[.024,.082,0],0x8a8984);
          tri(a,[-.03,.103,0],[-.025,.136,0],[-.009,.103,0],0xd2caba);
          tri(a,[.014,.103,0],[.046,.128,0],[.031,.103,0],0xd2caba);
        },.31,-.28,.26);
      }
      break;
    case 'stag':
      pocket(1,k.leather,.082);
      pocket(-1,hide,.073);
      if(fine()){
        // Belt lantern with a luminous amber body and a thick brass foot.
        at(a,[-.196,-.085,-.16],()=>{
          const lip=(y:number,r:number)=>ring('y',[0,y,0],r,r,7);
          loft(a,[lip(-.086,.05),lip(-.062,.05),lip(-.056,.036),lip(.05,.036),lip(.066,.05),lip(.101,.026)],
            (c,n)=>Math.abs(c.y)<.052?n.z<-.8?0xffda75:0xde7521:c.y>.075?gunmetal:burnish,{capStart:true,capEnd:true});
        },.54,.15);
      }
      break;
    case 'squirrel':
      pocket(1,k.leather,.059);
      glasses(a,-.114,-.033,-.13,true,1.12);
      if(fine()) {
        panel(a,-.097,.033,-.154,.026,.021,hide);
        // A green map tube and its brass stopper sit against the opposite hip.
        at(a,[.158,-.038,.021],()=>{
          const roll=(y:number,r:number)=>ring('y',[0,y,0],r,r,7);
          loft(a,[roll(-.106,.033),roll(-.092,.036),roll(.075,.032),roll(.094,.036),roll(.107,.033)],
            c=>c.y<-.092||c.y>.074?burnish:k.crimsonD,{capStart:true,capEnd:true});
          loft(a,[roll(.024,.039),roll(.069,.039)],hide);
        },0,.19,-.34);
      }
      break;
    case 'beaver':
      pocket(-1,welt,.087);
      pocket(1,k.leather,.073);
      if(fine()){
        at(a,[.206,-.06,-.198],()=>{
          const shaft=(y:number,r:number)=>ring('y',[0,y,0],r,r,6);
          loft(a,[shaft(-.121,.017),shaft(.113,.02)],k.woodL,{capStart:true});
          loft(a,[ring('x',[-.072,.127,0],.037,.034,6),ring('x',[.074,.127,0],.038,.035,6)],gunmetal,{capStart:true,capEnd:true});
          panel(a,0,.121,-.036,.025,.036,patina);
        },-.4,-.135);
      }
      break;
  }
}

/** Mounted loads. The cape clears the outer straps, leaving the face of each pack exposed. */
function loadout(a: GeoAcc, id: CharacterId, k: typeof KIT, p: Pattern, style: string) {
  const support = id==='stag', workshop = id==='beaver', medic = id==='rabbit';
  if(style==='standard' && (id==='fox'||id==='squirrel'||id==='owl')) return;
  const ratio = style==='light'?.62:style==='ruck'?1.16:1;
  const w = (support?.187:workshop?.192:medic?.119:.14)*ratio;
  const h = (support?.227:workshop?.196:medic?.136:.144)*ratio;
  const d = (support?.212:workshop?.172:medic?.111:.134)*ratio;
  const y = .427-h*.35;
  const color = medic?oxblood:workshop?0x713a1c:support?k.wood:k.pack;
  at(a,[-w*.36,y,p.depth[2]-.029],()=>{
    bag(a,w,h,d,color,medic?oxblood:workshop?hide:support?welt:k.leather,true);
    if(medic||style==='aid') at(a,[0,.017,-d-.01],()=>pin(a,w*.398,'clover',0xffeccd));
    if(style==='radio') {
      loft(a,[ring('y',[w*.61,h*.85,-d*.5],.012,.012,4),ring('y',[w*.61,h+.33,-d*.5],.006,.006,4)],gunmetal,{capEnd:true});
    }
    if(workshop && fine()) {
      // Banded planks and riveted edging on Timber's portable repair chest.
      for (const s of [-1,1]) {
        const x=s*w*.908;
        panel(a,x,0,-d-.01,w*.061,h*.92,gunmetal);
        panel(a,0,s*h*.823,-d-.012,w*.97,h*.069,gunmetal);
        for (const q of [-1,1]) tack(a,x,q*h*.823,-d-.013,.012);
      }
      at(a,[0,.007,-d-.015],()=>pin(a,.052,'star',gunmetal));
    }
    if(support||id==='badger'||style==='tools') {
      const r = support?.074:.053;
      const roll = (x:number,size:number)=>ring('x',[x,h+r*.84,-d*.6],size,size,8);
      loft(a,[roll(-w*1.1,r),roll(w*1.1,r)],(c,n)=>Math.abs(n.x)>.5?wool:n.y>.44?k.canvasL:k.canvas,
        {capStart:true,capEnd:true});
      for (const s of [-1,1]) {
        loft(a,[roll(s*w*.58,r+.007),roll(s*w*.78,r+.007)],hide);
        const end = w*1.11*s;
        loft(a,[roll(end,r*.76),roll(end+s*.003,r*.57)],hide);
      }
    }
    if(support&&fine()) {
      at(a,[0,-h-.076,-.003],()=>bag(a,w*.824,.067,d*.886,k.leatherD,k.leather,true));
      at(a,[w+.019,.041,-.051],()=>bag(a,.067,.131,.073,k.leatherD,k.leather),-.82);
    }
  },Math.PI);
}

export function tailor(a: GeoAcc, id: CharacterId, k: typeof KIT, fur: typeof FOX, side: Culture, style: string,look?:Look|null,silk?:Appearance["silk"]) {
  const p=cuts[id], sovereign=look?.uniform==='graveking', undead=sovereign||look?.uniform==='dawnwoken';
  coat(a,id,k,sovereign?porcelain:undead?ashFur:fur,p,look?cosmetic('uniform',look.uniform).colors?.[0]:undefined);
  if(sovereign)reliquary(a,p.width[2],p.depth[2]);
  else if(undead)bonePlate(a,p.width[2],p.depth[2]);
  else artisanChest(a,look?.uniform,p.width[2],p.depth[2]);
  const collarStart=a.vertexCount;
  shoulders(a,id,k,p,side,look,silk);
  const collarEnd=a.vertexCount;
  if(fur.style)keepsake(a,fur.style,p.depth[2]);
  const belt=a.vertexCount;
  if(!undead&&!regaliaId(look?.uniform)&&!benchCoat(look?.uniform))equipment(a,id,k,p);
  const back=a.vertexCount;
  if(!undead||style!=='standard')loadout(a,id,k,p,style);
  if(id==='fox'&&(!look||([look.scarf,look.shoulders,look.badge]).every(value=>!value||value==='standard')))return {belt,back,collarStart,collarEnd};
  return {belt,back};
}

export const capeDrop = (id: CharacterId, length: number) => length * (id === 'owl' ? .827 : .74);

export const trainRows=(id:CharacterId)=>fine()?(id==='fox'||id==='stag'||id==='owl'?4:3):2;

/** The shoulder yoke overlaps the train. Each span of the train starts and
 * ends on the same cross-section as its neighbour so it can bend in the rig. */
export function drape(a: GeoAcc, id: CharacterId, k: typeof KIT, panel: number, length: number, dye?: number[], style?:string) {
  const sovereign=style==='graveking';
  const stitch=stitchStyle(style);
  const [width,splay,curve]=cuts[id].cape;
  const bank=style==='tidekeeper'||style==='dawnfire',bound=bank||sovereign||!!stitch;
  const half=bound?Math.max(.14,width):width, sweep=bound?Math.max(.106,splay):splay;
  const cloak=id==='owl', royal=id==='fox'||id==='stag', lower=panel>0;
  const base=dye?.[0]??(id==='rabbit'?oxblood:id==='badger'?0x595034:id==='beaver'?k.leather:k.crimson);
  const lining=dye?.[1]??(id==='rabbit'?0x622326:id==='badger'?0x3e3827:id==='beaver'?k.leatherD:k.crimsonD);
  const trim=dye?.[2]??(id==='owl'?0xc1a55d:royal||id==='squirrel'?k.goldD:shade(base,1.2));
  const undead=style==='dawnwoken', cols=stitch?.id==='11'?19:bound?(fine()?13:9):fine()?7:5;
  const rows=lower?trainRows(id):bound?4:fine()?2:1;
  const start=lower?panel-1:0, end=lower?panel:rows;
  const mid=(cols-1)/2, split=(sovereign||stitch?.style[3]==='fork')&&lower;
  const hem = (j:number, r:number, side:number):V3=>{
    // Pinch three vertices to one at the fork. Below that point two
    // separate, bound streamers follow the existing cloth simulation.
    const fork=split&&r>0&&Math.abs(j-mid)===1;
    const u=fork?(j-mid)*.17*(r-1)/(rows-1):j/mid-1, v=r/rows, level=lower?1+v:v;
    const edge=lower&&r===rows;
    const tuck=lower&&!r?.04:0;
    const width=half+(lower?sweep*(.42+v*.58):sweep*v*.42);
    const drift=cloak?0:lower?v*(id==='fox'?.018:royal?.106:.041):v*.03;
    const x=width*u+drift;
    const hemline = !edge ? 0 : stitch?hemOffset(stitch,u,j,length):sovereign?length*((j%2?-.072:.082)+.035*Math.abs(u))
      : bank?length*(style==='dawnfire'?.13*Math.abs(u):.07*Math.cos(2*Math.PI*u))
      : undead?(j%2?.13:-.041)*length+.026*u
      : cloak?.068*(u*u)+(j%2?-.036:0)
      : (.031*Math.sin(4*u-.9)-u*(royal?.069:.038))*Math.min(1,length*1.4);
    const y=-v*(lower?capeDrop(id,length):.4)+hemline+tuck;
    // Broad pleats drift across the length and open towards the hem.
    const pleat = Math.sin(7.6*u+.87*level+.4)*(.012+.008*level)+Math.sin(3.4*u+.31)*.013;
    const curl = cloak?u*u:Math.max(0,u)**2;
    const z = pleat + .042*(1-u*u)-curve*curl*(.56+level*.4)-(id==='squirrel'?.121*Math.min(1,level):0);
    // Split the resting hinge angle between the two edge rows and ease the
    // folds around it. This avoids a hard horizontal step above the waist.
    const turn=lower?-.3*(1-v):.3*v;
    const roll=lower?.033*Math.sin(v*Math.PI*.9):.044*Math.sin(v*Math.PI);
    // Interior train seams lie in constant-Y planes. The baked overlap at
    // the first row still pitches under the shoulder yoke.
    return [x,lower&&r>0?y:y-z*Math.sin(turn),z*Math.cos(turn)+side*.006+roll-tuck*.78];
  };
  const out=(j:number,r:number)=>hem(j,r,1), inn=(j:number,r:number)=>hem(j,r,-1);
  if(undead&&!lower&&fine())mantleMark(a,out,cols);
  if(sovereign&&!lower)crownMark(a,out,cols);
  if(bank&&!lower)bankCrest(a,style==='dawnfire',out,cols,rows);
  if(stitch&&!lower)stitchCrest(a,stitch,style!,out,cols,rows,id==='fox');
  // Cut the gold bands into the face. A raised decal can disappear inside
  // a twisting quad as its two triangles change inclination.
  const artisan=undead||bound||style==='made-rowancape'||style==='made-duskcape'||style==='made-chaincloak';
  const c=cols-1, braid=bound||fine()&&(royal||cloak||artisan);
  const inset=(p:V3,q:V3,t:number):V3=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])];
  const face=(j:number,r:number)=>bound&&j===0?inset(out(0,r),out(1,r),.17)
    :braid&&j===c?inset(out(c,r),out(c-1,r),.17):out(j,r);
  const field=(j:number,r:number)=>(fine()||bound)&&lower&&r===rows
    ?inset(face(j,r),face(j,r-1),stitch?.225:bank?.19:sovereign?.131:.088):face(j,r);
  for (let r=start;r<end;r++) for(let j=0;j<cols-1;j++) {
    if(split&&r>0&&(j===mid-1||j===mid))continue;
    const u=(j+.5)/(cols-1)*2-1;
    const border=artisan&&(j===0||j===cols-2);
    const tone = border?shade(lining,1.08):stitch&&j===mid-1?base:shade(base,.972+.027*Math.cos(u*5.3+.6));
    if(stitch&&lower){
      const key=stitch.id;
      const river=key==='S12'&&(j===mid-2||j===mid+1);
      const fault=(key==='08'||key==='35')&&j===mid-(r%2);
      const claw=key==='39'&&(j===1||j===3||j===c-3);
      const window=key==='23'&&r===rows-1&&j%3===1;
      const ribbon=key==='19'&&(j===1||j===c-2);
      const tooth=key==='17'&&r===rows-1&&j%2===0;
      const ink=river||fault||claw||ribbon?trim:window?stitch.colors[3]:tone;
      if(tooth||key==='30'&&r===rows-1){
        const bottom=(i:number)=>field(i,r+1),above=(i:number)=>inset(bottom(i),field(i,r),.296);
        quad(a,field(j,r),above(j),above(j+1),field(j+1,r),ink);
        if(tooth){
          const tip=inset(bottom(j),bottom(j+1),.5);
          tri(a,above(j),tip,above(j+1),stitch.colors[3]);
          tri(a,above(j),bottom(j),tip,ink);
          tri(a,above(j+1),tip,bottom(j+1),ink);
        }else quad(a,above(j),bottom(j),bottom(j+1),above(j+1),j%2?trim:lining);
      }else quad(a,field(j,r),field(j,r+1),field(j+1,r+1),field(j+1,r),ink);
    }else if(split&&r===rows-1){
      const flame=(k:number)=>inset(field(k,r),field(k,r+1),k%2?.48:.907);
      quad(a,field(j,r),flame(j),flame(j+1),field(j+1,r),tone);
      quad(a,flame(j),field(j,r+1),field(j+1,r+1),flame(j+1),0xcd321e);
    }else quad(a,field(j,r),field(j,r+1),field(j+1,r+1),field(j+1,r),tone);
    quad(a,inn(j,r),inn(j+1,r),inn(j+1,r+1),inn(j,r+1),lining);
  }
  for(let r=start;r<end;r++){
    quad(a,out(0,r),inn(0,r),inn(0,r+1),out(0,r+1),lining);
    quad(a,out(c,r),out(c,r+1),inn(c,r+1),inn(c,r),trim);
    if(braid)quad(a,face(c,r),face(c,r+1),out(c,r+1),out(c,r),trim);
    if(bound){
      quad(a,out(0,r),out(0,r+1),face(0,r+1),face(0,r),trim);
      if(split&&r>0)for(const s of [-1,1]){
        const j=mid+s, u=s>0?r:r+1, v=s>0?r+1:r;
        quad(a,out(j,u),inn(j,u),inn(j,v),out(j,v),trim);
      }
    }
  }
  if(lower && end===rows) for(let j=0;j<cols-1;j++){
    if(split&&(j===mid-1||j===mid))continue;
    quad(a,out(j,rows),inn(j,rows),inn(j+1,rows),out(j+1,rows),lining);
    if(fine()||bound)quad(a,field(j,rows),face(j,rows),face(j+1,rows),field(j+1,rows),stitch?hemThread(stitch,j,c):trim);
  }
}
