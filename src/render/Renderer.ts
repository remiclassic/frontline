import {campLight} from '../warcamp/DirectionalTimber';
import { configureFrame, dimensions, displayOptions, wideStrength } from '../core/Resolution';
import * as THREE from 'three/webgpu';
import { underCover } from '../sim/FrostRoute';
import { VegetationMesh, type VegLod, type VegRanges } from './VegLod';
import { AncientHorizon } from './AncientHorizon';
import { Phenomena } from './Phenomena';
import { Settings, type Quality } from '../core/Settings';
import { AutoQuality, detailScale } from './Graphics';
import type { MapDef } from '../world/MapDef';
import type { Terrain } from '../world/Terrain';
import type { TimeOfDay, Weather } from '../config';
import { pass, vec3, vec4, texture, screenUV, vec2, uniform, smoothstep, reference } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { LOOK, makeSky, makeFog, grade } from './Look';
import { shower, skyLight, solarArc, startHour } from './Daylight';
import { atmosphere, region, regionalSun, type Precip, type Region } from './Atmosphere';
import { WeatherField } from './WeatherField';
import { FloatingIsles } from './FloatingIsles';
import { NorthernLights } from './NorthernLights';
import { cloudBanks, cloudGeometry } from './Clouds';
import { WOODLAND } from './creatures/Culture';
import { CelRenderer } from './CelRenderer';
import { living, tuning } from './LivingWorld';
import { CEL_PRESETS, DEFAULT_CEL_PRESET } from './CelPresets';
import {campFox,fieldFox,foxParts} from '../dev/FoxParts';
import {Painterly} from '../dev/Painterly';
import { gameInk } from './GameInk';
import type { IllustratedInk } from './IllustratedInk';

interface QualityDef { shadow: number; shadowR: number; fogNear: number; fogFar: number; grass: boolean; pxCap: number; particles: number; /** post-processing tier: 0 none, 1 colour grade, 2 + bloom, 3 + ambient occlusion */ post: number; detail: boolean; clouds: boolean; water: boolean;
  /** woodland vegetation detail distances (VegLod): full trees to `near`, simple trees to `mid`, full grass to `grassNear`, then `grassKeep` of the clumps */
  veg: VegRanges; }
export const QUALITY: Record<Quality, QualityDef> = {
  low: { shadow: 0, shadowR: 0, fogNear: 80, fogFar: 320, grass: true, pxCap: 1, particles: 0.5, post: 0, detail: false, clouds: false, water: false, veg: { near: 20, mid: 60, grassNear: 13, grassKeep: 0.22, sparse: true } },
  medium: { shadow: 1024, shadowR: 55, fogNear: 100, fogFar: 450, grass: true, pxCap: 1.25, particles: 0.8, post: 1, detail: true, clouds: true, water: true, veg: { near: 30, mid: 90, grassNear: 20, grassKeep: 0.3 } },
  high: { shadow: 2048, shadowR: 70, fogNear: 120, fogFar: 520, grass: true, pxCap: 1.5, particles: 1, post: 2, detail: true, clouds: true, water: true, veg: { near: 40, mid: 120, grassNear: 28, grassKeep: 0.4 } },
  ultra: { shadow: 4096, shadowR: 90, fogNear: 140, fogFar: 640, grass: true, pxCap: 2, particles: 1, post: 3, detail: true, clouds: true, water: true, veg: { near: 55, mid: 160, grassNear: 38, grassKeep: 0.5 } },
  max: { shadow: 4096, shadowR: 90, fogNear: 170, fogFar: 800, grass: true, pxCap: 3, particles: 1, post: 3, detail: true, clouds: true, water: true, veg: { near: 60, mid: 180, grassNear: 41, grassKeep: 0.7 } },
};

const HORIZON = 0xc9d8dc;


