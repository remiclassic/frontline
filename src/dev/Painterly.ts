import * as T from 'three/webgpu';
import {source88,maps,islands,loadChannel,resizeChannel,type Channel} from './fox87/Atlas';
import {normalMap,vec2,texture,attribute, diffuseColor, float, mix, normalView, normalWorld, positionLocal, positionViewDirection, smoothstep, uniform, vec3} from 'three/tsl';
import {living} from '../render/LivingWorld';
import {foxStreams,foxParts,expressiveFox,sculptedCloth,draped,tailored} from './FoxParts';
import {sculpt} from './FoxSculpt';
import {heroGeometry,Speech} from './FoxHero';
import {portrait} from './FoxPortrait';
import {mapGarment,paintMap,paintURL,uvGuide} from './FoxAtlas';
import {FoxBrush} from './FoxBrush';

export const editions = {
  'ink-v89-a':'V8.9A · Organic Anatomy','ink-v89-b':'V8.9B · Painterly Balance','ink-v89':'V8.9C · Ironwild Hero',
  'ink-v88-a':'V8.8A · Clean Adventure','ink-v88-b':'V8.8B · Painterly Hero','ink-v88':'V8.8C · Ironwild Master',
  'ink-v87-a':'V8.7A · Painted','ink-v87-b':'V8.7B · Sculpt & relief','ink-v87':'V8.7C · Hybrid fox',
  'ink-v86':'Ink V8.6 · Painted Atlas',
  'ink-v85-a':'V8.5A · Painterly Materials','ink-v85-b':'V8.5B · Organic Refinement','ink-v85':'Ink V8.5C · Optimized Reference Hero',
  'ink-v84-a':'V8.4A · Sculpted Uniform','ink-v84-b':'V8.4B · Painterly Craftsmanship','ink-v84':'Ink V8.4C · Reference Hero',
  'ink-v83-a':'V8.3A · Sculpted Geometry','ink-v83-b':'V8.3B · Painterly Hero','ink-v83':'Ink V8.3C · Premium Hero',
  'ink-v82':'Ink V8.2 — Sculpted Fox',
  'ink-v81':'Ink V8.1 — Heroic Fox','ink-v81-a':'V8.1-A · Expressive Head',
  'ink-v81-b':'V8.1-B · Heroic Silhouette','ink-v81-c':'V8.1-C · Hand-Painted Materials',
  'ink-v81-d':'V8.1-D · Painterly Lighting','ink-v81-clean':'V8.1 · No outlines',
  'ink-v8-a':'V8-A · Tuning only','ink-v8-b':'V8-B · Normals and lighting',
  'ink-v8-c':'V8-C · Painterly materials','ink-v8-d':'V8-D · Heroic geometry',
  'ink-v8':'Ink V8 — Painterly Adventure','ink-v8-clean':'Ink V8 · No outlines'
};
export type Edition=keyof typeof editions;
export const isEdition=(s:unknown):s is Edition=>typeof s==='string'&&Object.hasOwn(editions,s);
export const fields={
  variation:['Paint variation',.75],fur:['Fur gradient',.8],wear:['Leather wear',.64],
  folds:['Fabric folds',.7],metal:['Metal glint',.83],line:['Colored ink',.82],
  face:['Facial softness',.72],bake:['Baked contacts',.8],smooth:['Smooth normals',1]
} as const;
type Field=keyof typeof fields;
export const diagnostics=['Beauty','Vertex normals','Base color','Lighting bands','Material masks','Ambient occlusion','Outline mask','Wireframe','Neutral clay','Smooth neutral','Painterly · no ink','V8.5 pigment only','V8.5 lighting only','V8.6 UV grid'];
type F=T.Node<'float'>;
type RGB=T.Node<'vec3'>;
function ironwildLeather(sweep:F,tooth:F,wear:F,strength:F){
  const chestnut=sweep.mul(.58).sin().mul(.5).add(.5);
  const walnut=mix(vec3(.87,.78,.8),vec3(1.16,.91,.79),chestnut);
  const burnish=wear.mul(strength).mul(.24);
  return walnut.mul(tooth.mul(1.52).add(1)).add(vec3(1,.63,.34).mul(burnish));
}
type Swap={mesh:T.Mesh; geometry:T.BufferGeometry;material:T.Material;part:string};
export class Painterly {
  earProfile=3;
  earCue='Auto';
  earClock=0;
  private earRest=new WeakMap<T.Mesh,T.Quaternion>();
  private response=new WeakMap<T.Mesh,{at:number,offset:T.Vector3}>();
  private targetEar=new T.Vector3();
  private poseEar(mesh:T.Mesh){
    const side=Math.sign(mesh.position.x),t=this.earClock,mode=this.earCue;
    const beat=Math.sin(t*(side>0?2.17:1.71)+side);
    const flick=Math.pow(Math.max(0,Math.cos(t*(side>0?2.8:2.1)+side)),24);
    const listen=mode==='Listen left'?side===1:mode==='Listen right'?side===-1:false;
    const alert=mode==='Alert'||mode==='Combat'||listen;
    let q=this.earRest.get(mesh);
    if(!q)this.earRest.set(mesh,q=new T.Quaternion());
    q.copy(mesh.quaternion);
    const target=this.targetEar.set(
      mode==='Sprint'?.37:mode==='Crouch'?.22:alert?-.11:.03*beat,
      side*(listen?.44:mode==='Dialogue'?.12*beat:.08*flick)+(mode==='Wind'?.14*Math.sin(t*4):0),
      side*((mode==='Relaxed'?-.14:mode==='Crouch'?-.24:alert?.09:0)+.045*flick));
    let state=this.response.get(mesh);
    if(!state)this.response.set(mesh,state={at:t,offset:target.clone()});
    // Frame-rate independent follow. Restore the bone after drawing so the
    // next pose always starts with the animation system's original rotation.
    state.offset.lerp(target,1-Math.exp(-15*Math.max(0,t-state.at)));
    state.at=t;
    mesh.rotation.x+=state.offset.x;
    mesh.rotation.y+=state.offset.y;
    mesh.rotation.z+=state.offset.z;
  }
  readonly quiet=uniform(0);
  readonly adventure=uniform(0);
  get hero89(){return !!this.edition?.startsWith('ink-v89');}
  get balance(){return this.hero89&&this.edition!=='ink-v89-a';}
  readonly patina=uniform(0);
  get refined(){return this.hero89||!!this.edition?.startsWith('ink-v88');}
  get bespoke(){return this.refined||!!this.edition?.startsWith('ink-v87');}
  get treatment(){return this.hero89?(this.edition==='ink-v89-a'?7:this.edition==='ink-v89-b'?8:9):this.refined?(this.edition==='ink-v88-a'?4:this.edition==='ink-v88-b'?5:6):this.edition==='ink-v87'?3:this.edition==='ink-v87-b'?2:Number(this.bespoke);}
  private banks:Partial<Record<Channel,T.Texture>>[]=[{},{},{}];
  private get channels(){return this.banks[this.balance?2:Number(this.refined)];}
  private textureSize=2048;
  private channel(k:Channel){return this.channels[k]??=loadChannel(k,()=>this.textureSize,this.refined,this.balance);}
  previewTier(level:number,size:number){
    this.geometryLevel=level;this.textureSize=size;
    for(const bank of this.banks)for(const t of Object.values(bank))resizeChannel(t,size);
  }
  saveMap(k:Channel){
    const image=this.channel(k).userData.master;
    if(!image)return;
    const c=document.createElement('canvas');c.width=c.height=2048;
    c.getContext('2d')!.drawImage(image,0,0);
    c.toBlob(blob=>{
      if(!blob)return;
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download=k+'.png';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    });
  }
  get atlas(){return this.bespoke||this.edition==='ink-v86';}
  private atlasMaps:T.Texture[]=[];
  readonly paintWeight=uniform(.86);
  guideRequested=false;
  async loadPaint(file?:File,k:Channel='pigment'){
    const bespoke=this.bespoke,t=bespoke?this.channel(k):this.atlasMaps[0];
    if(!t||!t.image)throw new Error('Wait for the atlas to load.');
    if(file&&file.type!=='image/png')throw new Error('Choose a PNG file.');
    const image=new Image();
    const url=file?URL.createObjectURL(file):this.refined?source88(k,this.balance):bespoke?maps[k]:paintURL;
    try{
      image.src=url;await image.decode();
      if(image.naturalWidth!==2048||image.naturalHeight!==2048)throw new Error('Use a 2048 × 2048 PNG.');
      if(bespoke){t.userData.master=image;resizeChannel(t,this.textureSize);}
      else {t.image=image;t.needsUpdate=true;}
    }finally{if(file)URL.revokeObjectURL(url);}
  }
  get surface(){return this.atlas|| !!this.edition?.startsWith("ink-v85");}
  get craft(){return this.surface|| !!this.edition?.startsWith("ink-v84");}
  get studio(){return this.craft|| !!this.edition?.startsWith('ink-v83');}
  get premium(){return this.studio||this.edition==='ink-v82';}
  get heroic(){return this.premium||!!this.edition?.startsWith('ink-v81');}
  geometryLevel=2;
  previewDistance=0;
  activeLevel=2;
  private lod=new WeakMap<T.Object3D,number>();
  private brushes=new WeakMap<T.Object3D,Map<number,FoxBrush>>();
  private jaws=new WeakMap<T.Mesh,WeakMap<T.BufferGeometry,Speech>>();
  readonly surfaceMix=uniform(0);
  readonly artisan=uniform(0);
  readonly bloom=uniform(0);
  readonly atelier=uniform(0);
  readonly colorPass=uniform(0);
  readonly lightPass=uniform(0);
  deformMs=0;
  inspect?: (roots:T.Object3D[])=>void;
  private chooseLevel(root:T.Object3D){
    if(this.geometryLevel>=0)return this.geometryLevel;
    const d=this.previewDistance||root.userData.foxPreviewDistance||root.getWorldPosition(this.worldPosition).distanceTo(living.eye.value);
    const breaks=this.studio?[27,10,4,1.7]:[32,13,6,2.5];
    let level=this.lod.get(root)??2;
    while(level<4&&d<breaks[level]*.92)level++;
    while(level>0&&d>breaks[level-1]*1.08)level--;
    level=Math.min(level,matchMedia('(pointer: coarse)').matches?2:4);
    this.lod.set(root,level);return level;
  }
  private worldPosition=new T.Vector3();
  private track(root:T.Object3D,geo:T.BufferGeometry){
    let streams=foxStreams.get(root);
    if(!streams)foxStreams.set(root,streams=new Set());
    streams.add(geo);
  }
  private speech(root:T.Object3D,mesh:T.Mesh,geo:T.BufferGeometry){
    let jaws=this.jaws.get(mesh);
    if(!jaws)this.jaws.set(mesh,jaws=new WeakMap());
    let jaw=jaws.get(geo);
    if(!jaw){jaw=new Speech(geo);jaws.set(geo,jaw);this.track(root,jaw.geo);}
    const gaze=geo.userData.brows&&mesh.children.find(o=>o.name==='Gaze');
    return jaw.update(mesh.morphTargetInfluences?.[0]??0,gaze?T.MathUtils.clamp((gaze.scale.y-1)*8,-1,1):0);
  }
  edition?:Edition;
  view=uniform(0);
  paint=uniform(0);
  controls=Object.fromEntries(Object.entries(fields).map(([k,[,v]])=>[k,uniform(Number(v))])) as Record<Field,ReturnType<typeof floatUniform>>;
  private materials=new WeakMap<T.Material,T.Material[]>();
  private geometry=new WeakMap<T.BufferGeometry,Map<string,T.BufferGeometry>>();
  private rigs=new WeakMap<T.Object3D,Swap[]>();
  private roots:T.Object3D[]=[];
  clearExpression(){for(const root of this.roots){expressiveFox.delete(root);for(const {mesh} of this.rigs.get(root)??[]){sculptedCloth.delete(mesh);draped.delete(mesh);tailored.delete(mesh);}}}
  private scene?:T.Scene;
  private lastScan=-Infinity;
  values(){return Object.fromEntries(Object.entries(this.controls).map(([k,u])=>[k,u.value]));}
  reset(data?:Record<string,unknown>){
    for(const k of Object.keys(fields) as Field[]){
      const v=data?.[k];
      this.controls[k].value=typeof v==='number'&&Number.isFinite(v)?T.MathUtils.clamp(v,0,1):fields[k][1];
    }
  }
  private prepare(root:T.Object3D){
    const parts=foxParts.get(root)!;
    const list:Swap[]=[];
    root.traverse(o=>{
      if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o.material.transparent||o.material.userData.celSurface!=='actor')return;
      const g=o.geometry;
      if(!g.hasAttribute('color')||!g.hasAttribute('normal')||!g.attributes.position.count)return;
      let p:T.Object3D|null=o;
      while(p&&!parts.has(p))p=p.parent;
      if(!p)return;
      const part=o.name==='Crown mantle'?'cape':parts.get(p)!;
      list.push({mesh:o,geometry:g,material:o.material,part});
    });
    this.rigs.set(root,list);return list;
  }
  draw(scene:T.Scene,draw:()=>void,player?:T.Object3D){
    const mode=this.edition;
    if(!mode||(mode==='ink-v8-a'&&!this.view.value))return draw();
    const next=this.heroic,hero=next||mode==='ink-v8-d'||mode==='ink-v8'||mode==='ink-v8-clean';
    const color=next&&mode!=='ink-v81-a'&&mode!=='ink-v81-b';
    const studio=this.studio,painted=studio&&mode!=='ink-v83-a'&&mode!=='ink-v84-a';
    const cut=this.surface?(mode==='ink-v85-a'?0:mode==='ink-v85-b'?1:2):0;
    this.quiet.value=Number(this.refined);
    this.patina.value=Number(this.balance);
    this.adventure.value=this.treatment===4?1:this.treatment===5?0:.58;
    this.surfaceMix.value=Number(this.surface);
    this.artisan.value=this.craft&&painted?1:0;
    this.bloom.value=painted?(this.surface?1:mode==='ink-v84'?1:mode==='ink-v83'?1:.82):0;
    this.atelier.value=Number(this.premium);
    this.colorPass.value=this.premium?.86:Number(color);
    this.lightPass.value=painted?.25:this.premium?.78:Number(color&&mode!=='ink-v81-c');
    this.deformMs=0;
    const smooth=mode!=='ink-v8-a'&&this.controls.smooth.value>.5;
    this.paint.value=Number(mode!=='ink-v8-b'&&mode!=='ink-v8-a');
    if(player){
      this.roots[0]=player;
    }else if(this.scene!==scene||performance.now()-this.lastScan>800||(this.roots.length&&!this.roots[0].parent)){
      this.scene=scene;this.lastScan=performance.now();this.roots=[];
      scene.traverse(o=>{if(foxParts.has(o)&&(o.userData.inkHero||o.parent?.userData.inkHero))this.roots.push(o);});
    }
    const active:Swap[]=[],hidden:[T.Mesh,number][]=[];
    try{
      for(const root of this.roots){
        if(hero)expressiveFox.add(root);else expressiveFox.delete(root);
        if(!root.visible)continue;
        const pieces=this.rigs.get(root)??this.prepare(root);
        const level=this.activeLevel=next?this.chooseLevel(root):0;
        const portraitReady=studio&&level>0&&pieces.some(o=>o.part==='head'&&o.mesh.geometry.attributes.normal.count===1206);
        const body=level>0&&mode!=='ink-v81-a';
        const autoTail=next&&this.geometryLevel<0&&mode!=='ink-v81-a';
        const tail=body||autoTail?pieces.filter(o=>o.part==='tail').slice(0,3):[];
        let brush:T.BufferGeometry|undefined;
        if(tail.length===3){
          let bank=this.brushes.get(root);
          if(!bank)this.brushes.set(root,bank=new Map());
          const slot=Number(this.refined)*3000+Number(this.atlas)*1000+cut*100+(level||1)+(this.craft?painted?40:30:studio?20:this.premium?10:0);
          let fur=bank.get(slot);
          if(!fur){
            const coat=tail[0].mesh.geometry.getAttribute('color');
            const tip=tail[2].mesh.geometry.getAttribute('color');
            let light=0;
            for(let i=1;i<tip.count;i++)if(tip.getY(i)>tip.getY(light))light=i;
            fur=new FoxBrush(level||1,new T.Color(coat.getX(0),coat.getY(0),coat.getZ(0)),
              new T.Color(tip.getX(light),tip.getY(light),tip.getZ(light)),this.premium,studio,this.craft&&painted,cut,this.atlas,this.refined);
            bank.set(slot,fur);this.track(root,fur.mesh);
          }
          const start=performance.now();
          brush=fur.pose(tail[1].mesh,tail[2].mesh);
          this.deformMs+=performance.now()-start;
          for(const {mesh} of tail.slice(1)){hidden.push([mesh,mesh.layers.mask]);mesh.layers.disableAll();}
        }
        for(const item of pieces){
          const {mesh,part}=item;
          if(part==='cape'){if(this.craft)draped.add(mesh);else draped.delete(mesh);if(this.premium)tailored.add(mesh);else tailored.delete(mesh);if(body)sculptedCloth.add(mesh);else sculptedCloth.delete(mesh);}
          if(!mesh.visible||mesh.material instanceof Array)continue;
          const src=mesh.geometry,mat=mesh.material;
          if(!src.hasAttribute('color')||!src.hasAttribute('normal'))continue;
          item.geometry=src;item.material=mat;
          if(brush&&part==='tail'&&mesh!==tail[0].mesh)continue;
          // The original accessory contains four rear cheek fans. Their bases
          // breach the replacement skull even after removing the tips.
          if(this.refined&&portraitReady&&part==='head'&&src.attributes.position.count===120
            &&!src.index&&!mesh.name&&mesh.parent&&foxParts.get(root)?.get(mesh.parent)==='head'){
            hidden.push([mesh,mesh.layers.mask]);mesh.layers.disableAll();continue;
          }
          const enhanced=next&&(body||mode!=='ink-v81-a'||['head','eye','ear','lid'].includes(part));
          const key=(this.refined&&part==="ear"?this.earProfile+"-"+mesh.position.x+":":"")+this.treatment+":" + ((src.attributes.position as T.BufferAttribute).usage===T.DynamicDrawUsage?'stream'+Number(this.atlas):part+Number(hero)+Number(smooth)+(enhanced?'g'+level+Number(color)+Number(this.premium)+Number(studio)+Number(painted)+Number(portraitReady)+Number(this.craft)+cut+Number(this.atlas):''));
          let variants=this.geometry.get(src);
          if(!variants){
            this.geometry.set(src,variants=new Map());
            const copies=variants;
            const release=()=>{
              for(const copy of copies.values())copy.dispose();
              copies.clear();this.geometry.delete(src);src.removeEventListener('dispose',release);
            };
            src.addEventListener('dispose',release);
          }
          let geo=part==='tail'&&brush?brush:variants.get(key);
          if(!geo){
            const face=part==='head'&&src.attributes.normal.count===1206||part==='eye'||part==='lid'||part==='ear';
            if(portraitReady&&face){
              geo=portrait(part,level,painted,mesh.position.x<0?-1:1,this.craft&&painted,cut,this.atlas,this.treatment,this.earProfile);
            }else {
              const toe=part==='boot'&&mesh.name==='Toe';
              const hinge=part==='boot'?(toe?mesh:mesh.children.find(o=>o.name==='Toe'&&o.visible))?.position.z:0;
              const tailoredPart=foxParts.get(root)?.has(mesh)||toe||!!src.userData.seams||!!src.attributes.skinIndex;
              geo=enhanced?heroGeometry(src,part,level,smooth,color,this.premium,studio,this.craft&&portraitReady&&tailoredPart,hinge,toe,cut,this.atlas,this.treatment>=2,this.refined,this.balance):sculpt(src,part,hero,smooth);
            }
            if(this.atlas)mapGarment(geo,part,undefined,this.balance);
            if(this.bespoke)islands(geo,part);
            variants.set(key,geo);
          }
          if(geo.hasAttribute('jawDelta')){
            const start=performance.now();geo=this.speech(root,mesh,geo);this.deformMs+=performance.now()-start;
          }
          let paints=this.materials.get(mat);
          if(!paints)this.materials.set(mat,paints=[]);
          const mapped=this.atlas&&geo.hasAttribute('uv');
          const checker=this.view.value===13;
          const wire=16*this.treatment+Number(this.view.value===7)+2*Number(next)+(mapped?checker?8:4:0);
          if(!paints[wire]){
            const m=mat.clone() as T.MeshStandardNodeMaterial;
            m.userData.painterly=true;m.userData.heroFox=next;m.flatShading=false;m.wireframe=!!(wire%2);
            if(mapped){
              const i=Number(checker);
              const canvas=this.bespoke&&!checker?this.channel('pigment'):(this.atlasMaps[i]??=paintMap(checker));
              const pigment=texture(canvas).rgb;
              // Actor Look provides its own colorNode, bypassing the default map.
              const base=m.colorNode?(m.colorNode as RGB):vec3(m.color.r,m.color.g,m.color.b);
              let dye=pigment.mul(1.73);
              if(this.bespoke&&!checker){
                const mask=texture(this.channel('mask')).rgb;
                dye=dye.mul(texture(this.channel('occlusion')).r)
                  .mul(mask.b.mul(.06).add(mask.r.mul(.12)).add(mask.g.mul(.07)).add(1));
                m.roughnessNode=texture(this.channel('roughness')).r;
                if(this.treatment>=2)m.normalNode=normalMap(texture(this.channel('normal')),vec2(.64));
              }
              if(this.refined)dye=mix(vec3(1),dye,this.treatment===4?.23:this.treatment===5?1:.75);
              m.colorNode=checker?pigment:base.mul(mix(vec3(1),dye,this.paintWeight));
            }
            paints[wire]=m;
          }
          if(this.refined&&part==='ear'&&this.earClock)this.poseEar(mesh);
          active.push(item);mesh.geometry=geo;
          // The outdoor WebGPU speech pass already uses a morph texture,
          // scene shadows and lights. Reuse the prepared face program there.
          // Smoothing, sculpted cheek and muzzle, and vertex paint remain.
          if(this.bespoke||!(part==='head'&&geo.morphAttributes.position&&mat.userData.campPaint==='face'&&!this.view.value))
            mesh.material=paints[wire];
        }
      }
      draw();this.inspect?.(this.roots);
      if(this.guideRequested&&this.atlas){
        this.guideRequested=false;
        const guide=uvGuide(new Set(active.map(item=>item.mesh.geometry)));
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([guide],{type:'image/svg+xml'}));
        link.download=this.hero89?'Fox-V89-UV.svg':this.refined?'Fox-V88-UV.svg':this.bespoke?'Fox-V87-UV.svg':'Fox-V86-UV.svg';link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }
    }finally{
      if(player)this.roots.length=0;
      for(const [mesh,mask] of hidden)mesh.layers.mask=mask;
      for(const s of active){
        if(this.refined&&s.part==='ear'&&this.earClock){
          const q=this.earRest.get(s.mesh);if(q)s.mesh.quaternion.copy(q);
        }
        s.mesh.geometry=s.geometry;s.mesh.material=s.material;}
    }
  }
  // Channels are categorical material, contact, curvature and facial region.
  readonly tag=attribute('pilotPaint','vec4');
  private kind(i:number){return smoothstep(.1,.45,this.tag.x.sub(i).abs()).oneMinus();}
  light(incidence:F){
    const wrap=this.kind(0).mul(.085).add(this.kind(2).mul(.035)).sub(this.kind(3).mul(.065)).mul(this.paint);
    return incidence.mul(.81).add(.145).add(wrap).clamp();
  }
  soften(signal:F,band:F,hero=false){
    const blend=float(.19).add(this.tag.w.mul(this.controls.face).mul(.55));
    return mix(band,signal,hero?blend.mul(this.lightPass.mul(-.57).add(1)):blend);
  }
  finish(rgb:RGB,quantize:(signal:F)=>F,hero=false){
    const u=this.controls,tag=this.tag;
    const fur=this.kind(0),leather=this.kind(1),cloth=this.kind(2),metal=this.kind(3),eye=this.kind(4),horn=this.kind(5);
    const p=positionLocal;
    const sweep=p.x.mul(43).add(p.y.mul(23)).add(p.z.mul(16)).add(p.y.mul(37).sin().mul(1.7));
    const stroke=sweep.sin().mul(.058).add(sweep.mul(2.7).sin().mul(.022));
    const edge=normalView.dot(positionViewDirection).clamp().oneMinus();
    const sun=normalView.dot(vec3(-.58,.66,.48)).mul(.5).add(.5).clamp();
    // Evaluate the active ramp against the portrait key in world space.
    const broad=quantize(this.light(normalWorld.dot(vec3(-1.5,1.55,2.4).normalize())));
    const shine=smoothstep(.84,.97,sun);
    const contact=tag.y.mul(u.bake).mul(living.ao).mul(living.contact).mul(.28);
    const ramp=normalWorld.y.mul(.13).add(stroke).mul(fur).mul(u.fur)
      .add(leather.mul(tag.z.mul(.14).sub(sweep.sin().abs().pow(9).mul(.09))).mul(u.wear))
      .add(cloth.mul(p.x.mul(53).add(p.y.mul(14)).sin().mul(.11).add(p.y.mul(460).sin().mul(.012))).mul(u.folds))
      .add(stroke.mul(u.variation));
    const hue=mix(vec3(.87,.96,1.18),vec3(1.13,1.035,.89),sun);
    const lifted=rgb.mul(hue).add(vec3(.033,.038,.046).mul(sun.oneMinus().mul(.8).add(.25)));
    const gold=metal.mul(u.metal).mul(shine.mul(.24).add(edge.pow(3).mul(.15)).add(tag.z.mul(.09)));
    const accent=eye.mul(.12).mul(diffuseColor.r).add(horn.mul(.052)).mul(shine);
    const bounce=vec3(.055,.07,.095).mul(normalWorld.y.negate().clamp()).mul(fur.add(cloth));
    const dye=vec3(1).add(vec3(.035,.065,-.115).mul(leather)).add(vec3(0,-.09,-.22).mul(metal))
      .add(vec3(.065,.014,-.055).mul(fur));
    const pigment=lifted.mul(dye).mul(ramp.add(1)).add(vec3(1,.63,.22).mul(gold)).add(bounce).add(accent)
      .mul(contact.oneMinus());
    let beauty=mix(lifted,pigment,this.paint).mul(vec3(1,.99,.94));
    if(hero){
      const trim=normalView.y.mul(.66).add(normalView.x.mul(-.38)).add(normalView.z.mul(.48));
      const flash=smoothstep(.59,.66,trim).mul(smoothstep(.74,.88,trim).oneMinus());
      const alloy=rgb.mul(vec3(.77,.52,.31)).add(vec3(1,.58,.16).mul(flash.mul(.54).add(shine.mul(.38)).add(tag.z.mul(.16))).mul(u.metal));
      const leatherDye=vec3(1.02,1,.88).mul(leather).add(vec3(1,.89,.78).mul(cloth))
        .add(vec3(1.03,1,.91).mul(fur)).add(vec3(1).mul(eye.add(horn)));
      const base=rgb.mul(leatherDye).mul(ramp.mul(.78).add(1)).add(vec3(.012,.014,.022).mul(eye.oneMinus()));
      const velvet=base.add(vec3(.15,.064,.018).mul(edge.pow(3)).mul(leather.mul(u.wear).add(fur.mul(.55))));
      const warm=mix(velvet,alloy,metal).mul(contact.oneMinus()).add(accent);
      beauty=mix(beauty,warm,this.colorPass);
      const key=smoothstep(.43,.85,sun);
      const glaze=vec3(.076,.036,.008).mul(fur.mul(key).mul(u.fur).mul(smoothstep(.025,.21,diffuseColor.r)))
        .add(vec3(.039,.005,.016).mul(cloth.mul(key.oneMinus())))
        .add(vec3(.042,.018,.008).mul(leather.mul(edge).mul(u.wear)))
        .add(vec3(.087,.052,.018).mul(metal.mul(key).mul(u.metal)));
      beauty=beauty.add(glaze.mul(this.atelier).mul(contact.oneMinus()));
      const direct=normalView.dot(vec3(-.44,.63,.63)).clamp();
      // The studio glints must follow the game lighting at dusk too.
      const energy=rgb.dot(vec3(.3,.55,.15)).div(diffuseColor.rgb.dot(vec3(.3,.55,.15)).add(.009));
      const available=smoothstep(.04,.65,energy).mul(.85).add(.15);
      const satin=diffuseColor.rgb.mul(direct.mul(.61).add(.51)).mul(available);
      const strokeDir=p.y.mul(570).add(p.x.mul(280)).add(p.z.mul(185)).add(p.y.mul(106).sin().mul(3));
      const pigmentEdge=strokeDir.sin().mul(.031).add(strokeDir.mul(.43).sin().mul(.037));
      const finish=mix(beauty,satin,tag.w.mul(.28).add(eye.mul(.86)).clamp())
        .mul(pigmentEdge.mul(fur).mul(u.fur).add(1))
        .add(vec3(.32,.16,.065).mul(edge.pow(3)).mul(fur.add(leather.mul(.4))).mul(direct.add(.18)).mul(available));
      const fabric=cloth.mul(u.folds);
      const fold=p.y.mul(63).sub(p.x.abs().mul(18)).add(p.z.mul(15)).sin().mul(.5).add(.5);
      const thread=fold.pow(10).mul(fabric).mul(.17);
      const rich=finish.mul(vec3(1).sub(vec3(.09,.18,.12).mul(fabric.mul(direct.oneMinus()))))
        .mul(thread.add(1)).add(vec3(.085,.043,.012).mul(metal).mul(available).mul(shine));
      const grain=p.x.mul(930).add(p.y.mul(260)).add(p.z.mul(330)).add(sweep.sin().mul(5));
      const comb=grain.sin().mul(grain.mul(.39).sin()).mul(.083).add(grain.mul(.36).sin().mul(.04));
      const tooth=grain.sin().mul(p.y.mul(790).add(sweep).sin()).mul(.061);
      const bounceLight=normalView.dot(vec3(.72,.31,-.26)).clamp().pow(3);
      const sheen=normalView.dot(vec3(-.54,.53,.65)).clamp();
      const hide=leather.add(cloth);
      const surface=rich.mul(vec3(1,.91,.87).add(vec3(.02,-.18,-.19).mul(fur)))
        .mul(fur.mul(comb).add(hide.mul(tooth)).add(1))
        .mul(hide.mul(direct.mul(.72).sub(.51)).add(fur.mul(direct.mul(.47).sub(.31))).add(1));
      const rimLight=edge.pow(2).mul(normalView.x.negate().add(normalView.y).clamp()).add(bounceLight);
      const finish84=surface.add(vec3(1,.48,.19).mul(available).mul(
        rimLight.mul(fur.mul(.9).add(hide.mul(.5)).add(metal.mul(.63)))
        .add(sheen.pow(18).mul(leather.mul(.18).add(metal.mul(.72)).add(cloth.mul(.065))))));
      beauty=mix(beauty,mix(rich,finish84,this.artisan),this.bloom);
      // Keep scene irradiance and shadow visibility in the base. All marks
      // move in object space. The normal response adds no new scene lights.
      const warmFur=smoothstep(.06,.36,diffuseColor.r.sub(diffuseColor.g));
      const forehead=p.x.abs().mul(490).sub(p.y.mul(157)).add(p.z.mul(105));
      const cheekFlow=p.y.mul(582).add(p.z.mul(158)).sub(p.x.abs().mul(82));
      const flow=mix(cheekFlow,forehead,smoothstep(.18,.26,p.y)).add(sweep.sin().mul(2));
      const lock=flow.sin().mul(flow.mul(.41).sin()).mul(.098).add(flow.mul(.22).sin().mul(.052));
      const rust=mix(vec3(.99,.91,.86),vec3(1.01,.81,.68),warmFur);
      const velvetFur=rust.mul(lock.mul(u.fur).add(1));
      const hidePaint=ironwildLeather(sweep,tooth,tag.z,u.wear);
      const claret=vec3(.96,.71,.8).mul(fold.mul(.24).add(.79).add(tooth.mul(.55)));
      const bronze=vec3(1,.83,.56).mul(sweep.sin().mul(.12).add(.9).add(tooth));
      const tint=velvetFur.mul(fur).add(hidePaint.mul(leather)).add(claret.mul(cloth))
        .add(bronze.mul(metal)).add(vec3(1).mul(eye.add(horn)));
      const value=sun.mul(.75).add(direct.mul(.25));
      const form=smoothstep(.21,.94,value);
      const depth=mix(vec3(.66,.59,.64),vec3(1.08,1.03,.96),form);
      const ambient=tag.y.mul(u.bake).mul(.41).oneMinus();
      const bodyColor=mix(beauty,rgb,hide.mul(.48).add(metal.mul(.47)).add(fur.mul(.38)));
      const shadowPaint=diffuseColor.rgb.mul(form.oneMinus()).mul(available)
        .mul(fur.mul(.21).add(leather.mul(.18)).add(cloth.mul(.09)));
      const lit=bodyColor.mul(depth).mul(ambient).add(shadowPaint);
      const reflection=sheen.pow(12).mul(leather.mul(.115).add(cloth.mul(.044)))
        .add(sheen.pow(27).mul(metal.mul(.65))).add(flash.mul(metal).mul(.18))
        .add(rimLight.mul(.58).mul(fur.add(hide.mul(.6)).add(metal)));
      const accent85=vec3(1,.58,.29).mul(available).mul(reflection);
      const shaded=mix(lit.mul(tint).add(accent85),beauty,eye);
      const preview=this.view.equal(11).select(beauty.mul(tint),this.view.equal(12).select(lit.add(accent85),shaded));
      beauty=mix(beauty,preview,this.surfaceMix);
      // Preserve irradiance and the painted color breaks. No strand or grain
      // oscillators in this branch. The half-tone roll is broader in A.
      const lightBand=mix(smoothstep(.24,.72,value),value,this.adventure);
      const frontFill=normalView.z.clamp().mul(.08).add(.33);
      const roll88=normalView.dot(vec3(-.56,.74,.36)).mul(.5).add(.5).clamp();
      const softKey=frontFill.add(lightBand.mul(.31)).add(roll88.mul(.67));
      const soft=diffuseColor.rgb.mul(softKey).mul(available);
      const base88=mix(rgb,soft,fur.mul(.78).add(leather.mul(.51)).add(cloth.mul(.69)).add(metal.mul(.3)).add(eye.mul(.83)));
      const accents=sheen.pow(14).mul(leather.mul(.062).add(metal.mul(.29)))
        .add(flash.mul(metal.mul(.12))).add(rimLight.mul(fur.mul(.24).add(hide.mul(.09))));
      const shape=roll88.mul(.57).add(.61);
      const edging=metal.mul(sheen.pow(12).mul(.17)).add(leather.mul(sheen.pow(7)).mul(.064));
      const clean=base88.mul(mix(vec3(shape),vec3(1),this.adventure.mul(.81).add(eye).clamp())).mul(vec3(1).sub(vec3(.03,.12,.14).mul(fur.mul(smoothstep(.1,.4,diffuseColor.r.sub(diffuseColor.g)))))).mul(vec3(1,.97,.95)).mul(vec3(1).sub(vec3(.03,.12,.07).mul(cloth)))
        .add(vec3(1,.68,.38).mul(available).mul(accents.add(edging)).mul(this.adventure.mul(-.42).add(1)));
      const brass=clean.mul(vec3(.84,.57,.39)).mul(roll88.mul(.7).add(.54))
        .add(vec3(1,.72,.38).mul(sheen.pow(19).mul(.4).add(rimLight.mul(.16))).mul(available));
      const textile=clean.mul(shape.sub(1).mul(hide.mul(.63).add(fur.mul(.38))).add(1))
        .add(vec3(.062,.024,.014).mul(leather).mul(sheen.pow(9)).mul(available));
      beauty=mix(beauty,mix(clean,mix(textile,brass,metal),this.patina),this.quiet);
    }
    const masks=vec3(.96,.52,.16).mul(fur).add(vec3(.36,.095,.03).mul(leather)).add(vec3(.76,.05,.22).mul(cloth))
      .add(vec3(.1,.5,1).mul(metal)).add(vec3(.1,1,.25).mul(eye)).add(vec3(.6,.18,.88).mul(horn));
    let result=beauty;
    const choices=[normalView.mul(.5).add(.5),diffuseColor.rgb,vec3(broad),masks,vec3(contact.mul(2.6).oneMinus())];
    choices.forEach((value,i)=>{result=this.view.equal(i+1).select(value,result);});
    const studio=normalView.dot(vec3(-.46,.61,.64)).clamp().mul(.77).add(.24);
    result=this.view.equal(8).select(vec3(.63,.58,.52).mul(studio),result);
    result=this.view.equal(9).select(diffuseColor.rgb.mul(studio),result);
    return result;
  }
}
function floatUniform(){return uniform(0);}
