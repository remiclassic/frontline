import { afterEach, expect, it, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import { loadCampPrograms, primeCampPrograms } from '../src/render/CampPrograms';

afterEach(() => vi.unstubAllGlobals());

it('accepts both static gzip and transparently decoded shader responses', async () => {
  const pack = [['fragment','vertex']];
  const raw = JSON.stringify(pack);
  for (const body of [raw, gzipSync(raw)]) {
    vi.stubGlobal('fetch', async () => new Response(body));
    expect(await loadCampPrograms()).toEqual(pack);
  }
});

it('leaves ordinary compilation available when offline or given a stale response', async () => {
  for (const body of ['<html>not found</html>', '{}', '[["missing stage"]]']) {
    vi.stubGlobal('fetch', async () => new Response(body));
    expect(await loadCampPrograms()).toBeUndefined();
  }
  vi.stubGlobal('fetch', async () => { throw Error('offline'); });
  expect(await loadCampPrograms()).toBeUndefined();
  expect(primeCampPrograms({parallel:null}, [['f','v']])).toBeUndefined();
});

function setup() {
  const data = new Map();
  const gl = {
    createShader:vi.fn(()=>({})), shaderSource:vi.fn(), compileShader:vi.fn(),
    createProgram:vi.fn(()=>({})), attachShader:vi.fn(), linkProgram:vi.fn(), flush:vi.fn(),
    getProgramParameter:vi.fn(()=>true), deleteShader:vi.fn(), deleteProgram:vi.fn(),
    isContextLost:()=>false, getExtension:()=>null,
  };
  const createProgram=vi.fn(stage=>data.set(stage,{shaderGPU:{}}));
  const createRenderPipeline=vi.fn();
  const backend = {gl,parallel:{COMPLETION_STATUS_KHR:1},get:data.get.bind(data),set:data.set.bind(data),
    createProgram,createRenderPipeline,_completeCompile:vi.fn()};
  const stage=(code:string)=>{const s={code}; backend.createProgram(s); return s;};
  const draw=(fragmentProgram:object, vertexProgram:object, queue:Promise<void>[]|null=null)=>{
    const item={pipeline:{fragmentProgram,vertexProgram}};
    (backend.createRenderPipeline as Function)(item,queue);
    return item;
  };
  return {gl,backend,createProgram,createRenderPipeline,stage,draw};
}

it('shares stages, consumes linked pairs once and frees only unused GPU objects', async () => {
  const {gl,backend,createProgram,createRenderPipeline,stage,draw}=setup();
  const release=primeCampPrograms(backend,[['f','v'],['f','unused'],['x','#extension GL_ANGLE_multi_draw']]);
  expect(gl.compileShader).toHaveBeenCalledTimes(3);
  expect(gl.linkProgram).toHaveBeenCalledTimes(2);
  const f=stage('f'),v=stage('v'),queue:Promise<void>[]=[];
  const first=draw(f,v,queue);
  expect(queue).toHaveLength(1);
  await Promise.all(queue);
  expect(backend._completeCompile).toHaveBeenCalledWith(first,first.pipeline);
  expect(createProgram).not.toHaveBeenCalled();
  draw(f,v);
  draw(f,stage('v '));
  expect(createProgram).toHaveBeenCalledTimes(1);
  expect(createRenderPipeline).toHaveBeenCalledTimes(2);
  release!();
  expect(gl.deleteShader).toHaveBeenCalledTimes(1);
  expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
  expect(backend.createProgram).toBe(createProgram);
  expect(backend.createRenderPipeline).toBe(createRenderPipeline);
});

it('falls back on allocation failure and cleans up partially built programs', () => {
  const {gl,backend,createProgram}=setup();
  gl.compileShader.mockImplementationOnce(()=>{throw Error('out of memory');});
  expect(primeCampPrograms(backend,[['f','v']])).toBeUndefined();
  expect(gl.deleteShader).toHaveBeenCalledOnce();
  expect(backend.createProgram).toBe(createProgram);
});
