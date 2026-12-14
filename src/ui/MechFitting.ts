import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { MECH_CHARMS, MECH_COLORS, MECH_COST, MECH_CRESTS, MECH_FRAMES, saveMech, validMech, type MechLoadout } from '../core/Mechs';
import { keyName } from '../core/Bindings';
import { MechView } from '../render/MechView';
import { MechCockpit } from '../render/MechCockpit';
import { Layer } from '../render/viewmodel/Layer';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import './mechFitting.css';

const names={crimson:'Crimson',pine:'Pine',royal:'Royal',ochre:'Ochre',ivory:'Ivory'};
const paths={
  stag:'M12 14 7 9 3 8 2 3M7 9V3M12 14l5-5 4-1 1-5m-5 6V3M8 13l4 1 4-1-2 8h-4Z',
  tower:'M5 21h14l-2-11 2-2V3h-3v3h-3V3h-2v3H8V3H5v5l2 2zM7 10h10m-7 11v-5a2 2 0 0 1 4 0v5',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.5 2.5m11 11L20 20M4 20l2.5-2.5m11-11L20 4',
  fox:'M3 4l6 4h6l6-4-1 8 2 2-10 7-10-7 2-2zM4 13l6 2 2 4 2-4 6-2M8 12v.6M16 12v.6',
  acorn:'M3 11a9 6 0 0 1 18 0zM5 11c0 7 3 7 7 11 4-4 7-4 7-11M12 5q0-3 3-4',
  dice:'M2 4h12v12H2zM6 8h.2M10 12h.2M14 8h8v13H9v-5m8 1h.2M18 12h.2M13 18h.2',
  owl:'M4 4l5 3h6l5-3v9a8 8 0 0 1-16 0zM11 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 15l1 2 1-2',
  none:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM6 18 18 6',
};
const glyph=(key:keyof typeof paths)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';

function options(key:keyof MechLoadout,choices:Record<string,string>){
  return '<div class="mfChoices mf-'+key+'">'+Object.entries(choices).map(([id,label])=>{
    const icon=key==='paint'?'<i style="--paint:#'+MECH_COLORS[id as keyof typeof MECH_COLORS].toString(16).padStart(6,'0')+'"></i>':
      key==='frame'?'':glyph(id as keyof typeof paths);
    return '<button data-fit="'+key+'" data-option="'+id+'">'+icon+label+'</button>';
  }).join('')+'</div>';
}

/** Reuse the renderer's foreground pass. The panel stays live over camp,
 * including on devices where opening a second WebGL context is expensive. */
export class MechFitting {
  private stage?:HTMLElement;
  private game?:Game;
  private layer?:Layer;
  private model?:MechView;
  private cabin?:MechCockpit;
  private base?:T.Mesh;
  private sky?:T.Texture;
  private yaw=Math.PI-.52;
  private inside=false;
  private moving=false;
  private elapsed=0;

  open(g:Game){g.ui.openModal('mech');}

