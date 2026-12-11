import { defineConfig, type Plugin } from 'vite';
import { writeFileSync, mkdirSync } from 'node:fs';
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
        mkdirSync(resolve(__dirname, 'public/shots'), { recursive: true });
        writeFileSync(resolve(__dirname, 'public/shots', name + '.jpg'), buf);
        res.end('saved');
      });
    });
  },
});

export default defineConfig({
  base: './',
  plugins: [shots()],
  server: { port: 5173, strictPort: false },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 2500,
    // two pages: the landing page (index.html) and the game itself (play.html)
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), play: resolve(__dirname, 'play.html') } },
  },
});
