import { MAPS } from '../world/maps';
import { companions } from '../core/Companions';
import * as THREE from 'three/webgpu';
import { Game } from '../Game';
import { QUALITIES } from '../core/Settings';
import { VEHICLE_SPECS, Vehicle, type VehicleType } from '../sim/Vehicle';
import { VehicleView } from '../render/Views';
import { buildModels } from '../render/ViewModel';
import { characterViewArm } from '../render/creatures/FirstPerson';
import { CLASS_CHARACTER, characterKit } from '../render/creatures/Species';
import { sharedMat } from '../world/Geo';
import { MAP, BRIDGE, riverX } from '../world/Layout';
import { TIME_IDS, WEATHER_IDS } from '../config';

import { VISTAS as views, studio } from './LandscapeStudio';
import { setFactions } from '../config';
const params = new URLSearchParams(location.search);
const scene = params.get('scene') || 'camp';
const panel = document.getElementById('review')!;
const canvas = document.querySelector('canvas')!;
const clean = params.has('clean');
document.body.classList.toggle('clean', clean);
function select(key: string, values: string[], current: string) {
  const input = document.createElement('select');
  input.setAttribute('aria-label', key);
  values.forEach(v => input.add(new Option(v,v,false,v === current)));
  input.onchange = () => {
    params.set(key,input.value);
    if (key === 'scene') for (const k of ['map','view','item','exposure','fog','lens']) params.delete(k);
    if (key === 'time') params.delete('hour');
    location.search = params.toString();
  };
  panel.append(input);
}
select('scene', [...Object.keys(views),'battle','deploy','play','vehicles','equipment'], scene);
const link = document.createElement('a');
link.href = 'showcase.html'; link.textContent = 'Character studio'; panel.append(link);

