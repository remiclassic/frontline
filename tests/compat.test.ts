import { describe, test, expect } from 'vitest';
import { assess, gpuLabel, type DeviceInfo } from '../src/core/Compat';

const dev = (o: Partial<DeviceInfo> = {}): DeviceInfo => ({ backend: 'WebGPU', gpu: 'NVIDIA GeForce RTX 3060', cores: 12, memoryGb: 8, width: 1920, height: 1080, dpr: 1, touchOnly: false, pointerLock: true, storage: true, audio: true, ...o });

describe('hardware compatibility', () => {
  test('reserves the highest starting tiers for suitable hardware and display sizes', () => {
    const gpu = 'NVIDIA GeForce RTX 4090';
    expect(assess(dev({ gpu })).quality).toBe('max');
    expect(assess(dev({ gpu, dpr: 2 })).quality).toBe('ultra');
    expect(assess(dev({ gpu, backend: 'WebGL 2' })).quality).toBe('ultra');
    expect(assess(dev({ gpu: gpu + ' Laptop GPU' })).quality).toBe('ultra');
    expect(assess(dev({ gpu: 'AMD Radeon RX 7900 XTX' })).quality).toBe('max');
    expect(assess(dev({ gpu: 'GeForce RTX 4070 Ti' })).quality).toBe('ultra');
    expect(assess(dev({ gpu: 'nvidia lovelace', width: 2560, height: 1600 })).quality).toBe('ultra');
    expect(assess(dev({ gpu, cores: 4 })).quality).toBe('medium');
    expect(assess(dev({ gpu, memoryGb: 2 })).quality).toBe('low');
    expect(assess(dev({ gpu, touchOnly: true })).quality).toBe('low');
  });
  test('a desktop with a graphics card starts on high with nothing to warn about', () => {
    const c = assess(dev());
    expect(c).toMatchObject({ level: 'good', quality: 'high', notes: [] });
    expect(c.summary).toBe('WebGPU · NVIDIA GeForce RTX 3060 · 12 cores · 8+ GB · 1920 × 1080');
  });
  test('integrated graphics and the WebGL 2 fallback start on medium', () => {
    expect(assess(dev({ gpu: 'Intel(R) UHD Graphics 620' })).quality).toBe('medium');
    const c = assess(dev({ backend: 'WebGL 2' }));
    expect(c.quality).toBe('medium');
    expect(c.notes.join(' ')).toMatch(/WebGL 2/);
    expect(c.level).toBe('good');
  });
  test('graphics card names are shortened to something readable', () => {
    expect(gpuLabel('ANGLE (Intel, Intel(R) UHD Graphics (0x0000A788) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('Intel(R) UHD Graphics');
    expect(gpuLabel('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('NVIDIA GeForce RTX 4070');
    expect(gpuLabel('Apple M2')).toBe('Apple M2');
    expect(gpuLabel('')).toBe('');
    expect(assess(dev({ backend: 'WebGL 2', forcedWebGL: true })).notes[0]).toMatch(/\?webgl/);
  });
  test('software rendering is called out and starts on low', () => {
    const c = assess(dev({ gpu: 'Google SwiftShader' }));
    expect(c).toMatchObject({ level: 'limited', quality: 'low' });
    expect(c.notes[0]).toMatch(/hardware acceleration/);
  });
  test('weak processors and low memory start on low', () => {
    expect(assess(dev({ cores: 2 })).quality).toBe('low');
    expect(assess(dev({ memoryGb: 2 })).quality).toBe('low');
    expect(assess(dev({ cores: 4 })).quality).toBe('medium');
  });
  test('phones and tablets are supported with touch controls on the lowest quality', () => {
    const c = assess(dev({ touchOnly: true, width: 844, height: 390, dpr: 3, gpu: 'Apple GPU', pointerLock: false }));
    expect(c.level).toBe('good');
    expect(c.quality).toBe('low');
    expect(c.notes.join(' ')).toMatch(/Touch controls/);
    expect(c.notes.join(' ')).not.toMatch(/window is small|capture the mouse/);
  });
  test('blocked storage, missing pointer lock and small windows each get a note', () => {
    expect(assess(dev({ storage: false })).notes.join(' ')).toMatch(/will not be kept/);
    expect(assess(dev({ pointerLock: false })).level).toBe('limited');
    expect(assess(dev({ width: 900, height: 500 })).level).toBe('limited');
    expect(assess(dev({ gpu: '', cores: 0, memoryGb: 0 }))).toMatchObject({ level: 'good', quality: 'high' }); // unknown hardware is not penalised
  });
});