/** Owns the Three.js WebGPU renderer (WebGL 2 fallback), scene, lighting, sky and performance scaling. */
const clampN = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
type GameplayInterior = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; foreground?: THREE.Scene; overlay?: (renderer: THREE.WebGPURenderer) => void };
export class GameRenderer {
  celPreview?: import('../dev/CelPreview').CelPreview;
  artAim = 0;
  get labSettings() { return this.settings.data; }
  get artWarcamp() { return this.landscape?.id === 'warcamp'; }
  private inkDepth = false;
  private readonly worldProfile = tuning(DEFAULT_CEL_PRESET);
  private readonly coarsePointer = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  private syncWorld() {
    const {quality,reducedMotion} = this.settings.data;
    living.configure(DEFAULT_CEL_PRESET,this.worldProfile,quality,reducedMotion,this.coarsePointer);
  }
  private defaultInk?: IllustratedInk;
  private playerFox?:Painterly;
  private coverageInk?: IllustratedInk;
  private inkPolish = false;
  private coverageOverlay?: THREE.RenderTarget;
  private gameLighting?: CelRenderer;
  private stage?: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; ink: IllustratedInk; ao: boolean;
    pipeline: THREE.RenderPipeline; passes: { dispose(): void }[] };
  private stageHands?: { target: THREE.RenderTarget; quad: THREE.QuadMesh; material: THREE.NodeMaterial };
  previewLayer?: import('./viewmodel/Layer').Layer;
  viewmodel?: import('./ViewModel').ViewModel;
  private overlay = new THREE.RenderTarget(1,1,{samples:4,type:THREE.HalfFloatType,
    resolveDepthBuffer:false,storeMultisampledColorBuffer:false,storeMultisampledDepthBuffer:false});
  private overlayEmpty=false;
  private emptyScene=new THREE.Scene();
  private clearColour=new THREE.Color();
  removeViewmodel(){
    this.viewmodel=undefined;
    this.overlay.setSize(1,1);
    this.overlayEmpty=false;
  }
  renderer!: THREE.WebGPURenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(75, 1, 0.07, 2600);
  sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  hemi = new THREE.HemisphereLight(0xc4dcf5, 0x6b6248, 1.15);
  /** soft light from the far side of the sun so shaded faces keep their form */
  fill = new THREE.DirectionalLight(0xbfd4f0, 0.5);
  private pipeline: THREE.RenderPipeline | null = null;
  private readonly passes: { dispose(): void }[] = [];
  private readonly wide = uniform(0);
  get edgeCorrection() { return this.pipeline ? this.wide.value : 0; }
  private pipeKey = '';
  private pipeDirty = true;
  /** values the environment is easing towards (smooth weather and time changes) */
  private env: { c: [THREE.Color, THREE.Color][]; n: [{ value: number } | { intensity: number } | THREE.WebGPURenderer, string, number][] } = { c: [], n: [] };
  private envSnap = true;
  postActive = '';
  /** shared look uniforms (exposed for the debug tools) */
  look = LOOK;
  backend = 'unknown';
  fps = 60;
  frameMs = 16.6;
  dynScale = 1;
  private auto = new AutoQuality('high');
  private maxDimension = 8192;
  grass: THREE.Object3D[] = [];
  particleScale = 1;
  private sky!: THREE.Mesh;
  private clouds!: THREE.Mesh;
  private inValley = false;
  private weatherSeconds = 0;
  private previousFlash = 0;
  private cloudAngle = 0;
  hour = 16.5;
  /** Fixed intensity for the environment inspector. */
  rainfall: number | null = null;
  private frames = 0;
  private acc = 0;
  private slowT = 0;
  private fastT = 0;
  private sunDir = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
  private readonly shadowRight = new THREE.Vector3();
  private readonly shadowUp = new THREE.Vector3();
  private fogNearMul = 1;
  private fogFarMul = 1;
  readonly weatherField = new WeatherField();
  readonly isles = new FloatingIsles();
  readonly phenomena = new Phenomena();
  private readonly horizon = new AncientHorizon();
  private readonly aurora = new NorthernLights();
  private landscape?: MapDef;
  private area: Region = 'meadow';
  private fogT = { near: 120, far: 520 };
  raining = false;
  /** 0 … 1 precipitation strength, eased so showers build and clear */
  private rainK = 0;
  private easing = false;
  dusty = false;
  snowing = false;
  /** brightness applied to unlit particles so smoke and dust match the time of day */
  ambientK = 1;
  envKey = '';

  constructor(private canvas: HTMLCanvasElement, private settings: Settings) {}

  gpuName = '';
  /** frames between shadow-map redraws (see update) */
  shadowEvery = 1;
  /** non-zero pins the shadow interval (profiling and ?shadowevery=N) */
  forceShadowEvery = Number(new URLSearchParams(location.search).get('shadowevery')) || 0;
  private shadowTick = 0;
  /** GPU timing costs a little, so it is only switched on for benchmark and ?gpu runs. */
  private wantGpuTime = /[?&](bench|benchsuite|gpu|profile)\b/.test(location.search);
  /** true when the browser really grants GPU timestamp queries */
  gpuTiming = false;
  /** last measured GPU time for a whole frame, in ms (0 until the first result arrives) */
  gpuMs = 0;
  gpuSamples: number[] = [];
  private gpuBusy = false;
  /** draw calls and triangles of the frame just rendered, all passes included */
  frameCalls = 0;
  frameTris = 0;
  private pollGpu() {
    if (!this.gpuTiming || this.gpuBusy) return;
    this.gpuBusy = true;
    void this.renderer.resolveTimestampsAsync('render' as any).then((ms: any) => { if (typeof ms === 'number' && ms > 0) { this.gpuMs = ms; if (this.gpuSamples.length < 20000) this.gpuSamples.push(ms); } }).catch(() => { this.gpuTiming = false; }).finally(() => { this.gpuBusy = false; });
  }

  private async createRenderer(forceWebGL: boolean) {
    const renderer = new THREE.WebGPURenderer({ canvas: this.canvas, powerPreference: 'high-performance',
      antialias: true, forceWebGL, trackTimestamp: this.wantGpuTime });
    await renderer.init();
    return renderer;
  }

  private configureRenderer(renderer: THREE.WebGPURenderer) {
    this.renderer = renderer;
    const lost = renderer.onDeviceLost.bind(renderer);
    renderer.onDeviceLost = info => {
      lost(info);
      if (renderer === this.renderer && !this.recovering) void this.recoverRenderer(renderer, info.api);
    };
    this.backend = (this.renderer.backend as any).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
    // Use the active adapter for local preset selection and render-target limits.
    try {
      const b = this.renderer.backend as any;
      this.maxDimension = b.device?.limits?.maxTextureDimension2D || (b.gl && Math.min(b.gl.getParameter(b.gl.MAX_TEXTURE_SIZE), b.gl.getParameter(b.gl.MAX_RENDERBUFFER_SIZE))) || 8192;
      if (this.backend === 'WebGPU') { const i = b.adapter?.info ?? b.device?.adapterInfo; this.gpuName = String(i?.description || [i?.vendor, i?.architecture].filter(Boolean).join(' ') || ''); }
      else { const gl = b.gl as WebGL2RenderingContext | undefined, ext = gl?.getExtension('WEBGL_debug_renderer_info'); this.gpuName = String((ext && gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl?.getParameter(gl.RENDERER) || ''); }
    } catch { this.gpuName = ''; }
    // one frame here is several passes (shadows, scene, post); count them together instead of per pass
    this.renderer.info.autoReset = false;
    this.gpuTiming = this.wantGpuTime && !!(this.renderer.backend as any).trackTimestamp && (this.backend === 'WebGPU' || !!(this.renderer.backend as any).disjoint);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
  }

  onDisplayRestored?: () => void;
  private recovering = false;
  private restoreDisplay() {
    if (document.hidden || this.recovering) return;
    this.resize();
    this.sun.shadow.needsUpdate = true;
    this.onDisplayRestored?.();
  }

  // Three's WebGPU renderer permanently stops drawing after device loss,
  // even on its WebGL backend. Keep the canvas, scene and match, but replace
  // the renderer and all passes that captured it. Only WebGL emits restored.
  private async recoverRenderer(old: THREE.WebGPURenderer, api: 'WebGL' | 'WebGPU') {
    this.recovering = true;
    const restored = api === 'WebGL' ? new Promise<void>(resolve => {
      this.canvas.addEventListener('webglcontextrestored', () => resolve(), { once: true });
    }) : Promise.resolve();
    const notice = document.createElement('div');
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'position:fixed;inset:45% auto auto 50%;transform:translateX(-50%);z-index:10000;padding:16px;background:#10171e;color:#fff4d6';
    notice.textContent = 'Restoring graphics…';
    document.body.append(notice);
    const offerReload = () => {
      notice.textContent = 'Graphics unavailable. Reloading will leave this session. ';
      const reload = document.createElement('button');
      reload.textContent = 'Reload';
      reload.onclick = () => location.reload();
      notice.append(reload);
    };
    const timeout = window.setTimeout(offerReload, 15000);
    try {
      const loop = old.getAnimationLoop();
      await old.setAnimationLoop(null);
      this.releaseStage();
      this.releasePipeline();
      this.pipeKey = '';
      this.pipeDirty = true;
      this.overlayEmpty = false;
      await old.dispose().catch(error => console.warn('Lost device cleanup failed', error));
      await restored;
      if (document.hidden) await new Promise<void>(resolve => {
        document.addEventListener('visibilitychange', () => resolve(), { once: true });
      });
      const next = await this.createRenderer(api === 'WebGL');
      this.configureRenderer(next);
      next.toneMappingExposure = old.toneMappingExposure;
      for (const target of this.env.n) if (target[0] === old) target[0] = next;
      this.recovering = false;
      this.restoreDisplay();
      await next.setAnimationLoop(loop);
      notice.remove();
    } catch (error) {
      console.error('Graphics recovery failed', error);
      offerReload();
    } finally {
      clearTimeout(timeout);
    }
  }

  async init() {
    const webgl = new URLSearchParams(location.search).has('webgl') || !('gpu' in navigator);
    try {
      this.configureRenderer(await this.createRenderer(webgl));
    } catch (err) {
      if (webgl) throw err;
      console.warn('WebGPU init failed, falling back to WebGL 2', err);
      this.configureRenderer(await this.createRenderer(true));
    }

    const scene = this.scene;
    // The scene stays at the origin. Rebuilding its identity transform would
    // force a world-matrix refresh down every branch, including baked scenery
    // and the character poses already updated by ActorBatch.sync().
    scene.matrixAutoUpdate = false;
    scene.background = new THREE.Color(HORIZON);
    scene.fog = new THREE.Fog(HORIZON, 120, 520);
    scene.add(this.camera);
    scene.add(this.hemi);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.fill.castShadow = false;
    scene.add(this.fill);
    scene.add(this.fill.target);
    this.sky = makeSky();
    this.clouds=cloudBanks();
    scene.add(this.sky,this.clouds,this.aurora.mesh);
    scene.fogNode = makeFog();

    scene.add(this.weatherField.mesh, this.weatherField.shafts);

    this.applyQuality();
    this.resize();
    if (import.meta.env.DEV) {
      const query = new URLSearchParams(location.search);
      if (query.get('celDebug') === '1' || query.has('renderStyle') || query.get('artLab') === '1') {
        const { CelPreview } = await import('../dev/CelPreview');
        this.celPreview = new CelPreview(this, this.canvas, query);
      }
    }
    if (!this.celPreview) {
      this.syncWorld();
      const { ink, lighting } = gameInk(this.renderer);
      this.defaultInk = ink;
      this.gameLighting = lighting;
    }
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.restoreDisplay());
    window.addEventListener('pageshow', () => this.restoreDisplay());
    this.settings.onChange((k, adaptive) => {
      if (k === 'resolution' || k === 'quality' || k === 'renderScale' || k === 'dynRes' || k === 'dynTarget') {
        if (!adaptive) this.auto = new AutoQuality(this.settings.data.quality);
        this.dynScale = 1;
        this.dynCeil = 2;
        this.slowT = this.fastT = 0;
      }
      if (k === 'dynTarget') this.resize();
      if (k === 'resolution' || k === 'quality' || k === 'renderScale' || k === 'dynRes' || String(k).startsWith('fx')) { this.applyQuality(); this.resize(); }
    });
  }

  get q() { return QUALITY[this.settings.data.quality]; }
  get lodScale() { return detailScale(this.settings.data.quality, this.settings.data.lod); }

  setLandscape(map: MapDef, terrain: Terrain, veg?: VegLod) {
    const kingsfall = map.id === 'kingsfall';
    const skyFor = (m?: MapDef) => m?.id === 'kingsfall' ? 'kingsfall' : region(m, m?.weather.precip ?? 'rain');
    const sky = skyFor(map);
    if (sky !== skyFor(this.landscape)) {
      this.clouds.geometry.dispose();
      this.clouds.geometry = cloudGeometry(sky);
    }
    this.landscape = map;
    LOOK.winterCity.value=map.id==='frostfall'?1:0;
    // Start each landscape with a gap above the morning and afternoon
    // sun. The wind carries the banks across it as the sky clock advances.
    this.cloudAngle = 0;
    const crisp = kingsfall ? 1 : map.id === 'warcamp' || map.id === 'frostfall' ? 0 : .5;
    this.sun.shadow.bias = -.0006 + .00028 * crisp;
    this.sun.shadow.normalBias = .06 - .022 * crisp;
    this.sun.shadow.radius = 1 - .2 * crisp;
    this.envKey = '';
    LOOK.fogBase.value = map.terrain.base + map.terrain.amp * .35;
    this.weatherField.setTerrain(terrain);
    this.isles.setMap(this.scene, map);
    this.horizon.setMap(this.scene,map,this.isles);
    this.phenomena.setMap(this.scene,map,terrain,this.isles,veg);
  }

  /** Relight the scene for a time of day and weather. */
  setEnvironment(time: TimeOfDay, weather: Weather, look: MapDef['lighting'] & { valley?:boolean } = { sun: 0xffffff, sky: 0xffffff, fog: 1, exposure: 1 }, precip: Precip = 'rain', ease = false, hour = startHour[time]) {
    this.hour = hour;
    this.inValley=!!look.valley;
    // The colour cache advances only every 0.75 s. Long shadows need the exact clock.
    const arc = solarArc(hour, this.inValley);
    this.sunDir.fromArray(arc.dir).normalize();
    // Align the morning light with the opening between the abbey and
    // wisteria. Rotate the whole arc, including the directional shadows.
    const kingsfall = this.landscape?.id === 'kingsfall';
    if (kingsfall) {
      this.sunDir.y *= .9;
      this.sunDir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, .315).normalize();
    }
    LOOK.sunDir.value.copy(this.sunDir);
    const key = [time,Math.round(hour*120),weather,look.sun,look.sky,look.fog,look.exposure,precip,look.snow,this.inValley].join('/');
    if (key === this.envKey && (ease || !this.easing)) return;
    this.envKey = key;
    const T = skyLight(arc), night = T.night;
    const wet = weather === 'rain' && precip === 'rain';
    this.area = region(this.landscape, precip);
    const air = atmosphere(this.area, T, weather, look.sky);
    const { hor, mid, zen, cloud } = air;
    const city=this.landscape?.id==='frostfall';
    let sunI = T.sunI, hemiI = T.hemiI;
    this.fogNearMul = this.inValley?.22:1; this.fogFarMul = T.fog;
    if (weather !== 'clear') {
      sunI *= weather === 'overcast' ? .61 : .39;
      hemiI *= weather === 'rain' ? 1.0 : 1.12;
      if (weather === 'fog') { this.fogNearMul = 0.08; this.fogFarMul *= 0.27; }
      else if (weather === 'rain') { this.fogNearMul = 0.4; this.fogFarMul *= 0.55; }
      else this.fogFarMul *= 0.85;
    }
    const sunCol = new THREE.Color(T.sun).multiply(new THREE.Color(look.sun));
    // woodland look (docs/ART_DIRECTION.md §12): warmer sun, so the cool sky fill reads as blue-violet shade
    if (WOODLAND) sunCol.multiply(new THREE.Color(1.07, .975, .90).lerp(new THREE.Color(1,1,1),night));
    if (precip === 'snow') sunCol.lerp(new THREE.Color(0xb5f1ff), (weather === 'rain' ? .68 : .23) * (1-night));
    this.fogFarMul *= look.fog;
    if(city){
      const day=1-night;
      // Cool indirect light behind warm window glass. Preserve the
      // separation of the city blocks without veiling the nearest street.
      hor.lerp(new THREE.Color(0xd8def0),.44*day);
      mid.lerp(new THREE.Color(0x8495ae),.65*day);
      zen.lerp(new THREE.Color(0x516680),.67*day);
      cloud.lerp(new THREE.Color(0xdde1ee),.56*day);
      air.fill.lerp(new THREE.Color(0xc4d4ed),.45*day);
      air.ground.lerp(new THREE.Color(0x9296ac),.34*day);
      air.fog.lerp(new THREE.Color(0xb5c6df),.59*day);
      if(night>0){
        // Pale ice picks up the moon, while the last light of the port
        // drifts up under the banks of low cloud.
        hor.lerp(new THREE.Color(0x85697c),.53*night);
        mid.lerp(new THREE.Color(0x1d4057),.85*night);
        zen.lerp(new THREE.Color(0x071126),.93*night);
        cloud.lerp(new THREE.Color(0x42647e),.67*night);
        air.fog.lerp(new THREE.Color(0x567588),.46*night);
        air.fill.lerp(new THREE.Color(0x92b0c5),.72*night);
        air.ground.lerp(new THREE.Color(0x4e5369),.58*night);
        sunCol.lerp(new THREE.Color(0xb6e7ff),.78*night);
        sunI+=.4*night;
        this.fogFarMul*=1-.11*night;
      }
      this.fogNearMul*=.66;
      this.fogFarMul*=.9;
    }
    const clear = weather === 'clear';
    // The sun first catches the high ridges while the valley is still in
    // mist. Blend the low beam in through dawn without changing moonlight.
    const altitude = THREE.MathUtils.smoothstep(T.dir[1], .08, .35);
    const dawn = kingsfall ? altitude : THREE.MathUtils.lerp(altitude, 1, .6 * (1 - night));
    const daylight = this.landscape && !this.inValley && !city && (clear || weather === 'overcast')
      ? (1 - night) * dawn : 0;
    const orchard = kingsfall ? daylight : 0;
    const grazing = 1 - THREE.MathUtils.smoothstep(this.sunDir.y, .4, .9);
    let light = orchard, clarity = orchard;
    if (this.inValley && arc.golden > 0) {
      // The avenue faces the setting sun. Light the shadowed side of the
      // gate and the player's cloak with diffuse bounce from the plaza.
      const dusk=arc.golden*(clear?1:weather==='overcast'?.54:.16);
      light=dusk;
      sunI*=1-.084*dusk;
      hemiI*=1+.22*dusk;
      air.ground.lerp(new THREE.Color(0xbb8b87),.68*dusk);
      air.fill.lerp(new THREE.Color(0xd4d4ff),.55*dusk);
      hor.lerp(new THREE.Color(0xffad95),.86*dusk);
      mid.lerp(new THREE.Color(0x9385c9),.66*dusk);
      zen.lerp(new THREE.Color(0x394890),.67*dusk);
      cloud.lerp(new THREE.Color(0xffb0ab),.8*dusk);
      air.fog.lerp(new THREE.Color(0xceafd6),.56*dusk);
      air.depth*=1-.23*dusk;
    } else if (orchard > 0) {
      // Strong grazing light leaves a gold edge on the roofline. Ease it
      // off when the sun is overhead so pale floors keep their colour.
      sunI *= 1 + (clear ? .24 + .94 * grazing : .78 + 1.5 * grazing) * orchard;
      sunCol.lerp(new THREE.Color(0xffce91), .37 * grazing * orchard);
      hemiI *= 1 - (clear ? .09 : .29) * orchard;
      air.fill.lerp(new THREE.Color(0x9fb9ed), .83 * orchard);
      air.ground.lerp(new THREE.Color(0xa78582), .68 * orchard);
      hor.lerp(new THREE.Color(0xffe2c7), .5 * orchard);
      mid.lerp(new THREE.Color(0x447bc7), .95 * orchard);
      zen.lerp(new THREE.Color(0x224287), .89 * orchard);
      cloud.lerp(new THREE.Color(0xffddc9), .86 * orchard);
      air.fog.lerp(new THREE.Color(0x8fa9d8), .8 * orchard);
      air.mist *= 1 - (.54 - .22 * grazing) * orchard;
      air.depth *= 1 - .48 * orchard;
    } else if (daylight > 0) {
      // Rebalance direct and reflected light at low angles.
      const beam = regionalSun(this.area, air, sunCol, daylight, grazing, clear);
      sunI *= beam.direct;
      hemiI *= beam.diffuse;
      light = beam.light;
      clarity = beam.clarity;
    }
    // Keep rain and smoke along the ground while exposing the upper
    // galleries against a cooler sky. Only the optical mix changes here.
    const district=this.landscape?.id;
    const day=1-night;
    if(district==='valley'||district==='capital'){
      const royal=district==='capital', sky=daylight*(clear?1:weather==='overcast'?.77:0);
      air.fill.lerp(new THREE.Color(royal?0xaecbff:0xabbef3),.54*sky);
      air.ground.lerp(new THREE.Color(royal?0xcfa786:0xc28c72),.34*sky);
      air.fog.lerp(new THREE.Color(royal?0xaccff5:0xb3c7ea),.49*sky);
      mid.lerp(new THREE.Color(royal?0x569cef:0x6699dd),.64*sky);
      if(royal)sunI*=1+sky*.082;
      hemiI*=1-sky*.068;
      if(clear)air.depth*=1-sky*.113;
      air.mist*=1-sky*(royal?.28:.08);
    } else if(district==='hollowlands'||district==='ironwood'||district==='jungle'||district==='briarwood'||district==='dreadmarsh'){
      const copper=district==='briarwood'||district==='hollowlands', wetland=district==='dreadmarsh';
      const rays=daylight*(clear?1:weather==='overcast'?.67:0);
      air.fill.lerp(new THREE.Color(copper?0xb4bbef:0x9fd9ea),.51*rays);
      air.ground.lerp(new THREE.Color(copper?0xdc7940:0x849b58),.4*rays);
      air.fog.lerp(new THREE.Color(copper?0xced4f6:0x92cace),.46*rays);
      mid.lerp(new THREE.Color(copper?0x5675bc:0x4987ae),.46*rays);
      // Keep the low banks of mist separate from the aerial fade so that
      // the suspended lanterns and high canopies stay legible.
      if(clear)air.depth*=1-.123*rays;
      air.mist*=1+(wetland?-.06:.21)*rays;
      if(wetland&&weather==='fog')this.fogFarMul*=1+.17*day;
    } else if(district==='mourning'||district==='ravenspike'){
      const canal=district==='mourning';
      const veil=day*(clear?.39:weather==='fog'?.22:1);
      air.fog.lerp(new THREE.Color(canal?0x8e9cba:0x878799),.64*veil);
      air.fill.lerp(new THREE.Color(0xa5b6de),.48*veil);
      mid.lerp(new THREE.Color(canal?0x596586:0x595675),.59*veil);
      cloud.lerp(new THREE.Color(0x9398b5),.52*veil);
      if(canal && weather==='rain')this.fogFarMul*=1+.33*day;
      air.depth*=1-.19*veil;
      air.mist*=1+.15*veil;
    } else if(this.area==='cinder'){
      const ash=daylight;
      air.fog.lerp(new THREE.Color(0xbb7372),.48*ash);
      air.fill.lerp(new THREE.Color(0xa88bb2),.51*ash);
      mid.lerp(new THREE.Color(0x6f557e),.72*ash);
      cloud.lerp(new THREE.Color(0xe79483),.58*ash);
      air.depth*=1-.065*ash;
    } else if(district==='blackhammer'||district==='iron'||district==='titans-reach'||district==='reactor'){
      const steel=daylight;
      air.fog.lerp(new THREE.Color(district==='blackhammer'?0x9390b2:0x87a4c5),.51*steel);
      air.depth*=1-.036*steel;
      air.fill.lerp(new THREE.Color(0x94b6e1),.45*steel);
      air.ground.lerp(new THREE.Color(district==='blackhammer'?0xc8784c:0x997979),.38*steel);
      if(!clear)sunI*=1+.04*steel;
    }
    // Keep cool indirect light in the gorges and warm direct light on
    // exposed terraces. Preserve the weather cycle and night transitions.
    if(district){
      const coast=['ebbgate','ledger','vermilion','chainhaven','windlass'].includes(district);
      const mountain=['glacier','cairns','oathstone','longnight'].includes(district);
      const desert=district==='meridian'||district==='silt';
      const cavern=['exchange','understep','cinder','amber'].includes(district);
      const storm=district==='whirlpool'||district==='farlantern';
      const dusk=['reedlight','lanternfleet','loft','hollow'].includes(district);
      if(coast||mountain||desert){
        const k=day*(clear?1:.54);
        air.fill.lerp(new THREE.Color(mountain?0xa0c6ff:0xacc0ef),.69*k);
        air.ground.lerp(new THREE.Color(desert?0xdc9269:mountain?0x937ba8:0x8eb3af),.38*k);
        air.fog.lerp(new THREE.Color(desert?0xceb5ac:mountain?0xbcbfe9:0x95cbe9),.52*k);
        mid.lerp(new THREE.Color(desert?0x6997d2:0x548ee0),k*(desert?.83:.38));
        hor.lerp(new THREE.Color(desert?0xf2d0af:0xc0e4ff),k*.47);
        sunCol.lerp(new THREE.Color(0xffe5c8),.31*k);
        sunI*=1+.08*k;hemiI*=1-.17*k;
        air.depth*=1-.18*k;
      }else if(cavern){
        air.fill.lerp(new THREE.Color(0x7984b5),.46);
        air.fog.lerp(new THREE.Color(district==='understep'?0x619eab:0x755465),.58);
        air.ground.lerp(new THREE.Color(0xd17352),.42);
        air.depth*=.82;hemiI*=.82;
      }else if(storm||dusk){
        const twilight=storm?.66:.38;
        mid.lerp(new THREE.Color(storm?0x233960:0x524c86),twilight);
        hor.lerp(new THREE.Color(storm?0x817791:0xc27782),.31);
        air.fill.lerp(new THREE.Color(0x92b6db),.38);
        air.fog.lerp(new THREE.Color(storm?0x435b79:0x405781),.57);
        air.ground.lerp(new THREE.Color(0x765a59),.42);
        hemiI*=1+.34*night;
      }
    }
    // The far plane also controls scenery culling. Keep its normal budget.
    this.fogNearMul *= 1 + (kingsfall ? .5 : .19) * clarity;
    const cloudShade = cloud.clone().multiplyScalar(this.inValley ? .26 : .53 - .26 * light).lerp(mid, .53);
    const overcastSun = .25 + (city ? .48 * night : (kingsfall ? .57 : .29) * light);
    const E = this.env;
    E.c = [[this.sun.color, sunCol], [this.hemi.color, air.fill], [this.hemi.groundColor, air.ground],
      [LOOK.hor.value, hor], [LOOK.mid.value, mid], [LOOK.zen.value, zen], [LOOK.fogCol.value, air.fog], [this.scene.background as THREE.Color, hor],
      [this.weatherField.fleck, air.fleck],
      [LOOK.cloudCol.value, cloud], [LOOK.cloudShade.value, cloudShade],
      [LOOK.sunCol.value, sunCol.clone().multiplyScalar(1-night*.46)],
      [this.fill.color, air.fill.clone().lerp(new THREE.Color(0x998ccd), .28).lerp(new THREE.Color(0x7487cf),night)],
      [LOOK.tint.value, new THREE.Color(0xfffbf6).lerp(new THREE.Color(0xdaeaff),night)]];
    E.n = [[this.sun, 'intensity', sunI], [this.hemi, 'intensity', hemiI * (clear ? 1.29 : 1.68)],
      [this.weatherField.density, 'value', air.mist], [LOOK.aerial, 'value', air.depth],
      [this.fill, 'intensity', (.68-night*.35)*(clear ? 1 : .72) + (this.inValley?.33:.06) * light],
      [this.sun.shadow, 'intensity', 1 - .069 * light],
      [LOOK.cover, 'value', clear ? .38 : weather === 'overcast' ? .86 - (kingsfall ? .34 : .16) * clarity : 1],
      [LOOK.sunVis, 'value', clear ? 1 : weather === 'overcast' ? overcastSun : city&&weather==='rain'?.37*night:0],
      [LOOK.stars, 'value', clear ? night : city&&weather!=='fog'?.37*night:0], [LOOK.night,'value',night],
      [LOOK.wind, 'value', weather === 'rain' ? 2.1 : weather === 'overcast' ? 1.4 : weather === 'fog' ? .5 : 1],
      [LOOK.wet, 'value', wet ? 1 : 0], [LOOK.ice,'value',precip==='snow' ? .67 : 0],
      [LOOK.snow, 'value', precip === 'snow' ? (weather === 'rain' && this.landscape?.id!=='frostfall' ? 1 : look.snow ?? .55) : 0],
      [LOOK.fogHeight, 'value', weather === 'fog' ? .22 : weather === 'rain' ? .47 : .98 - .12 * (daylight-orchard)],
      [LOOK.sat, 'value', (city ? .86 : clear ? 1.08 : .96 + .025 * light)-night*(city?.036:.14)],
      [LOOK.contrast, 'value',(city?1.06:1.045 - .009 * light)-night*(city?.04:.07)],
      [this.renderer, 'toneMappingExposure', T.exp * look.exposure]];
    if (this.envSnap || !ease) { this.easeEnv(1); this.previousFlash=0; this.envSnap = false; }
    this.ambientK = (1-night*.6) * (weather === 'clear' ? 1 : 0.85);
    if(!this.raining) this.weatherSeconds=0;
    this.raining = weather === 'rain' || (weather === 'fog' && (precip === 'dust'||this.landscape?.id==='frostfall'));
    // A shower can take a few seconds to fade out. Keep its regional particle type.
    this.snowing = (this.raining || (ease && this.rainK>.03)) && precip === 'snow';
    this.dusty = (this.raining || (ease && this.rainK>.03)) && precip === 'dust';
    if (!ease) this.rainK = this.raining ? 1 : 0;
    this.easing = ease;
    this.updateFog();
  }

  private updateFog() {
    const q = this.q, fog = this.scene.fog as THREE.Fog;
    this.fogT.near = q.fogNear * this.fogNearMul;
    this.fogT.far = q.fogFar * this.fogFarMul;
    if (!this.easing) { fog.near = this.fogT.near; fog.far = this.fogT.far; }
  }

  private easeEnv(k: number) {
    for (const [cur, to] of this.env.c) cur.lerp(to, k);
    for (const [o, key, to] of this.env.n) { const r = o as unknown as Record<string, number>; r[key] += (to - r[key]) * k; }
  }

  /** Which effects are on: the quality preset allows them and the player has not switched them off. */
  get fx() {
    const q = this.q, d = this.settings.data;
    const post = d.fxPost ? q.post : 0;
    return { post: post > 0, bloom: post >= 2 && d.fxBloom, ao: post >= 3 && d.fxAO, detail: q.detail && d.fxDetail, clouds: q.clouds && d.fxClouds, water: q.water && d.fxWater };
  }

  private releasePipeline() {
    // RenderPipeline owns its output material. The pass nodes own the
    // full-size targets and blur buffers left behind on a quality change.
    this.pipeline?.dispose();
    this.pipeline = null;
    while (this.passes.length) this.passes.pop()!.dispose();
  }

  private inkAO(sp: ReturnType<typeof pass>, camera: THREE.Camera, passes: { dispose(): void }[],
    full: boolean, polish: boolean, uv?: THREE.Node<'vec2'>) {
    const a = ao(sp.getTextureNode('depth'), null!, camera);
    passes.push(a);
    a.resolutionScale = full ? 1 : .5;
    a.radius.value = polish ? .48 : .60;
    a.thickness.value = polish ? .72 : 1.2;
    if (polish && !full) a.samples.value = 12;
    const occ = (uv ? a.getTextureNode().sample(uv) : a.getTextureNode()).r;
    if (!polish) return occ.mul(.75).add(.25);
    const mask = sp.getTextureNode('inkMask');
    const distance = (uv ? mask.sample(uv) : mask).b;
    const strength = import.meta.env.DEV && this.celPreview ? this.celPreview.aoStrength.mul(.67).min(.96) : .67;
    return occ.oneMinus().mul(smoothstep(15, 55, distance).oneMinus()).mul(strength).oneMinus();
  }

  /** (Re)build the post-processing chain for the current settings. Falls back to plain rendering if anything is unsupported. */
  private buildPipeline() {
    const f = this.fx, fullAO = f.ao && this.settings.data.quality === 'max';
    const panoramic = this.wide.value > 0;
    const coverage = this.coverageInk;
    const polish = !!coverage && this.inkPolish;
    const useAO = (f.ao || (polish && this.settings.data.fxAO)) && !this.labAoOff;
    const key = `${panoramic}${f.post}${f.bloom}${useAO}${fullAO}${this.inkDepth}${!!coverage}${polish}`;
    if (key === this.pipeKey) return;
    this.pipeKey = key;
    this.releasePipeline();
    this.postActive = 'off';
    if (!f.post && !panoramic && !coverage) return;
    try {
      // AO and the ink contour preview read depth. Grade and bloom use the resolved colour, so
      // neither the multisampled attachments nor a depth resolve are needed.
      const sp = pass(this.scene, this.camera, useAO || this.inkDepth || coverage ? { samples: 0 } : {
        samples: 4, resolveDepthBuffer: false,
        storeMultisampledColorBuffer: false, storeMultisampledDepthBuffer: false,
      });
      if (coverage) sp.setMRT(coverage.worldMask);
      this.passes.push(sp);
      // Sample the expanded frustum once, before bloom and the foreground.
      const x = screenUV.x.mul(2).sub(1);
      const u = x.mul(this.wide.oneMinus()).div(x.mul(x).mul(this.wide).oneMinus());
      const uv = vec2(u.mul(.5).add(.5), screenUV.y);
      const sample = (node: any) => panoramic ? node.sample(uv) : node;
      let col: any = sample(sp.getTextureNode('output'));
      if (useAO) {
        const light = this.inkAO(sp, this.camera, this.passes, fullAO, polish, panoramic ? uv : undefined);
        col = col.mul(vec4(vec3(light), 1));
      }
      if (f.bloom) {
        const glow = bloom(col, 0.22, 0.45, 1.15);
        this.passes.push(glow);
        col = col.add(glow);
      }
      if (import.meta.env.DEV && this.inkDepth && this.celPreview) {
        const edge = this.celPreview.depthInk(sp.getTextureNode('depth'), panoramic ? uv : screenUV,
          uniform(this.camera.near), uniform(this.camera.far));
        col = col.mul(vec4(vec3(edge.oneMinus()), 1));
      }
      if (coverage) {
        col = coverage.worldContours(col, sp.getTextureNode('inkMask'), sp.getTextureNode('depth'), panoramic ? uv : screenUV,
          reference('near', 'float', this.camera), reference('far', 'float', this.camera),
          f.post, polish ? sp.getTextureNode('output') : undefined);
      }
      const p = new THREE.RenderPipeline(this.renderer);
      // The MSAA resolve already weights edge pixels by coverage. Composite
      // before output conversion, keeping battlefield AO off the hands.
      const foregroundColor = texture((this.coverageOverlay ?? this.overlay).texture);
      const fg = coverage && this.coverageOverlay ? coverage.foregroundContours(foregroundColor,
        texture(this.coverageOverlay.textures[1]), screenUV) : foregroundColor;
      p.outputNode = (f.post ? grade(col) : col).mul(fg.a.oneMinus()).add(fg);
      this.pipeline = p;
      this.postActive = (panoramic ? 'ultrawide' : '') + (f.post ? (panoramic ? ' + grade' : 'grade') : '') + (f.bloom ? ' + bloom' : '') + (useAO ? ' + ambient occlusion' : '');
    } catch (err) {
      this.releasePipeline();
      if (this.defaultInk) throw err;
      console.warn('Post-processing unavailable, rendering directly', err);
    }
  }

  applyQuality() {
    const q = this.q;
    const f = this.fx;
    LOOK.detail.value = f.detail ? 1 : 0;
    LOOK.windOn.value = f.detail ? 1 : 0;
    LOOK.cloudsOn.value = f.clouds ? 1 : 0;
    LOOK.waterAnim.value = f.water ? 1 : 0;
    this.pipeDirty = true;
    this.updateFog();
    const want = q.shadow > 0;
    if (this.sun.castShadow !== want || (want && this.sun.shadow.mapSize.x !== q.shadow)) {
      this.sun.castShadow = want;
      if (want) {
        this.sun.shadow.mapSize.set(q.shadow, q.shadow);
        const cam = this.sun.shadow.camera;
        cam.left = -q.shadowR; cam.right = q.shadowR; cam.top = q.shadowR; cam.bottom = -q.shadowR;
        cam.near = 10; cam.far = 420;
        cam.updateProjectionMatrix();
        // ShadowNode owns the depth target and resizes it at the next draw.
        // A delayed dispose here can destroy a texture still bound to the node.
        this.sun.shadow.needsUpdate = true;
        this.shadowTick = this.shadowEvery;
      }
      this.scene.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (mat && !Array.isArray(mat)) mat.needsUpdate = true;
      });
    }
    for (const g of this.grass) g.visible = q.grass;
    this.particleScale = q.particles;
    if (!this.settings.data.dynRes) this.dynScale = 1;
  }

  private readonly viewport = new THREE.Vector2();
  liveField=false;
  resize() {
    const {w,h,fixed} = configureFrame(this.canvas, this.settings.data.resolution);
    const pr = Math.min(window.devicePixelRatio || 1, this.q.pxCap) * this.settings.data.renderScale;
    // Bound the multisampled and post-process buffers, including on ultrawide or zoomed displays.
    const budget=this.liveField?1920*1080:4800*2700;
    const limit = Math.min(this.maxDimension / Math.max(w, h), Math.sqrt(budget / (w * h)));
    // Background tabs can briefly report a 1px viewport. Fractional scaling
    // would truncate its drawing buffer to zero and invalidate WebGPU depth.
    const ratio = Math.max(1/Math.min(w,h),fixed ? Math.min(1,limit) : Math.min(limit, Math.max(0.3, Math.min(limit, pr) * this.dynScale)));
    // setPixelRatio already resizes the canvas. Apply both changes together
    // so a dynamic-resolution step only invalidates the drawing buffer once.
    const size = this.renderer.getSize(this.viewport);
    if (size.x !== w || size.y !== h || this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setDrawingBufferSize(w, h, ratio);
    }
    // Auto follows the playable viewport. A fixed preset keeps its own projection.
    const strength = fixed ? 0 : wideStrength(w/h);
    if (!!strength !== !!this.wide.value) this.pipeDirty = true;
    this.wide.value = strength;
    displayOptions(this.settings);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** highest scale that last proved too slow, and when; the scale does not climb back to it for a while */
  private dynCeil = 2; private dynCeilT = 0;
  /**
   * Dynamic resolution, steered by frame time against the chosen target. On integrated graphics the frame is limited
   * by pixel shading, so the cost follows the pixel count, i.e. the square of the scale: a frame 30 % over budget
   * takes the scale down by about the square root of that, in one step. It climbs back slowly, and not straight back
   * to a scale that was just too slow (that would make it hunt up and down every few seconds).
   */
  private stepDynRes() {
    const target = 1000 / Math.max(20, this.settings.data.dynTarget || 60), ms = this.frameMs, now = performance.now();
    if (ms > target * 1.15) { this.slowT++; this.fastT = 0; } else if (ms < target * 1.04) { this.fastT++; this.slowT = 0; } else { this.slowT = this.fastT = 0; }
    if (this.slowT >= 2 && this.dynScale > 0.5) {
      this.dynCeil = this.dynScale; this.dynCeilT = now;
      this.dynScale = Math.max(0.5, Math.round(this.dynScale * clampN(Math.sqrt(target / ms), 0.75, 0.95) * 100) / 100);
      this.slowT = 0; this.resize();
    } else if (this.fastT >= 8 && this.dynScale < 1) {
      const next = Math.min(1, this.dynScale + 0.05);
      if (next < this.dynCeil - 0.01 || now - this.dynCeilT > 20000) { this.dynScale = next; this.resize(); }
      this.fastT = 0;
    }
  }
  /** The size the 3D view is actually drawn at, in pixels. */
  renderSize(): [number, number] { const v = this.renderer.getDrawingBufferSize(new THREE.Vector2()); return [v.x, v.y]; }

  /** Move in whole shadow texels along the light camera's axes. This keeps
   * stationary edges on the same sample grid while the player walks or bobs. */
  private updateShadowFocus(eye: THREE.Vector3) {
    const { shadow, target, position } = this.sun;
    const cam = shadow.camera;
    const right = this.shadowRight.crossVectors(cam.up, this.sunDir).normalize();
    const up = this.shadowUp.crossVectors(this.sunDir, right);
    const focus = target.position.set(eye.x, eye.y - 2, eye.z);
    const dx = (cam.right - cam.left) / shadow.mapSize.x;
    const dy = (cam.top - cam.bottom) / shadow.mapSize.y;
    const x = focus.dot(right), y = focus.dot(up);
    focus.addScaledVector(right, Math.round(x / dx) * dx - x);
    focus.addScaledVector(up, Math.round(y / dy) * dy - y);
    position.copy(focus).addScaledVector(this.sunDir, 200);
    shadow.needsUpdate = true;
  }

  /** Per-frame bookkeeping: FPS stats, dynamic resolution, sky + shadow follow. */
  update(dt: number, rawDt: number, adapt = true) {
    if (!this.settings.data.reducedMotion)
      LOOK.meadowTime.value += dt * (.9 + LOOK.gust.value * .85);
    if (import.meta.env.DEV && this.celPreview) this.celPreview.updateWind(dt, LOOK.wind.value);
    else if (this.defaultInk) {
      this.syncWorld();
      living.update(dt, LOOK.wind.value);
    }
    this.frames++; this.acc += rawDt;
    if (this.acc >= 0.5) {
      this.fps = this.frames / this.acc;
      this.frameMs = (this.acc / this.frames) * 1000;
      this.frames = 0; this.acc = 0;
      const d = this.settings.data;
      if (adapt) {
        if (d.dynRes && !dimensions(d.resolution)) this.stepDynRes();
        if (d.autoQuality) this.settings.adaptQuality(this.auto.sample(d.quality, this.frameMs, d.dynTarget, this.dynScale));
      } else {
        this.auto.pause();
        this.slowT = this.fastT = 0;
      }
    }
    const cp = this.camera.position;
    this.sky.position.copy(cp);
    this.isles.update(dt, cp, LOOK.detail.value > 0, this.settings.data.reducedMotion);
    this.horizon.update(this.isles.offset,LOOK.detail.value>0);
    this.clouds.visible=this.fx.clouds&&!this.inValley&&this.landscape?.id!=='frostfall';
    this.clouds.position.copy(cp);
    this.cloudAngle+=dt*.0024*LOOK.wind.value;
    this.clouds.rotation.y=this.cloudAngle;
    this.hemi.intensity-=this.previousFlash;
    this.easeEnv(1 - Math.exp(-rawDt * (this.easing ? 0.3 : 1.4)));
    this.aurora.update(dt,cp,this.area,LOOK.cloudsOn.value>0,this.settings.data.reducedMotion);
    const fg = this.scene.fog as THREE.Fog;
    if (this.easing) {
      const k = 1 - Math.exp(-rawDt * 0.5);
      fg.near += (this.fogT.near - fg.near) * k; fg.far += (this.fogT.far - fg.far) * k;
    }
    this.rainK += ((this.raining ? 1 : 0) - this.rainK) * (this.easing ? 1 - Math.exp(-rawDt * 0.35) : 1);
    if (this.rainK > .03) this.weatherSeconds+=dt;
    else if (!this.raining) this.snowing=this.dusty=false;
    const wx=shower(this.weatherSeconds,!this.snowing&&!this.dusty);
    const strength=this.rainfall ?? wx.strength;
    LOOK.storm.value=this.rainK*(this.rainfall===null ? wx.storm : strength);
    this.previousFlash=LOOK.lightning.value=this.settings.data.reducedMotion ? 0 : wx.flash*this.rainK*.58+this.phenomena.light;
    this.hemi.intensity+=this.previousFlash;
    const covered=this.landscape?.id==='frostfall'&&underCover(cp);
    this.weatherField.update(dt, cp, this.area, covered?0:this.rainK, strength, this.particleScale,
      LOOK.detail.value > 0, this.settings.data.reducedMotion);
    LOOK.fogNear.value = fg.near; LOOK.fogFar.value = fg.far;
    if(this.landscape?.id==='whirlpool'){
      LOOK.fogNear.value=18;
      LOOK.fogFar.value=405;
      LOOK.fogCol.value.setRGB(.042,.1,.18);
    }
    const diving=this.landscape?.id==='sounding' && cp.y<0;
    this.sky.visible=!diving;
    if(diving){
      this.clouds.visible=false;
      const deep=Math.min(1,-cp.y/126);
      LOOK.fogNear.value=6;
      LOOK.fogFar.value=173-33*deep;
      LOOK.fogCol.value.setRGB(.008,.28-.18*deep,.46-.22*deep);
      (this.scene.background as THREE.Color).copy(LOOK.fogCol.value);
    }
    this.fill.position.set(cp.x - this.sunDir.x * 100, cp.y + 60, cp.z - this.sunDir.z * 100);
    this.fill.target.position.copy(cp);
    if (this.sun.castShadow) {
      // Keep Warcamp's long shadows in step with the nearby characters.
      // Battles retain their adaptive redraw budget. Only move the light on a redraw.
      const base = this.q.post >= 3 ? 1 : 2;
      const everyFrame = this.inValley || this.settings.data.quality === 'max';
      this.shadowEvery = this.forceShadowEvery || (everyFrame ? 1 : base + (this.fps > 0 && this.fps < 42 ? 1 : 0));
      this.sun.shadow.autoUpdate = false;
      if (++this.shadowTick >= this.shadowEvery) {
        this.shadowTick = 0;
        this.updateShadowFocus(cp);
      }
    } else {
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 200);
    }
  }

  private inset?: HTMLCanvasElement;
  private insetFailed=false;
  /** High preset field binoculars. Reuse the current camera for one magnified
   * sample, then present the peripheral scene at the player's normal FOV. */
  render(peripheralFov?:number, interior?:GameplayInterior) {
    this.renderer.info.reset();
    const comparison = this.drawLighting(interior?.scene ?? this.scene, interior ? interior.foreground : this.foregroundScene,
      () => import.meta.env.VITE_IRONWILD_RC==='1' ? campLight(this,()=>this.renderFrame(peripheralFov, interior)) : this.renderFrame(peripheralFov, interior));
    if (comparison) return;
    const i = this.renderer.info.render;
    this.frameCalls = i.drawCalls; this.frameTris = i.triangles;
    this.pollGpu();
  }

  private get foregroundScene() { return this.previewLayer?.scene ?? this.viewmodel?.layer.scene; }

  /** Standalone gameplay stages share the same lighting as the main world. */
  renderGameplayScene(scene: THREE.Scene, camera: THREE.Camera) {
    this.drawLighting(scene, undefined, () => this.drawStage(scene, camera));
  }

  renderGameplayLayer(layer: import('./viewmodel/Layer').Layer, aim = this.artAim) {
    this.drawLighting(layer.scene, layer.scene, () => {
      this.syncCoverage();
      const ink = this.coverageInk, target = this.coverageOverlay;
      if (!ink?.v6.value || !target) { layer.render(this.renderer); return; }
      ink.aim.value = aim;
      this.captureForeground(layer);
      if (this.stageHands?.target !== target) {
        this.stageHands?.material.dispose();
        const fg = ink.foregroundContours(texture(target.texture), texture(target.textures[1]), screenUV);
        const material = new THREE.NodeMaterial();
        material.transparent = true;
        material.depthTest = material.depthWrite = false;
        material.outputNode = vec4(fg.rgb.div(fg.a.max(.001)), fg.a);
        this.stageHands = { target, quad: new THREE.QuadMesh(material), material };
      }
      const auto = this.renderer.autoClear;
      this.renderer.autoClear = false;
      try { this.stageHands.quad.render(this.renderer); }
      finally { this.renderer.autoClear = auto; }
    });
  }

  private releaseStage() {
    const stage = this.stage;
    if (!stage) return;
    this.stage = undefined;
    stage.pipeline.dispose();
    for (const node of stage.passes) node.dispose();
  }

  private drawStage(scene: THREE.Scene, camera: THREE.Camera) {
    // Keep borrows the outdoor camera. The stage scene cannot update a
    // camera parented to the outdoor scene during a lab frame capture.
    if (camera.parent === this.scene) camera.updateWorldMatrix(true, false);
    this.syncCoverage();
    const ink = this.coverageInk;
    if (!ink?.v6.value || !(camera instanceof THREE.PerspectiveCamera)) {
      this.releaseStage();
      this.renderer.render(scene, camera);
      return;
    }
    const useAO = this.settings.data.fxAO && !this.labAoOff;
    let stage = this.stage;
    if (stage?.scene !== scene || stage.camera !== camera || stage.ink !== ink || stage.ao !== useAO) {
      this.releaseStage();
      const sp = pass(scene, camera, { samples: 0 });
      sp.setMRT(ink.worldMask);
      const passes: { dispose(): void }[] = [sp];
      const pipeline = new THREE.RenderPipeline(this.renderer);
      this.stage = stage = { scene, camera, ink, ao: useAO, pipeline, passes };
      const color = sp.getTextureNode('output');
      const lit = useAO ? color.mul(vec4(vec3(this.inkAO(sp, camera, passes, false, true)), 1)) : color;
      pipeline.outputNode = ink.worldContours(lit, sp.getTextureNode('inkMask'),
        sp.getTextureNode('depth'), screenUV, reference('near', 'float', camera), reference('far', 'float', camera),
        true, color);
    }
    ink.projectionY.value = camera.projectionMatrix.elements[5];
    stage.pipeline.render();
  }

  private drawLighting(scene: THREE.Scene, foreground: THREE.Scene | undefined, render: () => void, prewarm = false): boolean {
    if (this.celPreview) return this.celPreview.draw(scene, foreground, render);
    if (this.gameLighting) {
      if (this.defaultInk) {
        living.eye.value.copy(this.camera.position);
        living.aim = this.defaultInk.aim.value = this.artAim;
        this.defaultInk.warcamp.value = Number(scene === this.scene && this.artWarcamp);
      }
      try {
        const lighting=this.gameLighting;
        const root=this.defaultInk&&(this.artWarcamp?campFox:fieldFox).get(scene);
        let parent=root;
        while(parent&&parent!==scene&&parent.visible)parent=parent.parent??undefined;
        if(root&&parent===scene&&foxParts.has(root)){
          if(!this.playerFox){
            const fox=this.playerFox=new Painterly();
            fox.edition='ink-v89';
            fox.reset({face:.94,variation:.46,metal:.69});
            const mobile=matchMedia('(pointer: coarse)').matches;
            fox.previewTier(mobile?2:4,mobile?1024:2048);
          }
          lighting.pilot=this.playerFox;
          this.playerFox.earClock=performance.now()/1000;
          this.playerFox.draw(scene,()=>lighting.draw(scene,foreground,render,prewarm),root);
        }else lighting.draw(scene,foreground,render,prewarm);
        return false;
      }
      catch (error) {
        if (this.defaultInk) {
          console.warn('Ink V7 stopped after a graphics error. Switching to Rich Five Tones.', error);
          this.useRichFallback();
          return this.drawLighting(scene, foreground, render, prewarm);
        }
        console.warn('Lighting preset stopped after a graphics error', error);
        this.gameLighting = undefined;
      }
    }
    render();
    return false;
  }

  private useRichFallback() {
    living.configure('original',this.worldProfile,this.settings.data.quality,true,this.coarsePointer);
    this.defaultInk = undefined;
    this.releaseStage();
    this.gameLighting?.configure(CEL_PRESETS['cel-rich'], true);
  }

  private renderFrame(peripheralFov?:number, interior?:GameplayInterior) {
    const cam=this.camera,zoomed=cam.fov;
    const lens=this.inset;
    if(peripheralFov && !this.insetFailed){
      try{
        if(!this.inset){
          this.inset=document.createElement('canvas');
          this.inset.width=this.inset.height=480;
          this.inset.setAttribute('aria-hidden','true');
          document.getElementById('scope')!.prepend(this.inset);
        }
        const ctx=this.inset.getContext('2d',{alpha:false});
        if(!ctx)throw Error('No lens canvas');
        const {width:w,height:h}=this.canvas;
        const size=Math.min(w,h)*0.74;
        this.renderer.render(this.scene,cam);
        ctx.drawImage(this.canvas,(w-size)/2,(h-size)/2,size,size,0,0,480,480);
        this.inset.parentElement!.classList.add('fieldGlass');
        cam.fov=peripheralFov;cam.updateProjectionMatrix();
      }catch{
        this.insetFailed=true;
        this.inset?.parentElement?.classList.remove('fieldGlass');
      }
    }else if(lens)lens.parentElement?.classList.remove('fieldGlass');
    try{
      // Indoor sets have their own lighting and camera. Keep outdoor
      // weather, grading and first-person overlays on the valley pass.
      if(interior){
        // Live first-person scenes share the canvas with the atlas and weapon layer.
        // Draw the battlefield directly so each frame clears the previous overlay.
        if(interior.foreground && interior.overlay) this.renderer.render(interior.scene,interior.camera);
        else this.drawStage(interior.scene,interior.camera);
        interior.overlay?.(this.renderer);
      }
      else this.draw();
    }finally{
      if(cam.fov!==zoomed){cam.fov=zoomed;cam.updateProjectionMatrix();}
    }
  }
  /** how long the last shader warm-up took, ms */
  prewarmMs = 0;
  /** Queue the visible world's real cel variants together. Compiling the
   * unmodified scene targets the screen instead of the ink pass and leaves
   * the driver linking a second set of programs during the first draw. */
  async prepareView() {
    const renderer=this.renderer;
    if (this.backend==='WebGL 2' && !(renderer.backend as {parallel?: unknown}).parallel) return;
    this.preparePipeline();
    const passNode=this.passes[0] as ReturnType<typeof pass> | undefined;
    const target=renderer.getRenderTarget(), mrt=renderer.getMRT(), context=renderer.contextNode;
    let pending: Promise<void> | undefined;
    let timer: number | undefined;
    try {
      this.drawLighting(this.scene, this.foregroundScene, () => {
        // Three r187 compileAsync collects the render list synchronously via
        // renderObject, bypassing setRenderObjectFunction. The cel hook has
        // already bound the original. Restore the method before yielding.
        const original=renderer.renderObject;
        try {
          renderer.renderObject=renderer.getRenderObjectFunction() ?? original;
          pending=passNode ? passNode.compileAsync(renderer) : renderer.compileAsync(this.scene,this.camera);
        } finally { renderer.renderObject=original; }
      },true);
      // Extension completion is polled on animation frames. Keep the same
      // upper bound as the WebGPU queue wait if the driver stops responding.
      if (pending) await Promise.race([pending, new Promise<void>(resolve=>{
        timer=window.setTimeout(resolve,45000);
      })]);
    } finally {
      clearTimeout(timer);
      renderer.setRenderTarget(target);
      renderer.setMRT(mrt);
      renderer.contextNode=context;
    }
  }
  /** Warm only what this camera and its shadow pass can see. The normal
   * compileAsync call misses the lighting overrides and post-processing. */
  warmView() {
    (this.renderer as any)._nodes?.nodeFrame?.update?.();
    this.drawLighting(this.scene, this.foregroundScene, () => this.draw(), true);
  }

  /** Submitting a frame does not mean the driver's pipelines are
   * ready. Never let a stalled device strand the player at the loading bar. */
  async settleView(maxWaitMs = 45000) {
    if (this.backend === 'WebGL 2') {
      // ANGLE can still be finishing the final fullscreen shaders after
      // linkProgram returns. Poll without blocking the loading animation.
      const gl = (this.renderer.backend as { gl?: WebGL2RenderingContext }).gl;
      const fence = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!gl || !fence) return;
      try {
        gl.flush();
        const until = performance.now() + maxWaitMs;
        while (performance.now() < until && !gl.isContextLost() &&
               gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
          await new Promise<void>(resolve => setTimeout(resolve, 8));
        }
      } finally { gl.deleteSync(fence); }
      return;
    }
    const device = (this.renderer.backend as any).device as { queue: { onSubmittedWorkDone(): Promise<void> } } | undefined;
    if (!device) return;
    let timeout: number | undefined;
    try {
      // A cold High preset can take over 25 seconds on a busy laptop. A
      // shorter cutoff just moves the remaining wait into the first frame.
      await Promise.race([device.queue.onSubmittedWorkDone(),
        new Promise<void>(resolve => { timeout = window.setTimeout(resolve, maxWaitMs); })]);
    } catch { /* Device loss is handled by recoverRenderer. */ }
    finally { clearTimeout(timeout); }
  }
  /**
   * Draw one frame with every pooled and hidden object switched on, so their shaders are built now (behind the deploy
   * screen) and not the first time an explosion, a vehicle or a distant soldier appears in the middle of a fight.
   * Lights are left alone: changing them would build shader variants the game never uses.
   */
  async prewarm(parallel=false) {
    const t0 = performance.now(), changed: [THREE.Object3D, boolean, boolean][] = [];
    const batches: [VegetationMesh, number][] = [];
    try {
      this.scene.traverse((o) => {
        if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) return;
        if (!o.visible || o.frustumCulled) { changed.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }
        // One instance exercises the same pipeline and buffers as a full
        // sector. Avoid rasterizing the whole forest with culling disabled.
        if (o instanceof VegetationMesh && o.count > 1) {
          batches.push([o, o.count]);
          o.count = 1;
        }
      });
      this.sun.shadow.needsUpdate = true;
      if (parallel) {
        try { await this.prepareView(); }
        catch (err) { console.warn('Using ordinary battle shader warm-up',err); }
      }
      // the post-processing chain draws the scene once per frame id; outside the animation loop that id has not moved on, so advance it
      (this.renderer as any)._nodes?.nodeFrame?.update?.();
      // Compile the final cel materials even after the normal 12-object frame budget.
      this.drawLighting(this.scene, this.foregroundScene, () => this.draw(), true);
    } catch (err) { console.warn('Shader warm-up skipped', err); }
    finally {
      for (const [mesh, count] of batches) mesh.count = count;
      for (const [o, v, f] of changed) { o.visible = v; o.frustumCulled = f; }
      // The hidden pass included pooled objects and only sample trees.
      this.sun.shadow.needsUpdate = true;
      this.prewarmMs = performance.now() - t0;
    }
  }
  private labAoOff = false;
  private syncCoverage() {
    if (import.meta.env.DEV && this.celPreview) {
      const off = this.celPreview.aoStrength.value === 0;
      if (off !== this.labAoOff) { this.labAoOff = off; this.pipeDirty = true; }
    }
    const coverage = this.celPreview ? this.celPreview.coverageInk : this.defaultInk;
    const polish = !!coverage?.v6.value;
    if (polish !== this.inkPolish) {
      this.inkPolish = polish;
      this.pipeDirty = true;
    }
    if (coverage !== this.coverageInk) {
      this.coverageInk = coverage;
      this.overlayEmpty = false;
      this.pipeDirty = true;
      this.stageHands?.material.dispose();
      this.stageHands = undefined;
      this.coverageOverlay?.dispose();
      this.coverageOverlay = undefined;
      if (coverage) {
        this.coverageOverlay = new THREE.RenderTarget(1, 1, { count: 2, samples: 4, type: THREE.HalfFloatType,
          resolveDepthBuffer: false, storeMultisampledColorBuffer: false, storeMultisampledDepthBuffer: false });
        this.coverageOverlay.textures[0].name = 'output';
        this.coverageOverlay.textures[1].name = 'inkMask';
        this.coverageOverlay.textures[1].type = THREE.UnsignedByteType;
      }
    }
    const wantsInkDepth = !coverage && this.fx.post && (this.celPreview?.sceneryInkWidth ?? 0) > 0;
    if (this.inkDepth !== wantsInkDepth) { this.inkDepth = wantsInkDepth; this.pipeDirty = true; }
  }

  private captureForeground(layer: import('./viewmodel/Layer').Layer | null) {
    const r = this.renderer, prev = r.getRenderTarget(), alpha = r.getClearAlpha();
    const overlay = this.coverageOverlay ?? this.overlay;
    const mrt = this.coverageInk ? r.getMRT() : null;
    r.getClearColor(this.clearColour);
    try {
      if (layer) overlay.setSize(this.canvas.width, this.canvas.height);
      else if (!this.viewmodel) overlay.setSize(1, 1);
      r.setRenderTarget(overlay);
      if (this.coverageInk) r.setMRT(this.coverageInk.handsMask);
      r.setClearColor(0, 0);
      if (layer) layer.render(r, true);
      // A real pass clears transient MSAA attachments on WebGPU.
      else r.render(this.emptyScene, this.camera);
      this.overlayEmpty = !layer;
    } finally {
      if (this.coverageInk) r.setMRT(mrt);
      r.setRenderTarget(prev);
      r.setClearColor(this.clearColour, alpha);
    }
  }

  private preparePipeline() {
    this.releaseStage();
    this.syncCoverage();
    if (this.coverageInk) this.coverageInk.projectionY.value = this.camera.projectionMatrix.elements[5];
    if (this.pipeDirty) { this.pipeDirty = false; this.buildPipeline(); }
  }

  private draw() {
    this.preparePipeline();
    const layer=this.previewLayer??(this.viewmodel?.root.visible?this.viewmodel.layer:null);
    if(layer && !this.previewLayer)layer.light(this.sun,this.hemi);
    if (this.pipeline) {
      try {
        if (layer || !this.overlayEmpty) this.captureForeground(layer);
        const k = this.wide.value;
        if (!k) { this.pipeline.render(); return; }
        // Preserve vertical FOV and restore the original projection for input and overlays.
        const cam = this.camera, matrix = cam.projectionMatrix, scale = matrix.elements[0];
        try {
          matrix.elements[0] = scale * (1-k);
          cam.projectionMatrixInverse.copy(matrix).invert();
          this.pipeline.render();
        } finally {
          matrix.elements[0] = scale;
          cam.projectionMatrixInverse.copy(matrix).invert();
        }
        return;
      } catch (err) {
        if (this.renderer.getRenderObjectFunction()) throw err;
        console.warn('Post-processing failed, rendering directly from now on', err);
        this.releasePipeline(); this.postActive = 'off (failed)';
      }
    }
    this.renderer.render(this.scene, this.camera);
    layer?.render(this.renderer);
  }
}


