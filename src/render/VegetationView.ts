import { Vector3, type PerspectiveCamera } from 'three/webgpu';

/** Side planes only. Between repacks the eye can translate 4 m and the
 * unit normals can drift by .25. Bound both errors, plus wind displacement.
 * Positions are relative to the same cached eye used for distance LOD. */
export class VegetationView {
  private left = new Vector3();
  private right = new Vector3();
  private a = new Vector3();
  private b = new Vector3();
  private enabled = false;

  changed(camera?: PerspectiveCamera, peripheral = 0) {
    if (!camera || camera.view?.enabled || camera.filmOffset) {
      const reset = this.enabled;
      this.enabled = false;
      return reset;
    }
    const width = camera.aspect * Math.tan(Math.max(camera.getEffectiveFOV(), peripheral) * Math.PI / 360);
    this.a.set(1, 0, -width).normalize().applyQuaternion(camera.quaternion);
    this.b.set(-1, 0, -width).normalize().applyQuaternion(camera.quaternion);
    if (this.enabled && this.a.distanceToSquared(this.left) <= .0625 &&
        this.b.distanceToSquared(this.right) <= .0625) return false;
    this.enabled = true;
    this.left.copy(this.a);
    this.right.copy(this.b);
    return true;
  }

  outside(x:number, y:number, z:number, radius:number) {
    if (!this.enabled) return false;
    const l=this.left, r=this.right;
    const excess = -Math.min(l.x*x+l.y*y+l.z*z, r.x*x+r.y*y+r.z*z) - radius - 5;
    return excess > 0 && excess*excess > .0625*(x*x+y*y+z*z);
  }
}