async function landscape() {
  const [map, preset] = views[scene] ?? views.village;
  if (!params.has('map')) params.set('map',map);
  history.replaceState(null,'','?' + params);
  if (params.has('fort')) MAPS.valley.groves=[{x:-115,z:-60,r:26,clear:true}];
  if (params.has('fort')) MAPS.valley.props.push({k:'gatehouse',x:-115,z:-50},{k:'drawbridge',x:-115,z:-55},
    ...[-1,1].flatMap(side=>[{k:'bastion' as const,x:-115+side*9,z:-50},{k:'rampart' as const,x:-115+side*16,z:-50}]));
  if(params.has('faction'))setFactions([params.get('faction')!, 'mdp']);
  const game = new Game(canvas);
  await game.boot();
  const gr = game.gr;
  const quality = QUALITIES.find(q => q === params.get('quality')) ?? 'high';
  game.settings.data.quality = quality;
  game.settings.data.autoQuality = false;
  game.settings.data.lod = 'preset';
  game.settings.data.dynRes = false;
  const scale = Number(params.get('scale') || 1);
  game.settings.data.renderScale = Number.isFinite(scale) ? THREE.MathUtils.clamp(scale,0.5,1) : 1;
  gr.applyQuality();
  gr.resize();
  const size = [6,12,20,32,50].find(n=>n===Number(params.get('size')))??12;
  if (scene === 'battle') game.startBench(size, 1e9);
  if (params.has('hud')) panel.hidden = true;
  if (params.has('editing')) {
    const draft=localStorage.getItem('frontline.editor.draft');
    try {
      await game.openEditor();
      game.editor?.show(structuredClone(MAPS.oakheart));
    } finally {
      if (draft===null) localStorage.removeItem('frontline.editor.draft');
      else localStorage.setItem('frontline.editor.draft',draft);
    }
  } else if (scene === 'deploy' || scene === 'play') {
    game.input.fakeLock = true;
    game.battle = {...game.battle, map:MAP.id, teamSize:size, hazards:params.has('fires'),mode:params.has('crowns')?'crowns':params.has('caches')?'caches':params.has('skirmish')?'skirmish':params.has('siege')?'siege':game.battle.mode, transport:params.get('ride') as typeof game.battle.transport ?? 'standard'};
    if (params.has('lesson')) game.startTraining(params.get('lesson')!);
    else game.startMatch(false,true);
    if (scene === 'play') {
      if (!params.has('lesson')) game.deploy();
      if(params.has('campview')){
        const m=game.match!;
        m.player.pos.set(-266,m.terrain.heightAt(-266,10.45),10.45);
        game.pc!.yaw=1.62; game.pc!.pitch=.061;
      }
      if (params.has('crowns')) {
        const m=game.match!, b=m.objectives[m.chain[0]].crown!;
        const a=Number(params.get('angle')??0);
        const x=b.x-8*Math.sin(a),z=b.z-8*Math.cos(a);
        m.player.pos.set(x,m.terrain.heightAt(x,z),z);
        game.pc!.yaw=a+Math.PI;game.pc!.pitch=-0.035;
      }
      if (params.has('fort')) {
        const m=game.match!;
        m.player.pos.set(-115,m.terrain.heightAt(-115,-75),-75);
        if (params.has('opened')) {
          const o=m.objectives[m.chain[0]];
          o.owner=0; o.control=-1; m.ev.emit('capture',{team:0,obj:o,prev:1});
        }
        game.pc!.yaw=Math.PI; game.pc!.pitch=0.15;
      }
      if (params.has('castle')) {
        const m=game.match!, o=m.objectives[1].def;
        m.player.pos.set(o.x-54,m.terrain.heightAt(o.x-54,o.z),o.z);
        game.pc!.yaw=-Math.PI/2; game.pc!.pitch=0.1;
      }
      if (params.has('tag')) {
        const m=game.match!, p=m.player, o=m.teams[1-p.team][0];
        if (!o.spawnCount) m.spawn(o,'hq');
        if (o.vehicle) m.exitVehicle(o);
        o.pos.copy(p.pos); o.pos.z-=1.25; p.yaw=game.pc!.yaw=0;
        m.tag(p,o);
      }
      if (params.has('friends')) companions(game.match!,'preview',0);
      if (params.has('third') || params.has('swim')) game.pc!.thirdPerson = true;
      if (params.has('ride')) {
        const m=game.match!, v=m.vehicles.find(q=>q.team===m.player.team && (q.variant===params.get('ride') || q.type===(params.get('ride')||'truck')))!;
        if (!v || !m.enterVehicle(m.player,v)) throw Error('Review boarding failed');
        if(v.spec.move==='air') { v.pos.y+=30; v.alt=30; v.speed=Math.min(v.spec.maxSpeed,15); }
        if(v.variant==='recovery') {
          const q=m.vehicles.find(q=>q.team===v.team && q.type==='truck')!;
          q.pos.copy(v.pos); q.pos.x+=8; q.hp*=0.6; m.toggleTow(v);
        }
        if(v.variant==='amphibian') {
          const z=BRIDGE.z+45;
          v.pos.set(riverX(z),-0.54,z);
        }
        v.lights=true; game.pc!.yaw=v.yaw+0.85;
        if (v.variant !== 'standard') {
          const buddy=m.teams[m.player.team].find(s=>s!==m.player)!;
          if (!buddy.spawnCount) m.spawn(buddy,'hq');
          if (buddy.vehicle) m.exitVehicle(buddy);
          m.enterVehicle(buddy,v);
        }
        console.info('ART_REVIEW boarded '+v.spec.name);
      }
      if (params.has('stress')) {
        const m=game.match!;
        const sections=m.dyn.sections.filter(q=>q.kind==='rampart');
        for (let i=0;i<Math.min(20,sections.length);i++) m.damageSection(sections[i],1+i%3);
      }
      if (params.has('deck')) {
        const m=game.match!, deck=m.dyn.bridges[0];
        m.player.pos.set(deck.x-14,deck.y,deck.z+5);
        game.pc!.yaw=-1.31; game.pc!.pitch=0.14;
        if (params.has('lower')) m.raiseGate(deck.gate!);
      }
      if (params.has('gallery')) {
        const m=game.match!, r=m.dyn.indoor.rooms.find(q=>q.gallery)!;
        const u=0.08,v=1.61,c=Math.cos(r.yaw),s=Math.sin(r.yaw);
        m.player.pos.set(r.x+u*c+v*s,r.y,r.z-u*s+v*c);
        game.pc!.yaw=r.yaw+0.67; game.pc!.pitch=0.12;
      }
      if (params.has('room')) {
        const m=game.match!, table=m.dyn.fixtures.find(q=>q.kind==='map')!;
        const u=1.76,v=-4.22,c=Math.cos(table.yaw),s=Math.sin(table.yaw);
        m.player.pos.set(table.x+u*c+v*s,table.y-0.85,table.z-u*s+v*c);
        game.pc!.yaw=table.yaw+Math.PI; game.pc!.pitch=-0.14;
      }
      if (params.has('pine')) {
        const m=game.match!, pine=m.dyn.sections.find(b=>b.kind==='pine')!;
        m.player.pos.set(pine.x,m.terrain.heightAt(pine.x,pine.z+10),pine.z+10);
        game.pc!.yaw=0; game.pc!.pitch=0.23;
        m.damageSection(pine,3);
      }
      if (params.has('span')) {
        const m=game.match!, span=m.dyn.sections.find(b=>b.kind==='span')!;
        m.player.pos.set(span.x-9,span.y+span.h,span.z);
        game.pc!.yaw=-Math.PI/2; game.pc!.pitch=-0.39;
        m.damageSection(span,3);
      }
      if (params.has('rubble')) {
        const m=game.match!, wall=m.dyn.sections.filter(q=>q.kind==='wall'), b=wall[3];
        if(b) {
          m.player.pos.set(b.x,m.terrain.heightAt(b.x,b.z+6),b.z+6);
          game.pc!.yaw=0;
          wall.slice(1,5).forEach((part,i)=>m.damageSection(part,[1,2,3,2][i]));
        }
      }
      if (params.has('aid')) {
        const m=game.match!, p=m.player, post=MAP.props.find(q=>q.k==='aidpost')!;
        p.pos.set(post.x+2,m.terrain.heightAt(post.x+2,post.z),post.z);
        p.state='down';p.hp=0;p.downT=12;game.pc!.yaw=Math.PI/2;
      }
      if (params.has('carry')) {
        const m=game.match!, p=m.player, t=m.teams[p.team].find(q=>q!==p)!;
        if(!t.spawnCount) m.spawn(t,'hq');
        if(t.vehicle) m.exitVehicle(t);
        t.pos.copy(p.pos); t.state='down'; t.downT=30;
        m.startDrag(p,t); p.carrying=true; game.pc!.thirdPerson=true;
      }
      if (params.has('swim')) {
        const z = BRIDGE.z + 45;
        game.match!.player.pos.set(riverX(z), -1.14, z);
        game.pc!.yaw = 0;
      }
    }
  } else {
    const v = params.get('view')?.split(',').map(Number);
    const [x,h,z,yaw,pitch] = v?.length === 5 && v.every(Number.isFinite) ? v : preset;
    const px = scene === 'bridge' && !v ? BRIDGE.x : x;
    game.fixedCam = {x:px,y:game.terrain.heightAt(px,z)+h,z,yaw,pitch};
    document.getElementById('ui')!.style.display = 'none';
  }
  const time = TIME_IDS.find(t => t === params.get('time')) ?? 'afternoon';
  const weather = WEATHER_IDS.find(w => w === params.get('weather')) ?? 'clear';
  // Review conditions must remain fixed even when the gameplay clock advances.
  game.settings.data.dayCycle=false;
  gr.setEnvironment(time,weather,MAP.lighting,MAP.weather.precip);
  select('time',TIME_IDS,time); select('weather',WEATHER_IDS,weather);
  select('quality',[...QUALITIES],quality);
  if(game.fixedCam)studio(game,canvas,panel,params,time,weather);
  if(params.has('wonder'))gr.phenomena.request(params.get('wonder')!,Number(params.get('phase')));
  const stats = document.createElement('div'); panel.append(stats);
  const report = () => {
    const {width,height} = canvas;
    const data = {scene, map: MAP.id, size:game.match?.teams[0].length??size, backend:gr.backend, quality, width, height, dpr:devicePixelRatio,
      calls: gr.frameCalls, triangles:gr.frameTris, geometry:gr.renderer.info.memory.geometries, animationMs:game.animMs};
    const heap=(performance as any).memory?.usedJSHeapSize;
    stats.textContent = [data.backend, width+'×'+height, data.calls+' draws',data.triangles.toLocaleString()+' triangles',
      data.geometry+' geometries', gr.renderer.info.memory.textures+' textures',heap ? Math.round(heap/1048576)+' MiB JS heap' : '',
      gr.frameMs.toFixed(2)+' ms/frame',gr.fps.toFixed(0)+' FPS'].filter(Boolean).join(' · ');
    return data;
  };
  Object.assign(window,{review:{game,report}});
  if(scene==='play'&&params.has('rig')&&game.views)(await import('./MotionMonitor')).observeMatch(game);
  if (params.has('step')) {
    // Fixed simulation steps for structural comparisons only. Virtual clocks cannot measure FPS.
    const g = game as unknown as { last: number; frame(t:number):void };
    gr.renderer.setAnimationLoop(null);
    await new Promise(resolve => setTimeout(resolve, 450));
    let t = performance.now();
    g.last = t;
    const steps = THREE.MathUtils.clamp(Number(params.get('frames')) || 5,1,120);
    for (let i = 0; i < steps; i++) {
      (gr.renderer as any)._nodes?.nodeFrame?.update?.();
      g.frame(t += 1000/60);
    }
    if (params.has('pack')) { game.pause(); game.ui.openModal('pack'); }
    // Keep a copy of the last frame when a headless window resizes after stepping.
    const still = new Image();
    still.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    still.src = canvas.toDataURL();
    canvas.after(still);
    console.info('ART_REVIEW',JSON.stringify(report()));
  } else {
    setInterval(report,500);
    if (params.has('timing')) {
      const samples: number[][] = [];
      let first = 0, gpuStart = 0;
      const read = (now:number) => {
        if (!first) { first = now; gpuStart = gr.gpuSamples.length; }
        samples.push([game.frameMs,game.animMs]);
        if (samples.length === 120) {
          const mean = (i:number) => samples.reduce((n,row)=>n+row[i],0)/samples.length;
          const gpu = gr.gpuSamples.slice(gpuStart);
          console.info('ART_TIMING', JSON.stringify({...report(),frames:samples.length, elapsedMs:now-first, cpuMean:mean(0),
            animMean:mean(1),gpuMean:gpu.length ? gpu.reduce((a,b)=>a+b,0)/gpu.length : null, gpuCount:gpu.length,
            heapMB:(performance as any).memory?.usedJSHeapSize/1048576}));
          samples.length = 0; first = 0;
        }
        requestAnimationFrame(read);
      };
      setTimeout(()=>requestAnimationFrame(read),2000);
    }
  }
}

