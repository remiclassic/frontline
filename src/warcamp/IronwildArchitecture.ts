import {quarryPlan} from './Heroic';
import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { hash2 } from '../core/math';
import { DistrictMesh, dressedBlockGeometry } from '../render/SceneryBatch';
import { LOOK, worldMat } from '../render/Look';
import { vec3, vec4, normalWorld, varying, uniform, dot, attribute, texture, uv, mix, smoothstep, distance, cameraPosition, positionWorld } from 'three/tsl';
import { streetTags } from '../render/StreetDetail';
import { streetMotion } from '../render/Wind';
import trimURL from './ironwild-trim-v7.png?url';
import travelURL from './ironwild-travel.webp?url';
import artisanURL from './ironwild-artisan.webp?url';
import atlasURL from './ironwild-v6.png?url';

// Set to zero to compare against the camp response with the same paint.
export const ironwildLight=uniform(1);
let shared:T.MeshStandardNodeMaterial|undefined;
let washAtlas:T.Texture|undefined;
let artisanMaterial:T.MeshStandardNodeMaterial|undefined;
let garageMaterial:T.MeshStandardNodeMaterial|undefined;
let standardTrim:T.Texture|undefined;
let forgeMaterial:T.MeshStandardNodeMaterial|undefined;
function illustrated(artisan:boolean,garage=false,forge=false){
  const cached=forge?forgeMaterial:garage?garageMaterial:artisan?artisanMaterial:shared;
  if(cached)return cached;
  const atlas=washAtlas??=new T.TextureLoader().load(atlasURL);
  atlas.name='Ironwild - timber, quarry, iron and wool';
  atlas.anisotropy=4;
  const pigment=texture(atlas,uv());
  const near=smoothstep(14,48,distance(cameraPosition,positionWorld)).oneMinus();
  const m=worldMat.clone();
  if(forge)forgeMaterial=m;else if(garage)garageMaterial=m;else if(artisan)artisanMaterial=m;else shared=m;
  // Foundry motion tags are confined to the pennons. Keep their flutter and
  // distance fade, skipping the unused plant wind field in both render passes.
  m.positionNode=streetMotion(garage||forge);
  // Receiver-local contrast on the live sun shadow (including moving casters).
  // Three passes the attenuation node at runtime despite the zero-arg typings.
  m.receivedShadowNode=((visibility:T.Node<'vec3'>)=>visibility.mul(visibility)
    .mul(.81).add(visibility.mul(.19))) as unknown as typeof m.receivedShadowNode;
  const compact=artisan&&navigator.maxTouchPoints>0;
  const trim=artisan?new T.TextureLoader().load(compact?travelURL:artisanURL):(standardTrim??=new T.TextureLoader().load(trimURL));
  trim.name='Ironwild - carved oak / brass / iron / slate';
  trim.colorSpace=T.SRGBColorSpace;
  trim.anisotropy=compact?1:4;
  const trimUV=attribute('trimUV','vec2');
  const brush=texture(trim,trimUV).rgb;
  const amount=smoothstep(.001,.014,trimUV.y).mul(near).mul(LOOK.snow.oneMinus());
  // Use the painted face's own UV border as a pen path. Pixel derivatives
  // keep the nib narrow, and suppress strokes on small or edge-on faces.
  const sheet=uv().mul(2),coord=sheet.fract().sub(.5).abs();
  const grad=sheet.fwidth().max(.0001);
  const coverage=smoothstep(.026,.098,grad.x.max(grad.y)).oneMinus().mul(near);
  const rim=coord.sub(.414).negate().div(grad);
  const edge=rim.x.min(rim.y);
  const ink=smoothstep(.05,1.03,edge).oneMinus().mul(coverage);
  const wear=smoothstep(.06,1.04,edge).mul(smoothstep(1.16,2.85,edge).oneMinus()).mul(coverage);
  // The artist sheet is sampled inside each swatch. The origin is reserved
  // for unpainted embroidery, glass, fire and loose sculpted geometry.
  const sun=dot(normalWorld,LOOK.sunDir);
  const sunBand=smoothstep(-.23,.19,sun).mul(.58).add(smoothstep(.49,.82,sun).mul(.42));
  // Reuse the bounce varying. The WebGPU pipeline has no spare slots.
  // Inset swatches keep the two quadrant masks constant across each face.
  const light=attribute('workshopLight','float');
  const r=smoothstep(.488,.512,uv().x),u=smoothstep(.488,.512,uv().y);
  const face=garage?varying(vec4(light,sunBand,r,u)):null;
  const band=face?face.y:sunBand;
  const bounce=face?face.x:varying(light);
  const right=face?face.z:r,upper=face?face.w:u;
  const mapped=smoothstep(.006,.019,uv().x);
  const metal=upper.oneMinus().mul(right.oneMinus()).mul(mapped);
  const stone=upper.mul(right),cloth=upper.oneMinus().mul(right),wood=upper.mul(right.oneMinus());
  const channel=mix(pigment.g,pigment.r,wood.add(cloth));
  const center=wood.mul(.635).add(stone.mul(.487)).add(metal.mul(.291)).add(cloth.mul(.625));
  const wash=channel.sub(center).mul(forge?1.17:2.26).add(1.064).clamp(.53,1.69);
  const painted=mix(1,wash,near.mul(mapped));
  const base=(worldMat.colorNode as T.Node<'vec3'>).mul(painted);
  const glint=mix(vec3(.99,.59,.27),vec3(.7,.83,1),stone.add(metal));
  const value=dot(brush,vec3(.31,.56,.13));
  const pigmentTrim=mix(brush,vec3(value),.28).mul(vec3(.87,1.02,.87));
  // Neutral weave modulates dye instead of bleaching the red stripes.
  const dyed=trimUV.x.lessThan(.25).and(trimUV.y.lessThan(.333)).select(
    base.mul(value.mul(.7).add(.66)),brush.mul(.61).add(base.mul(.48)));
  // Use the trim sheet for luminance only on the industrial palette. Its
  // copper-coloured grain otherwise repaints even neutral iron and steel.
  const enamel=forge?base.mul(mix(1,value.mul(.92).add(.74),amount)):artisan?mix(base,dyed,amount.mul(.61)):mix(base,pigmentTrim.mul(.83).add(base.mul(.36)),amount.mul(.62));
  const color=enamel.mul(ink.mul(-.48).mul(mapped).add(1))
    .add(glint.mul(wear.mul(mapped).mul(metal.mul(forge?.031:.094).add(forge?.026:.057))));
  const tint=forge?mix(vec3(.874,.954,.975),vec3(1.058,1.054,.978),band):mix(vec3(.962,.948,1.074),vec3(1.22,1.11,.97),band);
  const strength=ironwildLight.mul(LOOK.sunVis).mul(near);
  m.colorNode=color.mul(mix(vec3(1),tint,strength));
  const ambient=(worldMat.emissiveNode as T.Node<'vec3'>);
  const lift=color.max(artisan?.023:.047).mul(vec3(.82,.71,.67)).mul(bounce);
  // Keep the front truss readable against a backlit sky. The cut upper
  // edges pick up more reflected skylight than the underside.
  const sky=normalWorld.y.mul(.54).add(.49).max(.085);
  const reflected=color.mul(sky).mul(wood.mul(.38).add(metal.mul(.29)).add(stone.mul(.092)))
    .mul(strength).mul(vec3(1.16,.94,.73));
  const sheen=glint.mul(smoothstep(.54,.84,sun)).mul(strength).mul(metal.mul(.062).add(wood.mul(.042)));
  if(forge){
    // Shared atlases and existing UV masks. No extra surface samples.
    const coolEdge=vec3(.56,.74,.88).mul(sky.mul(.016).add(.009)).mul(metal);
    m.emissiveNode=ambient.mul(.71).add(lift.mul(ironwildLight)).add(sheen.mul(.31))
      .add(reflected.mul(.61)).add(coolEdge.mul(LOOK.sunVis));
    m.roughnessNode=mix(.89,.742,metal);
    m.metalnessNode=metal.mul(.123);
    return m;
  }
  m.emissiveNode=ambient.mul(ironwildLight.mul(-.29).add(1)).add(lift.mul(ironwildLight)).add(sheen).add(reflected);
  m.roughnessNode=mix(worldMat.roughnessNode as T.Node<'float'>,
    wood.mul(.73).add(stone.mul(.88)).add(metal.mul(.439)).add(cloth.mul(.964)),mapped.mul(.82));
  m.metalnessNode=metal.mul(.34);
  return m;
}

