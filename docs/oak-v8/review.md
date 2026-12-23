# Ironwood Oak V8 • Stage A
These six independent masters are prepared for review before assembly. Each V8 branch is a collection of smaller forks with attached flushes. V7 counterparts are individual source sprays, ordered by role. The paired comparison uses the same scale within each row. Neutral plates fit each specimen separately.

## Construction
The authoring file stores named leaf arrangements and parent-linked stem paths, including measured socket positions, hand-shaped bends, roll, pitch and palette offsets. The offline compiler exports indexed geometry with folded midribs and asymmetric lobes, illustrated inserts, hand-directed normals and occlusion from nearby branch stations. All six meshes use a single atlas. There is no interior shell. The GLB uses separate named nodes and a portable masked material, so the game-shader plates are the color reference.

## Artistic review
**Sun crown** — Three depths surround the rising leader. The offset young blades break the high edge. The bright upper leaves still form a tighter rosette than in the concept.
**West shoulder** — A long western fork and a shorter returning branch carry the shoulder. The side view shows the second ridge behind the main one. The lower margin is sharper than in the painting.
**Inner fork** — A compact fork bridges the gap between a leader and its nearest lateral branch. Its upper notch is shallow, so neighboring modules will need space around it.
**Broken spur** — Two uneven tips and an exposed diagonal branch leave a deliberate opening. This is the most open accent and should be used sparingly.
**Young terminal** — A short twig with two rising side shoots supports a young flush. It is designed for the edge. The exposed twig reads most clearly from the side.
**Shaded skirt** — An outward step in the wood lowers the front leaf group. Cooler pigment and shorter shoots bring the lower edge into shadow. The darkest underside may need more reflected light in a fully assembled tree.

## Geometry audit
| Name | V7 spray | V8 section | Width × height × depth (m) | Front retention | Masked layers |
|---|---:|---:|---|---:|---:|
| Sun crown | 114 | 1916 | 3.37 × 1.75 × 3.53 | 75.4% | 2.86 |
| West shoulder | 130 | 1734 | 3.91 × 1.72 × 2.94 | 74.8% | 2.44 |
| Inner fork | 84 | 1096 | 2.27 × 1.44 × 2.65 | 75.3% | 2.73 |
| Broken spur | 110 | 1142 | 2.71 × 1.33 × 2.45 | 74.4% | 2.60 |
| Young terminal | 78 | 700 | 1.58 × 0.86 × 1.72 | 70.7% | 2.34 |
| Shaded skirt | 84 | 1230 | 2.74 × 1.20 × 2.40 | 74.1% | 2.54 |

Additive masked layers are counted without depth rejection per occupied pixel. Retention compares masked and unmasked fragments. These isolated measurements do not predict assembled forest cost. A one-for-one swap at every old spray socket would be expensive. Stage B must place whole crown sections at structural forks. The separate hero, runtime profiles, gameplay validation and physical mobile testing remain pending.

## Reproduce
Run node tools/ironwood-atlas.mjs --v8 and node tools/oak8-author.mjs. Start the project review server with node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Render with node tools/oak8-modules.mjs and then repeat with --gpu. Run node tools/oak8-export.mjs followed by node tools/oak8-review.mjs.
