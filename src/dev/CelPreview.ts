import type { Scene } from 'three/webgpu';
import type { GameRenderer } from '../render/Renderer';
import { CEL_LABELS, CEL_PRESETS, CEL_SLIDERS, CEL_SWITCHES, DEFAULT_CEL_PRESET, celStyle, readCelSettings,
  type CelPreset, type CelSettings, type CelStyle } from '../render/CelPresets';
import { CelRenderer } from '../render/CelRenderer';
import { IllustratedInk, INK_PROFILES, INK_SLIDERS, isInkPreset, readInkSettings, type InkSettings } from '../render/IllustratedInk';
import { INK_DEPTH_SLIDERS, V5_SLIDERS, isV5Colour, isV5Depth, readV5Settings, usesInkMask, type InkV5Settings } from '../render/InkDepthProfile';
import type { Node, TextureNode } from 'three/webgpu';
import { controls, isV7, keys, living, tuning, type V7Style } from '../render/LivingWorld';
import './cel-preview.css';
import {maps,tiers,type Channel} from './fox87/Atlas';
import {paintURL} from './FoxAtlas';
import {Painterly,editions,isEdition,fields,diagnostics,type Edition} from './Painterly';
import {pilotEnabled} from './FoxParts';
import {uniform} from 'three/tsl';

const STORAGE = 'frontline.cel-preview.v1';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};

function button(label: string, action: () => void) {
  const b = el('button', label);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}

export class CelPreview {
  readonly pilot = pilotEnabled ? new Painterly() : undefined;
  private readonly pilotUI=el('div');
  private lastEdition?:Edition;
  private foxAvailable=true;
  private get pilotStorage(){return this.pilot?.hero89?'frontline.foxPilot.v89':this.pilot?.refined?'frontline.foxPilot.v88':this.pilot?.bespoke?'frontline.foxPilot.v87':this.pilot?.atlas?'frontline.foxPilot.v86':this.pilot?.surface?'frontline.foxPilot.v85':this.pilot?.craft?'frontline.foxPilot.v84':this.pilot?.studio?'frontline.foxPilot.v83':this.pilot?.premium?'frontline.foxPilot.v82':this.pilot?.heroic?'frontline.foxPilot.v81':'frontline.foxPilot.v8';}
  private readonly experiments=new Map<Edition,ReturnType<CelPreview['presetData']>>();
  private readonly shader: CelRenderer;
  private readonly root = el('aside');
  private readonly hudToggle = button('Cel shading · Off', () => this.toggle());
  private readonly panel = el('section');
  private readonly select = el('select');
  private readonly stats = el('output');
  private readonly status = el('output');
  private readonly settingsUI = el('div');
  private readonly inkUI = el('div');
  private readonly refreshControls: (() => void)[] = [];
  private readonly compare = el('div');
  private readonly oldFrame = el('canvas');
  private readonly newFrame = el('canvas');
  private readonly divider = el('input');
  private readonly compareBase = el('span', 'Original');
  private readonly compareStyle = el('span');
  private capture = false;
  private nextStats = 0;
  private preset: CelPreset = DEFAULT_CEL_PRESET;
  private settings: CelSettings = { ...CEL_PRESETS[this.preset] };
  private inkSettings = { ...INK_PROFILES['ink-reference'] };
  private v5Settings = readV5Settings();
  private readonly livingUI = el('div');
  private lastV7: V7Style = 'ink-v7';
  private readonly profiles = {
    'ink-v7': tuning('ink-v7'), 'ink-v7-polish': tuning('ink-v7-polish'),
    'ink-v7-living': tuning('ink-v7-living'), 'ink-v7-mobile': tuning('ink-v7-mobile'),
  };
  private readonly touch = matchMedia('(pointer: coarse)').matches;
  private lastV5: CelPreset = 'ink-v5';
  private ink?: IllustratedInk;
  private drawingInk = false;
  private showInkMask = false;
  private gameStroke=false;
  addLabSwitch(label:string,initial:boolean,change:(on:boolean)=>void){
    let active=initial;
    const control=button('',()=>set(!active));
    const set=(on:boolean)=>{
      active=on;
      control.textContent=label+(on?' · On':' · Off');
      control.setAttribute('aria-pressed',String(on));
      control.style.borderColor=on?'#db9d50':'';
      change(on);
    };
    control.style.width='100%';
    this.panel.insertBefore(control,this.select);
    set(initial);
    return set;
  }
  private readonly strokeDefaults=readV5Settings();
  private get useGameStroke(){return this.gameStroke&&!!this.pilot?.edition;}
  style: CelStyle = 'original';

