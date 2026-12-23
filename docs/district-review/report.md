# Frontline environment reconstruction

[Compare the captures](index.html#street) · [Ultrawide](index.html#boulevard) · [Reverse](index.html#reverse) · [Overhead](index.html#aerial) · [Arcade](index.html#arcade) · [Gameplay and timings](gameplay.md)

## What changed

The west approach to Green Valley used to look between two cottages at a wall, a well and a tower in an open field. There are now six plots on one side of the lane and five on the other. Two more buildings sit beyond the gate. The existing clock and well remain in place. Shops line the approach, the curbs follow the road, and the gate sits in front of a terraced hill town. Two alleys keep the old cottages accessible.

The strongest match to the concept is the relationship between the road, the shop rows, the clock and the arch. The main differences are the brighter, larger floating islands, repeated timber construction, fewer close vines and a much quieter road surface. The playable district opens out again at both ends. The street is an active battle location. The new shop displays are static scenery with no civilian crowd, new interactions or accessible upper rooms.

## How to compare

Each gallery entry pairs the earlier WebGPU High frame with the new High frame, the supplied artwork and a desktop WebGL 2 Low touch preview. Select **Split view** to slide between the two builds or compare High to Low. An older WebGL archive is also available for the original map cameras. Select any frame in **Four views** to enlarge it.

The 44 existing viewpoints reuse the [previous High captures](../realm-review/index.html). The four additional Green Valley pairs use a source snapshot taken before reconstruction. Market Street uses the same position, pitch, direction, morning light setting and overcast weather throughout. The normal 16∶9 camera uses a 62° vertical field of view at 1440 × 810 and 1024 × 576. The 8∶3 pair uses 54° vertically, about 107° horizontally, at 1920 × 720 and 1280 × 480. Only the lens and frame dimensions change for that pair.

The field views are fixed cameras in the running game renderer with five simulation steps and the interface hidden. That isolates the geometry. The Warcamp uses a live arrival in play.html, including the HUD at 2043 × 770 or 1362 × 514. Residents move between captures. Only the reference panels come from artwork. Related references are labelled where an area has no individual panel.

## Green Valley review

| Check | Observation |
|---|---|
| Continuous frontage | Both sides carry shops from the west approach to the well. Two deliberate gaps connect to rear courts. |
| Distinct silhouettes | Twelve plans vary bay count, pitch, height, projecting rooms and roof direction. Some adjacent shops still share a similar timber frame. |
| Two and three storeys | Taller townhouses and the civic building interrupt the two-storey eaves. The height changes read best from above. |
| Layered roofs | Gables, roof courses, dormer intersections, lifting beams, chimney caps and ridge boards remain legible from the reverse view. |
| Ground-floor shops | Recesses, threshold slabs, lit openings, projecting signs and striped cloth define the trades. Counters are scenic. |
| Contextual props | Bread trays, fruit, fabric bolts, oven, storage and barrels are grouped with their premises. |
| Monumental gateway | The arch has individual stone segments, a shaded underside, crenellations, lamps and hanging banners. The opening carries the road. |
| Clock surroundings | The returning wall connects to the original tower, leaving the clock face and the well visible. |
| Elevated architecture | A cliff shelf supports a walled terrace, high keep and arcade. This is a distant static silhouette. |
| Depth separation | Close stalls and shaded pavement frame the lit gate. Cool haze separates the hill town. The floating islands still compete with the skyline. |
| Street surfaces | Irregular paver joints, broad bevels, curbs and selective wet highlights break up the road. The central lane remains flatter than the concept. |
| Vegetation on buildings | Trailing flowers, sill boxes, pots and curb beds soften the timber. There is room for larger cascades on the upper floors. |
| Contact shading | Baked shade under the awnings survives on Low. Directional shadows add considerably more depth on High. |
| Low-poly geometry | Sharp roof planes, angular leaves, faceted goods and segmented masonry carry the detail at normal distance. |
| Clean textures | Stone tones vary by block. Plaster and timber use solid colours. No uniform dirt overlay was added. |
| Routes | A collision sweep covers both sides of the well, the bridge turn and both cottage doors. A driven vehicle crosses the arch. AI can choose to go around. |
| Map function | All five objective centres and radii are unchanged. Tests cover doors, movement, navigation, breakable cover and repeated deployments. No exhaustive quest playthrough was performed. |
| Mobile consistency | Low retains the frontage, signs, merchandise, clock, gate and high town. Grass and shadows are thinner. Physical device timing remains open. |

## Visual judgment

These are subjective scores for the Green Valley street against the supplied composition and the clean low-poly style. They do not rate the other districts or certify performance.

| Category | Weight | Score out of 10 | Limiting detail |
|---|---:|---:|---|
| Construction | 20% | 8 | Side walls and the rear elevations have simpler framing. |
| Composition and density | 20% | 8.5 | The outer stretches transition quickly to countryside. |
| Landmark and background | 15% | 8 | The distant keep is simpler than the foreground gate. |
| Props and storytelling | 15% | 8 | The displays identify the trades, but there are no shopkeepers here. |
| Terrain and ground | 10% | 7.5 | Limited changes in height along the main travel lane. |
| Lighting and depth | 10% | 7.5 | The shadowless preset loses contrast under the buildings. |
| Low-poly consistency | 10% | 9 | The angular goods and foliage are especially visible close up. |
| **Weighted assessment** | **100%** | **8.1** | **The street now reads as a district from both approaches.** |

## Across the world

The 48 perspectives cover the 32 supplied field panels, four more registered maps, four special areas, the Warcamp and seven additional views. Several panels depict different parts of Green Valley. There are 33 distinct registered maps, four special maps and one hub.

- **Trading towns** have market courts, covered display rows, snow-edged chalets, a freight hall, folded sailcloth or canal landings according to the setting. Compare [Broken Coast](index.html#coast), [Ashwick](index.html#ashwick) and [Pilgrim Market](index.html#market).
- **Fortified and civic maps** use sentry walks, raised arcades, stepped avenues, planters, domes or cliff settlements. [Sunspire](index.html#sunspire) gains a two-tier fountain and [Frostwatch](index.html#frostwatch) a higher snowy ward. [Twinfang](index.html#twinfang) still has a sparse stretch beyond the arch.
- **Ports and works** gain quays, moored sailing craft, sheds, mills and elevated trusses. [The harbour](index.html#harbour), [Iron District](index.html#iron) and [Rimeworks](index.html#rimeworks) keep the water, rails or hoist visible.
- **Open landscapes** use branching trees, root flares, framed trails, mill buildings and ruined spans. The changes are most apparent at the [pasture](index.html#woods) and [river](index.html#bridge). [Big Valley](index.html#big-valley) and [Ember Pass](index.html#ember-pass) remain deliberately open. Distance and fog make those changes subtler.
- **The Warcamp** adds upper rooms along the existing vendor avenue. [Frostfall](index.html#frostfall) gets a ribbed station canopy. Both preserve their interaction spaces below.

Static work shares the existing spatial scenery batches and materials. Small cladding and trim can drop out sooner than the main shell. The far keep uses one mesh without collision or shadow work. Custom editor maps do not receive the built-in district coordinates.

For the matched street frame, High changed from 231 draws and 936,163 triangles to 230 and 1,004,342. Low changed from 145 draws and 486,272 triangles to 144 and 535,467. These are single-frame renderer counters across passes. Live timings and limitations are in the [test report](gameplay.md).
