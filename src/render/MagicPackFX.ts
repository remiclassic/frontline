import * as T from 'three/webgpu';
import catalog from './MagicPackCatalog.json';
import { MagicShapes, magicForm, type MagicForm } from './MagicShapes';
import { PowerArt } from './PowerArt';

export const magicCatalog = catalog;
export const magicUses:Record<string,string> = {
  'AoE effects':'Power casts and encounter impacts',
  'Character auras':'Support powers and Warcamp celebrations',
  Environment:'Travel arrivals and resource sites',
  'Hits and explosions':'Confirmed impacts',
  'Magic circles':'Healing, wards and cast markers',
  'Magic shields':'Protective powers',
  Portals:'Travel and recall',
  'Slash effects':'Melee and elemental sweeps',
  'Smoke effects':'Smoke, dust and impact residue',
  Sparks:'Impact sparks, craft and celebration accents',
};

const palette:Record<string,number> = {
  blue:0x52c8ff, green:0x56ffa2, orange:0xffa13d, pink:0xff80bb, purple:0xcb85ff, red:0xff5542,
  yellow:0xffd969, white:0xf4f8ff, snow:0xa6e9ff, freeze:0x73d8ff, electro:0x79cbff,
  lightning:0x9e9aff, healing:0x71ffc9, holy:0xffdf91, love:0xff8cb6, stone:0xcba47f,
  stones:0xcba47f, smoke:0x9ba9bb, dust:0xbda088, buff:0xffd475, debuff:0xba7cff,
  meteors:0xff8649, laser:0x53dcff, ground:0xffba78,
};
type Motion = 'flare'|'wave'|'rise'|'drift'|'orbit'|'sweep'|'fall'|'advance';
type Layer = {
  map:string; size:number; count?:number; spread?:number; motion:Motion;
  ground?:boolean; alpha?:number; normal?:boolean; color?:number; offset?:number; elevation?:number;
};

function design(name:string,family:string):Layer[] {
  const has=(word:string)=>name.toLowerCase().includes(word);
  const wave:Layer={map:'ring',size:1.48,motion:'wave',ground:true};
  const sparks:Layer={map:'spark',size:.16,count:7,spread:.9,motion:'rise'};
  const flash:Layer={map:has('explosion')?'burst':'flash',size:.78,motion:'flare',color:0xffeec2,alpha:.62};
  const smoke:Layer={map:has('puff')?'cloud':'smoke',size:.72,count:has('loop')?5:3,
    spread:has('hemisphere')?.95:.48,motion:has('vortex')?'orbit':'drift',normal:true,alpha:.37,offset:.07};
  const symbol=has('love')?'heart':has('snow')?'snow':has('electro')||has('lightning')?'bolt':
    has('crystal')?'crystal':has('stone')?'stone':'star';
  switch(family){
    case 'Portals':
      return [{map:'glow',size:1.92,motion:'flare',alpha:.55,elevation:.76},
        {map:'rune',size:1.54,motion:'sweep',alpha:.48,elevation:.76},
        {map:'ring',size:1.86,motion:'wave',alpha:.36,offset:.14,elevation:.76},
        {...sparks,count:8,spread:.73,motion:'orbit'}];
    case 'Magic circles':
      return [{...wave, map:has('freeze')?'tech':has('2')?'sigil':'rune',motion:'sweep'},
        {...wave,size:1.82,alpha:.58},{...sparks,map:has('freeze')?'snow':'spark',spread:.54}];
    case 'Magic shields':
      return [{map:'ring',size:1.55,motion:'sweep',alpha:.39,elevation:.66},
        {map:'tech',size:1.28,motion:'wave',alpha:.34,elevation:.66},
        {map:'glow',size:1.7,motion:'flare',alpha:.36,elevation:.66},{...sparks,spread:.74,motion:'orbit'}];
    case 'Character auras':
      return [{...wave,size:1.26,map:has('debuff')?'sigil':has('plexus')?'tech':'ring'},
        {map:'glow',size:1.24,motion:'flare',alpha:.43},
        {...sparks,map:has('healing')?'spark':symbol,count:8,size:.23,
          spread:has('star')?.78:.57,motion:has('buff')?'rise':'orbit'}];
    case 'Environment':
      return has('teleport')
        ? [{...wave,size:1.65},{map:'trail',size:1.5,motion:'rise'},flash]
        : [{map:'crystal',size:.65,count:3,spread:.37,motion:'orbit'},
          {map:'glow',size:1.25,motion:'flare',alpha:.46},{...sparks,spread:.49}];
    case 'Slash effects':
      return [{map:symbol==='star'?'slash':symbol,size:1.46,motion:'sweep',alpha:.50},
        {map:'slash',size:1.68,motion:'wave',alpha:.26,offset:.12}, {...sparks,spread:.72,offset:.19}];
    case 'Smoke effects':
      return [{...smoke,spread:has('ground')?.78:smoke.spread,ground:has('ground')},
        {...smoke,count:2,spread:.37,size:1.03,alpha:.25}];
    case 'Sparks':
      return [{...sparks,count:has('explode')?11:6,spread:has('explode')?1.24:.58,
        motion:has('explode')?'wave':has('flashing')?'orbit':'rise'},
        {...flash,size:has('flashing')?.52:.27,alpha:.7}];
    case 'Hits and explosions':
      return [flash,{map:symbol,size:.30,count:has('explosion')?8:5,spread:.72,motion:'rise'},
        {...wave,ground:false,size:has('explosion')?1.55:.88},
        ...(has('explosion')||has('stone')?[smoke]:[])];
    default:
      if(has('slash'))return [{...wave,size:1.8},{map:'slash',size:1.75,count:2,spread:.11,motion:'sweep'},sparks];
      if(has('crystal')||has('meteor')||has('snow')){
        const alternate=has('crossfade 2');
        return [wave,{map:has('meteor')?'stone':symbol,size:alternate?.43:.34,count:alternate?5:7,spread:.83,
          motion:has('front')?'advance':has('crossfade')||has('meteor')?'fall':'rise',
          color:alternate?0x69ddff:has('crystal')?0x82ffac:undefined,offset:alternate?.16:0},flash];
      }
      if(has('laser')||has('plexus'))
        return [wave,{map:has('laser')?'bolt':'tech',size:.77,count:5,spread:.61,motion:has('laser')?'fall':'orbit'},flash];
      return [flash,{...wave,size:1.95}, {...wave,map:'crack',motion:'flare',size:1.45,alpha:.66},
        {...sparks,count:9,spread:1.15},smoke];
  }
}