  render(g:Game,box:HTMLElement){
    this.game=g;
    const page=document.createElement('div');
    page.className='mfPage';
    const frames=Object.fromEntries(Object.entries(MECH_FRAMES).map(([k,f])=>[k,f.name]));
    page.innerHTML=`
      <div class="mfLens">
        <div class="mfViews"><button data-lens="hull">Exterior</button><button data-lens="cab">Cockpit</button></div>
        <div class="mfStage" tabindex="0" role="group" aria-label="Mech preview. Drag or use arrow keys to turn."></div>
        <div class="mfTools"><span>Drag to rotate</span><button data-march>Test stride</button></div>
      </div>
      <section class="mfBench">
        <header><div><small>Warcamp &nbsp; / &nbsp; Mech Foundry</small><h2>Your mech</h2></div><button data-act="close" class="ghost" aria-label="Close">×</button></header>
        <div class="mfScroll">
          <h3>Frame</h3>${options('frame',frames)}
          <div class="mfSpec"></div>
          <h3>Armour paint</h3>${options('paint',names)}
          <h3>House crest</h3>${options('crest',MECH_CRESTS)}
          <h3>Cockpit keepsake</h3>${options('charm',MECH_CHARMS)}
          <p>Earn ${MECH_COST} score in a standard battle with vehicles. <span class="mfKey"></span> on foot to call one airdrop. Stay near the beacon to board. Mech Battles start in the cockpit.</p>
        </div>
        <footer><span role="status">Equipped</span><button data-act="mech-battles" class="btn primary">Mech Battles &nbsp; ›</button></footer>
      </section>`;
    box.replaceChildren(page);
    page.querySelector('.mfKey')!.textContent=g.input.touchMode?'Tap Call': 'Press '+keyName(g.settings.data.binds.Enter??'Enter');
    const stage=this.stage=page.querySelector<HTMLElement>('.mfStage')!;
    this.inside=this.moving=false;
    this.elapsed=0;
    this.yaw=Math.PI-.52;
    const layer=this.layer=new Layer();
    g.gr.previewLayer=layer;
    layer.sky.intensity=1.8;
    layer.rim.intensity=4;
    layer.key.position.set(-.68,1,1.2);
    layer.scene.add(layer.camera);
    const base=new GeoAcc();
    for(const [y,d,h,tint] of [[-.32,6.1,.27,0x202736],[-.17,6,.06,0xb78a49],[-.075,5.94,.15,0x343744],[-.025,5.48,.05,0x494049]])
      base.prim(UNIT.cyl,0,y,0,d,h,d,tint);
    for(let i=0;i<64;i++){
      const a=i*Math.PI/32;
      base.box(Math.sin(a)*2.84,.005,Math.cos(a)*2.84,.032,.025,i%4?.1:.24,0xcd9f5c,0,a,0);
    }
    this.base=new T.Mesh(base.build(),sharedMat);
    layer.scene.add(this.base);
    const update=(replace:boolean)=>{
      if(replace){
        this.model?.dispose();this.cabin?.dispose();
        this.model=new MechView({...g.mech});
        layer.scene.add(this.model.root);
        this.cabin=new MechCockpit({...g.mech});
        layer.camera.add(this.cabin.root);
      }
      this.base!.visible=this.model!.root.visible=!this.inside;
      this.cabin!.root.visible=this.inside;
      if(this.inside && !this.sky){
        this.sky=new T.TextureLoader().load('./fields/ironwood.jpg');
        this.sky.colorSpace=T.SRGBColorSpace;
      }
      layer.scene.background=this.inside?this.sky!:new T.Color(0x1b2430);
      page.classList.toggle('inside',this.inside);
      for(const btn of page.querySelectorAll<HTMLButtonElement>('[data-fit],[data-lens],[data-march]')){
        const d=btn.dataset;
        const on=d.fit?g.mech[d.fit as keyof MechLoadout]===d.option:d.lens?(d.lens==='cab')===this.inside:this.moving;
        btn.setAttribute('aria-pressed',String(on));
      }
      page.querySelector('[data-march]')!.textContent=this.moving?'Stop test':'Test stride';
      const f=MECH_FRAMES[g.mech.frame];
      page.querySelector('.mfSpec')!.innerHTML='<strong>'+f.name+'</strong><span>'+f.hp+' hull &nbsp; · &nbsp; '+f.speed+' m/s</span><p><b>'+f.ability+'</b> &nbsp; '+f.effect+'</p>';
      this.tick(0);
    };
    let last=0;
    stage.onpointerdown=e=>{ last=e.clientX;stage.setPointerCapture(e.pointerId); };
    stage.onpointermove=e=>{
      if(!stage.hasPointerCapture(e.pointerId) || this.inside)return;
      this.yaw+=(e.clientX-last)*.013;last=e.clientX;
    };
    stage.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.yaw+=e.key==='ArrowLeft'?-.24:.24;}
    };
    page.onclick=e=>{
      const btn=(e.target as Element).closest('button');
      if(!btn || btn.dataset.act)return;
      g.audio.uiClick();
      const d=btn.dataset;
      if(d.lens)this.inside=d.lens==='cab';
      else if(d.march!==undefined)this.moving=!this.moving;
      else if(d.fit){
        const change={...g.mech,[d.fit]:d.option};
        if(!validMech(change))return;
        this.inside=d.fit==='charm';
        g.mech=change;
        page.querySelector('[role=status]')!.textContent=saveMech(change)?'Equipped · Saved':'Equipped this session';
      }
      update(!!d.fit);
    };
    update(true);
  }

  tick(dt:number){
    if(!this.stage || !this.layer || !this.game)return;
    const r=this.stage.getBoundingClientRect();
    if(r.width<1 || r.height<1)return;
    const cam=this.layer.camera, w=innerWidth, h=innerHeight;
    const speed=this.moving?MECH_FRAMES[this.game.mech.frame].speed*.58:0;
    this.elapsed+=dt;
    if(this.inside){
      cam.position.set(0,0,0);cam.rotation.set(0,0,0);cam.fov=63;cam.far=10;
      cam.setViewOffset(r.width,r.height,-r.left,-r.top,w,h);
      this.cabin!.update(dt,speed,this.moving?Math.sin(this.elapsed*2)*.45:0,1,false,r.width/r.height,cam.fov,this.game.settings.data.reducedMotion?0:1);
    }else{
      cam.fov=28;cam.far=65;
      const height=MECH_FRAMES[this.game.mech.frame].height;
      const span=Math.max(height*1.36,6.65*r.height/r.width);
      const d=span/(2*Math.tan(Math.PI*cam.fov/360));
      cam.position.set(0,height*.54+d*.14,d);
      cam.lookAt(0,height*.54,0);
      cam.setViewOffset(r.width,r.height,-r.left,-r.top,w,h);
      this.model!.root.rotation.y=this.yaw;
      this.model!.update(dt,speed,0,0,false);
    }
  }

  close(){
    if(!this.layer || !this.game)return;
    if(this.game.gr.previewLayer===this.layer)this.game.gr.previewLayer=undefined;
    this.model?.dispose();this.cabin?.dispose();this.sky?.dispose();
    this.layer.material.dispose();this.base?.geometry.dispose();
    this.base=this.layer=this.stage=this.game=this.sky=this.model=this.cabin=undefined;
  }
}