  constructor(private readonly gr: Pick<GameRenderer,'renderer'|'camera'|'artWarcamp'|'artAim'|'labSettings'> & Partial<Pick<GameRenderer,'gpuTiming'|'gpuMs'|'backend'|'fps'|'frameMs'|'frameCalls'|'frameTris'>>, private readonly canvas: HTMLCanvasElement, params: URLSearchParams, portraitInk?: IllustratedInk) {
    this.ink = portraitInk;
    this.shader = new CelRenderer(gr);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
      const preset = celStyle(saved?.preset);
      if (preset && preset !== 'original') this.preset = preset;
      this.settings = readCelSettings(saved?.settings, this.preset);
      if (isInkPreset(this.preset)) this.inkSettings = readInkSettings(saved?.ink, this.preset);
      this.v5Settings = readV5Settings(saved?.v5);
      if (preset && isV7(preset)) this.profiles[preset] = tuning(preset, saved.v7);
    } catch { /* A malformed or unavailable preference leaves the reference defaults. */ }
    this.root.className = 'cel-preview';
    this.root.setAttribute('aria-label', 'Local rendering experiment');
    this.panel.className = 'cel-panel';
    this.panel.hidden = true;
    this.stats.hidden = true;
    this.status.setAttribute('role', 'status');
    const launcher = button('Rendering', () => {
      this.panel.hidden = !this.panel.hidden;
      if (!this.panel.hidden && document.pointerLockElement) document.exitPointerLock();
    });
    launcher.title = 'Open controls. Alt+G switches rendering style.';
    this.panel.append(el('h2', 'Art Direction Lab'));
    this.hudToggle.className = 'cel-hud-toggle';
    this.hudToggle.addEventListener('mousedown', event => event.stopPropagation());
    this.hudToggle.addEventListener('pointerdown', event => event.stopPropagation());
    const onDeviceLost = gr.renderer.onDeviceLost.bind(gr.renderer);
    gr.renderer.onDeviceLost = info => {
      if (this.style !== 'original') this.recover();
      onDeviceLost(info);
    };
    canvas.addEventListener('webglcontextlost', () => {
      if (this.style !== 'original') this.recover();
    });
    this.select.setAttribute('aria-label', 'Rendering style');
    for (const [value, label] of Object.entries(CEL_LABELS)) this.select.add(new Option(label, value));
    if(this.pilot){
      this.shader.pilot=this.pilot;
      for(const [id,label] of Object.entries(editions))this.select.add(new Option(label,id));
      this.addPilotFields(this.pilot);
      if(portraitInk){
        this.gameStroke=params.get('stroke')==='live';
        const stroke=button('',()=>{
          this.gameStroke=!this.gameStroke;
          this.apply();
        });
        stroke.title='Use the live player outline over the current fox. Turn off to restore the lab stroke.';
        stroke.style.width='100%';
        this.refreshControls.push(()=>{
          stroke.hidden=!this.pilot?.edition;
          stroke.textContent='Live game stroke · '+(this.gameStroke?'On':'Off');
          stroke.setAttribute('aria-pressed',String(this.gameStroke));
          stroke.style.borderColor=this.gameStroke?'#db9d50':'';
        });
        this.panel.append(stroke);
      }
    }
    this.select.addEventListener('change', () => this.choose(this.select.value));
    const actions = el('div');
    actions.className = 'cel-actions';
    actions.append(button('V6 / V7', () => this.setStyle(isV7(this.style) ? 'ink-v6' : this.lastV7)),
      button('Original / Cel', () => this.toggle()), button('Compare', () => this.requestComparison()),
      button('Reference / V4', () => this.setStyle(this.style === 'ink-v4' ? 'ink-reference' : 'ink-v4')),
      button('V4 / V5', () => this.setStyle(this.style === 'ink-v4' ? this.lastV5 : 'ink-v4')),
      button('V5 / V6', () => this.setStyle(this.style === 'ink-v6' ? 'ink-v5' : 'ink-v6')),
      button('Hide controls', () => { this.panel.hidden = true; }),
      button('Stats', () => { this.stats.hidden = !this.stats.hidden; }),
      button('Reset reference', () => this.setStyle(isInkPreset(this.preset) ? 'ink-reference' : 'cel-reference', true)),
      button('Reset tuning', () => this.choose(this.pilot?.edition??this.preset,true)),
      button('Save tuning', () => this.save()), button('Export JSON', () => this.export()), button('Import JSON', () => file.click()));
    const file = el('input');
    file.type = 'file'; file.accept = 'application/json,.json'; file.hidden = true;
    file.addEventListener('change', async () => {
      try {
        const chosen = file.files?.[0];
        if (chosen) this.import(JSON.parse(await chosen.text()));
      } catch { this.status.value = 'Choose a valid cel preset JSON file.'; }
      file.value = '';
    });
    this.panel.append(this.select, actions, this.stats,this.pilotUI, this.livingUI, this.settingsUI, this.inkUI, this.status, file);
    this.addFields();
    this.setupComparison();
    this.root.append(this.hudToggle, launcher, this.panel, this.compare);
    document.body.append(this.root);
    window.addEventListener('keydown', event => {
      const shortcut = event.altKey ? event.code === 'KeyG' : event.key === 'F6';
      if (!shortcut || event.repeat || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.toggle();
    }, { capture: true });
    const initial = celStyle(params.get('renderStyle'));
    this.setStyle(initial ?? DEFAULT_CEL_PRESET, !!portraitInk);
    if(this.pilot){
      const requested=params.get('renderStyle');
      if(isEdition(requested))this.choose(requested);
      else if(params.get('foxPilot')==='1')this.choose('ink-v8');
    }
    if (portraitInk) this.panel.hidden = false;
    this.refresh();
  }