const byName=new Map(catalog.map(({name,family})=>[name,{
  layers:design(name,family), form:magicForm(name,family),
  tint:name.toLowerCase().split(' ').map(word=>palette[word]).find(Boolean)??0xffbd70,
  life:family==='Smoke effects'?1.9:family==='Portals'||family==='Character auras'?1.42:
    family==='Sparks'||family==='Slash effects'?.64:1.02,
}]));
const plane=new T.PlaneGeometry(1,1);
const textures=new Map<string,T.Texture>();
function texture(key:string){
  let map=textures.get(key);
  if(!map){
    map=new T.TextureLoader().load(import.meta.env.BASE_URL+'magic-fx/'+key+'.webp');
    map.colorSpace=T.SRGBColorSpace;
    textures.set(key,map);
  }
  return map;
}

type Quad=T.Sprite|T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
type Flash={
  origin:T.Vector3; age:number; life:number; scale:number; strength:number;
  tint:number; form:MagicForm; reduced:boolean;
  quads:{node:Quad; layer:Layer; index:number}[];
};

/** The imported textures are shared. Each world owns a bounded set of transient layers. */
export class MagicPackFX {
  private root=new T.Group();
  private active:Flash[]=[];
  private spare:Quad[]=[];
  private readonly art:PowerArt;
  private readonly shapes:MagicShapes;
  constructor(parent:T.Scene,private limit=12){
    this.root.name='Hovl Studio magic effects';
    parent.add(this.root);
    this.art=new PowerArt(parent,'Magic effect geometry',limit===1?300:1600,limit===1?32:144);
    this.shapes=new MagicShapes(this.art);
  }
  play(name:string,x:number,y:number,z:number,scale=1,reduced=false,strength=1){
    const preset=byName.get(name);
    if(!preset||typeof document==='undefined'||typeof document.createElementNS!=='function')return;
    if(this.active.length>=this.limit)this.release(this.active.shift()!);
    const effect:Flash={origin:new T.Vector3(x,y,z),age:0,life:reduced?.42:preset.life,
      scale,strength,tint:preset.tint,form:preset.form,reduced,quads:[]};
    for(const layer of reduced?preset.layers.slice(0,1):preset.layers){
      const groupSize=reduced?1:layer.count??1;
      for(let index=0;index<groupSize;index++){
        const spareIndex=this.spare.findIndex(node=>(node instanceof T.Mesh)===Boolean(layer.ground));
        const node=spareIndex>=0?this.spare.splice(spareIndex,1)[0]:layer.ground
          ? new T.Mesh(plane,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}))
          : new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
        const mat=node.material;
        const map=texture(layer.map);
        if(mat.map!==map){mat.map=map;mat.needsUpdate=true;}
        mat.blending=layer.normal?T.NormalBlending:T.AdditiveBlending;
        mat.color.setHex(layer.color??preset.tint);
        if(node instanceof T.Mesh)node.rotation.x=-Math.PI/2;
        this.root.add(node);
        effect.quads.push({node,layer:reduced?{...layer,motion:'flare',spread:0}:layer,index});
      }
    }
    this.active.push(effect);
    this.draw(effect,false);
  }
  update(dt:number,camera:T.Camera){
    this.art.begin(camera);
    for(let i=this.active.length-1;i>=0;i--){
      const effect=this.active[i];
      effect.age+=dt;
      if(effect.age>=effect.life){
        this.release(effect);
        this.active.splice(i,1);
      }else this.draw(effect);
    }
    this.art.finish();
  }
  /** Sample the active preview without expiring it, including when scrubbing backwards. */
  sample(time:number,camera:T.Camera,normalized=false){
    this.art.begin(camera);
    for(const effect of this.active){
      effect.age=Math.min(normalized?time*effect.life:time,effect.life);
      this.draw(effect);
    }
    this.art.finish();
  }
  private draw(effect:Flash,geometry=true){
    const t=effect.age/effect.life;
    const {origin,scale,strength}=effect;
    if(geometry&&!effect.reduced)this.shapes.draw(effect.form,origin,scale,t,effect.tint,strength);
    for(const {node,layer,index} of effect.quads){
      const delay=(layer.offset??0)+index%4*.055;
      const f=Math.max(0,(t-delay)/(1-delay));
      const angle=index*2.39996+f*(layer.motion==='orbit'?4.5:.35);
      const spread=(layer.spread??0)*scale;
      const burst=1-(1-f)**3;
      const radial=layer.motion==='orbit'?(.45+.48*f):layer.motion==='wave'?burst:
        layer.motion==='rise'?(.71*burst+.29*f):f;
      let y=0;
      if(layer.motion==='fall')y=1.3*(1-f);
      if(layer.motion==='rise')y=.82*f-.24*f*f;
      if(layer.motion==='orbit')y=.25+.53*f+.17*Math.sin(angle);
      if(layer.motion==='drift')y=.53*f;
      const x=layer.motion==='advance'?(index-3)*spread*.22:Math.cos(angle)*spread*radial;
      const z=layer.motion==='advance'?spread*(1.6*f-.65):Math.sin(angle)*spread*radial;
      node.position.set(origin.x+x,origin.y+(layer.ground?.042:y+(layer.elevation??0))*scale,origin.z+z);
      const growth=layer.motion==='wave'?(.25+.95*radial):layer.motion==='drift'?(.55+1.1*f):(.79+.32*f);
      const variation=layer.count ? .89+.10*(index%4) : 1;
      const size=layer.size*scale*growth*variation;
      node.scale.set(size,size*(layer.motion==='sweep'?1.03:1),1);
      const rotation=layer.motion==='sweep'?f*2.2:layer.motion==='orbit'||layer.motion==='fall'?angle:
        layer.motion==='drift'?index*1.8+f*(index%2?.75:-.75):0;
      if(node instanceof T.Sprite)node.material.rotation=rotation;
      else node.rotation.z=rotation;
      const attack=layer.motion==='flare'?1:Math.min(1,f/(layer.normal?.23:.085));
      const fade=layer.motion==='flare'?(1-f)**5:attack*(1-f)**(layer.normal?1.7:1.12);
      node.material.opacity=t<delay?0:strength*(layer.alpha??.88)*fade;
    }
  }
  private release(effect:Flash){
    for(const {node} of effect.quads){
      node.removeFromParent();
      if(this.spare.length<192)this.spare.push(node);
      else node.material.dispose();
    }
  }
  clear(){
    for(const effect of this.active)this.release(effect);
    this.active.length=0;
    this.art.clear();
  }
  dispose(){
    this.clear();
    for(const node of this.spare)node.material.dispose();
    this.spare.length=0;
    this.art.dispose();
    this.root.removeFromParent();
  }
}
