// Rebuild the optional low-quality WebGL Warcamp shader source pack.
// node tools/camp-programs.mjs dist [--check]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync, writeFileSync} from 'node:fs';
import {gzipSync, gunzipSync} from 'node:zlib';
import {preview} from 'vite';
const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright-core', {paths:[process.cwd(),resolve('node_modules/.tree-tools')]}));
const file = 'src/render/campPrograms.gz';
const server = await preview({configFile:false,build:{outDir:process.argv[2] || 'dist'},preview:{host:'127.0.0.1',port:5927}});
let browser;
try {
  browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    const proto = WebGL2RenderingContext.prototype;
    const {linkProgram} = proto;
    window.campPrograms = [];
    proto.linkProgram = function(program) {
      if (this.canvas.id === 'game') window.campPrograms.push([this,program]);
      return linkProgram.call(this,program);
    };
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&touch&camp&quality=low&noProgramCache');
  await page.waitForFunction(()=>window.__game?.bootMs>0, null,{timeout:180000});
  const programs = await page.evaluate(()=>{
    if (!window.__game.camp || window.__game.gr.backend !== 'WebGL 2') throw Error('Unexpected startup path');
    return window.campPrograms.map(([gl,p])=>{
      if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error('Invalid WebGL program');
      const shaders = gl.getAttachedShaders(p);
      return [gl.FRAGMENT_SHADER,gl.VERTEX_SHADER].map(type=>
        gl.getShaderSource(shaders.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===type)));
    });
  });
  if (errors.length || !programs.length || programs.length>64) throw Error(errors.join('\n')||'Unexpected program count');
  const source = JSON.stringify(programs);
  if (process.argv.includes('--check')) {
    const cache = JSON.parse(gunzipSync(readFileSync(file)).toString());
    const keys = new Set(cache.map(pair=>JSON.stringify(pair)));
    const hits = programs.filter(pair=>keys.has(JSON.stringify(pair))).length;
    console.log(hits,'of',programs.length,'programs matched');
    if (hits !== programs.length) process.exitCode = 1;
  } else {
    writeFileSync(file,gzipSync(source,{level:9}));
    console.log('Saved',programs.length,'programs to',file);
  }
} finally {
  await browser?.close();
  await server.close();
}
