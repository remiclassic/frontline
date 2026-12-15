import * as T from 'three/webgpu';

/** A frame-rate independent response for lateral swing, lift and drag. */
export class ClothFollow {
  readonly value=new T.Vector3();
  private readonly velocity=new T.Vector3();
  private readonly offset=new T.Vector3();

  reset(target:T.Vector3) {
    this.value.copy(target);
    this.velocity.set(0,0,0);
  }

  step(target:T.Vector3, dt:number, frequency:number, resistance:number) {
    const damping=resistance*frequency, wave=Math.sqrt(1-resistance*resistance)*frequency;
    const falloff=Math.exp(-damping*dt), cosine=Math.cos(wave*dt), sine=Math.sin(wave*dt)/wave;
    const offset=this.offset.subVectors(this.value,target);
    this.value.copy(target).addScaledVector(offset,falloff*(cosine+damping*sine))
      .addScaledVector(this.velocity,falloff*sine);
    this.velocity.multiplyScalar(falloff*(cosine-damping*sine))
      .addScaledVector(offset,-falloff*frequency*frequency*sine);
  }
}