// Normalized templates keep the same cut across a course, with independent
// bevel depth and damaged corners. Faces split at hard normals, like GeoAcc.
const inkTone=0x201e26;
const tools=new Map<string,T.BufferGeometry>();
export function cutBlock(seed:number,slate=false,slab=false){
  const key=(slate?'tile':slab?'slab':'ashlar')+(seed&15);
  const cached=tools.get(key);
  if(cached)return cached;
  const v:number[]=[];
  const rand=(j:number)=>hash2(seed&15,j,728);
  const cut=(i:number)=>(slate?.017:slab?.027:.074)+rand(i)*(slate?.087:slab?.055:.131);
  const corners=!slab&&!slate?quarryPlan(seed):[[-.5,-.5+cut(0)],[-.5+cut(1),-.5],[.5-cut(2),-.5],[.5,-.5+cut(3)],
    [.5,.5-cut(4)],[.5-cut(5),.5],[-.5+cut(6),.5],[-.5,.5-cut(7)]];
  const ring=(h:number,k:number)=>corners.map(([x,z],i)=>[x*k,h+(rand(i+13)-.5)*(slate?.074:h===.5?0:.039),z*k]);
  const bottom=ring(-.5,slate?.87:.946),body=ring(slate?.5:.287,1),top=slate?body:ring(.5,slab?.929:.814);
  if(slate){
    // A kicked-up head and chipped rain edge.
    top[3][1]-=.22;top[4][1]-=.16;top[5][0]-=.042;
    top[0][1]+=.14;top[7][1]+=.13;
  }
  if(!slate){
    const corner=4+(seed&3);
    for(let j=0;j<8;j++){
      top[j][0]*=slab?.982+rand(j+40)*.018:.9+rand(j+40)*.16;
      body[j][1]-=j===corner?.21:rand(j+24)*.069;
      body[j][2]*=slab?.979+rand(j+32)*.021:.922+rand(j+32)*.078;
    }
    top[corner][2]*=slab?.894:.72;
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    for(const [a,b] of slate?[[bottom,top]]:[[bottom,body],[body,top]])
      v.push(...a[i],...b[i],...a[j],...a[j],...b[i],...b[j]);
    if(i>0&&i<7){
      v.push(...top[0],...top[j],...top[i]);
      // Both variants sit on a solid backing or a mortar bed.
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.computeVertexNormals();
  tools.set(key,g);
  return g;
}

export const finish={timber:0,end:1,planks:2,iron:3,brass:4,steel:5,stone:6,slate:7,plaster:8,leather:9,cloth:10,roof:11,plain:12,copper:13,ceramic:14,leaf:15};
type Paint=number|T.Color;

// Keep the existing world shader, lighting field, grading and ink pass.
// Density tiers are cumulative index ranges, in the same units as adjustDetail.
export class Architecture extends GeoAcc{
  constructor(private readonly artisan=false,private readonly forge=false){super();}
  // Project bespoke reliefs and cloth through the artisan sheet.
  paint(first:number,cell:number,project:(x:number,y:number,z:number)=>[number,number]){
    this.gaps();
    for(let i=first;i<this.cursor;i++){
      const [u,v]=project(this.pos[i*3],this.pos[i*3+1],this.pos[i*3+2]);
      this.swatch(i,cell,u,v);
    }
  }
  private swatch(i:number,cell:number,u:number,v:number){
    const inset=(t:number)=>.5+Math.max(-.5,Math.min(.5,t))*.816;
    this.trim[2*i]=(cell%4+inset(u))/4;
    this.trim[2*i+1]=(2-Math.floor(cell/4)+inset(v))/3;
  }
  // Local baked lighting profiles can supply one indirect coefficient per vertex.
  indirect(profile:(x:number,y:number,z:number)=>number){
    for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2]);
  }
  private bounce:number[]=[];
  private tex:number[]=[];
  private trim:number[]=[];
  private bands:number[][]=[[],[],[]];
  private cursor=0;
  private gaps(){
    // Embroidery and weapon models write straight into the accumulator.
    while(this.cursor<this.vertexCount){
      this.bands[1].push(this.cursor++);
      this.tex.push(0,0);
      this.trim.push(0,0);
    }
  }
  // Keep a whole local assembly in one detail tier, including direct loft vertices.
  tierSince(first:number,level:0|1|2){
    this.gaps();
    for(const band of this.bands){
      while(band.length&&band[band.length-1]>=first)band.pop();
    }
    for(let i=first;i<this.cursor;i++)this.bands[level].push(i);
  }
  // Project through every embroidered layer so the same pleat crosses the crest.
  banner(start:number,x:number,y:number,s:number){
    this.gaps();
    for(let i=start;i<this.cursor;i+=3){
      if([i,i+1,i+2].some(j=>this.pos[j*3+1]>y-.012*s))continue;
      for(let j=i;j<i+3;j++){
        this.tex[2*j]=(1.5+.78*(this.pos[j*3]-x)/s)/2;
        this.tex[2*j+1]=(.918-.598*(y-this.pos[j*3+1])/s)/2;
      }
    }
  }
  part(geo:T.BufferGeometry,x:number,y:number,z:number,l:number,h:number,d:number,c:Paint,
       rx:number,rz:number,style:number,level?:number){
    this.gaps();
    const dims=[l,h,d],wide=Math.max(...dims),thin=Math.min(...dims);
    const breadth=l+h+d-wide-thin;
    const band=level??(wide<.47||breadth<.097?2:wide<1.68||breadth<.235?1:0);
    const shape=geo===UNIT.box && thin>.115 && breadth>.203 && wide>.41 && (z>-.95||wide>1.55) && style!==finish.roof && style!==finish.plain
      ?dressedBlockGeometry:geo;
    if(this.forge&&typeof c==='number'){
      // Atlas addressing is separate from the alloy tint. Preserve paint,
      // paper, heraldry and the ink recesses at their authored colours.
      if(style===finish.iron&&c!==inkTone)c=0x414849;
      else if(style===finish.steel){
        if(c===0xa4a3a4)c=0x798790;
        else if(c===inkTone)c=0x252c31;
        else if(c===0x414849||c===0x4a5157)c=c===0x414849?0x41494d:0x4b545a;
        else if(c===0x373442||c===0x494653)c=0x394348;
        else c=c===0x595465?0x565e62:0x495258;
      }else if(style===finish.brass)c=c===0xe1a14b?0xc5a169:c===0xb4a379?0xb1a178:0x9b774a;
      else if(style===finish.copper)c=0x886245;
      else if(style===finish.timber||style===finish.planks){
        if(c===0x856044||c===0x71392b||c===0x60392b)c=0x805637;
        else if(c===0x544035||c===0x4a2b27||c===0x4d2c24)c=0x59402c;
      }
    }
    super.prim(shape,x,y,z,l,h,d,c,rx,0,rz,.18);
    const pos=shape.attributes.position,n=shape.attributes.normal;
    const major=dims.indexOf(wide);
    const seed=hash2(Math.round(71*x+33*z),Math.round(y*53),149);
    for(let i=0;i<pos.count;i++){
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
      const axis=nx>ny&&nx>nz?0:ny>nz?1:2;
      let u=(axis+1)%3,v=(axis+2)%3;
      if(dims[v]>dims[u])[u,v]=[v,u];
      const metal=style===finish.copper||style===finish.iron||style===finish.steel||style===finish.brass;
      const stone=style===finish.stone||style===finish.slate||style===finish.roof||style===finish.plaster;
      const cloth=style===finish.cloth;
      // Inset each quadrant for filtering. Vary the crop on long timber so
      // the single knot does not stamp the same location across the facade.
      let pu=pos.getComponent(i,u),pv=pos.getComponent(i,v);
      if(cloth && u===1)[pu,pv]=[pv,pu];
      if(style===finish.timber && (seed<.48||major===axis))pu=pu*.69-.121;
      if(style===finish.plain)this.tex.push(0,0);
      else this.tex.push((stone||cloth?.75:.25)+pu*.411*(seed<.5?-1:1),
        (metal||cloth?.25:.75)+pv*.411*(seed<.31?-1:1));
      // Keep each strip inside its painted borders. Front bevels use the
      // same projection as the face, so the grain crosses the chamfer.
      const timber=style===finish.timber && wide>1.12 && major!==2 && (breadth>.18||l>2);
      const trimBand=style===finish.slate?3:style===finish.brass?1:style===finish.iron&&c!==inkTone?2:timber?0:-1;
      const visible=trimBand===3?ny>.27||nz>.54:nz>.33;
      if(this.artisan){
        // Row order matches tools/ironwild-paint.mjs. Keep glass and freehand accents unpainted.
        const cell=[c===0x856044?1:0,0,1,6,4,6,3,3,7,9,8,2,-1,5,10,11][style];
        if(cell<0||wide<.165)this.trim.push(0,0);
        else this.swatch(this.cursor,cell,pu,pv);
      }else if(trimBand>=0 && visible && z>-2.8 && wide>.23 && breadth>.067){
        const along=major===1&&timber?1:0;
        const a=pos.getComponent(i,along),b=pos.getComponent(i,trimBand===3&&ny>nz?2:1-along);
        const extent=timber?.84:trimBand===3?.26:.47;
        const center=.5+(seed-.5)*(.94-extent);
        this.trim.push(center+Math.max(-.5,Math.min(.5,a))*extent*(seed>.51?1:-1),
          (.5+3-trimBand+Math.max(-.5,Math.min(.5,b))*.926)/4);
      }else this.trim.push(0,0);
      const edge=Math.max(nx,ny,nz)<.998;
      const wood=style===finish.timber||style===finish.planks;
      let k=style===finish.plain?1:(.88+seed*.25)*(edge?1.51:1);
      if(this.forge){
        // One value ramp per cut face. Avoid a bright diagonal wherever
        // two normals happen to fall on opposite sides of the edge test.
        const bevel=1-Math.max(nx,ny,nz);
        k=(.94+seed*.115)*(1+Math.min(1,bevel*6)*(metal?.31:.185));
        if(style===finish.roof){
          const run=pos.getX(i)*(rz<0?1:-1);
          k*=ny>.56?(run<-.26?.48:run>.33?1.18:.92):.55;
        }
      }
      if(this.artisan&&style===finish.roof){
        // The uphill end tucks under its neighbour. Keep the tail rim warm
        // and the exposed end grain dark even outside the sun shadow cascade.
        const run=pos.getX(i)*(rz<0?1:-1);
        k*=ny>.57?(run<-.27?.34:run>.35?1.32:.92):ny<.27?.36:.59;
      }
      // Split the local color ramps into a warm sun side and cool ink side.
      const light=pos.getY(i)+.5;
      if(wood&&!this.forge){
        this.col[3*this.cursor]*=.94+.3*light;
        this.col[3*this.cursor+1]*=1.07+.41*light;
        this.col[3*this.cursor+2]*=1.32-.25*light;
      }
      for(let j=0;j<3;j++)this.col[3*this.cursor+j]*=k;
      this.bands[band].push(this.cursor++);
    }
  }
  // Project the woven cloth quadrant over a finished local assembly.
  weave(first:number,x:number,y:number){
    this.gaps();
    for(let i=first;i<this.cursor;i++){
      this.tex[i*2]=.754+.202*Math.sin((this.pos[i*3]-x)*2.537);
      this.tex[i*2+1]=.039+.404*Math.min(1,Math.max(0,(this.pos[i*3+1]-y)/1.72));
    }
  }
  // Bake near-field shade in shop coordinates, before rotation. Leave glass
  // and coals alone so their emissive thresholds survive the color pass.
  occlude(quarters:boolean|'atelier'|'foundry'|'garage'=false){
    const fall=(d:number,r:number)=>Math.max(0,1-Math.abs(d)/r);
    for(let i=0;i<this.pos.length;i+=3){

      const x=Math.abs(this.pos[i]),y=this.pos[i+1],z=this.pos[i+2];
      if(quarters==='garage'){
        const bay=fall(z,6)*fall(y-3,4),wall=fall(z+4.6,2.3);
        const lamp=fall(x-4.55,2.7)*(fall(z-4.82,2.6)*fall(y-4,2.7)+wall*fall(y-2,2.9));
        const seat=fall(y,.32)*Math.max(fall(x-6.6,1),fall(x-3,1)*fall(z-5,1),fall(z+4.6,1));
        const shade=(1-.43*seat)*(1-.28*fall(y-5,1)*fall(x-6,1.8));
        this.bounce.push(this.col[i]>1.24?1.24:.12+.31*bay+.25*wall+.57*lamp+.28*fall(y-5.6,1.4));
        if(this.col[i]<=1.24)for(let j=0;j<3;j++)this.col[i+j]*=shade*(1+lamp*[.61,.24,.03][j]);
        continue;
      }
      if(quarters==='foundry'&&this.forge){
        const rear=fall(z+2.68,1.265),plinth=fall(x-3.62,1.18)*fall(Math.abs(z)-3.28,1.24);
        const wall=rear*fall(y-4.88,4.421),vent=fall(z+2.18,1.334)*fall(y-1.25,1.536)*fall(x,2.94);
        const eave=fall(y-8.05,1.25)*fall(z-3.71,1.462);
        const collar=fall(y-1.113,.37)+fall(y-2.812,.49)+fall(y-5.869,.54)+fall(y-7.027,.469);
        const lamp=fall(x-2.78,1.672)*fall(y-5.38,1.676)*fall(z-2.93,1.561);
        const work=fall(this.pos[i]+2.863,1.36)*fall(y-1.53,1.238)*fall(z-4,1.14);
        const pool=fall(x-7.15,3.32)*fall(Math.abs(z)-6.19,1.172);
        const radial=Math.hypot(x,z),ground=fall(y,.42);
        const under=ground*(.43*fall(radial-2.851,.418)+.29*fall(Math.abs(x-7.15)-2.74,.482));
        const surface=this.tex[i/3*2],v=this.tex[i/3*2+1],mapped=surface>.01;
        const steel=mapped&&surface<.5&&v<.5,slate=mapped&&surface>.5&&v>.5&&y>8.5;
        const lantern=fall(Math.abs(this.pos[i]-7.15)-2.79,.882)*fall(y-2.742,1.074)*fall(Math.abs(z)-6.219,.898);
        const warm=vent*.32+lamp*.343+work*.338+pool*.079+lantern*.35;
        const lit=this.col[i]>1.24;
        this.bounce.push(lit?0:.147+.136*rear+.114*plinth+.065*eave+warm);
        if(!lit){
          const rim=ground*fall(radial-2.46,.179),socket=ground*fall(Math.abs(this.pos[i]-7.15)-2.245,.249);
          const shade=(1-.225*rim)*(1-.233*socket)*(1-.39*wall)*(1-.321*eave)*(1-.42*collar*plinth)*(1-under)*(1-.195*ground);
          const yellow=this.col[i]>this.col[i+1]*1.5&&this.col[i+1]>this.col[i+2]*1.6;
          const accent=yellow?(wall>.17?.605:.96):1;
          this.col[i]*=shade*accent*(steel&&!yellow?.919:.982)+warm;
          this.col[i+1]*=shade*(slate?.991:yellow?.903:1.006)+.394*warm;
          this.col[i+2]*=shade*(slate?.814:steel?.96:.918)+.046*warm;
        }
        continue;
      }
      if(quarters==='foundry'){
        const back=fall(z+2.72,1.76),hearth=back*fall(y-1.25,2.52)*fall(x,3.42);
        const socket=fall(x-3.62,.91)*fall(Math.abs(z)-3.12,.88);
        const eave=fall(y-8.48,.86)*fall(Math.abs(z)-3.17,1.36);
        this.bounce.push(this.col[i]>1.24?0:.112+.29*back+.42*hearth+.159*socket);
        if(this.col[i]<=1.24){
          const shade=(1-.32*fall(y,.3))*(1-.26*eave)*(1-.29*socket*fall(y-1.12,.38));
          for(let j=0;j<3;j++)this.col[i+j]*=shade;
        }
        continue;
      }
      const room=Math.min(1,Math.max(0,-z+.33))*Math.min(1,Math.max(0,z+9.55))
        *Math.min(1,Math.max(0,(4.94-x)*3))*Math.min(1,Math.max(0,(3.83-y)*5));
      const lantern=fall(x-1.37,2.1)*fall(z+4.34,quarters?6:3.8)*fall(y-2.89,2.22);
      const fire=quarters?0:fall(this.pos[i]+(this.artisan?-3.087:3.28),2.3)*fall(z+6.59,2.55);
      const crest=this.artisan&&z>-.75&&y>4.52&&y<7.19&&x<2.89;
      const cutStone=this.artisan&&y<1.186&&x>3.15&&z>-.74;
      const spill=cutStone?.066+.141*Math.max(0,this.nor[i+1]):crest?(x<1.71?.663:.516):this.artisan&&z>0&&y>2.25&&y<3.77?.426:this.artisan&&z>.21&&y>=3.77?.157:0;
      this.bounce.push(spill+(this.col[i]>1.24?0:room*((this.artisan?.287:.334)+.43*fall(y-3.37,1.13)+.18*lantern+.17*fire)));
      if(this.col[i]>1.24)continue;
      const floor=fall(y,.51),sides=fall(x-4.62,.63),rear=fall(z+9.12,.68);
      const overhead=fall(y-3.58,.68)*Math.min(1,Math.max(0,1-z));
      const joint=fall(x-2.71,.41)*fall(z,.65)*fall(y-3.26,.48);
      const sill=fall(y-4.99,.21)*fall(x-1.77,.5)*fall(z-.51,.24);
      const eaves=fall(y-(quarters?7.06-x*.54:this.artisan?7.91-1.012*x+.059*x*x:7.24-x*.772),.59)*fall(z-.55,1.21);
      const reveal=fall(y-3.41,.67)*fall(z+.21,1.39);
      const footing=fall(y,.27)*fall(x-(this.artisan?3.817:2.77),.86)*fall(z-(this.artisan?.91:.36),1.06);
      const k=(1-(this.artisan?.69:.39)*eaves)*(1-.23*reveal)*(1-.39*footing)*(1-floor*(.22+.18*Math.max(sides,rear)))*(1-.19*overhead)*
        (1-.25*joint)*(1-.16*rear)*(1-.32*sill)*(1-.25*sides*rear);
      // Local contact shadows under bunk frames and the canvas. Preserve
      // glass and keep the center aisle open to the light from the street.
      const beds=fall(x-3.42,1.65)*Math.max(fall(z+3.12,1.05),fall(z+5.56,1.05));
      const shade=quarters==='atelier'?
        (1-.34*room)*(1-.42*fall(y-3.495,.94)*fall(z+2.276,2.6))*
        (1-.38*fall(y-6.58,.648)*fall(z+2.87,1.358))*(1-.28*fall(y-.207,.391))*
        (1-.24*fall(x-3.36,1.67)*fall(z+1.769,1.413)):quarters?(1-.39*beds)*(1-.32*room)*(1-.33*fall(z+.64,.65)*fall(y-2.96,1.29))
        *(1-.24*fall(y-.32,.35))*(1-.25*fall(x-3.661,1.443)*fall(z+.58,.846)):1;
      this.col[i]*=k*shade;this.col[i+1]*=k*shade;this.col[i+2]*=k*shade;
    }
  }
  mesh(garage=false){
    this.gaps();
    // Adjacent triangles of a quad can share corners. Keep hard normal,
    // pigment, embroidery and UV seams split. Compact in a single forward pass.
    const g=new T.BufferGeometry(),tags=streetTags.get(this);
    const ids=new Uint32Array(this.vertexCount);
    const bounce:number[]=[],trim16:number[]=[];
    const motion:number[]=[],p:number[]=[],n:number[]=[],c:number[]=[],uv16:number[]=[];
    const equal=(a:number[],i:number,j:number)=>a[i]===a[j]&&a[i+1]===a[j+1]&&a[i+2]===a[j+2];
    for(let i=0;i<this.vertexCount;i++){
      let same=-1;
      for(let j=i-1;j>=Math.max(0,i-6);j--){
        if(this.trim[2*i]===this.trim[2*j]&&this.trim[2*i+1]===this.trim[2*j+1]&&this.bounce[i]===this.bounce[j]&&equal(this.pos,i*3,j*3)&&equal(this.nor,i*3,j*3)&&equal(this.col,i*3,j*3)&&
           this.tex[2*i]===this.tex[2*j]&&this.tex[2*i+1]===this.tex[2*j+1]&&tags?.[i]===tags?.[j]){
          same=j;break;
        }
      }
      if(same>=0){ids[i]=ids[same];continue;}
      ids[i]=motion.length;
      bounce.push(this.bounce[i]);
      motion.push(tags?.[i]??0);
      trim16.push(Math.round(this.trim[2*i]*65535),Math.round(this.trim[2*i+1]*65535));
      uv16.push(Math.round(this.tex[i*2]*65535),Math.round(this.tex[i*2+1]*65535));
      for(let j=3*i;j<3*i+3;j++){p.push(this.pos[j]);n.push(this.nor[j]);c.push(this.col[j]);}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setAttribute('trimUV',new T.Uint16BufferAttribute(trim16,2,true));
    g.setAttribute('uv',new T.Uint16BufferAttribute(uv16,2,true));
    g.setAttribute('workshopLight',new T.Float32BufferAttribute(bounce,1));
    g.setAttribute('streetDetail',new T.Float32BufferAttribute(motion,1));
    const index=motion.length>65535?new Uint32Array(ids.length):new Uint16Array(ids.length);
    let count=0;
    g.userData.ranges=this.bands.map(indices=>{
      for(const i of indices)index[count++]=ids[i];
      return count;
    });
    g.setIndex(new T.BufferAttribute(index,1));
    g.computeBoundingBox();g.computeBoundingSphere();
    // Server-side collision and ray tests build the same vertices without a DOM.
    const material=typeof document==='undefined'?worldMat:illustrated(this.artisan,garage,this.forge);
    const mesh=new DistrictMesh(g,material);
    mesh.name='Ironwild Architecture';
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
}
