import { Group } from 'three/webgpu';

/** A character can retain both the articulated rig and the distant model.
 * Update only the models being drawn, including on their first frame back.
 * Explicit updateWorldMatrix calls for pose and contact queries still work. */
export class ActorRoot extends Group {
  override updateMatrixWorld(force?: boolean) {
    super.updateWorldMatrix(false, false, force);
    if (!this.visible) return;
    for (const model of this.children) if (model.visible) model.updateMatrixWorld(true);
  }
}