  setFoxAvailable(enabled:boolean){
    this.foxAvailable=enabled;
    if(!enabled)this.lastEdition=undefined;
    if(!enabled&&this.pilot?.edition)this.setStyle('ink-v7',true);
    for(const option of Array.from(this.select.options))if(isEdition(option.value))option.disabled=!enabled;
    this.panel.querySelectorAll<HTMLButtonElement>('[data-fox]').forEach(b=>b.disabled=!enabled);
  }

  private addPilotFields(p:Painterly){
    const quick=el('div');quick.className='cel-actions pilot-quick';
    for(const [name,id] of Object.entries({'Original':'original','V7':'ink-v7','A':'ink-v8-a','B':'ink-v8-b','C':'ink-v8-c','D':'ink-v8-d','V8':'ink-v8','No ink':'ink-v8-clean','8.1A':'ink-v81-a','8.1B':'ink-v81-b','8.1C':'ink-v81-c','8.1D':'ink-v81-d','V8.1':'ink-v81','Clean':'ink-v81-clean','V8.2':'ink-v82','8.3A':'ink-v83-a','8.3B':'ink-v83-b','8.3C':'ink-v83','8.4A':'ink-v84-a','8.4B':'ink-v84-b','8.4C':'ink-v84','8.5A':'ink-v85-a','8.5B':'ink-v85-b','8.5C':'ink-v85','8.6':'ink-v86','8.7A':'ink-v87-a','8.7B':'ink-v87-b','8.7C':'ink-v87','8.8A':'ink-v88-a','8.8B':'ink-v88-b','8.8C':'ink-v88','8.9A':'ink-v89-a','8.9B':'ink-v89-b','8.9C':'ink-v89'})){
      const b=button(name,()=>this.choose(id));b.title=isEdition(id)?editions[id]:name;quick.append(b);
      if(isEdition(id))b.dataset.fox=id;
      this.refreshControls.push(()=>b.setAttribute('aria-pressed',String((p.edition??this.style)===id)));
    }
    const levels=el('div');levels.className='cel-actions pilot-quick';
    for(let i=-1;i<=4;i++){
      const b=button(i<0?'Auto':'G'+i,()=>{p.geometryLevel=i;this.apply();});
      levels.append(b);this.refreshControls.push(()=>{
        b.hidden=p.premium&&(i===0||!p.studio&&i===1);
        b.textContent=i<0?'Auto':'G'+i+(p.studio?'.2':p.premium?'.1':'');
        b.setAttribute('aria-pressed',String(p.geometryLevel===i));
      });
    }
    const distance=el('input');distance.type='range';distance.min='1';distance.max='45';distance.value='4';distance.id='distance';distance.title='Preview distance in metres';
    distance.oninput=()=>{p.previewDistance=distance.valueAsNumber;};
    levels.append(distance);
    this.refreshControls.push(()=>{levels.hidden=!p.heroic;distance.hidden=p.geometryLevel>=0;});
    this.panel.append(quick,levels);
    distance.setAttribute('aria-label','Preview distance (m)');
    const view=el('select');view.setAttribute('aria-label','Fox diagnostic');
    diagnostics.forEach((label,i)=>view.add(new Option(label,String(i))));
    view.onchange=()=>{p.view.value=Number(view.value);};
    this.pilotUI.append(el('h2','Fox · Painterly Adventure'),view);
    const paintTools=el('div'),actions=el('div'),file=el('input'),message=el('output');
    actions.className='cel-actions';
    file.type='file';file.accept='image/png';file.hidden=true;
    const weight=el('label','Atlas strength'),mix=el('input'),amount=el('span','0.86');
    mix.type='range';mix.min='0';mix.max='1';mix.step='.01';mix.value='.86';
    mix.oninput=()=>{p.paintWeight.value=mix.valueAsNumber;amount.textContent=mix.value;};
    weight.append(mix,amount);
    const ear=el('select');ear.setAttribute('aria-label','Ear anatomy');
    for(const label of ['E1 · Natural Fox','E2 · Heroic Stylized','E3 · Ironwild Master'])ear.add(new Option(label));
    ear.selectedIndex=2;ear.onchange=()=>{p.earProfile=ear.selectedIndex+1;};
    this.panel.append(ear);
    this.refreshControls.push(()=>{ear.hidden=!p.refined;});
    const profile=el('select'),channel=el('select');
    profile.setAttribute('aria-label','Fox quality study');
    profile.add(new Option('Quality presets…',''));
    for(const [name,g,side] of tiers)profile.add(new Option(name+' · G'+g+' / '+side));
    profile.onchange=()=>{
      const tier=tiers[profile.selectedIndex-1];if(!tier)return;
      p.previewTier(tier[1],tier[2]);this.apply();
      message.value=tier[0]+' · '+tier[2]+' px';profile.selectedIndex=0;
    };
    channel.setAttribute('aria-label','Texture channel');
    for(const k of Object.keys(maps))channel.add(new Option(k,k));
    const save=button('Save map',()=>{
      p.saveMap(channel.value as Channel);
    });
    const svg=button('Paint SVG',()=>{const link=el('a');link.href=paintURL;link.download='FoxPaint.svg';link.click();});
    const preview=async(f?:File)=>{
      try{await p.loadPaint(f,channel.value as Channel);message.value=f?f.name:'Original atlas restored';}
      catch(e){message.value=e instanceof Error?e.message:'Unable to load atlas';}
    };
    file.onchange=()=>{const f=file.files?.[0];if(f)void preview(f);file.value='';};
    actions.append(button('UV guide',()=>{p.guideRequested=true;}),
      svg,save,
      button('Preview PNG',()=>file.click()),button('Restore atlas',()=>void preview()));
    paintTools.append(profile,channel,weight,actions,file,message);
    this.pilotUI.append(paintTools);
    this.refreshControls.push(()=>{
      paintTools.hidden=!p.atlas;
      profile.hidden=channel.hidden=save.hidden=!p.bespoke;
      channel.options[1].disabled=p.treatment===1;
      if(p.treatment===1&&channel.value==='normal')channel.value='pigment';
      view.options[13].text=p.hero89?'V8.9 UV grid':p.refined?'V8.8 UV grid':p.bespoke?'V8.7 UV grid':'V8.6 UV grid';svg.hidden=p.bespoke;
      view.options[13].hidden=!p.atlas;
    });
    const legend=el('output');
    this.pilotUI.append(legend);
    const explain=()=>{
      legend.hidden=p.view.value!==4;
      legend.textContent='Amber fur · Brown leather · Rose cloth · Blue metal · Green eyes · Violet nose and claws';
    };
    view.addEventListener('change',explain);
    this.refreshControls.push(explain);
    this.refreshControls.push(()=>{view.value=String(p.view.value);});
    for(const k of Object.keys(fields) as (keyof typeof fields)[]){
      const row=el('label',fields[k][0]),control=el('input'),value=el('span');
      control.type='range';control.min='0';control.max='1';control.step=k==='smooth'?'1':'.01';
      control.oninput=()=>{p.controls[k].value=control.valueAsNumber;value.textContent=control.value;};
      row.append(control,value);this.pilotUI.append(row);
      this.refreshControls.push(()=>{
        control.value=String(p.controls[k].value);value.textContent=control.value;
        row.hidden=p.edition==='ink-v8-a'||(p.edition==='ink-v8-b'&&!['smooth','face','line'].includes(k));
      });
    }
    this.pilotUI.append(button('Load saved fox',()=>{
      try{this.import(JSON.parse(localStorage.getItem(this.pilotStorage)??'null'));}
      catch{this.status.value='No saved fox tuning.';}
    }));
  }

