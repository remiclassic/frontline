import type { InstancedBufferAttribute, InstancedMesh, Frustum, Sphere } from 'three/webgpu'

// Remember only the active high-water mark. A batch may be culled through
// several repacks, so preserve any pending GPU range until Three consumes it.
const packed = new WeakMap<InstancedBufferAttribute, Float32Array>()
export function queueCampInstances(attr: InstancedBufferAttribute, count: number) {
  const a = attr.array as Float32Array
  const end = count * attr.itemSize
  if (!end) return
  let previous = packed.get(attr)
  let first = 0, last = end
  if (previous) {
    const limit = Math.min(previous.length, end)
    while (first < limit && previous[first] === a[first]) first++
    if (first === end) return
    if (limit === end) while (last > first && previous[last-1] === a[last-1]) last--
  }
  if (!previous || previous.length < end) {
    previous = a.slice(0, end)
    packed.set(attr, previous)
  } else previous.set(a.subarray(first, last), first)
  for (const range of attr.updateRanges) {
    first = Math.min(first, range.start)
    last = Math.max(last, range.start + range.count)
  }
  attr.clearUpdateRanges()
  attr.addUpdateRange(first, last-first)
  attr.needsUpdate = true
}

// The permanent sector bound is map-sized. For sparse fields test actual
// occupants per pass, keeping the distance culler's cached sphere untouched.
export function campCoverVisible(mesh: InstancedMesh, frustum: Pick<Frustum, "intersectsSphere">, scratch: Sphere) {
  if (mesh.count > 64 || !mesh.geometry.boundingSphere) return true
  const g = mesh.geometry.boundingSphere
  const radius = g.radius + g.center.length()
  const a = mesh.instanceMatrix.array
  for (let i=0; i<mesh.count*16; i+=16) {
    // Upper bound on scale including terrain shear. Allow extra wind motion.
    const scale = Math.sqrt(a[i]**2+a[i+1]**2+a[i+2]**2+a[i+5]**2+a[i+8]**2+a[i+9]**2+a[i+10]**2)
    scratch.center.fromArray(a, i+12)
    scratch.radius = radius*scale + 1.2
    scratch.applyMatrix4(mesh.matrixWorld)
    if (frustum.intersectsSphere(scratch)) return true
  }
  return false
}
