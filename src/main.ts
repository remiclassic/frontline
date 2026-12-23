import {soloVisit} from './living/Traits';
import {watchRelease} from './core/Release';
watchRelease();
import { loadIdentity } from './core/Captain';
import { holdCaptain, rosterWrite } from './core/CaptainRoster';
import { recoverInstall } from './core/CloudInstall';
import './ui/base.css';
import { selectCaptain } from './warcamp/CaptainSelect';
import { repairSaves } from './core/SaveData';

const canvas = document.getElementById('game') as HTMLCanvasElement;

/** A start-up failure the player can read and act on, instead of a loading bar that never finishes. */
function fail(err: unknown, moduleFailed = false) {
  console.error(err);
  const msg = String((err as Error)?.message ?? err).replace(/[<>&]/g, '').slice(0, 300);
  const gl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const gpu = 'gpu' in navigator;
  const box = document.createElement('div');
  box.className='iron-error';
  box.setAttribute('role', 'alert');
  box.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#0d1113;color:#e9e7df;font:15px/1.5 Bahnschrift,Segoe UI,sans-serif;padding:24px';
  box.innerHTML = `<div style="max-width:560px"><h1 style="font-size:20px;letter-spacing:.2em;color:#f2b33d;margin:0 0 12px">FRONTLINE COULD NOT START</h1>
    ${moduleFailed ? '<p>The game files could not load. Check your connection and reload this page.</p>' : `
    <p>${!gpu && !gl2 ? 'This browser has neither WebGPU nor WebGL 2, and the game needs one of them.' : 'The graphics renderer failed to start.'}</p>
    <ul style="color:#98a0a0;padding-left:18px"><li>Use a current version of Chrome, Edge or Firefox.</li><li>Make sure hardware acceleration is turned on in the browser settings.</li><li>Update your graphics driver, then reload this page.</li>${gpu ? '<li>Add <b>?webgl</b> to the address to force the WebGL 2 renderer.</li>' : ''}</ul>
    <p style="color:#98a0a0;font-size:12px">WebGPU: ${gpu ? 'available' : 'not available'} · WebGL 2: ${gl2 ? 'available' : 'not available'}</p>`}
    <p style="color:#98a0a0;font-size:12px">Details: ${msg}</p>
    <button onclick="location.reload()" style="font:inherit;padding:8px 18px;background:#f2b33d;border:0;color:#14110a;font-weight:700;letter-spacing:.1em;cursor:pointer">RELOAD</button></div>`;
  document.body.appendChild(box);
}

async function start(){
  let db:Storage|undefined;
  try{db=localStorage;}catch{/* Storage is optional for guest play. */}
  if(db)await rosterWrite(()=>recoverInstall(db!));
  // a save damaged by a crash or a full disk must not stop the game: drop only the broken entries
  try { const bad = repairSaves(); if (bad.length) console.warn('Frontline: reset damaged saved data:', bad.join(', ')); } catch { /* storage blocked: the game runs without saving */ }
  // Let the roster start its session check before the much larger battlefield
  // module graph starts fetching. A choice may be pending for a long time.
  window.addEventListener('keydown',e=>{if(e.code==='F9'&&!e.repeat){const w=window as any;w.angle=({0:360,360:90,90:180,180:0} as any)[w.angle||0]}})
  const choice = Promise.resolve('normal' as Awaited<ReturnType<typeof selectCaptain>>);
  const engine = import('./Game').catch((error: unknown) => ({ error }));
  const entry = await choice;
  document.getElementById('ui')!.innerHTML = '<div id="loading" class="screen show" role="status"><h1>FRONTLINE</h1><div class="sub">ASCENDANT</div><div id="loadText">Loading game</div></div>';
  await holdCaptain();
  if(entry==='captain'&&!loadIdentity()){location.reload();return;}
  const loaded = await engine;
  if ('error' in loaded) return fail(loaded.error, true);
  const { Game } = loaded;
  if(entry==='captain'&&!soloVisit()&&import.meta.env.VITE_WARCAMP_URL&&!document.getElementById('review')&&
    !['map','profile','selftest','bench','benchsuite','classic'].some(k=>new URLSearchParams(location.search).has(k)))
    void import('./warcamp/LiveCamp').then(m=>m.prepareWarcamp()).catch(()=>{});
  const game = new Game(canvas);
  void import('./core/Cloud').then(m=>m.autoSave(game.career)).catch(()=>console.warn('Cloud sync unavailable'));
  (window as any).__game = game;
  if(location.search.includes('lite')) Object.assign(game.settings.data,{quality:'low',autoQuality:false,renderScale:.7})
  await game.boot(entry);
  const q=new URLSearchParams(location.search)
  if(q.has('qa'))await import('../checks.js'); if(q.has('front'))(window as any).angle=360; if(!q.has('menu')){
    game.choice.cls=q.has('fox')?'rifleman':'engineer'
    game.settings.data.thirdPerson=true
    ;(game as any).autoDeploy=true
    game.startMatch(true)
  }
}
start().catch(fail);

