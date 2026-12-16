import * as THREE from 'three/webgpu';
import { underCover } from '../sim/FrostRoute';
import type { VegLod, VegRanges } from './VegLod';
import { AncientHorizon } from './AncientHorizon';
import { Phenomena } from './Phenomena';
import { Settings, type Quality } from '../core/Settings';
import { AutoQuality, detailScale } from './Graphics';
import type { MapDef } from '../world/MapDef';
import type { Terrain } from '../world/Terrain';
import type { TimeOfDay, Weather } from '../config';
import { pass, vec3, vec4, texture } from 'three/tsl';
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
export class GameRenderer {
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
  private pipeKey = '';
  private pipeDirty = true;
  /** values the environment is easing towards (smooth weather and time changes) */
  private env: { c: [THREE.Color, THREE.Color][]; n: [{ value: number } | { intensity: number }, string, number][] } = { c: [], n: [] };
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

  async init() {
    try {
      // ?webgl forces the WebGL 2 path so the fallback can be tested on a WebGPU machine
      if (new URLSearchParams(location.search).has('webgl')) throw new Error('WebGL 2 requested');
      if (!('gpu' in navigator)) throw new Error('WebGPU is not available in this browser');
      this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, powerPreference: 'high-performance', antialias: true, trackTimestamp: this.wantGpuTime });
      await this.renderer.init();
    } catch (err) {
      console.warn('WebGPU init failed, falling back to WebGL 2', err);
      this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, powerPreference: 'high-performance', antialias: true, forceWebGL: true, trackTimestamp: this.wantGpuTime });
      await this.renderer.init();
    }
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
    window.addEventListener('resize', () => this.resize());
    this.settings.onChange((k, adaptive) => {
      if (k === 'quality' || k === 'renderScale' || k === 'dynRes' || k === 'dynTarget') {
        if (!adaptive) this.auto = new AutoQuality(this.settings.data.quality);
        this.dynScale = 1;
        this.dynCeil = 2;
        this.slowT = this.fastT = 0;
      }
      if (k === 'dynTarget') this.resize();
      if (k === 'quality' || k === 'renderScale' || k === 'dynRes' || String(k).startsWith('fx')) { this.applyQuality(); this.resize(); }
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
    this.horizon.mesh.visible=map.id!=='frostfall';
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
      [this.renderer as unknown as { value: number }, 'toneMappingExposure', T.exp * look.exposure]];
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

  /** (Re)build the post-processing chain for the current settings. Falls back to plain rendering if anything is unsupported. */
  private buildPipeline() {
    const f = this.fx, fullAO = f.ao && this.settings.data.quality === 'max';
    const key = `${f.post}${f.bloom}${f.ao}${fullAO}`;
    if (key === this.pipeKey) return;
    this.pipeKey = key;
    this.releasePipeline();
    this.postActive = 'off';
    if (!f.post) return;
    try {
      // Only AO reads depth. Grade and bloom use the resolved colour, so
      // neither the multisampled attachments nor a depth resolve are needed.
      const sp = pass(this.scene, this.camera, f.ao ? { samples: 0 } : {
        samples: 4, resolveDepthBuffer: false,
        storeMultisampledColorBuffer: false, storeMultisampledDepthBuffer: false,
      });
      this.passes.push(sp);
      let col: any = sp.getTextureNode('output');
      if (f.ao) {
        const a: any = ao(sp.getTextureNode('depth'), null as any, this.camera);
        this.passes.push(a);
        a.resolutionScale = fullAO ? 1 : 0.5;
        if (a.radius) a.radius.value = 0.6;
        if (a.thickness) a.thickness.value = 1.2;
        const occ = a.getTextureNode().r;
        col = col.mul(vec4(vec3(occ.mul(0.75).add(0.25)), 1));
      }
      if (f.bloom) {
        const glow = bloom(col, 0.22, 0.45, 1.15);
        this.passes.push(glow);
        col = col.add(glow);
      }
      const p = new THREE.RenderPipeline(this.renderer);
      // The MSAA resolve already weights edge pixels by coverage. Composite
      // before output conversion, keeping battlefield AO off the hands.
      const fg=texture(this.overlay.texture);
      p.outputNode = grade(col).mul(fg.a.oneMinus()).add(fg);
      this.pipeline = p;
      this.postActive = 'grade' + (f.bloom ? ' + bloom' : '') + (f.ao ? ' + ambient occlusion' : '');
    } catch (err) {
      console.warn('Post-processing unavailable, rendering directly', err);
      this.releasePipeline();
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
  resize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, this.q.pxCap) * this.settings.data.renderScale;
    // Bound the multisampled and post-process buffers, including on ultrawide or zoomed displays.
    const limit = Math.min(this.maxDimension / Math.max(w, h), Math.sqrt(4800 * 2700 / (w * h)));
    const ratio = Math.min(limit, Math.max(0.3, Math.min(limit, pr) * this.dynScale));
    // setPixelRatio already resizes the canvas. Apply both changes together
    // so a dynamic-resolution step only invalidates the drawing buffer once.
    const size = this.renderer.getSize(this.viewport);
    if (size.x !== w || size.y !== h || this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setDrawingBufferSize(w, h, ratio);
    }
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
    this.frames++; this.acc += rawDt;
    if (this.acc >= 0.5) {
      this.fps = this.frames / this.acc;
      this.frameMs = (this.acc / this.frames) * 1000;
      this.frames = 0; this.acc = 0;
      const d = this.settings.data;
      if (adapt) {
        if (d.dynRes) this.stepDynRes();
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
  render(peripheralFov?:number, interior?:{scene:THREE.Scene;camera:THREE.PerspectiveCamera}) {
    this.renderer.info.reset();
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
      if(interior)this.renderer.render(interior.scene,interior.camera);
      else this.draw();
    }finally{
      if(cam.fov!==zoomed){cam.fov=zoomed;cam.updateProjectionMatrix();}
    }
    const i = this.renderer.info.render;
    this.frameCalls = i.drawCalls; this.frameTris = i.triangles;
    this.pollGpu();
  }
  /** how long the last shader warm-up took, ms */
  prewarmMs = 0;
  /**
   * Draw one frame with every pooled and hidden object switched on, so their shaders are built now (behind the deploy
   * screen) and not the first time an explosion, a vehicle or a distant soldier appears in the middle of a fight.
   * Lights are left alone: changing them would build shader variants the game never uses.
   */
  prewarm() {
    const t0 = performance.now(), changed: [THREE.Object3D, boolean, boolean][] = [];
    this.scene.traverse((o) => {
      if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) return;
      if (!o.visible || o.frustumCulled) { changed.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }
    });
    this.sun.shadow.needsUpdate = true;
    try {
      // the post-processing chain draws the scene once per frame id; outside the animation loop that id has not moved on, so advance it
      (this.renderer as any)._nodes?.nodeFrame?.update?.();
      this.draw();
    } catch (err) { console.warn('Shader warm-up skipped', err); }
    for (const [o, v, f] of changed) { o.visible = v; o.frustumCulled = f; }
    this.prewarmMs = performance.now() - t0;
  }
  private draw() {
    if (this.pipeDirty) { this.pipeDirty = false; this.buildPipeline(); }
    const layer=this.previewLayer??(this.viewmodel?.root.visible?this.viewmodel.layer:null);
    if(layer && !this.previewLayer)layer.light(this.sun,this.hemi);
    if (this.pipeline) {
      try {
        if(layer||!this.overlayEmpty){
          const r=this.renderer,prev=r.getRenderTarget(),alpha=r.getClearAlpha();
          r.getClearColor(this.clearColour);
          try{
            if(layer)this.overlay.setSize(this.canvas.width,this.canvas.height);
            else if(!this.viewmodel)this.overlay.setSize(1,1);
            r.setRenderTarget(this.overlay);
            r.setClearColor(0,0);
            if(layer)layer.render(r,true);
            // A render pass honours transient MSAA store flags on WebGPU.
            else r.render(this.emptyScene,this.camera);
            this.overlayEmpty=!layer;
          }finally{
            r.setRenderTarget(prev);
            r.setClearColor(this.clearColour,alpha);
          }
        }
        this.pipeline.render(); return;
      } catch (err) {
        console.warn('Post-processing failed, rendering directly from now on', err);
        this.releasePipeline(); this.postActive = 'off (failed)';
      }
    }
    this.renderer.render(this.scene, this.camera);
    layer?.render(this.renderer);
  }
}
