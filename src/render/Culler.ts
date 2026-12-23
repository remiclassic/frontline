import * as THREE from 'three/webgpu';

/**
 * Distance culling for the battlefield's static scenery. The renderer already skips what is outside the view; this
 * also skips what is inside the view but too far to matter, which on the bigger battlefields (up to 1200 m across)
 * is most of the map:
 *  - ground cover (grass, flowers, reeds, pebbles) is not drawn beyond `grassRange` metres;
 *  - everything else in the scenery group is not drawn once it lies wholly beyond the fog's far distance plus a
 *    margin, where the fog has already painted it out.
 * Terrain chunks are never culled by distance: the distant ridges are what gives the horizon its shape.
 * Distances are measured from the camera to the nearest point of each mesh's bounding sphere, every 0.2 s.
 */
export class Culler {
  private t = 0;
  private lastCamera=new THREE.Vector3(Infinity,Infinity,Infinity);
  hidden = 0;
  grassRange = 150;
  margin = 40;
  private spheres = new WeakMap<THREE.Object3D, THREE.Sphere>();
  private sphere(o: THREE.Object3D): THREE.Sphere | null {
    let s = this.spheres.get(o);
    if (s) return s;
    const m = o as THREE.Mesh;
    if (!m.geometry) return null;
    if ((m as THREE.InstancedMesh).isInstancedMesh) { const im = m as THREE.InstancedMesh; if (!im.boundingSphere) im.computeBoundingSphere(); s = im.boundingSphere!.clone(); }
    else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); s = m.geometry.boundingSphere!.clone(); }
    m.updateWorldMatrix(true, false);
    s.applyMatrix4(m.matrixWorld);
    this.spheres.set(o, s);
    return s;
  }

  /**
   * @param scenery the world builder's group (its direct children are the culled units)
   * @param grass   the ground-cover meshes inside it
   * @param grassOn whether the quality preset draws ground cover at all
   * @param fogFar  the fog's current far distance
   */
  update(dt: number, cam: THREE.Vector3, scenery: THREE.Object3D, grass: THREE.Object3D[], grassOn: boolean, fogFar: number, force = false) {
    this.t -= dt;
    // Do not wait for a normal walking interval after deployment, a lift
    // transfer or a camera cut between distant districts.
    if (this.t > 0 && !force && this.lastCamera.distanceToSquared(cam)<24*24) return;
    this.lastCamera.copy(cam);
    this.t = 0.2;
    const far = fogFar + this.margin, gset = new Set(grass);
    let hidden = 0;
    for (const o of scenery.children) {
      if(o.userData.scriptedVisibility)continue;
      const s = this.sphere(o);
      if (!s) continue;
      const d = s.center.distanceTo(cam) - s.radius;
      const g = gset.has(o);
      const vis = g ? grassOn && d < this.grassRange : d < far;
      if (o.visible !== vis) o.visible = vis;
      if (!vis) hidden++;
    }
    this.hidden = hidden;
  }
  /** Show everything again (the editor, and anything that looks from far away). */
  showAll(scenery: THREE.Object3D, grass: THREE.Object3D[], grassOn: boolean) {
    const gset = new Set(grass);
    for (const o of scenery.children) if(!o.userData.scriptedVisibility)o.visible = gset.has(o) ? grassOn : true;
    this.hidden = 0; this.t = 0;
  }
}
