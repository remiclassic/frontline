// Dev-only measurement helper for the vegetation work (Phase 7B §9). Loaded by hand in the browser pane:
//   await import('/src/dev/vegmeasure.js').then(m => m.measure(__game, 'high'))
// Puts the camera at fixed poses and reports what the renderer drew, plus the vegetation it was asked to draw.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const SPOTS = [
  // name, x, z, eye height above ground, yaw, pitch
  ['village', 0, 0, 1.7, 0.6, -0.02],
  ['forest-edge', -150, 120, 1.7, 2.4, -0.02],
  ['overlook', 120, -160, 14, -2.2, -0.12],
];
export async function measure(g, quality) {
  const S = g.gr.settings.data, keepQ = S.quality, keepDyn = S.dynRes;
  S.quality = quality; S.dynRes = false; g.gr.applyQuality(); g.gr.resize();
  const out = { quality, backend: g.gr.backend, px: `${g.gr.renderer.domElement.width}x${g.gr.renderer.domElement.height}`, spots: {} };
  for (const [name, x, z, up, yaw, pitch] of SPOTS) {
    const y = g.world.terrain.heightAt(x, z) + up;
    g.fixedCam = { x, y, z, yaw, pitch };
    await wait(900);
    let calls = 0, tris = 0;
    for (let i = 0; i < 6; i++) { await wait(120); calls += g.gr.frameCalls; tris += g.gr.frameTris; }
    // vegetation the culler left on (before the renderer's own view culling), by type
    const veg = {};
    let vegTris = 0, vegMeshes = 0;
    for (const o of g.world.scenery.children) {
      if (!o.isInstancedMesh || !o.visible || !o.count) continue;
      const t = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * o.count;
      const k = o.userData.veg || o.geometry.uuid.slice(0, 4);
      veg[k] = (veg[k] || 0) + t; vegTris += t; vegMeshes++;
    }
    out.spots[name] = { drawCalls: Math.round(calls / 6), triangles: Math.round(tris / 6), vegTrianglesInRange: Math.round(vegTris), vegMeshes, veg };
  }
  g.fixedCam = null;
  S.quality = keepQ; S.dynRes = keepDyn; g.gr.applyQuality(); g.gr.resize();
  return out;
}
