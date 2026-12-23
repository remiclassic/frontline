// Run with the development server active. See docs/atelier/README.md.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { sequence } from './sequence.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), process.cwd() + '/node_modules/.phase8-tools'] }));
const flags = new Set(process.argv.slice(2));
const base = process.argv.find(s => /^https?:/.test(s)) ?? 'http://localhost:5173/';
const gpu = flags.has('--webgpu'), draft = flags.has('--draft'), portraits = flags.has('--portraits');
if (draft && portraits) throw Error('Use full resolution for the public portraits.');
const dir = draft ? 'node_modules/atelier' : 'docs/atelier';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
  page.setDefaultTimeout(120000);
  page.on('pageerror', e => console.error(e));
  // A development hot reload in the middle of a pass could mix revisions.
  await page.routeWebSocket('**/*', () => {});
  await page.goto(new URL('showcase.html?capture&clean' + (gpu ? '' : '&webgl'), base).href);
  await page.waitForFunction(() => window.__show?.capture);
  const results = await page.evaluate(({ gpu, draft, portraits }) => {
    const h = window.__show, { st, cast } = h;
    const { renderer, camera, scene, studio, advance, actor } = h.capture;
    if (gpu !== !!renderer.backend.isWebGPUBackend) throw Error('Unexpected graphics backend');
    const files = {}, motion = {}, counts = {};
    const ratio = draft ? 0.5 : 1;
    const source = renderer.domElement;
    const names = cast.map(a => a.s.name);
    function size(w, h) {
      const k = draft ? 1 : 1.5;
      renderer.setSize(Math.round(w * k), Math.round(h * k), false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function render(posed = false) {
      if (!posed) advance(0);
      renderer.info.reset();
      renderer.render(scene, camera);
      return source;
    }
    function settle(seconds) {
      const steps = Math.ceil(seconds * 60);
      for (let i = 0; i < steps; i++) advance(seconds / steps);
    }
    function board(w, height) {
      const c = document.createElement('canvas');
      c.width = w * ratio; c.height = height * ratio;
      const ctx = c.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#251e20'; ctx.fillRect(0, 0, w, height);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      return ctx;
    }
    function label(ctx, x, y, caption, size = 22, color = '#ffdfa4') {
      ctx.font = size + 'px Georgia, serif';
      ctx.fillStyle = color; ctx.fillText(caption, x, y);
    }
    function save(name, ctx) {
      files[name] = ctx.canvas.toDataURL('image/webp', 0.955);
    }
    function lineup(name, light) {
      const w = 2320, ht = 684;
      const ctx = board(w, ht + 190);
      function rule(x1, x2, y) {
        ctx.fillStyle = '#b28852';
        ctx.fillRect(x1, y - 0.75, x2 - x1, 1.5);
        for (const x of [x1, x2]) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
        }
      }
      size(w, ht);
      h.setPose('class'); h.setLight(light); h.setLineup(true);
      st.yaw = 0; st.angle = 0.56; st.pitch = 0.035; st.t = 0.13;
      settle(0.65);
      ctx.drawImage(render(), 0, 88, w, ht);
      rule(76, 626, 44); rule(w - 626, w - 76, 44);
      ctx.letterSpacing = '4px';
      label(ctx, w / 2, 47, light === 'studio' ? 'FRONTLINE   ·   WOODLAND REALMS' : 'WOODLAND INFANTRY   ·   SILHOUETTES', 39);
      ctx.letterSpacing = '1.3px';
      for (const a of cast) {
        const x = (1 + a.root.position.clone().project(camera).x) * w / 2;
        label(ctx, x, ht + 125, a.s.name.toUpperCase(), 27);
        const info = h.characterLabel(a.id);
        const role = a.id === 'beaver' ? 'Specialist' : info.role;
        ctx.save();
        ctx.letterSpacing = '0px';
        ctx.fillStyle = '#e3ceaf'; ctx.font = 'italic 22px Georgia, serif';
        ctx.fillText(info.species.replace('red ', '').replace(/^./, s => s.toUpperCase()) + ' · ' + role, x, ht + 158);
        ctx.restore();
      }
      save(name, ctx);
    }
    lineup('roster', 'studio');
    lineup('silhouettes', 'silhouette');
    h.setLight('studio'); h.setLineup(false);

    // Render each panel separately, preserving the camera aspect and game materials.
    function sheet(file, w, ht, cols, views, pose = 'neutral') {
      const span = w * views.length, row = ht + 44;
      const ctx = board(cols * span, row * Math.ceil(8 / cols));
      size(w, ht);
      h.setPose(pose);
      for (let i = 0; i < cast.length; i++) {
        const { id } = cast[i];
        const x = (i % cols) * span, y = Math.floor(i / cols) * row;
        h.setCharacter(id);
        st.t = 0.05;
        settle(0.73);
        views.forEach((v, j) => {
          st.lod = file === 'detail' ? j : 0;
          h.setView(v);
          if (file === 'detail' || file === 'poses') {
            if (file === 'poses') h.setPose(j ? 'class' : 'neutral');
            st.yaw = 0.56;
          }
          if (file === 'equipment') {
            if (id === 'stag') {
              st.target.x = -0.06; st.target.z = 0.25; st.dist *= 1.14;
            }
            st.yaw = [0.25, -0.41, -0.28, 0.4, 2.72, -0.22, 0.3, -0.37][i];
          }
          ctx.drawImage(render(), x + j * w, y, w, ht);
          if (file === 'detail') {
            let triangles = 0, parts = 0;
            actor.traverseVisible(o => {
              if (!o.isMesh) return;
              parts++;
              triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
            });
            (counts[id] ??= []).push({ triangles, parts });
          }
          if (file === 'faces' && portraits) {
            studio.visible = false; scene.background = null; renderer.setClearColor(0, 0);
            const out = document.createElement('canvas');
            out.width = out.height = 320;
            const p = out.getContext('2d'); p.imageSmoothingQuality = 'high';
            p.drawImage(render(), 0, 0, 320, 320);
            files['portrait-' + id] = out.toDataURL('image/webp', 0.96);
            h.setLight('studio');
          }
        });
        label(ctx, x + span / 2, y + ht + 23, names[i]);
      }
      st.lod = 0;
      save(file, ctx);
    }
    h.setLight('silhouette');
    sheet('profiles', 358, 444, 4, ['side']);
    h.setLight('studio');
    sheet('turnaround', 320, 442, 2, ['front', 'three-quarter', 'side', 'rear']);
    sheet('faces', 416, 416, 4, ['face']);
    sheet('equipment', 436, 396, 4, ['equipment']);
    sheet('poses', 300, 446, 4, ['full body', 'full body']);
    sheet('detail', 300, 408, 2, ['full body', 'full body', 'full body'], 'idle');
    sheet('seating', 560, 404, 4, ['full body'], 'seated');
    sheet('arms', 540, 342, 4, ['arms']);
    h.setLight('battle');
    sheet('distance', 486, 432, 4, ['distance'], 'idle');
    h.setLight('studio');

    // Examine the sculpted wardrobe samples independently of the vault pose.
    {
      const w = 340, ht = 500;
      const ctx = board(4 * w, 2 * (ht + 44));
      size(w, ht);
      h.setView('full body');
      st.target.set(0, .512, 0);
      st.dist = 1.86; st.yaw = st.pitch = 0;
      studio.visible = actor.visible = false;
      cast.forEach(({id}, i) => {
        const pair = h.capture.bracers(id);
        const x = i % 4 * w, y = Math.floor(i / 4) * (ht + 44);
        scene.add(pair);
        ctx.drawImage(render(), x, y, w, ht);
        label(ctx, x + w / 2, y + ht + 23, names[i]);
        scene.remove(pair);
      });
      studio.visible = actor.visible = true;
      save('bracers', ctx);
    }

    for (const [pose, speed, frames] of [['walk', 2.6, 24], ['run', 4.4, 16]]) {
      const width = 1792 * ratio, height = 536 * ratio;
      const period = Math.PI * 2 / (speed * 1.9);
      const data = [];
      const ctx = board(1792, 536);
      size(1792, 536);
      h.setPose(pose); h.setLineup(true); st.angle = 0.83;
      settle(period);
      for (let i = 0; i < frames; i++) {
        settle(period / frames);
        ctx.drawImage(render(true), 0, 0, 1792, 536);
        data.push(ctx.canvas.toDataURL('image/webp', 0.89));
      }
      motion[pose] = { data, width, height, ms: Math.round(1000 * period / frames) };
    }
    return { files, counts, motion };
  }, { gpu, draft, portraits });

  if (portraits) mkdirSync('public/portraits', { recursive: true });
  for (const [name, data] of Object.entries(results.files)) {
    const path = name.startsWith('portrait-') ? 'public/portraits/' + name.slice(9) : dir + '/' + name;
    writeFileSync(path + '.webp', Buffer.from(data.split(',')[1], 'base64'));
  }
  for (const [name, seq] of Object.entries(results.motion)) {
    sequence(dir + '/' + name + '.webp', seq.data, seq.width, seq.height, seq.ms);
  }
  writeFileSync(dir + '/geometry.json', JSON.stringify(results.counts, null, 2) + '\n');
  console.table(Object.fromEntries(Object.entries(results.counts).map(([id, rows]) =>
    [id, Object.fromEntries(rows.map((r, i) => ['LOD' + i, r.triangles]))])));
} finally {
  await browser.close();
}
