import { defineConfig, type Plugin } from 'vite';
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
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
        play: resolve(import.meta.dirname, 'play.html'),
        showcase: resolve(import.meta.dirname, 'showcase.html'),
      },
      // the 3D engine in a chunk of its own: it changes far less often than the game, so browsers keep it cached across updates
      output: { manualChunks: (id: string) => (id.includes('node_modules/three/') ? 'three' : undefined) },
    },
  },
});