  private choose(id:string,reset=false){
    if(isEdition(id)&&!this.foxAvailable)return;
    const p=this.pilot;
    if(!p||!isEdition(id)){this.setStyle(celStyle(id)??'original',reset);return;}
    this.setStyle('ink-v7',true);
    p.edition=this.lastEdition=id;
    if(p.studio)p.geometryLevel=p.surface||id==='ink-v84'||id==='ink-v83'?4:id==='ink-v84-a'?1:2;
    if(p.premium&&p.geometryLevel>=0&&p.geometryLevel<(p.studio?1:2))p.geometryLevel=2;
    p.view.value=0;p.reset();
    const saved=this.experiments.get(id);
    if(!reset&&saved){this.import({...saved,level:p.geometryLevel});return;}
    Object.assign(this.settings,{bands:3,softness:.085,saturation:1.02,contrast:.96,exposure:1.08,rim:.30,specular:.28,opacity:.38});
    Object.assign(this.inkSettings,{weapon:1.8,arms:1.4,scenery:.3,scratches:.2,hatch:.05,seams:.25});
    Object.assign(this.v5Settings,{nearWidth:1.25,npcInk:.35,sceneryInk:.10,midtone:1.12,warmth:.12,lavender:.09});
    Object.assign(this.profiles['ink-v7'],{contact:1.15,rim:1.15,ao:.85});
    if(p.heroic||id==='ink-v8'||id==='ink-v8-clean'){
      Object.assign(this.settings,{saturation:.91,contrast:.94,exposure:1.04,softness:.105});
      Object.assign(this.v5Settings,{worldSaturation:1,vibrance:.08,lavender:.065});
    }
    if(p.studio||p.heroic&&!/-(a|b|c)$/.test(id)){
      Object.assign(this.settings,{saturation:1.04,contrast:1.03,exposure:1.02,softness:.046,rim:.17,opacity:.47});
      this.v5Settings.nearWidth=1.45;
      if(id!=='ink-v81-d'){
        Object.assign(this.settings,{saturation:1,exposure:1.01,rim:.2});
        p.controls.face.value=.84;
        if(p.premium){
          Object.assign(this.settings,{softness:.065,saturation:.98,contrast:.995,opacity:.39});
          p.controls.variation.value=.46;
          p.controls.metal.value=.69;
          if(p.studio){
            Object.assign(this.settings,{softness:.085,saturation:1.03,contrast:1.025,opacity:.34});
            p.controls.face.value=.94;
          }
        }
      }
    }
    this.apply();this.status.value=editions[id];
  }

