import { Game } from './Game';
import { repairSaves } from './core/SaveData';

const canvas = document.getElementById('game') as HTMLCanvasElement;

/** A start-up failure the player can read and act on, instead of a loading bar that never finishes. */
function fail(err: unknown) {
  console.error(err);
  const msg = String((err as Error)?.message ?? err).replace(/[<>&]/g, '').slice(0, 300);
  const gl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const gpu = 'gpu' in navigator;
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#0d1113;color:#e9e7df;font:15px/1.5 Bahnschrift,Segoe UI,sans-serif;padding:24px';
  box.innerHTML = `<div style="max-width:560px"><h1 style="font-size:20px;letter-spacing:.2em;color:#f2b33d;margin:0 0 12px">FRONTLINE COULD NOT START</h1>
    <p>${!gpu && !gl2 ? 'This browser has neither WebGPU nor WebGL 2, and the game needs one of them.' : 'The graphics renderer failed to start.'}</p>
    <ul style="color:#98a0a0;padding-left:18px"><li>Use a current version of Chrome, Edge or Firefox.</li><li>Make sure hardware acceleration is turned on in the browser settings.</li><li>Update your graphics driver, then reload this page.</li>${gpu ? '<li>Add <b>?webgl</b> to the address to force the WebGL 2 renderer.</li>' : ''}</ul>
    <p style="color:#98a0a0;font-size:12px">WebGPU: ${gpu ? 'available' : 'not available'} · WebGL 2: ${gl2 ? 'available' : 'not available'}<br>Details: ${msg}</p>
    <button onclick="location.reload()" style="font:inherit;padding:8px 18px;background:#f2b33d;border:0;color:#14110a;font-weight:700;letter-spacing:.1em;cursor:pointer">RELOAD</button></div>`;
  document.body.appendChild(box);
}

try {
  // a save damaged by a crash or a full disk must not stop the game: drop only the broken entries
  try { const bad = repairSaves(); if (bad.length) console.warn('Frontline: reset damaged saved data:', bad.join(', ')); } catch { /* storage blocked: the game runs without saving */ }
  const game = new Game(canvas);
  (window as any).__game = game;
  game.boot().catch(fail);
} catch (err) { fail(err); }