async function gallery() {
  const renderer = new THREE.WebGPURenderer({canvas,antialias:true,forceWebGL:params.has('webgl')});
  await renderer.init();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32,1,0.01,100);
  world.background = new THREE.Color(0x48494a);
  const sun = new THREE.DirectionalLight(0xffdfaf,2.7), rim = new THREE.DirectionalLight(0xffe9ce,2.0);
  sun.position.set(3,5,-3); rim.position.set(-2,3,3);
  world.add(sun,rim,new THREE.HemisphereLight(0xdeedff,0x9a795b,1.65));
  let vehicle: VehicleView | undefined;
  const subject = new THREE.Group();
  if (scene === 'vehicles') {
    const types = Object.keys(VEHICLE_SPECS) as VehicleType[];
    const type = types.find(k=>k === params.get('item')) ?? 'truck';
    select('item',types,type);
    for (const key of ['motion','damage']) {
      const label = document.createElement('label'), toggle = document.createElement('input');
      toggle.type = 'checkbox'; toggle.checked = params.has(key);
      toggle.onchange = () => {
        if (toggle.checked) params.set(key,'1'); else params.delete(key);
        location.search = params.toString();
      };
      label.append(toggle,key); panel.append(label);
    }
    vehicle = new VehicleView(new Vehicle(0,{x:0,z:0,yaw:0,team:0,type}));
    subject.add(vehicle.root);
    if (params.has('damage')) vehicle.body.material = new THREE.MeshStandardMaterial({vertexColors:true,color:0x564237});
  } else {
    const models = buildModels();
    const items = new Map<string,THREE.Object3D>(Object.entries(models).map(([name,model])=>[name,model.mesh]));
    for (const id of Object.values(CLASS_CHARACTER)) {
      items.set(id+' bracer',new THREE.Mesh(characterViewArm(id,1),sharedMat));
      items.set(id+' kit',new THREE.Mesh(characterKit(id,0).torso,sharedMat));
    }
    const item = params.get('item') || 'fox kit';
    select('item',[...items.keys()],item);
    subject.add(items.get(item) ?? items.get('fox kit')!);
  }
  const box = new THREE.Box3().setFromObject(subject);
  const centre = box.getCenter(new THREE.Vector3()), radius = box.getSize(new THREE.Vector3()).length()/2;
  world.add(subject);
  let angle = Number(params.get('angle') ?? 0.85), elevation = 0.24, zoom = 1;
  canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = e => { if (e.buttons) {angle -= e.movementX*0.01; elevation = THREE.MathUtils.clamp(elevation+e.movementY*0.008,-1.45,1.45);} };
  canvas.onwheel = e => { zoom = THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*0.001),0.3,3); };
  const resize = () => {renderer.setSize(innerWidth,innerHeight); camera.aspect = innerWidth/innerHeight;camera.updateProjectionMatrix();};
  window.onresize = resize; resize();
  renderer.setAnimationLoop(t => {
    const r = zoom*radius*3.55/Math.min(camera.aspect,1);
    if (vehicle && params.has('motion')) {
      vehicle.wheels.forEach(w=>w.rotation.x=t*0.004);
      if (vehicle.rotor) vehicle.rotor.rotation.y=t*0.014;
      if (vehicle.tail) vehicle.tail.rotation.x=t*0.02;
    }
    camera.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),-Math.cos(angle)*Math.cos(elevation)).multiplyScalar(r).add(centre);
    camera.lookAt(centre);
    renderer.render(world,camera);
  });
}
(scene === 'vehicles' || scene === 'equipment' ? gallery() : landscape()).catch(e => {
  document.body.classList.remove('clean'); panel.textContent = String(e); console.error(e);
});