  private addFields() {
    this.livingUI.append(el('h2', 'Living World'));
    for (const key of keys) {
      const [name, min, max, step] = controls[key];
      const label = el('label', name), input = el('input'), reading = el('span');
      input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step);
      input.addEventListener('input', () => {
        this.profiles[this.lastV7][key] = input.valueAsNumber;
        this.apply();
      });
      label.append(input, reading);
      this.livingUI.append(label);
      this.refreshControls.push(() => {
        input.valueAsNumber = this.profiles[this.lastV7][key];
        reading.textContent = input.value;
      });
    }
    this.livingUI.append(el('h2', 'Base shading'));
    for (const key of Object.keys(CEL_SLIDERS) as (keyof typeof CEL_SLIDERS)[]) {
      const [name, min, max, step] = CEL_SLIDERS[key];
      const label = el('label', name), input = el('input'), reading = el('span');
      input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step);
      input.addEventListener('input', () => {
        this.settings[key] = input.valueAsNumber;
        this.apply();
      });
      label.append(input, reading);
      this.settingsUI.append(label);
      this.refreshControls.push(() => {
        label.hidden = isV5Depth(this.preset) && (key === 'thickness' || key === 'distance');
        input.valueAsNumber = this.settings[key];
        reading.textContent = String(Math.round(this.settings[key] * 1000) / 1000);
      });
    }
    for (const key of Object.keys(CEL_SWITCHES) as (keyof typeof CEL_SWITCHES)[]) {
      const label = el('label', CEL_SWITCHES[key]), input = el('input');
      input.type = 'checkbox';
      input.addEventListener('change', () => { this.settings[key] = input.checked; this.apply(); });
      label.append(input);
      this.settingsUI.append(label);
      this.refreshControls.push(() => { input.checked = this.settings[key]; });
    }
    for (const key of Object.keys(INK_SLIDERS) as (keyof InkSettings)[]) {
      const [name, min, max, step] = INK_SLIDERS[key], label = el('label', name), input = el('input'), reading = el('span');
      input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step);
      input.addEventListener('input', () => { this.inkSettings[key] = input.valueAsNumber; this.apply(); });
      label.append(input, reading);
      this.inkUI.append(label);
      this.refreshControls.push(() => { input.valueAsNumber = this.inkSettings[key]; reading.textContent = String(this.inkSettings[key]); });
    }
    for (const key of Object.keys(V5_SLIDERS) as (keyof InkV5Settings)[]) {
      const [name, min, max, step] = V5_SLIDERS[key];
      const label = el('label', name), input = el('input'), reading = el('span');
      input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step);
      input.addEventListener('input', () => { this.v5Settings[key] = input.valueAsNumber; this.apply(); });
      label.append(input, reading);
      this.inkUI.append(label);
      this.refreshControls.push(() => {
        label.hidden = Object.hasOwn(INK_DEPTH_SLIDERS, key) ? !isV5Depth(this.preset) : !isV5Colour(this.preset);
        input.valueAsNumber = this.v5Settings[key];
        reading.textContent = String(this.v5Settings[key]);
      });
    }
    const mask = el('label', 'Inspect character mask'), toggle = el('input');
    toggle.type = 'checkbox';
    toggle.addEventListener('change', () => { this.showInkMask = toggle.checked; });
    mask.append(toggle);
    this.inkUI.append(mask);
    this.refreshControls.push(() => { mask.hidden = !usesInkMask(this.preset); });
  }

  get aoStrength() { return living.ao; }
  updateWind(dt: number, weather: number) { living.aim = this.gr.artAim; living.update(dt, weather); }

  private syncLiving() {
    const {quality, reducedMotion} = this.gr.labSettings;
    living.eye.value.copy(this.gr.camera.position);
    living.configure(this.style, this.profiles[this.lastV7], quality, reducedMotion, this.touch);
  }

  private refresh() {
    this.syncLiving();
    this.livingUI.hidden = !isV7(this.style);
    this.select.value = this.pilot?.edition??this.style;
    this.pilotUI.hidden=!this.pilot?.edition;
    const active = this.style !== 'original';
    this.root.classList.toggle('cel-on', active);
    this.inkUI.hidden = !isInkPreset(this.preset);
    this.hudToggle.textContent = active ? isInkPreset(this.style) ? 'Illustrated Ink · On' : 'Cel shading · On' : 'Cel shading · Off';
    this.hudToggle.setAttribute('aria-pressed', String(active));
    for (const refresh of this.refreshControls) refresh();
  }

  private configure() {
    const illustrated = isInkPreset(this.preset);
    if (illustrated) {
      this.ink ??= new IllustratedInk();
      if(this.pilot)this.ink.pilot??={line:uniform(0),mask:uniform(0)};
      this.ink.configure(this.inkSettings);
      // Share GameInk's distance curve while keeping the current color grade.
      const d=this.strokeDefaults;
      this.ink.configureV5(this.useGameStroke?{...this.v5Settings,
        nearWidth:d.nearWidth,farWidth:d.farWidth,widthFalloff:d.widthFalloff,
        opacityFalloff:d.opacityFalloff,reach:d.reach,projectedCap:d.projectedCap,
        fogInk:d.fogInk,npcInk:d.npcInk}:this.v5Settings);
    }
    this.shader.configure(this.settings, this.preset === 'cel-rich' || illustrated, this.preset === 'cel-hybrid',
      illustrated ? this.ink : undefined, usesInkMask(this.preset));
  }

  private apply() {
    if (isV7(this.preset)) this.lastV7 = this.preset;
    this.style = this.preset;
    this.configure();
    this.refresh();
  }

  setStyle(style: CelStyle, reset = false) {
    this.closeComparison();
    if(this.pilot?.edition){
      this.pilot.clearExpression();
      this.experiments.set(this.pilot.edition,this.presetData());
      this.pilot.edition=undefined;this.pilot.view.value=0;
      this.profiles['ink-v7']=tuning('ink-v7');
      this.settings={...CEL_PRESETS['ink-v7']};this.inkSettings={...INK_PROFILES['ink-v7']};
      this.v5Settings=readV5Settings();
    }
    if (style !== 'original') {
      if (reset || style !== this.preset) {
        this.settings = { ...CEL_PRESETS[style] };
        if (isInkPreset(style)) this.inkSettings = { ...INK_PROFILES[style] };
      }
      if (reset) this.v5Settings = readV5Settings();
      if (isV7(style)) {
        this.lastV7 = style;
        if (reset) this.profiles[style] = tuning(style);
      } else if (style !== 'ink-v6' && (isV5Depth(style) || isV5Colour(style))) this.lastV5 = style;
      this.preset = style;
      this.configure();
    }
    this.style = style;
    this.status.value = CEL_LABELS[style];
    this.refresh();
  }

  private toggle() {
    if(this.style==='original'&&this.lastEdition){this.choose(this.lastEdition);return;}
    this.lastEdition=this.pilot?.edition;
    this.setStyle(this.style === 'original' ? this.preset : 'original');
  }

  private recover() {
    this.setStyle('original');
    this.hudToggle.title = 'Cel shading stopped after a graphics error.';
    this.status.value = 'Cel shading stopped after a graphics error.';
    this.panel.hidden = false;
  }

  private drawCel(world: Scene, foreground: Scene | undefined, render: () => void) {
    this.drawingInk = isInkPreset(this.style);
    if (this.drawingInk && this.ink) {
      this.ink.v5Depth.value = Number(isV5Depth(this.style));
      this.ink.v5Colour.value = Number(this.settings.grade && isV5Colour(this.style));
      this.syncLiving();
      this.ink.v6.value = Number(this.style === 'ink-v6' || isV7(this.style));
      this.ink.warcamp.value = Number(this.gr.artWarcamp);
      this.ink.projectionY.value = this.gr.camera.projectionMatrix.elements[5];
      this.ink.aim.value = this.gr.artAim;
      this.ink.depthWidth.value = this.sceneryInkWidth;
      this.ink.characterWidth.value = this.settings.thickness;
      this.ink.characterDistance.value = this.settings.distance;
      this.ink.characterOpacity.value = this.settings.characters ? this.settings.opacity : 0;
      this.ink.weaponOpacity.value = this.settings.weapons ? this.settings.opacity : 0;
      this.ink.showMask.value = Number(this.showInkMask && usesInkMask(this.style));
      if(this.pilot&&this.ink.pilot){
        const p=this.pilot;
        this.ink.pilot.line.value=p.edition&&p.edition!=='ink-v8-a'?p.controls.line.value:0;
        this.ink.pilot.mask.value=Number(p.view.value===6);
        if(this.useGameStroke){
          this.ink.pilot.line.value=0;
          this.ink.characterOpacity.value=CEL_PRESETS[DEFAULT_CEL_PRESET].opacity;
        }
        if((!this.useGameStroke&&(p.edition==='ink-v81-clean'||p.edition==='ink-v8-clean'))||(p.view.value&&p.view.value!==6)){
          this.ink.characterOpacity.value=this.ink.weaponOpacity.value=0;
        }
      }
    }
    try {
      const draw=()=>this.shader.draw(world, foreground, render);
      if(this.pilot?.edition)this.pilot.draw(world,draw);else draw();
      return true;
    } catch (error) {
      console.warn('Cel shading stopped after a graphics error', error);
      this.drawingInk = false;
      this.recover();
      render();
      return false;
    } finally {
      this.drawingInk = false;
    }
  }

  get sceneryInkWidth() { return this.drawingInk && this.settings.scenery ? this.inkSettings.scenery : 0; }
  get coverageInk() { return this.drawingInk && usesInkMask(this.style) ? this.ink : undefined; }

  depthInk(depth: TextureNode, uv: Node<'vec2'>, near: Node<'float'>, far: Node<'float'>) {
    const ink = this.ink!;
    ink.depthWidth.value = this.sceneryInkWidth;
    return ink.contours(depth, uv, near, far);
  }

  private presetData() { return { preset: this.pilot?.edition??this.preset, settings: this.settings,
    level:this.pilot?.geometryLevel,painterly:this.pilot?.edition?this.pilot.values():undefined,
    ink: isInkPreset(this.preset) ? this.inkSettings : undefined, v5: this.v5Settings,
    v7: isV7(this.preset) ? this.profiles[this.preset] : undefined }; }

  private save() {
    try {
      localStorage.setItem(this.pilot?.edition?this.pilotStorage:STORAGE, JSON.stringify(this.presetData()));
      this.status.value = 'Tuning saved in this browser.';
    } catch { this.status.value = 'Browser storage is unavailable.'; }
  }

  private export() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(this.presetData(), null, 2)], { type: 'application/json' }));
    const link = el('a'); link.href = url; link.download = (this.pilot?.edition??this.preset) + '.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private import(data: { preset?: unknown; settings?: unknown; ink?: unknown; v5?: unknown; v7?: unknown;level?:number;painterly?:Record<string,unknown> }) {
    const edition=this.pilot&&isEdition(data?.preset)?data.preset:undefined;
    const style = edition?'ink-v7':celStyle(data?.preset);
    if (!style || style === 'original' || !data.settings || typeof data.settings !== 'object') throw Error('Invalid cel preset');
    if(edition&&!this.foxAvailable)throw Error('Select Fox before importing a pilot preset.');
    if(this.pilot){this.pilot.clearExpression();this.pilot.edition=edition;this.pilot.reset(data.painterly);if(data.level!==undefined&&Number.isInteger(data.level)&&data.level>=-1&&data.level<=4)this.pilot.geometryLevel=data.level;this.pilot.view.value=0;}
    this.preset = style;
    this.settings = readCelSettings(data.settings, style);
    if (isInkPreset(style)) this.inkSettings = readInkSettings(data.ink, style);
    this.v5Settings = readV5Settings(data.v5);
    if (isV7(style)) this.profiles[style] = tuning(style, data.v7);
    this.apply();
    this.status.value = 'Preset imported.';
  }

  private setupComparison() {
    this.compare.className = 'cel-compare';
    this.compare.hidden = true;
    this.compareBase.className = 'cel-before'; this.compareStyle.className = 'cel-after';
    this.divider.type = 'range'; this.divider.max = '100'; this.divider.value = '50';
    this.divider.setAttribute('aria-label', 'Rendering comparison split');
    this.divider.addEventListener('input', () => this.compare.style.setProperty('--split', `${this.divider.value}%`));
    const close = button(this.pilot?'Back to lab':'Back to game', () => this.closeComparison());
    this.compare.append(this.newFrame, this.oldFrame, el('i'), this.compareBase, this.compareStyle, this.divider, close);
  }

  private requestComparison() {
    if (document.pointerLockElement) document.exitPointerLock();
    if (this.style === 'original') this.setStyle(this.preset);
    this.compareStyle.textContent = CEL_LABELS[this.style];
    this.compareBase.textContent = isV7(this.style) ? CEL_LABELS['ink-v6'] : this.style === 'ink-v6' ? CEL_LABELS['ink-v5']
      : isV5Depth(this.style) || isV5Colour(this.style) ? CEL_LABELS['ink-v4'] : 'Original';
    this.capture = true;
    if(this.pilot?.edition){this.compareStyle.textContent=editions[this.pilot.edition];this.compareBase.textContent=this.pilot.hero89?'Ink V8.8C':this.pilot.refined?'Ink V8.7C':this.pilot.bespoke?'Ink V8.6':this.pilot.atlas?'Ink V8.5C':this.pilot.surface?'Ink V8.4C':this.pilot.craft?'Ink V8.3C':this.pilot.studio?'Ink V8.2':this.pilot.premium?'Ink V8.1':this.pilot.heroic?'Ink V8':CEL_LABELS['ink-v7'];}
  }

  private closeComparison() {
    this.capture = false;
    this.compare.hidden = true;
    this.oldFrame.width = this.newFrame.width = 0;
  }

  private copyFrame(target: HTMLCanvasElement) {
    const w = Math.min(this.canvas.width, 1920);
    target.width = w; target.height = Math.round(w * this.canvas.height / this.canvas.width);
    target.getContext('2d', { alpha: false })!.drawImage(this.canvas, 0, 0, target.width, target.height);
  }

  draw(world: Scene, foreground: Scene | undefined, render: () => void) {
    if (this.style === 'original') render();
    else if (this.capture && !this.shader.warming) {
      this.capture = false;
      if(this.pilot?.edition){
        const saved=this.presetData(),view=this.pilot.view.value;
        if(this.pilot.hero89)this.choose('ink-v88');else if(this.pilot.refined)this.choose('ink-v87');else if(this.pilot.bespoke)this.choose('ink-v86');else if(this.pilot.atlas)this.choose('ink-v85');else if(this.pilot.surface)this.choose('ink-v84');else if(this.pilot.craft)this.choose('ink-v83');else if(this.pilot.studio)this.choose('ink-v82');else if(this.pilot.premium)this.choose('ink-v81');else if(this.pilot.heroic)this.choose('ink-v8');else this.setStyle('ink-v7',true);
        this.drawCel(world,foreground,render);
        this.import(saved);this.pilot.view.value=view;
      }else if (isV5Depth(this.style) || isV5Colour(this.style)) {
        const { style, preset, settings, inkSettings } = this;
        const base = isV7(style) ? 'ink-v6' : style === 'ink-v6' ? 'ink-v5' : 'ink-v4';
        this.style = this.preset = base;
        this.settings = style === 'ink-v6' ? settings : { ...CEL_PRESETS[base] };
        this.inkSettings = style === 'ink-v6' ? inkSettings : { ...INK_PROFILES[base] };
        this.configure();
        const rendered = this.drawCel(world, foreground, render);
        Object.assign(this, { style, preset, settings, inkSettings });
        this.configure();
        if (!rendered) { this.recover(); return false; }
      } else render();
      this.copyFrame(this.oldFrame);
      // Existing PassNodes cache by frame id. Advance that id to resample the same simulation state.
      const renderer = this.gr.renderer as unknown as { _nodes: { nodeFrame: { frameId: number } } };
      renderer._nodes.nodeFrame.frameId++;
      if (!this.drawCel(world, foreground, render)) return false;
      this.copyFrame(this.newFrame);
      const box = this.canvas.getBoundingClientRect();
      Object.assign(this.compare.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
      this.compare.hidden = false;
      this.compare.querySelector('button')?.focus();
      return true;
    } else this.drawCel(world, foreground, render);
    this.updateStats();
    return false;
  }

  private updateStats() {
    if (this.stats.hidden || performance.now() < this.nextStats) return;
    this.nextStats = performance.now() + 350;
    const g = this.gr;
    if (g.fps === undefined || g.frameMs === undefined || g.frameTris === undefined) {
      this.stats.value = `${this.canvas.width} × ${this.canvas.height} · ${g.renderer.info.render.triangles.toLocaleString()} triangles`;
      return;
    }
    const timing = g.gpuTiming && g.gpuMs ? ` · GPU ${g.gpuMs.toFixed(1)} ms` : '';
    this.stats.value = `${g.backend} · ${Math.round(g.fps)} FPS · ${g.frameMs.toFixed(1)} ms${timing}\n${g.frameCalls} draws · ${g.frameTris.toLocaleString()} triangles · ${this.canvas.width} × ${this.canvas.height}`;
  }
}
