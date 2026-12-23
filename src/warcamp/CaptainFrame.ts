import type { Captain } from '../core/Captain';

// Neutral silhouettes in rig metres. Allow for ears and antlers even if
// they are hidden. Animated bounds also include tails, sleeves and capes.
const portraits: Record<Captain['species'], [crown: number, face: number, span: number]> = {
  fox:      [1.90, 1.57, 1.04],
  badger:   [1.60, 1.41, 1.10],
  rabbit:   [1.89, 1.44, 1.24],
  otter:    [1.60, 1.43, 1.10],
  stag:     [2.20, 1.78, 1.38],
  owl:      [1.50, 1.31, 1.12],
  squirrel: [1.60, 1.34, 1.22],
  beaver:   [1.54, 1.35, 1.12],
};

export function captainFrame(species: Captain['species'], stature: number) {
  const [crown, face, focusSpan] = portraits[species];
  const scale = 1.94 / crown, floor = -.88;
  // Stature is already applied to the rig. Only the portrait follows it.
  return {scale, floor, width: 2.32, height: 2.45, focusY: floor + face * scale * stature, focusSpan};
}
