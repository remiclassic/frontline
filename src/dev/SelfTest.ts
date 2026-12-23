import * as THREE from 'three/webgpu';
import { GeoAcc, sharedMat } from '../world/Geo';
import { LOOK } from '../render/Look';
import type { Game } from '../Game';
import { exportSaves, importSaves } from '../core/SaveData';
import { DRILLS } from '../core/Training';
import { VERSION } from '../version';

/**
 * Browser integration test: drives the real game — renderer, simulation, UI and editor — inside the page.
 * Run it with play.html?selftest (add &webgl for the WebGL 2 renderer). It steps frames itself, so it also works in a
 * background tab, which means it proves that things run and draw, not how fast or how good they look.
 * Player saves are not touched: anything it writes goes to a throw-away in-memory store or is put back afterwards.
 */
export interface SelfTestResult { name: string; ok: boolean; detail: string; ms: number }

export async function runSelfTest(game: Game): Promise<SelfTestResult[]> {
  // the test reaches into the frame loop, which the game keeps private
  const g = game as unknown as Omit<Game, never> & { last: number; frame(now: number): void; training: boolean };
  const out: SelfTestResult[] = [];
  const gr = g.gr, R = gr.renderer as any;
  R.setAnimationLoop(null);
  const savedInput = g.input.fakeLock;
  g.input.fakeLock = true;
  let t = performance.now() + 1e6;
  g.last = t;
  const step = (n: number, dt = 1 / 60) => { for (let i = 0; i < n; i++) { t += dt * 1000; R._nodes?.nodeFrame?.update?.(); g.frame(t); } };
  const pause = () => new Promise<void>((r) => setTimeout(r, 0));
  const errors: string[] = [];
  const onErr = (e: ErrorEvent | PromiseRejectionEvent) => errors.push(String((e as ErrorEvent).message ?? (e as PromiseRejectionEvent).reason));
  addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const keepBattle = JSON.stringify(g.battle), keepTrain = localStorage.getItem('frontline.training.v1'), keepDraft = localStorage.getItem('frontline.editor.draft');

  const check = async (name: string, fn: () => string | Promise<string>) => {
    const t0 = performance.now(), before = errors.length;
    try {
      const detail = await fn();
      const late = errors.slice(before);
      out.push({ name, ok: !late.length, detail: late.length ? 'page error: ' + late[0] : detail, ms: Math.round(performance.now() - t0) });
    } catch (err) { out.push({ name, ok: false, detail: String((err as Error)?.message ?? err), ms: Math.round(performance.now() - t0) }); }
    await pause();
  };
  const need = (cond: unknown, msg: string) => { if (!cond) throw new Error(msg); };
  const battle = (map: string, size: number, time = 'afternoon') => { g.battle = { ...g.battle, map, mode: 'conquest', teamSize: size, time: time as typeof g.battle.time, weather: 'clear' }; g.startMatch(false, true); };

  await check('Renderer is up', () => { need(gr.backend === 'WebGPU' || gr.backend === 'WebGL 2', 'no backend'); step(3); need(gr.frameCalls > 5, `only ${gr.frameCalls} draw calls on the menu`); return `${gr.backend} · ${gr.gpuName || 'graphics card not named'} · ${gr.frameCalls} draw calls · post ${gr.postActive}`; });
  await check('Batched vehicle paint stays attached during movement', async () => {
    // Draw the same panel twice, four metres apart, without terrain, fog or directional shadows.
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.1, 10);
    camera.position.z = 5;
    const panel = new GeoAcc().box(0, 0, 0, 3.75, 3.75, 0.1, 0xaca675).build();
    const batch = new THREE.BatchedMesh(2, panel.getAttribute('position').count, 0, sharedMat);
    const id = batch.addGeometry(panel);
    for (const x of [-2, 2]) batch.setMatrixAt(batch.addInstance(id), new THREE.Matrix4().makeTranslation(x, 0, 0));
    scene.add(batch, new THREE.AmbientLight(0xffffff, 2));
    const target = new THREE.RenderTarget(128, 64);
    const prev = R.getRenderTarget(), detail = LOOK.detail.value;
    try {
      LOOK.detail.value = 1;
      R.setRenderTarget(target);
      R.render(scene, camera);
      const pixels = await R.readRenderTargetPixelsAsync(target, 0, 0, 128, 64);
      let delta = 0, lo = 255, hi = 0;
      for (let y = 5; y < 59; y++) for (let x = 5; x < 59; x++) {
        const i = (128*y+x)*4, v = pixels[i];
        delta += Math.abs(v - pixels[i+64*4]);
        lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      need(hi - lo > 2, 'missing panel detail');
      const mean = delta / (54*54);
      need(mean < 0.1, 'paint shifts with position · mean difference ' + mean.toFixed(3));
      return 'mean difference ' + mean.toFixed(3);
    } finally {
      R.setRenderTarget(prev);
      LOOK.detail.value = detail;
      target.dispose(); batch.dispose(); panel.dispose();
    }
  });
  await check('Menu and compatibility notes', () => { need(g.state === 'menu', 'not at the menu: ' + g.state); need(document.querySelector('[data-act="play"]'), 'Quick Play button missing'); need(g.compat.summary.length > 5, 'no compatibility summary'); return `${g.compat.level} · suggests ${g.compat.quality} · ${g.compat.notes.length} notes`; });

  for (const map of ['valley', 'coast', 'dust', 'iron', 'frost']) {
    await check(`Battle runs and draws: ${map}`, () => {
      battle(map, 12);
      need(g.match, 'no match');
      const m = g.match!;
      for (let i = 0; i < 400; i++) m.update(0.05);
      g.deploy(); step(90);
      need((g.state as string) === 'playing', 'state ' + g.state);
      need(m.player.state === 'alive', 'player not alive after deploying');
      need(Number.isFinite(m.player.pos.y) && m.player.pos.y > -2, 'player fell out of the world');
      need(gr.frameCalls > 40 && gr.frameTris > 50000, `scene looks empty: ${gr.frameCalls} calls, ${gr.frameTris} triangles`);
      const moving = m.soldiers.filter((s) => s.state === 'alive').length;
      need(moving >= 12, 'only ' + moving + ' soldiers alive');
      const r = `${gr.frameCalls} draw calls · ${Math.round(gr.frameTris / 1000)}k triangles · ${moving} soldiers alive · warm-up ${Math.round(gr.prewarmMs)} ms`;
      g.quit(); step(2);
      return r;
    });
  }

  await check('20 v 20 at night', () => {
    battle('iron', 20, 'night');
    const m = g.match!;
    for (let i = 0; i < 300; i++) m.update(0.05);
    g.deploy(); step(60);
    need(m.soldiers.length === 40, m.soldiers.length + ' soldiers');
    const r = `${m.soldiers.length} soldiers · ${gr.frameCalls} draw calls`;
    g.quit(); step(2);
    return r;
  });

  await check('50 v 50 experimental battle', () => {
    battle('valley', 50);
    const m = g.match!;
    need(m.scale.experimental, 'not flagged experimental');
    for (let i = 0; i < 400; i++) m.update(0.05);
    g.deploy(); step(40);
    need(m.soldiers.length === 100, m.soldiers.length + ' soldiers');
    const fielded = m.soldiers.filter((s) => s.spawnCount > 0).length;
    need(fielded >= 95, `only ${fielded} of 100 soldiers ever deployed`);
    need(gr.frameCalls > 60, `scene looks empty: ${gr.frameCalls} draw calls`);
    const r = `100 soldiers in ${new Set(m.teams[0].map((s) => s.squad)).size} squads a side · ${m.vehicles.length} vehicles · ${gr.frameCalls} draw calls`;
    g.quit(); step(2);
    return r;
  });

  await check('Player input: move, fire, reload', () => {
    battle('valley', 8);
    const m = g.match!; g.deploy(); step(30);
    const p = m.player, x0 = p.pos.x, z0 = p.pos.z;
    const key = (code: string, down: boolean) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    key('KeyW', true); step(90); key('KeyW', false);
    const moved = Math.hypot(p.pos.x - x0, p.pos.z - z0);
    need(moved > 2, `W moved the player only ${moved.toFixed(2)} m`);
    let fired = 0; m.ev.on('playerFire', () => fired++);
    document.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); step(30); document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
    need(fired > 0, 'left mouse did not fire');
    let reloads = 0; m.ev.on('reload', () => reloads++);
    key('KeyR', true); step(2); key('KeyR', false); step(10);
    need(reloads > 0, 'R did not start a reload');
    g.quit(); step(2);
    return `moved ${moved.toFixed(1)} m · ${fired} shots · reload started`;
  });

  await check('Field pack and shoulder view', () => {
    battle('valley', 6); g.deploy(); step(4);
    const m = g.match!, p = m.player;
    g.pc!.thirdPerson = true; step(2);
    need(p.showBody, 'third person camera obstructed');
    g.pause(); g.ui.openModal('pack');
    const tap = (action:string) => document.querySelector<HTMLButtonElement>('[data-pack="'+action+'"][data-item="bandage"]')!.click();
    const n = p.bandages; tap('drop'); need(p.bandages === n-1, 'drop failed');
    tap('take'); need(p.bandages === n && !m.parcel(p), 'collection failed');
    g.ui.closeModal(); g.quit(); step(2);
    return 'third person and single-use supply parcel';
  });

  await check('Castle and vehicle selection',()=>{
    const original={...g.battle};
    try {
      g.ui.openModal('battle');
      const choose=(k:string,v:string)=>document.querySelector<HTMLButtonElement>('#modalBox [data-k="'+k+'"][data-v="'+v+'"]')!.click();
      choose('map','valley'); choose('transport','train'); choose('mode','siege');
      need(g.battle.map==='oakheart' && g.battle.transport==='standard','rail selection persisted on a castle');
      choose('transport','airship'); choose('map','frostwatch');
      need(g.battle.mode==='siege' && g.battle.transport==='airship','lost compatible transport');
      choose('map','valley');
      need(g.battle.mode!=='siege','siege on a map without gates');
      return 'compatible transports and routes';
    } finally { g.ui.closeModal(); g.battle=original; g.saveBattle(); }
  });

  await check('Paw tag', () => {
    battle('valley',6); g.deploy(); step(4);
    const m=g.match!, p=m.player, rival=m.teams[1-p.team][0];
    if (!rival.spawnCount) m.spawn(rival,'hq');
    if (rival.vehicle) m.exitVehicle(rival);
    rival.pos.copy(p.pos); rival.pos.z-=1.25; p.yaw=0;
    need(m.tag(p,rival) && rival.taggedFor>0,'contact');
    step(2); need(!m.tag(p,rival),'cooldown');
    g.quit(); step(2); return 'contact and cooldown';
  });

  await check('Aid station care and return',()=>{
    battle('oakheart',6); g.deploy(); step(3);
    const m=g.match!, p=m.player, post=g.resolveMap('oakheart')!.props.find(q=>q.k==='aidpost')!;
    p.pos.set(post.x+2,m.terrain.heightAt(post.x+2,post.z),post.z);
    p.hp=0; p.state='down'; p.downT=1;
    step(4); need(p.aid==='Aid station' && p.reviveProg>0,'station failed to start');
    p.reviveProg=0.99; step(6);
    need(String(p.state)==='alive' && p.revives===0,'failed to recover');
    g.quit(); step(2); return 'assisted with no self-credit';
  });

  await check('Carry and release', () => {
    battle('valley', 6); g.deploy(); step(3);
    const m=g.match!, p=m.player, t=m.teams[p.team].find(q=>q!==p)!;
    if(!t.spawnCount) m.spawn(t,'hq');
    if(t.vehicle) m.exitVehicle(t);
    t.pos.copy(p.pos); t.state='down'; t.downT=30;
    need(m.startDrag(p,t), 'unable to assist'); p.carrying=true; step(2);
    need(t.pos.y>p.pos.y+0.8, 'carry pose'); m.dropCasualty(p);
    need(!t.draggedBy && !p.carrying, 'release'); g.quit(); step(2);
    return 'casualty follows and safely releases';
  });

  await check('Local navigation updates', () => {
    battle('valley',6); g.deploy(); step(3);
    const m=g.match!, nav=m.nav, {x,y,z}=m.player.pos;
    const col=m.col.addBox(x+6,z,1,1,0,y-2,y+3);
    const cells=nav.addDynamic(x+6,z,1,1,0);
    step(3); need(nav.vehicleBlocked(x+6,z),'vehicle clearance missing');
    m.col.remove(col); nav.removeDynamic(cells); step(3);
    need(nav.pending===0,'pending edits did not drain');
    const count=nav.recent.length; g.quit(); step(2);
    return count+' cells refreshed';
  });

  await check('Modular wall damage', () => {
    battle('valley',6); g.deploy(); step(3);
    const m=g.match!, b=m.dyn.sections.find(q=>q.kind==='wall')!;
    need(m.nav.vehicleBlocked(b.x,b.z),'wall has no vehicle clearance footprint');
    const crate=m.dyn.sections.find(q=>q.kind==='crate')!;
    m.damageSection(crate,3);step(2);need(!crate.col,'crate collision remained');
    m.damageSection(b); step(2); need(b.stage===1, 'first stage');
    m.damageSection(b,2); step(4); need(!b.col && !m.nav.pending, 'clearance not refreshed');
    g.quit(); step(2); return 'damage, rubble and local clearance';
  });

  await check('Transport training and swimming',()=>{
    for(const id of ['sidecar','amphibian','recovery','plane','train','airship']) {
      g.startTraining('ride-'+id); step(6);
      const v=g.match!.player.vehicle;
      need(v?.variant===id && v.driver===g.match!.player,'boarding '+id);
      if(id==='amphibian') need(!!v?.afloat,'not floating');
      g.quit(); step(2);
    }
    g.startTraining('river'); step(6); need(g.match!.player.swimming,'river entry');
    g.quit(); step(2);
    return 'all six transport drills and river entry';
  });
  await check('Gate winch and return crossing',()=>{
    battle('sunstone',6); g.deploy(); step(4);
    const m=g.match!,p=m.player,d=m.dyn.bridges[0],b=d.gate!;
    p.pos.set(b.x+4.55*Math.cos(b.yaw)-2.2*Math.sin(b.yaw),b.y+0.42,b.z-4.55*Math.sin(b.yaw)-2.2*Math.cos(b.yaw));
    g.pc!.yaw=b.yaw+Math.PI; step(3);
    const use=()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true})); step(2);
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',bubbles:true})); step(52);
    };
    use(); need(d.down && b.raised,'winch did not open '+g.pc!.prompt);
    use(); need(!d.down && !!b.col,'gate did not close');
    g.quit(); step(2);
    return 'lowered and raised deck with interact';
  });
  await check('Climb a bastion stairway',()=>{
    battle('oakheart',6);g.deploy();step(3);
    const m=g.match!,p=m.player,pc=g.pc!,r=m.dyn.indoor.rooms.find(q=>q.gallery)!;
    p.pos.set(r.x-2.32*Math.cos(r.yaw)+1.72*Math.sin(r.yaw),r.y,r.z+2.32*Math.sin(r.yaw)+1.72*Math.cos(r.yaw));
    pc.yaw=r.yaw;
    g.input.press('KeyW');
    for(let i=0;i<90 && p.pos.y<r.y+2.7;i++) step(1);
    g.input.release('KeyW'); step(12);
    const rise=p.pos.y-r.y;
    need(Math.abs(rise-2.88)<0.05 && pc.onGround,'missed gallery landing at '+rise.toFixed(2)+' m');
    g.quit(); step(2); return 'reached gallery '+rise.toFixed(2)+' m';
  });
  await check('Bastion room and ladder release',()=>{
    battle('oakheart',6); g.deploy(); step(4);
    const m=g.match!, p=m.player, pc=g.pc!, f=m.dyn.fixtures.find(q=>q.kind==='lamp')!;
    const a=f.yaw-Math.PI/2;
    p.pos.set(f.x+Math.sin(a)*1.45,f.y-1.5,f.z+Math.cos(a)*1.45);
    pc.yaw=a; step(3);
    const key=(code:string,down:boolean)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
    key('KeyE',true); step(2); key('KeyE',false);
    need(!f.lit,'lamp use · '+pc.prompt);
    const l=m.dyn.ladders.find(q=>q.y1-q.y0>8)!;
    p.pos.set(l.x,l.y0+1,l.z); pc.yaw=l.yaw;
    key('KeyW',true); step(3); const climbed=p.climbing;
    key('Space',true); step(3); key('Space',false); key('KeyW',false);
    need(climbed && !p.climbing,'ladder auto-grab after jumping off');
    g.quit(); step(2); return 'lantern and ladder transitions';
  });
  await check('Survival crew returns to foot',()=>{
    g.battle={...g.battle,map:'valley',mode:'survival',teamSize:6,vehicles:true,transport:'standard',events:false};
    g.choice.team=0;g.startMatch(false,true);g.deploy();step(3);
    const m=g.match!,s=m.teams[1][0],v=m.vehicles.find(q=>q.team===1&&q.type==='apc')!;
    m.spawn(s,'hq');
    need(!!v&&m.ai.crew(s,v,0),'crew assignment');
    v.ai!.wait=0;step(8);
    need(!s.vehicle&&!v.occupied&&s.ai!.goal===0,'wave stranded');
    g.quit();step(2);return 'last driver exits and resumes objective';
  });
  await check('Skirmish, Hidden Supplies and Crownfall',()=>{
    for(const mode of ['skirmish','caches','crowns'] as const){
      g.battle={...g.battle,map:'valley',mode,teamSize:6,vehicles:true,respawn:true,events:false,seed:71};
      g.startMatch(false,true);g.deploy();step(5);
      const m=g.match!,o=m.objectives[m.chain[0]],p=m.player;
      need(m.battle.mode===mode,'mode reset');
      if(mode==='skirmish') need(!m.vehicles.length && m.duration<=300,'skirmish fleet');
      else {
        p.pos.set(o.def.x,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
        if(mode==='caches') {
          need(!m.known(o,p.team),'site leaked');step(305,0.05);
          need(m.known(o,p.team),'discovery failed');
        } else {
          o.control=-0.99;o.owner=-1;step(18);
          need(o.crown?.broken && (!o.crown.col || !m.col.all.includes(o.crown.col)),'crown held');
        }
      }
      g.quit();step(2);
    }
    return 'deployed, discovered supplies, shattered a beacon';
  });
  await check('Tactical pause, orders and control transfer', () => {
    const choice = {...g.choice}, config = g.battle;
    try {
      g.battle = {...config,switching:'team',vehicles:false};
      battle('valley',12);
      g.deploy(); step(6);
      const m = g.match!, from = m.player, cmd = m.commanders[from.team];
      const ally = m.squad.find(s => !!s.ai)!;
      if (!ally.spawnCount) m.spawn(ally,'hq');
      const tap = (selector: string) => {
        const b = document.querySelector<HTMLButtonElement>(selector);
        need(b && !b.disabled, 'Missing action ' + selector); b!.click(); step(2);
      };
      g.pause();
      const time = m.time;
      tap('#pause [data-cmd=tactical]');
      need(g.state === 'command' && m.time === time && from.state === 'alive', 'Tactical pause withdrew player or advanced the clock');
      tap('[data-cmd=queue]');
      const map = document.getElementById('cmdMap')!, r = map.getBoundingClientRect();
      for (const n of [.29,.71]) {
        map.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left + r.width*n,clientY:r.top + .28*r.height}));
        step(1);
      }
      need(cmd.orders[from.squad] && cmd.queues[from.squad]?.length===1,'Route missing');
      tap('[data-cmd=speed][data-v="0.5"]');
      need(Math.abs(m.time-time-1/60)<1e-6, 'Half-speed clock incorrect');
      tap('[data-cmd=speed][data-v="0"]');
      tap('[data-cmd=assume][data-v="'+ally.id+'"]');
      need(m.player === ally && !ally.ai && from.ai && m.control.speed === 1, 'Transfer failed');
      need((g.state as string) === 'playing' && cmd.queues[from.squad]?.length === 1,'Route lost on return');
      return 'Clock paused, two map destinations, half speed, AI handoff and return';
    } finally {
      g.quit(); g.battle = config; Object.assign(g.choice,choice); step(2);
    }
  });
  await check('Commander muster',()=>{
    battle('valley',6);g.enterCommand();step(5);
    const m=g.match!,s=m.teams[m.player.team].find(q=>q.ai)!;
    if(!s.spawnCount) m.spawn(s,'hq');
    m.kill(s);step(25);
    const muster=document.querySelector<HTMLButtonElement>('[data-cmd="muster"]');
    need(muster && !muster.disabled,'no muster control');
    muster!.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true})); step(3);
    need(s.respawnT<=2 && s.respawnT>0,'muster ignored');
    g.quit();step(2);return 'reinforcement timer shortened';
  });
  await check('Scout field optic magnification',()=>{
    g.startTraining('recon'); step(8);
    const p=g.match!.player,pc=g.pc!;
    const tap=(code:string)=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true})); step(2);
      window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true})); step(2);
    };
    tap('Digit3'); step(45);
    need(p.slot.def.kind==='optic','optic not selected');
    for(const expected of [6,2,4]){
      tap('KeyR'); step(7); // slowHud refreshes every 100 ms
      need(pc.opticZoom===expected && document.getElementById('ammo')?.textContent?.includes(expected+'×'),'zoom '+expected);
    }
    g.quit();step(2);return '6×, 2× and 4× with HUD';
  });
  await check('Unload from a parked truck',()=>{
    g.startTraining('outposts'); step(6);
    const m=g.match!, p=m.player, v=m.vehicles.find(q=>q.type==='truck' && q.team===p.team && !q.occupied)!;
    const h=m.spawnPoints(p.team)[0];
    for(let i=0;i<24 && !m.fobs.length;i++){
      const x=h.x+(p.team===0?1:-1)*(117+i*3),z=h.z+(i%3-1)*32;
      p.pos.set(x,m.terrain.heightAt(x,z),z); p.yaw=0;
      v.pos.set(x+7,m.terrain.heightAt(x+7,z),z);
      m.buildFob(p);
    }
    need(m.fobs.length>0 && m.enterVehicle(p,v),'no truck or site');
    step(4); const f=m.fobs[0],before=f.supplies+f.ammo+v.cargo+v.ammoCargo,old=f.supplies;
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',bubbles:true})); step(2);
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB',bubbles:true})); step(2);
    need(f.supplies>old && f.supplies+f.ammo+v.cargo+v.ammoCargo===before,'delivery lost supplies');
    g.quit(); step(2); return 'outpost received the driver’s cargo';
  });
  await check('Tower ascent and descent drill',()=>{
    g.startTraining('roof'); step(5);
    g.input.press('KeyW');
    for(let i=0;i<320 && !g.drill?.has('summit');i++) step(1);
    g.input.release('KeyW'); step(4);
    need(g.drill?.has('summit'),'missed summit '+g.match!.player.pos.toArray().map(n=>n.toFixed(2))+' '+g.pc!.prompt);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true})); step(2);
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',bubbles:true}));
    const p=g.match!.player, ladder=g.match!.dyn.ladders.find(q=>q.roof)!;
    need(p.ladder===ladder,'missed ladder on roof '+g.pc!.prompt);
    g.input.press('KeyS');
    for(let i=0;i<300 && p.climbing;i++) step(1);
    g.input.release('KeyS'); step(4);
    const height=p.pos.y-ladder.y0;
    need(g.drill?.has('backDown') && !p.climbing && g.pc!.onGround && Math.abs(height)<0.5,
      'missed descent at '+height.toFixed(2)+' m '+g.pc!.prompt);
    g.quit(); step(2); return 'Frostwatch roof and back';
  });
  await check('Haven passenger drill',()=>{
    g.startTraining('haven'); step(5);
    const m=g.match!,p=m.player;
    const tap=(code:string)=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true})); step(3);
      window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true})); step(2);
    };
    tap('KeyJ');tap('KeyE');
    need(p.carrying,'lift failed '+g.pc!.prompt);
    g.input.press('KeyW');
    for(let i=0;i<220 && !m.haven(p);i++) step(1);
    g.input.release('KeyW'); tap('KeyE');
    need(g.drill?.has('aboard'),'boarding failed '+g.pc!.prompt);
    step(310);
    need(g.drill?.has('treated'),'patient still waiting');
    g.quit(); step(2); return 'carried, loaded, treated and discharged';
  });
  await check('Siege training',()=>{
    g.startTraining('banners'); step(6);
    const m=g.match!, gate=m.dyn.sections.find(q=>q.kind==='gate')!;
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true})); step(3);
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',bubbles:true})); step(4);
    need(gate.raised && !gate.col && !gate.nav,'gate did not open');
    for(const deck of m.dyn.bridges) if(deck.gate===gate) need(deck.down,'bridge stayed up');
    g.quit(); step(2); return 'gate opened and route cleared';
  });
  await check('Quick Play deploys in one step', () => {
    const rec = g.recommended();
    g.quickPlay(); step(20);
    need((g.state as string) === 'playing', 'state after Quick Play: ' + g.state);
    need(g.mapId === rec.map, `expected ${rec.map}, got ${g.mapId}`);
    g.quit(); step(2);
    return `${rec.map} · ${rec.teamSize} v ${rec.teamSize} · ${rec.difficulty}`;
  });

  await check('Training facility starts and tracks a drill', () => {
    g.startTraining('movement'); step(30);
    need(g.training && (g.state as string) === 'playing', 'training did not start: ' + g.state);
    need(g.drill && g.drill.drill.id === 'movement', 'movement drill not active');
    need(document.getElementById('train')?.textContent?.includes(DRILLS[0].title.toUpperCase()) || document.getElementById('train')?.textContent?.toLowerCase().includes(DRILLS[0].title.toLowerCase()), 'drill panel does not show the drill');
    g.quit(); step(2);
    return `${DRILLS.length} drills listed · movement drill panel shown`;
  });

  await check('Editor: sculpt stroke, undo, placement check, validation', async () => {
    localStorage.removeItem('frontline.editor.draft');
    await g.openEditor(); step(4);
    const ed = g.editor!;
    need((g.state as string) === 'editor' && ed, 'editor did not open');
    const cv = document.getElementById('edCv')!;
    const ev = (type: string, x: number, y: number) => (type === 'pointerdown' ? cv : window).dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true, isPrimary: true, pointerType: g.touch ? 'touch' : 'mouse' })
    );
    ed.tool = 'raise'; ed.brush.r = 30; ed.brush.h = 10;
    // open ground: capture sites and headquarters are kept level whatever the brush does
    (ed as any).cam.x = 70; (ed as any).cam.z = 150; (ed as any).cam.dist = 200; step(2);
    const cx = Math.round(innerWidth / 2), cy = Math.round(innerHeight / 2);
    ev('pointermove', cx, cy); step(1);
    const p0 = (ed as any).pick(cx, cy) as { x: number; z: number } | null;
    need(p0, 'cursor is not over the terrain');
    const h0 = g.terrain.heightAt(p0!.x, p0!.z);
    ev('pointerdown', cx, cy); for (let i = 0; i < 40; i++) { ev('pointermove', cx + i, cy); step(1); }
    const live = g.terrain.heightAt(p0!.x, p0!.z);
    ev('pointerup', cx + 40, cy); step(40);
    need(live > h0 + 2, `stroke raised the ground only ${(live - h0).toFixed(2)} m`);
    need(ed.def.terrain.sculpt, 'sculpt layer was not stored');
    need(ed.doc.undoLabels[ed.doc.undoLabels.length - 1] === 'raise terrain', 'stroke is not one labelled undo step');
    ed.doc.undo(); step(40);
    const back = g.terrain.heightAt(p0!.x, p0!.z);
    need(Math.abs(back - h0) < 0.3, `undo left the ground ${(back - h0).toFixed(2)} m off`);
    need(ed.validation.errors.length === 0, 'blank map has validation errors: ' + ed.validation.errors[0]);
    ed.hide(); g.closeEditor(); step(2);
    return `raised ${(live - h0).toFixed(1)} m in one stroke · undo restored it · validation clean`;
  });

  await check('Random Advance and Secure: seeded route, hidden objectives', () => {
    g.battle = { ...g.battle, map: 'valley', mode: 'raas', seed: 4242, teamSize: 8, weather: 'clear', time: 'afternoon', layer: '' };
    g.startMatch(false, true); g.deploy(); step(30);
    const m = g.match!;
    need((g.state as string) === 'playing', 'state ' + g.state);
    const route = m.objectives.map((o) => o.def.id).join('');
    const unseen = m.objectives.filter((o) => !m.known(o, m.player.team));
    need(unseen.length > 0, 'every objective is visible at the start');
    const chips = Array.from(document.querySelectorAll('#objs .obj'));
    need(chips.filter((c) => c.classList.contains('u')).length === unseen.length, 'HUD shows hidden objectives');
    const f = m.objectives[1]; f.owner = m.player.team; f.control = m.player.team === 0 ? -1 : 1; step(10);
    need(m.known(m.objectives[2], m.player.team), 'taking the front did not reveal the next objective');
    g.quit(); step(2);
    return `route ${route} · ${unseen.length} hidden at the start`;
  });

  await check('Territory Control: regions change hands and draw', () => {
    g.battle = { ...g.battle, map: 'valley', mode: 'territory', teamSize: 12, weather: 'clear', time: 'afternoon', layer: '' };
    g.startMatch(false, true);
    const m = g.match!;
    for (let i = 0; i < 1200; i++) m.update(0.05);
    g.deploy(); step(20);
    need(m.territory, 'no territory state');
    const own = Array.from(m.territory!.own), a = own.filter((x) => x === 0).length, b = own.filter((x) => x === 1).length;
    need(a + b > 12, `no ground taken after a minute: ${a} – ${b}`);
    g.ui.setMap(true); step(3); g.ui.setMap(false);
    g.quit(); step(2);
    return `${a} – ${b} of 36 regions after 60 s`;
  });

  await check('Scenario: forces, timed weather, goals', async () => {
    const { EXAMPLE_SCENARIOS } = await import('../core/Operations');
    const sc = JSON.parse(JSON.stringify(EXAMPLE_SCENARIOS[0]));
    sc.events.push({ at: 2, kind: 'weather', weather: 'fog' });
    sc.events.sort((x: { at: number }, y: { at: number }) => x.at - y.at);
    need(g.startScenario(sc), 'scenario did not start');
    g.deploy(); step(200);
    const m = g.match!;
    need(m.scenario, 'no scenario runner');
    need(m.teams[0].length === 15, 'wrong force size ' + m.teams[0].length);
    need(m.battle.weather === 'fog', 'weather event did not fire');
    need(m.scenario!.goalLines(m.player.team).length > 0, 'no goals shown');
    const r = `${m.teams[0].length} v ${m.teams[1].length} · ${m.scenario!.goalLines(m.player.team)[0]}`;
    g.quit(); step(2);
    return r;
  });

  await check('Repeated matches release their render objects', () => {
    // every mesh the renderer has drawn keeps a record and a GPU buffer until the mesh announces it is gone
    const ro = R._objects?._renderObjects as Set<{ object: { isQuadMesh?: boolean } }> | undefined;
    need(ro, 'renderer internals not available');
    const orphans = () => { const live = new Set<unknown>(); gr.scene.traverse((o: unknown) => live.add(o)); let n = 0; for (const r of ro!) if (!live.has(r.object) && !r.object.isQuadMesh) n++; return n; }; // the renderer's own full-screen passes are never in the scene
    const sizes: number[] = [];
    for (let i = 0; i < 4; i++) {
      battle(i % 2 ? 'coast' : 'valley', 12);
      for (let k = 0; k < 30; k++) g.match!.update(0.05);
      g.deploy(); step(12); g.quit(); step(2);
      sizes.push(ro!.size);
    }
    const left = orphans();
    need(left <= 4, `${left} render objects belong to meshes that are no longer in the scene`);
    need(sizes[3] <= sizes[1] + 8, `render objects grew across matches: ${sizes.join(', ')}`);
    return `${sizes.join(', ')} records after each match, ${left} left over`;
  });

  await check('Save backup round trip (in memory)', () => {
    const mem: Record<string, string> = { 'frontline.settings.v1': JSON.stringify(g.settings.data), 'frontline.stats.v1': JSON.stringify(g.settings.stats) };
    const store = { get length() { return Object.keys(mem).length; }, key: (i: number) => Object.keys(mem)[i] ?? null, getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; }, clear: () => { for (const k of Object.keys(mem)) delete mem[k]; } } as Storage;
    const text = exportSaves(store);
    const copy = { ...mem };
    store.clear();
    const r = importSaves(text, store);
    need(r.ok && r.count === 2, 'import failed: ' + (r.error ?? r.count));
    need(JSON.stringify(mem) === JSON.stringify(copy), 'restored data differs');
    need(!importSaves('{"not":"a backup"}', store).ok, 'a foreign file was accepted');
    return `${text.length} bytes exported and restored · foreign file refused`;
  });

  await check('No page errors during the whole run', () => { need(errors.length === 0, errors.slice(0, 3).join(' | ')); return 'none'; });

  // put the player's own state back
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  try {
    g.battle = JSON.parse(keepBattle);
    if (keepTrain === null) localStorage.removeItem('frontline.training.v1'); else localStorage.setItem('frontline.training.v1', keepTrain);
    if (keepDraft === null) localStorage.removeItem('frontline.editor.draft'); else localStorage.setItem('frontline.editor.draft', keepDraft);
  } catch { /* storage blocked */ }
  g.input.fakeLock = savedInput;
  g.last = performance.now();
  R.setAnimationLoop((now: number) => g.frame(now));
  show(out, gr.backend);
  return out;
}

