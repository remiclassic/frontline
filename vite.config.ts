import { defineConfig, type Plugin } from 'vite';
import { writeFileSync, mkdirSync, readFileSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Development only: lets the running game save a picture of its own canvas into public/shots/, which is how the
 * landing-page screenshots are made (open play.html?debug and call __game.shot('name')). Not part of the build.
 */
const shots = (): Plugin => ({
  name: 'frontline-shots',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__shot', (req, res) => {
      const name = (new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '').replace(/[^a-z0-9-]/g, '').slice(0, 40);
      const host = req.headers.host ?? '';
      if (req.method !== 'POST' || !name || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) { res.statusCode = 400; res.end('bad request'); return; }
      const parts: Buffer[] = [];
      let size = 0;
      req.on('data', (c: Buffer) => { size += c.length; if (size < 4e6) parts.push(c); });
      req.on('end', () => {
        const buf = Buffer.concat(parts);
        if (size >= 4e6 || buf[0] !== 0xff || buf[1] !== 0xd8) { res.statusCode = 400; res.end('not a jpeg'); return; }
        mkdirSync(resolve(import.meta.dirname, 'public/shots'), { recursive: true });
        writeFileSync(resolve(import.meta.dirname, 'public/shots', name + '.jpg'), buf);
        res.end('saved');
      });
    });
  },
});

// Keep the offline gallery usable under the same relative path on GitHub Pages.
// The large review images are only requested when someone opens the gallery.
const gallery = (): Plugin => ({
  name: 'frontline-gallery',
  apply: 'build',
  generateBundle() {
    const dir = resolve(import.meta.dirname, 'docs/atelier');
    for (const file of readdirSync(dir)) {
      if (file !== 'index.html' && !file.endsWith('.webp')) continue;
      const data = readFileSync(resolve(dir, file));
      const source = file === 'index.html'
        ? data.toString('utf8').replace('href="README.md"', 'href="https://github.com/remiclassic/frontline/blob/main/docs/atelier/README.md"')
        : data;
      this.emitFile({ type: 'asset', fileName: 'docs/atelier/' + file, source });
    }
    // Only ship the captures the galleries actually display. Keep QA
    // reports and intermediate screenshots out of the Pages output.
    const emit = (fileName: string) => this.emitFile({
      type: 'asset', fileName, source: readFileSync(resolve(import.meta.dirname, fileName)),
    });
    emit('docs/frostfall/index.html');
    for (const phase of ['before','after']) {
      const folder = 'docs/frostfall/' + phase;
      for (const file of readdirSync(resolve(import.meta.dirname,folder))) {
        if (file.endsWith('.jpg')) emit(folder + '/' + file);
      }
    }
    emit('docs/realms/index.html');
    for (const pass of ['before', 'after']) {
      const folder = 'docs/realms/' + pass;
      for (const file of readdirSync(resolve(import.meta.dirname, folder))) {
        if (file.endsWith('.jpg')) emit(folder + '/' + file);
      }
    }
    emit('docs/warcamp/index.html');
    emit('docs/golden-crown/index.html');
    emit('docs/golden-crown/floor-plan.svg');
    for(let deck=0;deck<7;deck++)for(let room=0;room<10;room++)
      emit(`docs/golden-crown/views/${deck}-${room}.jpg`);
    emit('docs/armour-skins/index.html');
    // Keep the design book separate from the playable campaign. Its offline
    // copy refers to public/ in the checkout, served from the site root here.
    for (const file of ['book.css','reader.js']) emit('docs/ninth-bell/'+file);
    const storyBook='docs/ninth-bell/index.html';
    this.emitFile({type:'asset',fileName:storyBook,source:readFileSync(resolve(import.meta.dirname,storyBook),'utf8')
      .replaceAll('../../public/fields/','../../fields/')
      .replaceAll('href="../../src/','href="https://github.com/remiclassic/frontline/blob/main/src/')});
    const camp = readFileSync(resolve(import.meta.dirname, 'docs/warcamp/index.html'), 'utf8');
    const photos = new Set([...camp.matchAll(/(?:href|src)="([\w/-]+\.jpg)"/g)].map(m => m[1]));
    for (const photo of photos) emit('docs/warcamp/' + photo);
  },
  writeBundle(output) {
    // Plain video links keep playback optional. Copy these files without
    // loading large media into Rollup or the game's initial request graph.
    if (!output.dir) return;
    const folder = resolve(output.dir, 'Trailers');
    mkdirSync(folder, { recursive: true });
    const copyTrailer=(file:string)=>{
      const source=resolve(import.meta.dirname,'Trailers',file);
      if(existsSync(source))copyFileSync(source,resolve(folder,file));
      else this.warn('Missing optional trailer asset '+file);
    };
    copyTrailer('Frontline-Oakheart-POV.png');
    for (const title of ['Frontline-Action', 'Frontline-Woodland-Realms', 'Frontline-Oakheart-POV']) {
      for (const suffix of ['-720p.mp4', '.mp4']) {
        const file = title + suffix;
        copyTrailer(file);
      }
    }
  },
});

export default defineConfig({
  base: './',
  plugins: [shots(), gallery()],
  server: { port: 5173, strictPort: false },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 2500,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        world: resolve(import.meta.dirname, 'world.html'),
        play: resolve(import.meta.dirname, 'play.html'),
        showcase: resolve(import.meta.dirname, 'showcase.html'),
        watch: resolve(import.meta.dirname, 'watch.html'),
        motion: resolve(import.meta.dirname, 'motion.html'),
        viewmodel: resolve(import.meta.dirname, 'viewmodel.html'),
        magicGallery: resolve(import.meta.dirname, 'magic-gallery.html'),
        review: resolve(import.meta.dirname, 'review.html'),
      },
      // the 3D engine in a chunk of its own: it changes far less often than the game, so browsers keep it cached across updates
      output: { manualChunks: (id: string) => (id.includes('node_modules/three/') ? 'three' : undefined) },
    },
  },
});
