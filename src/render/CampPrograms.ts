import { REVISION } from 'three/webgpu';
import sourceFile from './campPrograms.gz?url';

// This file contains shader *source*, never GPU binaries. Generate the small
// archive with tools/camp-programs.mjs from a production build. It is optional.
export async function loadCampPrograms(regional=false, fieldPost=false): Promise<string[][] | undefined> {
  if (REVISION !== '187' || typeof DecompressionStream === 'undefined') return;
  try {
    // Three generates different function identifiers in optimized bundles.
    // The release pack includes the initial first-person foreground variants.
    const url = fieldPost ? (import.meta.env.PROD
      ? new URL('./fieldRelease.gz',import.meta.url).href
      : new URL('./fieldPost.gz',import.meta.url).href) : regional && (import.meta.env.DEV || import.meta.env.VITE_LIVING_WORLD==='1')
      ? (await import('./regionPrograms.gz?url')).default : sourceFile;
    const response = await fetch(url);
    if (!response.ok) return;
    // Some static servers apply Content-Encoding and the browser has
    // already decoded the archive. Others deliver application/gzip.
    const data = new Uint8Array(await response.arrayBuffer());
    const text = data[0] === 31 && data[1] === 139
      ? await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
      : new TextDecoder().decode(data);
    const codes: unknown = JSON.parse(text);
    if (Array.isArray(codes) && codes.length <= 64 && codes.every(pair =>
      Array.isArray(pair) && pair.length === 2 && pair.every(source => typeof source === 'string'))) return codes;
  } catch { /* An older cache or offline installation can still compile normally. */ }
}

// Narrow interface to Three r187's WebGLBackend. Keep all driver objects on
// the real context. Workers cannot transfer a linked program between contexts.
type Stage = { code: string };
type Pipeline = { vertexProgram: Stage; fragmentProgram: Stage };
type Draw = { pipeline: Pipeline };
interface Backend {
  gl: WebGL2RenderingContext;
  parallel: KHR_parallel_shader_compile;
  createProgram(stage: Stage): void;
  createRenderPipeline(draw: Draw, promises: Promise<void>[] | null): void;
  _completeCompile(draw: Draw, pipeline: Pipeline): void;
  get(stage: Stage): { shaderGPU: WebGLShader };
  set(key: Stage | Pipeline, data: object): void;
}
type Pair = {programGPU: WebGLProgram; fragmentShader: WebGLShader; vertexShader: WebGLShader};

/** Link while the CPU builds the town. Hand over only exact matches, so
 * different extensions, quality, art settings or a stale pack are harmless. */
export function primeCampPrograms(backend: unknown, codes: string[][]) {
  const b = backend as Backend;
  if (REVISION !== '187' || !b.parallel || !b.gl || typeof b._completeCompile !== 'function') return;
  const { gl, parallel, createProgram, createRenderPipeline } = b;
  const shaders = new Map<string, WebGLShader>(), available: Pair[] = [];
  const release = () => {
    b.createProgram = createProgram;
    b.createRenderPipeline = createRenderPipeline;
    for (const { programGPU } of available) gl.deleteProgram(programGPU);
    for (const shader of shaders.values()) gl.deleteShader(shader);
    available.length = 0;
    shaders.clear();
  };
  function compile(type: number, source: string) {
    let shader = shaders.get(source);
    if (!shader) {
      shader = gl.createShader(type) ?? undefined;
      if (!shader) throw Error('Shader allocation failed');
      shaders.set(source, shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
    }
    return shader;
  }
  try {
    for (const [fragment, vertex] of codes) {
      if (vertex.includes('GL_ANGLE_multi_draw') && !gl.getExtension('WEBGL_multi_draw')) continue;
      const fragmentShader = compile(gl.FRAGMENT_SHADER, fragment);
      const vertexShader = compile(gl.VERTEX_SHADER, vertex);
      const programGPU = gl.createProgram();
      if (!programGPU) break;
      available.push({ programGPU, fragmentShader, vertexShader });
      gl.attachShader(programGPU, fragmentShader);
      gl.attachShader(programGPU, vertexShader);
      gl.linkProgram(programGPU);
    }
    gl.flush();
    b.createProgram = stage => {
      const shaderGPU = shaders.get(stage.code);
      if (!shaderGPU) return createProgram.call(b, stage);
      shaders.delete(stage.code); // Three now owns the shader.
      b.set(stage, { shaderGPU });
    };
    b.createRenderPipeline = (draw, promises) => {
      const pipeline = draw.pipeline;
      const f = b.get(pipeline.fragmentProgram).shaderGPU;
      const v = b.get(pipeline.vertexProgram).shaderGPU;
      const index = available.findIndex(pair => pair.fragmentShader === f && pair.vertexShader === v);
      if (index < 0) return createRenderPipeline.call(b, draw, promises);
      const [pair] = available.splice(index, 1);
      b.set(pipeline, pair);
      // Three retains responsibility for uniform locations, error reporting
      // and disposal. Preserve compileAsync's nonblocking completion check.
      if (!promises) return b._completeCompile(draw, pipeline);
      promises.push(new Promise<void>((resolve, reject) => {
        const check = () => {
          try {
            if (gl.isContextLost()) return resolve();
            if (!gl.getProgramParameter(pair.programGPU, parallel.COMPLETION_STATUS_KHR)) {
              requestAnimationFrame(check);
              return;
            }
            b._completeCompile(draw, pipeline);
            resolve();
          } catch (error) { reject(error); }
        };
        check();
      }));
    };
    return release;
  } catch {
    release();
  }
}