function show(res: SelfTestResult[], backend: string) {
  const bad = res.filter((r) => !r.ok).length;
  const box = document.createElement('div');
  box.id = 'selftest';
  box.style.cssText = 'position:fixed;inset:0;z-index:999;background:rgba(10,13,15,.94);color:#e9e7df;font:13px/1.5 Bahnschrift,Segoe UI,sans-serif;padding:28px;overflow:auto';
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  box.innerHTML = `<h1 style="font-size:17px;letter-spacing:.2em;margin:0 0 4px;color:${bad ? '#f0604d' : '#86e07f'}">SELF-TEST · ${res.length - bad} OF ${res.length} PASSED</h1><p style="color:#98a0a0;margin:0 0 14px">${esc(backend)} · version ${VERSION} · frames stepped by the test, so this says nothing about frame rate</p><table style="border-collapse:collapse">${res.map((r) => `<tr><td style="padding:3px 14px 3px 0;color:${r.ok ? '#86e07f' : '#f0604d'}">${r.ok ? 'PASS' : 'FAIL'}</td><td style="padding:3px 14px 3px 0">${esc(r.name)}</td><td style="padding:3px 14px 3px 0;color:#98a0a0">${esc(r.detail)}</td><td style="color:#98a0a0;text-align:right">${r.ms} ms</td></tr>`).join('')}</table><p><button style="font:inherit;padding:8px 16px;margin-top:14px;cursor:pointer" onclick="this.closest('#selftest').remove()">CLOSE</button></p>`;
  document.body.appendChild(box);
}
